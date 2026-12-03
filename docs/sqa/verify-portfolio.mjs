import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../..');
const read=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
const text=file=>fs.readFileSync(path.join(root,file),'utf8');
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
const matrix=text('docs/sqa/matriz-iso25010.md'),verdict=text('docs/sqa/dictamen-final.md'),readme=text('README.md');
const checks=[];
function check(name,run) {run();checks.push({name,passed:true});}

const cfg=read('metrics-static/reports/cfg/summary.json');
check('Three formal CFG values and feasible ranks',()=>{
 assert.equal(cfg.length,3);
 for(const [i,[vg,rank]] of [[11,10],[9,9],[7,7]].entries()) {
   assert.equal(cfg[i].E-cfg[i].N+2,vg);assert.equal(cfg[i].vg,vg);assert.equal(cfg[i].rank,rank);
 }
});
const structure=read('metrics-static/reports/coupling-cohesion.json');
check('Structural scope and LCOM applicability',()=>{
 assert.equal(structure.modules.length,47);assert.equal(structure.modules.reduce((n,m)=>n+m.dependenciesRuntime.length,0),100);
 assert.equal(structure.runtimeCycles.length,0);assert.equal(structure.classes.length,1);assert.equal(structure.classes[0].LCOM1Applicable,false);
});
const debt=read('metrics-static/reports/technical-debt-summary.json');
check('Static debt and dependency scopes',()=>{
 assert.equal(debt.lint.existing.errors,0);assert.equal(debt.lint.enhanced.errors+debt.lint.enhanced.warnings,8);
 assert.equal(debt.duplication.find(x=>x.id==='backend-shared').clones,0);
 assert.equal(debt.duplication.find(x=>x.id==='sensitivity').clones,1);
 assert.equal(debt.auditScopes.find(x=>x.id==='backend-prod').total,5);
});
const unit=read('tests-functional/reports/unit-summary.json'),unitAfter=read('tests-performance/reports/optimized-unit-tests.json'),backend=read('tests-performance/reports/optimized-backend-tests.json');
check('Unit and integration evidence kept separate',()=>{
 assert.equal(unit.passed,188);assert.equal(unitAfter.numPassedTests,188);assert.equal(unitAfter.numFailedTests,0);
 assert.equal(backend.numPassedTests,59);assert.equal(backend.numFailedTests,0);
 for(const doc of [readme,verdict])assert(doc.includes('188/188')&&doc.includes('59/59'));
});
const api=read('tests-performance/reports/regression/api-summary.json');
check('API retains AUTH-01 instead of false green status',()=>{
 assert.equal(api.requests,92);assert.equal(api.assertionsPassed,390);assert.equal(api.assertions,393);
 assert.equal(api.failedRequests.length,1);assert(api.failedRequests[0].name.startsWith('API-089'));assert.equal(api.transportErrors,0);
 assert.equal(api.smoke.passed,6);assert.equal(api.routes.visited,28);assert(api.rateLimit.ok);assert.equal(api.negativeSmoke.exitCode,1);
 for(const doc of [matrix,verdict,readme])assert(doc.includes('AUTH-01')&&doc.includes('390/393'));
});
const comparison=read('tests-performance/reports/optimization-comparison.json');
check('Performance figures match preserved k6 comparison',()=>{
 const nominal=comparison.pairs.find(x=>x.mode==='nominal'),stress=comparison.pairs.find(x=>x.mode==='stress');
 assert.equal(nominal.before.overall.n,791);assert.equal(nominal.after.overall.n,4035);
 assert.equal(stress.before.overall.n,7966);assert.equal(stress.after.overall.n,20979);
 assert.equal(nominal.afterMetrics.passes,true);assert.equal(stress.afterMetrics.passes,false);
 for(const doc of [matrix,verdict,readme]) {
  assert(doc.includes(nominal.afterMetrics.p95.toFixed(2)));assert(doc.includes((nominal.beforeMetrics.errorRate*100).toFixed(2)));
  assert(doc.includes((stress.afterMetrics.errorRate*100).toFixed(2)));
 }
 assert(verdict.includes(stress.afterMetrics.p95.toFixed(2).replace(/\B(?=(\d{3})+\.)/g,' ')));
});
const recovery=read('tests-performance/reports/recovery-optimized.json');
check('Recovery samples and last preflight',()=>{
 assert.equal(recovery.samples.length,12);assert(recovery.samples.every(x=>x.status===200&&x.body.status==='ok'));
 const preflight=read('tests-performance/reports/performance-summary.json').filter(x=>x.run.id.startsWith('optimized-preflight')).at(-1);
 assert.equal(preflight.overall.n,66);assert.equal(preflight.run.exit,0);
});
const change=read('tests-performance/reports/optimization-change.json');
check('Product still matches measured optimization source hashes',()=>{
 for(const [file,hash] of Object.entries(change.files))assert([sha(fs.readFileSync(path.join(root,file))),sha(text(file).replaceAll('\r\n','\n')),sha(text(file).replaceAll('\r\n','\n').replaceAll('\n','\r\n'))].includes(hash),file);
});
check('31 ISO subcharacteristics have a declared status',()=>{
 const expected={F:3,E:3,C:2,U:6,R:4,S:5,M:5,P:3};
 const rows=[...matrix.matchAll(/^\| ISO-([FECURSMP])([0-9]{2}) \|.*\| (C|P|NC|NE) \|/gm)];
 assert.equal(rows.length,31);assert.equal(new Set(rows.map(x=>x[1]+x[2])).size,31);
 for(const [group,n] of Object.entries(expected))assert.equal(rows.filter(x=>x[1]===group).length,n,group);
 assert(matrix.includes('ISO/IEC 25010:2011')&&matrix.includes('ISO/IEC 25010:2023'));
});

function mdFiles(folder) {
 return fs.readdirSync(path.join(root,folder),{withFileTypes:true}).flatMap(e=>e.isDirectory()?mdFiles(path.join(folder,e.name)):e.name.endsWith('.md')?[path.join(folder,e.name)]:[]);
}
const documents=[...new Set(['README.md','backend/README.md','metrics-static/README.md','tests-functional/README.md','tests-functional/findings.md','tests-performance/README.md',...mdFiles('docs/sqa'),...mdFiles('metrics-static/reports'),...mdFiles('tests-functional/reports'),...mdFiles('tests-performance/reports')])];
const broken=[],links=[];
for(const file of documents) {
 const body=text(file).replace(/```[\s\S]*?```/g,'');
 for(const m of body.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
  const target=m[1].replace(/^<|>$/g,'').split('#')[0];
  if(!target||/^(https?:|mailto:)/i.test(target))continue;
  const resolved=path.resolve(path.dirname(path.join(root,file)),decodeURIComponent(target));
  links.push({file,target});if(!fs.existsSync(resolved))broken.push({file,target});
 }
}
check('Relative documentation and evidence links exist',()=>assert.deepEqual(broken,[]));
const states=Object.fromEntries(['C','P','NC','NE'].map(s=>[s,[...matrix.matchAll(new RegExp(`^\\| ISO-.*\\| ${s} \\|`,'gm'))].length]));
const manifest={at:new Date().toISOString(),baseCommit:change.baseCommit,model:'ISO/IEC 25010:2011; academic scope, no certification',matrix:{characteristics:8,subcharacteristics:31,states},checks,documentsChecked:documents.length,localLinksChecked:links.length,documentHashes:Object.fromEntries(['README.md','docs/sqa/matriz-iso25010.md','docs/sqa/dictamen-final.md'].map(file=>[file,sha(text(file))])),evidence:{cfg,staticSources:structure.modules.length,unitPassed:188,backendPassed:59,postman:{passed:390,total:393,knownFailedCase:'API-089 / AUTH-01'},performance:comparison.pairs.map(p=>({mode:p.mode,before:p.beforeMetrics,after:p.afterMetrics}))},limitations:'Checks report integrity and links; does not rerun product tests, load, remote URLs, or certify ISO conformity.'};
fs.writeFileSync(path.join(here,'verification.json'),JSON.stringify(manifest,null,2));
console.log(`Portafolio verificado: ${checks.length} controles; 31 subcaracterísticas; ${documents.length} documentos y ${links.length} enlaces locales.`);
