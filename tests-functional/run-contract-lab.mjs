import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import crypto from 'node:crypto';
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(import.meta.url);
const runId=Date.now().toString();
const db=`cityfix_sqa_contracts_${runId}`;
const runtime=path.join(root,'tests-functional/.runtime',runId);
const reports=process.env.SQA_REPORT_DIR??path.join(root,'tests-functional/reports');
fs.mkdirSync(runtime,{recursive:true});fs.mkdirSync(reports,{recursive:true});
const docker=process.env.DOCKER_BIN??'C:/Program Files/Docker/Docker/resources/bin/docker.exe';
const baseEnv={...process.env,DATABASE_URL:`postgresql://cityfix:cityfix@127.0.0.1:5432/${db}`,JWT_ACCESS_SECRET:crypto.randomBytes(48).toString('base64url'),NODE_ENV:'development',AUTH_RATE_LIMIT_MAX:'1000',API_RATE_LIMIT_MAX:'2000',TRUST_PROXY:'0',UPLOAD_DIR:path.join(runtime,'uploads')};
const report={at:new Date().toISOString(),database:db,node:process.version,productCommit:'504da54d14b8512309e222665f7189b7e6fba0c7',base:'http://127.0.0.1:3100/api',environment:{NODE_ENV:'development',AUTH_RATE_LIMIT_MAX:1000,API_RATE_LIMIT_MAX:2000},steps:[],limits:'Límites elevados solo para contratos secuenciales; comprobación 429 separada con límite 3. Sin carga de rendimiento. Bases anteriores no se alteran.'};
report.productState='Working tree based on productCommit; see source hashes';
report.sourceHashes=Object.fromEntries(['backend/src/repositories/report.repo.ts','backend/src/services/report.service.ts','backend/prisma/schema.prisma'].map(file=>[file,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')]));
const servers=[];
async function free(port){await new Promise((resolve,reject)=>{const server=net.createServer();server.once('error',reject);server.listen(port,'0.0.0.0',()=>server.close(resolve));});}
function run(file,args,env=baseEnv,cwd=root){return new Promise((resolve,reject)=>{const child=spawn(file,args,{cwd,env,stdio:'inherit',windowsHide:true});child.once('error',reject);child.once('exit',code=>resolve(code??1));});}
async function must(name,file,args,env=baseEnv,cwd=root){const code=await run(file,args,env,cwd);report.steps.push({name,code});if(code!==0)throw new Error(`${name}: salida ${code}`);}
async function start(port,overrides={}){
  await free(port);
  const log=fs.openSync(path.join(runtime,`server-${port}.log`),'a');
  const child=spawn(process.execPath,['--import','tsx','src/server.ts'],{cwd:path.join(root,'backend'),env:{...baseEnv,PORT:String(port),...overrides},stdio:['ignore',log,log],windowsHide:true});
  child.once('error',e=>{report.serverError=e.message;});
  servers.push(child);fs.closeSync(log);
  for(let n=0;n<80;n++){
    if(child.exitCode!==null)throw new Error(`Servidor ${port} terminó con ${child.exitCode}; ver log local`);
    try{const r=await fetch(`http://127.0.0.1:${port}/api/health`,{signal:AbortSignal.timeout(1000)});if(r.status===200)return child;}catch{}
    await new Promise(r=>setTimeout(r,300));
  }
  throw new Error(`Servidor ${port} no disponible`);
}
let failed=false;
try{
  await free(3100);await free(3101);await free(3102);
  await must('Crear BD nueva',docker,['--context','desktop-linux','compose','-f','docker-compose.dev.yml','exec','-T','db','createdb','-U','cityfix',db]);
  await must('Migraciones',process.execPath,[path.join(root,'node_modules/prisma/build/index.js'),'migrate','deploy','--schema',path.join(root,'backend/prisma/schema.prisma')]);
  await must('Sembrar ADMIN y OPERATOR',process.execPath,['--import','tsx','prisma/seed.ts'],baseEnv,path.join(root,'backend'));
  await must('Generar colección',process.execPath,['tests-functional/postman/build-collection.mjs']);
  await start(3100);
  const env={...baseEnv,SQA_BASE_URL:report.base,SMOKE_REPORT:path.join(reports,'smoke-result.json')};
  await must('Smoke positivo',process.execPath,['tests-functional/smoke/smoke-test.mjs'],env);
  const jwt=require('jsonwebtoken');
  const expired=jwt.sign({role:'CITIZEN'},baseEnv.JWT_ACCESS_SECRET,{subject:crypto.randomUUID(),expiresIn:-60});
  const newmanCode=await run(process.execPath,['tests-functional/postman/run-newman.cjs'],{...env,SQA_EXPIRED_TOKEN:expired});
  report.steps.push({name:'Newman contratos',code:newmanCode});
  if(newmanCode!==0)failed=true;
  await start(3101,{AUTH_RATE_LIMIT_MAX:'3'});
  const attempts=[];
  for(let n=0;n<4;n++){
    const r=await fetch('http://127.0.0.1:3101/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'missing@example.test',password:'wrong'}),signal:AbortSignal.timeout(10000)});
    attempts.push({attempt:n+1,status:r.status,body:await r.json(),rateLimit:r.headers.get('ratelimit'),rateLimitPolicy:r.headers.get('ratelimit-policy')});
  }
  const rateOK=attempts.slice(0,3).every(x=>x.status===401)&&attempts[3].status===429&&attempts[3].body.error?.code==='RATE_LIMITED'&&!!attempts[3].rateLimit;
  fs.writeFileSync(path.join(reports,'rate-limit-result.json'),JSON.stringify({at:new Date().toISOString(),AUTH_RATE_LIMIT_MAX:3,ok:rateOK,attempts},null,2)+'\n');
  report.steps.push({name:'Rate limiting 401/401/401/429',code:rateOK?0:1});if(!rateOK)failed=true;
  const negativeCode=await run(process.execPath,['tests-functional/smoke/smoke-test.mjs'],{...env,SQA_BASE_URL:'http://127.0.0.1:3102/api',SMOKE_WAIT_MS:'0',SMOKE_REPORT:path.join(reports,'smoke-unavailable.json')});
  report.steps.push({name:'Smoke negativo: servidor ausente debe fallar',expectedExit:1,code:negativeCode});if(negativeCode!==1)failed=true;
}catch(e){failed=true;report.error=e.message;console.error(e.message);}
finally{
  for(const child of servers){if(child.exitCode===null){const closed=new Promise(r=>child.once('exit',r));child.kill();await Promise.race([closed,new Promise(r=>setTimeout(r,3000))]);}}
  report.ok=!failed;report.databaseRetained=true;report.serversStopped=servers.every(c=>c.exitCode!==null || c.signalCode!==null);
  fs.writeFileSync(path.join(reports,'contract-lab.json'),JSON.stringify(report,null,2)+'\n');
  if(failed)process.exitCode=1;
  console.log(`Laboratorio finalizado; evidencia en tests-functional/reports. BD aislada conservada: ${db}`);
}
