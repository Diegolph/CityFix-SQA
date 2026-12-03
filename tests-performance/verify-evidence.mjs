import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),reports=path.join(dir,'reports');
const a=JSON.parse(fs.readFileSync(path.join(reports,'performance-summary.json'))),checks=[];
for(const r of a.filter(x=>['nominal','stress'].includes(x.run.mode)&&x.overall?.n>0)) {
 const mode=r.run.mode;
 const s=JSON.parse(fs.readFileSync(path.join(reports,`${r.run.id}-summary.json`)));
 assert(!('setup_data' in s),'No session data in published summary');
 assert(r.overall.n>0,'Non-empty workload');
 assert.equal(s.metrics.http_reqs.values.count-2,r.overall.n,'Influx workload count equals k6 total minus login/logout');
 assert.equal(s.metrics.checks.values.passes+s.metrics.checks.values.fails,r.overall.n,'One contract check per operation');
 assert.equal(r.statuses.reduce((sum,x)=>sum+x.n,0),r.overall.n,'Status counts match');
 assert.equal(r.operations.reduce((sum,x)=>sum+x.n,0),r.overall.n,'Operation counts match');
 assert(r.resources.some(x=>x.container_name==='cityfix-sqa-perf-app-1'),'API telemetry exists');
 assert(r.resources.some(x=>x.container_name==='cityfix-sqa-perf-db-1'),'DB telemetry exists');
 assert(r.resources.some(x=>x.container_name.includes('k6-run-')),'Generator telemetry exists');
 assert(r.connections.length,'PostgreSQL telemetry exists');
 const png=fs.readFileSync(path.join(reports,`${r.run.id}-grafana.png`));assert.equal(png.subarray(1,4).toString(),'PNG');assert(png.length>20000,'Non-empty dashboard image');
 checks.push({mode,variant:r.run.variant||'baseline',run:r.run.id,workloadCount:r.overall.n,verified:true});
}
const envPath=path.join(dir,'.runtime/perf.env');
const env=fs.existsSync(envPath)?Object.fromEntries(fs.readFileSync(envPath,'utf8').trim().split('\n').map(x=>x.split('='))):{};
function textReports(folder) {return fs.readdirSync(folder,{withFileTypes:true}).flatMap(e=>e.isDirectory()?textReports(path.join(folder,e.name)): /\.(json|md|log|txt)$/.test(e.name)?[path.relative(reports,path.join(folder,e.name))]:[]);}
for(const f of textReports(reports)) {
 const t=fs.readFileSync(path.join(reports,f),'utf8');
 assert(!/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/.test(t),`No JWT in ${f}`);
 for(const value of Object.values(env))assert(!t.includes(value),`No generated credential in ${f}`);
}
fs.writeFileSync(path.join(reports,checks.some(x=>x.variant==='optimized')?'evidence-verification-comparison.json':'evidence-verification.json'),JSON.stringify({at:new Date().toISOString(),checks,publicReportsContainNoGeneratedCredentials:true},null,2));
console.log('Conteos k6/Influx, telemetría, capturas y ausencia de credenciales: verificados.');
