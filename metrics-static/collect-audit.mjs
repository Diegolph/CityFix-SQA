import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'metrics-static/reports/security');fs.mkdirSync(out,{recursive:true});
const npm=path.join(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js');
const scopes=[
  {id:'monorepo-all',cwd:root,args:['audit','--json'],scope:'Monorepo instalado backend/shared/web, dependencias de ejecución y desarrollo; excluye mobile y herramientas aisladas SQA'},
  {id:'monorepo-prod',cwd:root,args:['audit','--json','--omit=dev'],scope:'Monorepo backend/shared/web, omite dependencias de desarrollo'},
  {id:'backend-prod',cwd:root,args:['audit','--json','--omit=dev','--workspace','@cityfix/backend','--workspace','@cityfix/shared'],scope:'Filtro npm workspace backend/shared, omite desarrollo; contrastar con árbol real'},
  {id:'functional-tools',cwd:path.join(root,'tests-functional'),args:['audit','--json'],scope:'Herramientas aisladas: Newman y dependencias; no forman parte del producto desplegado'},
  {id:'static-tools',cwd:path.join(root,'metrics-static'),args:['audit','--json'],scope:'Herramientas aisladas: SonarJS/jscpd y dependencias; no forman parte del producto desplegado'},
];
const results=[];
for(const s of scopes){
  const result=spawnSync(process.execPath,[npm,...s.args],{cwd:s.cwd,encoding:'utf8',maxBuffer:30*1024*1024,windowsHide:true,timeout:120000});
  let report;try{report=JSON.parse(result.stdout);}catch{throw new Error(`Auditoría ${s.id} sin JSON: ${result.error?.message??result.stderr}`);}
  fs.writeFileSync(path.join(out,`${s.id}.json`),JSON.stringify(report,null,2)+'\n');
  const meta={id:s.id,at:new Date().toISOString(),scope:s.scope,command:['npm',...s.args].join(' '),exitCode:result.status,metadata:report.metadata,error:report.error??null};
  results.push(meta);console.log(JSON.stringify(meta));
}
const tree=spawnSync(process.execPath,[npm,'ls','--all','--omit=dev','--json','--workspace','@cityfix/backend','--workspace','@cityfix/shared'],{cwd:root,encoding:'utf8',maxBuffer:30*1024*1024,windowsHide:true,timeout:120000});
try{fs.writeFileSync(path.join(out,'backend-production-tree.json'),JSON.stringify(JSON.parse(tree.stdout),null,2)+'\n');}catch{throw new Error(`Árbol sin JSON: ${tree.error?.message??tree.stderr}`);}
fs.writeFileSync(path.join(out,'audit-manifest.json'),JSON.stringify({node:process.version,scopes:results,treeExitCode:tree.status,warning:'No sumar conteos entre alcances solapados. Son avisos del registro, no explotación confirmada.'},null,2)+'\n');
if(results.some(r=>r.error||![0,1].includes(r.exitCode)))process.exitCode=2;
