// Comprobaciones pequeñas para contrastar avisos estáticos; no accede a BD.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
Object.assign(process.env,{NODE_ENV:'test',DATABASE_URL:'postgresql://unused:unused@127.0.0.1:1/not_used_review',JWT_ACCESS_SECRET:'static-review-only-secret-not-used-in-production-123'});
const {authenticate,requireRole}=await import('../backend/src/middlewares/authenticate.ts');
const {createReportSchema,updateReportSchema}=await import('../shared/src/report.ts');
const {signAccessToken}=await import('../backend/src/services/token.service.ts');
const results=[];
function check(id,description,run){try{run();results.push({id,description,passed:true});}catch(e){results.push({id,description,passed:false,error:e.message});}}
for(const header of [undefined,'Basic abc','Bearer not-a-jwt'])check('REV-HEADER',`Authorization=${header??'ausente'}`,()=>{
  let called=0,error;authenticate({headers:{...(header?{authorization:header}:{})}},{},e=>{called++;error=e;});assert.equal(called,1);assert.equal(error.statusCode,401);
});
check('REV-HEADER-VALID','Bearer válido no falla al leer el header',()=>{
  const req={headers:{authorization:`Bearer ${signAccessToken('review-user','ADMIN')}`}};let called=0,error;
  authenticate(req,{},e=>{called++;error=e;});assert.equal(called,1);assert.equal(error,undefined);assert.equal(req.user.role,'ADMIN');
});
for(const role of [undefined,'CITIZEN','ADMIN'])check('REV-ROLE',`requireRole ADMIN con ${role??'sin usuario'}`,()=>{
  let called=0,error;requireRole('ADMIN')({...(role?{user:{id:'review-user',role}}:{})},{},e=>{called++;error=e;});
  assert.equal(called,1);assert.equal(error?.statusCode,role===undefined?401:role==='CITIZEN'?403:undefined);
});
const base={title:'Bache de prueba',description:'Descripción válida de prueba',categoryId:'11111111-1111-4111-8111-111111111111'};
for(const value of [undefined,null,'','  ','17.06',17.06])check('REV-COORD',`Coordenada ${String(value)}`,()=>{
  const empty=value===undefined||value===null||typeof value==='string'&&value.trim()==='';
  const parsed=createReportSchema.safeParse({...base,latitude:value,longitude:empty?value:'-96.72'});
  assert.equal(parsed.success,true);assert.equal(parsed.data.latitude,empty?undefined:17.06);
});
for(const [body,expected] of [[{},false],[{title:undefined},false],[{title:'Nuevo título'},true],[{latitude:null,longitude:null},true]])check('REV-UPDATE',`Actualización ${JSON.stringify(body)}`,()=>{
  assert.equal(updateReportSchema.safeParse(body).success,expected);
});
const report={at:new Date().toISOString(),purpose:'Contrastar cinco avisos de SonarJS con guards y contratos reales; no es un conteo de vulnerabilidades ni sustituye la suite funcional.',node:process.version,passed:results.filter(r=>r.passed).length,total:results.length,results};
fs.mkdirSync(path.join(root,'metrics-static/reports/debt'),{recursive:true});
fs.writeFileSync(path.join(root,'metrics-static/reports/debt/manual-review-checks.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({passed:report.passed,total:report.total,failures:results.filter(r=>!r.passed)}));
if(report.passed!==report.total)process.exitCode=1;
