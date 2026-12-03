import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const base=process.env.SQA_BASE_URL??'http://127.0.0.1:3100/api';
if(!['localhost','127.0.0.1','[::1]'].includes(new URL(base).hostname))throw new Error('Smoke autorizado solo contra host local');
const waitMs=Number(process.env.SMOKE_WAIT_MS??60000);
const output=process.env.SMOKE_REPORT??path.join(root,'tests-functional/reports/smoke-result.json');
const checks=[];
const start=Date.now();
let tokens;
async function request(url,options={}){return fetch(base+url,{...options,signal:AbortSignal.timeout(3000)});}
function assert(ok,message){if(!ok)throw new Error(message);}
async function check(name,run){const s=Date.now();try{await run();checks.push({name,ok:true,ms:Date.now()-s});}catch(e){checks.push({name,ok:false,ms:Date.now()-s,error:e.message});throw e;}}
try{
  await check('health 200 y BD disponible',async()=>{
    const deadline=Date.now()+waitMs;
    while(true){try{const r=await request('/health');assert(r.status===200,`health HTTP ${r.status}`);assert((await r.json()).status==='ok','health sin status ok');break;}catch(e){if(Date.now()>=deadline)throw e;await new Promise(r=>setTimeout(r,500));}}
  });
  await check('ruta protegida rechaza sin sesión',async()=>{const r=await request('/reports');assert(r.status===401,`reports HTTP ${r.status}`);assert((await r.json()).error.code==='UNAUTHORIZED','Código inesperado');});
  await check('login con cuenta de prueba',async()=>{const r=await request('/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:process.env.SQA_ADMIN_EMAIL??'admin@cityfix.local',password:process.env.SQA_ADMIN_PASSWORD??'Admin1234!'})});assert(r.status===200,`login HTTP ${r.status}`);tokens=await r.json();assert(typeof tokens.accessToken==='string'&&typeof tokens.refreshToken==='string','Faltan tokens');assert(tokens.user.role==='ADMIN','Rol inesperado');});
  await check('auth/me con identidad válida y sin passwordHash',async()=>{const r=await request('/auth/me',{headers:{Authorization:`Bearer ${tokens.accessToken}`}});assert(r.status===200,`me HTTP ${r.status}`);const b=await r.json();assert(b.id===tokens.user.id,'Identidad no coincide');assert(!Object.hasOwn(b,'passwordHash'),'passwordHash expuesto');});
  await check('catálogo sembrado disponible',async()=>{const r=await request('/categories',{headers:{Authorization:`Bearer ${tokens.accessToken}`}});assert(r.status===200,`categories HTTP ${r.status}`);const b=await r.json();assert(Array.isArray(b)&&b.length>0,'Catálogo vacío');assert(typeof b[0].id==='string'&&typeof b[0].name==='string','Categoría inválida');});
}catch{process.exitCode=1;}
finally{
  if(tokens?.refreshToken){try{await check('logout de la sesión de smoke',async()=>{const r=await request('/auth/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({refreshToken:tokens.refreshToken})});assert(r.status===204,`logout HTTP ${r.status}`);});}catch{process.exitCode=1;}}
  const report={at:new Date().toISOString(),base,passed:checks.filter(c=>c.ok).length,total:checks.length,ok:checks.length===6&&checks.every(c=>c.ok),durationMs:Date.now()-start,checks};
  if(!report.ok)process.exitCode=1;
  fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
  console.log(`SMOKE ${report.ok?'OK':'FAIL'} ${report.passed}/${report.total}; ${report.durationMs} ms`);
  for(const c of checks)console.log(`${c.ok?'PASS':'FAIL'} ${c.name}${c.error?': '+c.error:''}`);
}
