import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {analyzeStructure} from './structure-analysis.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{const p=path.join(dir,e.name);return e.isDirectory()?files(p):p.endsWith('.ts')&&!p.endsWith('.d.ts')?[p]:[];});}
const sources=[...files(path.join(root,'backend/src')),...files(path.join(root,'shared/src'))].sort();
const analysis=analyzeStructure(root,sources);
const commit=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const hashes=Object.fromEntries(sources.map(f=>[path.relative(root,f).replaceAll('\\','/'),crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')]));
const result={at:new Date().toISOString(),commit,node:process.version,sourceHashes:hashes,...analysis};
const out=path.join(root,'metrics-static/reports');fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'coupling-cohesion.json'),JSON.stringify(result,null,2)+'\n');
const display=x=>x===null?'N/A':x;
let md=`# Acoplamiento y cohesión — CityFix\n\nFecha UTC: ${result.at}. Commit: \`${commit}\`. Node ${process.version}; TypeScript ${analysis.typescript}.\n\nSe analizaron ${analysis.scopeFiles} módulos TypeScript: backend/src y shared/src. No se incluyen node_modules, tests, seeds, web ni móvil. [Metodología y límites](../structure-methodology.md).\n\n## Dependencias y cohesión por módulo\n\n| Módulo | Ca runtime | Ce runtime | CBO proxy runtime | CBO proxy con tipos | I | Operaciones | Componentes locales | Componentes con imports |\n|---|---:|---:|---:|---:|---:|---:|---:|---:|\n`;
for(const r of analysis.modules)md+=`| ${r.file} | ${r.Ca} | ${r.Ce} | ${r.CBO_module_proxy} | ${r.CBO_module_all} | ${display(r.instability)} | ${r.operations.length} | ${display(r.LCOM4_module_local)} | ${display(r.LCOM4_module_resources)} |\n`;
md+='\nCa/Ce cuentan solo módulos internos del alcance. El proxy CBO es la unión de dependencias y dependientes, no su suma. Las dependencias externas se listan aparte; las variantes locales/con imports son proxies de cohesión de módulos, no LCOM clásico de clases. Un valor N/A significa que no hay operaciones locales según la política declarada.\n\n## Clases reales\n\n';
for(const c of analysis.classes){md+=`### ${c.name}\n\nFuente: ${c.file}:${c.line}.\n\n- Herencia (separada del CBO): ${c.heritage.join(', ')||'ninguna'}.\n- Atributos de instancia propios: ${c.attributes.join(', ')||'ninguno'}.\n- Constructores: ${c.constructorCount}. Métodos estáticos: ${c.staticMethods.join(', ')||'ninguno'}.\n- Métodos de instancia (sin constructor): ${c.instanceMethods.map(m=>m.name).join(', ')||'ninguno'}.\n- CBO de referencias explícitas salientes a otras clases, sin herencia ni autorreferencia: **${c.CBO_class_explicit_out}**. Referencias: ${c.coupledClasses.join(', ')||'ninguna'}.\n- LCOM1 de instancia: **${display(c.LCOM1)}**; P=${c.P}, Q=${c.Q}. ${c.LCOM1Applicable?'LCOM1=max(P−Q,0).':'No hay al menos dos métodos de instancia comparables; el 0 de pares no se interpreta como cohesión perfecta.'}\n\n`;}
md+=`## Ciclos entre módulos de ejecución\n\n${analysis.runtimeCycles.length?analysis.runtimeCycles.map(g=>'- '+g.join(' ↔ ')).join('\n'):'No se encontraron componentes fuertemente conexos de más de un módulo en el grafo de imports/reexports runtime declarado.'}\n\nLa ausencia de ciclos en este grafo no prueba ausencia de acoplamiento dinámico o de dependencias ocultas.\n\n## Evidencia por módulo\n\n`;
for(const r of analysis.modules){md+=`### ${r.file}\n\n- Depende de: ${r.dependenciesRuntime.join(', ')||'ningún módulo interno en runtime'}.\n- Usado por: ${r.dependentsRuntime.join(', ')||'ningún módulo del alcance en runtime'}.\n- Paquetes/built-ins runtime: ${r.externalRuntime.join(', ')||'ninguno'}. Solo tipos externos: ${r.externalTypes.join(', ')||'ninguno'}.\n- Grupos locales: ${r.localGroups.map(g=>'['+g.join(', ')+']').join('; ')||'N/A'}.\n- Grupos con recursos importados: ${r.resourceGroups.map(g=>'['+g.join(', ')+']').join('; ')||'N/A'}.\n`;
  if(r.localEdges.length)md+='\n| Operación A | Operación B | Referencia entre operaciones | Dato local compartido |\n|---|---|---|---|\n'+r.localEdges.map(e=>`| ${e.a} | ${e.b} | ${e.operationReference?'sí':'no'} | ${e.sharedLocal.join(', ')} |`).join('\n')+'\n';
}
fs.writeFileSync(path.join(out,'coupling-cohesion.md'),md);
const backend=analysis.modules.filter(r=>r.file.startsWith('backend/'));
let graph='flowchart LR\n';
const ids=new Map(analysis.modules.map((r,i)=>[r.file,`M${i}`]));
for(const r of analysis.modules)graph+=`  ${ids.get(r.file)}["${r.file}"]\n`;
for(const r of analysis.modules)for(const dep of r.dependenciesRuntime)graph+=`  ${ids.get(r.file)} --> ${ids.get(dep)}\n`;
fs.writeFileSync(path.join(out,'module-dependencies.mmd'),graph);
const selected=['backend/src/services/report.service.ts','backend/src/services/auth.service.ts','backend/src/repositories/report.repo.ts','backend/src/controllers/report.controller.ts'];
let cohesion='# Grafos de cohesión local\n\nAristas: referencia a otra operación local o dato de módulo local compartido. Los imports no conectan operaciones en esta variante. No es un análisis semántico de responsabilidades.\n';
for(const file of selected){const r=analysis.modules.find(r=>r.file===file),opids=new Map(r.operations.map((o,i)=>[o.name,`O${i}`]));cohesion+=`\n## ${file}\n\nComponentes locales: ${r.LCOM4_module_local}; con recursos importados: ${r.LCOM4_module_resources}.\n\n\`\`\`mermaid\nflowchart LR\n`;for(const o of r.operations)cohesion+=`  ${opids.get(o.name)}["${o.name}"]\n`;for(const e of r.localEdges)cohesion+=`  ${opids.get(e.a)} --- ${opids.get(e.b)}\n`;cohesion+='\`\`\`\n';}
fs.writeFileSync(path.join(out,'cohesion-graphs.md'),cohesion);
console.log(JSON.stringify({modules:analysis.scopeFiles,backend:backend.length,shared:analysis.scopeFiles-backend.length,classes:analysis.classes,runtimeCycles:analysis.runtimeCycles,topCoupling:backend.slice(0,8).map(({file,Ca,Ce,CBO_module_proxy,LCOM4_module_local,LCOM4_module_resources,operations})=>({file,Ca,Ce,CBO_module_proxy,operations:operations.length,LCOM4_module_local,LCOM4_module_resources})),selected:analysis.modules.filter(r=>selected.includes(r.file)).map(r=>({file:r.file,groups:r.localGroups,resourceGroups:r.resourceGroups}))},null,2));
