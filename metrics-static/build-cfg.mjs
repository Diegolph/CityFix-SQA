// CFG revisados manualmente. El recorrido usa un modelo de decisiones, no ejecuta el SUT.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'metrics-static/reports/cfg');
fs.mkdirSync(out, { recursive: true });
const inventory = JSON.parse(fs.readFileSync(path.join(root, 'metrics-static/reports/complexity.json')));
function graph(id, name, file, expected) {
  const nodes = [];
  return { id, name, file, expected, nodes,
    action(id, label, line, next, run = () => {}) { nodes.push({ id, label, line, next, run }); },
    decision(id, label, line, yes, no, test) { nodes.push({ id, label, line, yes, no, test }); },
  };
}
const e = graph('error-handler', 'errorHandler', 'backend/src/middlewares/error.ts', 11);
e.action('S', 'Entrada', 15, 'D1');
e.decision('D1', 'req.file presente', 17, 'CLEAN', 'D2', c => c.file);
e.action('CLEAN', 'Solicitar eliminación sin await', 17, 'D2');
e.decision('D2', 'err instanceof AppError', 18, 'APP', 'D3', c => c.kind === 'app');
e.action('APP', 'Responder statusCode y cuerpo AppError', 19, 'X', c => { c.result = '418 APP_TEST'; });
e.decision('D3', 'Error conocido de Prisma', 22, 'MAP', 'D5', c => c.kind === 'prisma');
e.action('MAP', 'Consultar PRISMA_ERROR_MAP', 23, 'D4');
e.decision('D4', 'Código Prisma mapeado', 24, 'PRISMA', 'D5', c => ['P2002', 'P2003', 'P2025'].includes(c.code));
e.action('PRISMA', 'Responder código HTTP mapeado', 24, 'X', c => { c.result = c.code === 'P2025' ? '404 NOT_FOUND' : '409 CONFLICT'; });
e.decision('D5', 'err no es null ni undefined (?.name)', 26, 'NAME', 'NO_NAME', c => c.kind !== 'nullish');
e.action('NAME', 'Leer err.name', 26, 'D6');
e.action('NO_NAME', 'Valor name = undefined', 26, 'D6');
e.decision('D6', 'name es MulterError', 26, 'D7', 'D8', c => c.kind === 'multer');
e.decision('D7', 'code es LIMIT_FILE_SIZE', 27, 'SIZE', 'OTHER_UPLOAD', c => c.code === 'LIMIT_FILE_SIZE');
e.action('SIZE', 'Seleccionar mensaje de límite 5 MB', 27, 'UPLOAD');
e.action('OTHER_UPLOAD', 'Usar mensaje del error', 27, 'UPLOAD');
e.action('UPLOAD', 'Responder 400 UPLOAD_ERROR', 28, 'X', c => { c.result = '400 UPLOAD_ERROR'; });
e.decision('D8', 'err no es null ni undefined (?.type)', 30, 'TYPE', 'NO_TYPE', c => c.kind !== 'nullish');
e.action('TYPE', 'Leer err.type', 30, 'D9');
e.action('NO_TYPE', 'Valor type = undefined', 30, 'D9');
e.decision('D9', 'type es entity.parse.failed', 30, 'PARSE', 'D10', c => c.kind === 'parse');
e.action('PARSE', 'Responder 400 BAD_REQUEST', 31, 'X', c => { c.result = '400 BAD_REQUEST'; });
e.decision('D10', 'NODE_ENV distinto de test', 33, 'LOG', 'INTERNAL', c => c.environment !== 'test');
e.action('LOG', 'console.error', 33, 'INTERNAL');
e.action('INTERNAL', 'Responder 500 sin detalles internos', 34, 'X', c => { c.result = '500 INTERNAL'; });
e.action('X', 'Salida', 35, null);

const s = graph('change-status', 'reportService.changeStatus', 'backend/src/services/report.service.ts', 9);
s.action('S', 'Entrada y await getOrThrow(id)', 88, 'D1');
s.decision('D1', 'Actor es OPERATOR (&& izquierdo)', 90, 'D2', 'D4', c => c.role === 'OPERATOR');
s.decision('D2', 'assignee presente (?.id)', 90, 'ID', 'NO_ID', c => c.assignee !== null);
s.action('ID', 'Leer assignee.id', 90, 'D3');
s.action('NO_ID', 'Valor assignee.id = undefined', 90, 'D3');
s.decision('D3', 'assignee.id distinto de actor.id', 90, 'FORBIDDEN', 'D4', c => c.assignee !== c.actor);
s.action('FORBIDDEN', 'Lanzar AppError 403', 91, 'X', c => { c.result = 'throw 403'; });
s.decision('D4', 'Estado actual igual al solicitado', 93, 'SAME', 'D5', c => c.current === c.target);
s.action('SAME', 'Lanzar 400: mismo estado', 93, 'X', c => { c.result = 'throw 400 same'; });
s.decision('D5', 'Destino ASSIGNED (&& izquierdo)', 94, 'D6', 'D7', c => c.target === 'ASSIGNED');
s.decision('D6', 'Sin responsable (!assignee)', 94, 'NEED', 'D7', c => c.assignee === null);
s.action('NEED', 'Lanzar 400: falta responsable', 95, 'X', c => { c.result = 'throw 400 need assignee'; });
s.decision('D7', 'Destino OPEN (&& izquierdo)', 97, 'D8', 'SAVE', c => c.target === 'OPEN');
s.decision('D8', 'Responsable presente', 97, 'REMOVE', 'SAVE', c => c.assignee !== null);
s.action('REMOVE', 'Lanzar 400: quitar responsable', 98, 'X', c => { c.result = 'throw 400 remove assignee'; });
s.action('SAVE', 'await repo.changeStatus y toReportDto', 100, 'X', c => { c.result = 'DTO actualizado; HTTP 200 desde controlador'; });
s.action('X', 'Salida normal o excepción explícita', 101, null);

const i = graph('real-image', 'isRealImage', 'backend/src/lib/files.ts', 7);
i.action('S', 'Abrir archivo y leer hasta 12 bytes', 15, 'D1');
i.decision('D1', 'MIME JPEG', 19, 'D2', 'D4', c => c.mime === 'image/jpeg');
i.decision('D2', 'byte 0 igual FF (&& izquierdo)', 19, 'D3', 'FALSE', c => c.bytes[0] === 255);
i.decision('D3', 'byte 1 igual D8 (&& izquierdo)', 19, 'JPEG', 'FALSE', c => c.bytes[1] === 216);
i.action('JPEG', 'Retornar comparación byte 2 con FF', 19, 'CLOSE', c => { c.result = c.bytes[2] === 255; });
i.decision('D4', 'MIME PNG', 20, 'PNG', 'D5', c => c.mime === 'image/png');
i.action('PNG', 'Retornar igualdad de firma PNG (8 bytes)', 20, 'CLOSE', c => { c.result = Buffer.from(c.bytes).subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])); });
i.decision('D5', 'MIME WebP', 21, 'D6', 'FALSE', c => c.mime === 'image/webp');
i.decision('D6', 'bytes 0 a 3 son RIFF (&& izquierdo)', 21, 'WEBP', 'FALSE', c => Buffer.from(c.bytes).toString('ascii', 0, 4) === 'RIFF');
i.action('WEBP', 'Retornar igualdad bytes 8 a 11 con WEBP', 21, 'CLOSE', c => { c.result = Buffer.from(c.bytes).toString('ascii', 8, 12) === 'WEBP'; });
i.action('FALSE', 'Retornar false', 19, 'CLOSE', c => { c.result = false; });
i.action('CLOSE', 'finally: await fh.close()', 24, 'X');
i.action('X', 'Salida con booleano', 26, null);

const errorCases = [];
for (const environment of ['test', 'development']) for (const file of [false, true]) {
  for (const spec of [{kind:'app'}, ...['P2002','P2003','P2025','P9999'].map(code=>({kind:'prisma',code})), {kind:'multer',code:'LIMIT_FILE_SIZE'}, {kind:'multer',code:'LIMIT_UNEXPECTED_FILE'}, {kind:'parse'}, {kind:'generic'}, {kind:'nullish'}]) {
    errorCases.push({ ...spec, environment, file });
  }
}
const statusCases = [];
const statuses = ['OPEN','ASSIGNED','IN_PROGRESS','RESOLVED','REJECTED'];
for (const role of ['ADMIN','OPERATOR']) for (const assignee of [null, 'actor-1','other-2']) for (const current of statuses) for (const target of statuses) {
  // Fixtures coherentes con las reglas de asignación del producto.
  if (current === 'OPEN' && assignee !== null) continue;
  if (current === 'ASSIGNED' && assignee === null) continue;
  statusCases.push({ role, actor:'actor-1', assignee, current, target });
}
const bytes = (...b) => [...b, ...Array(12).fill(0)].slice(0,12);
const imageCases = [
  {mime:'image/jpeg',bytes:bytes(0)}, {mime:'image/jpeg',bytes:bytes(255,0)},
  {mime:'image/jpeg',bytes:bytes(255,216,0)}, {mime:'image/jpeg',bytes:bytes(255,216,255)},
  {mime:'image/png',bytes:bytes(0)}, {mime:'image/png',bytes:bytes(137,80,78,71,13,10,26,10)},
  {mime:'image/webp',bytes:bytes(0)}, {mime:'image/webp',bytes:[...Buffer.from('RIFF0000FAIL')]},
  {mime:'image/webp',bytes:[...Buffer.from('RIFF0000WEBP')]}, {mime:'text/plain',bytes:bytes(0)},
];
function rank(vectors) {
  const pivots = new Map();
  for (let v of vectors) {
    while (v) {
      const p = v.toString(2).length - 1;
      if (!pivots.has(p)) { pivots.set(p, v); break; }
      v ^= pivots.get(p);
    }
  }
  return pivots.size;
}
const summary = [];
for (const [g, candidates] of [[e,errorCases],[s,statusCases],[i,imageCases]]) {
  const baseline = execFileSync('git', ['show', `${inventory.commit}:${g.file}`], {cwd:root,encoding:'utf8'}).replaceAll('\r\n','\n');
  const current = fs.readFileSync(path.join(root,g.file),'utf8').replaceAll('\r\n','\n');
  if (baseline !== current) throw new Error(`La fuente cambió: revisar CFG manual de ${g.name} antes de regenerar`);
  const byId = new Map(g.nodes.map(n => [n.id,n]));
  const edges = g.nodes.flatMap(n => n.test ? [{from:n.id,to:n.yes,label:'Sí'},{from:n.id,to:n.no,label:'No'}] : n.next ? [{from:n.id,to:n.next,label:''}] : []);
  const edgeKey = x => `${x.from}>${x.to}`;
  if (new Set(edges.map(edgeKey)).size !== edges.length) throw new Error('Aristas ambiguas');
  for (const edge of edges) if (!byId.has(edge.to)) throw new Error('Destino inexistente');
  const vg = edges.length - g.nodes.length + 2;
  const predicates = g.nodes.filter(n=>n.test).length;
  const measured = inventory.rows.find(r=>r.file===g.file && r.name===g.name);
  if (vg !== g.expected || vg !== predicates + 1 || measured?.vg !== vg) throw new Error(`V(G) no coincide: ${g.name}`);
  const traces = candidates.map((input,index) => {
    const context = structuredClone(input), route = [], branches = [];
    let id = 'S';
    while (id) {
      const n = byId.get(id); route.push(id);
      if (n.test) { const result = !!n.test(context); branches.push(`${id}=${result?'Sí':'No'}`); id = result?n.yes:n.no; }
      else { n.run(context); id = n.next; }
      if (route.length>100) throw new Error('Ciclo inesperado');
    }
    const used = route.slice(0,-1).map((from,j)=>`${from}>${route[j+1]}`);
    const vector = used.reduce((v,key)=>v | (1n<<BigInt(edges.findIndex(x=>edgeKey(x)===key))),0n);
    return {id:`${g.id}-${String(index+1).padStart(2,'0')}`,input,route,branches,expected:context.result,vector};
  });
  const basis=[];
  for (const trace of traces) if(rank([...basis.map(t=>t.vector),trace.vector])>basis.length) basis.push(trace);
  const unique = new Set(traces.map(t=>t.route.join('>'))).size;
  const covered = new Set(traces.flatMap(t=>t.route.slice(0,-1).map((from,j)=>`${from}>${t.route[j+1]}`)));
  if (rank(traces.map(t=>t.vector)) !== basis.length) throw new Error('Base incompleta para las entradas enumeradas');
  if (covered.size !== edges.length) throw new Error('El dominio enumerado no recorre todas las aristas del modelo');
  const sourceHash=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,g.file))).digest('hex');
  const cleanTrace = ({vector,...trace})=>trace;
  const record={name:g.name,file:g.file,sourceHash,N:g.nodes.length,E:edges.length,P:1,vg,predicates,nodes:g.nodes.map(({test,run,...n})=>n),edges,candidateCount:traces.length,distinctRoutes:unique,selectedRank:basis.length,coveredEdges:covered.size,basis:basis.map(cleanTrace),cases:traces.map(cleanTrace)};
  fs.writeFileSync(path.join(out,`${g.id}.json`),JSON.stringify(record,null,2)+'\n');
  let mermaid='flowchart TD\n';
  for(const n of g.nodes) mermaid+=`  ${n.id}${n.test?'{':'['}"${n.id}: ${n.label.replaceAll('"',"'")}${n.line?` (L${n.line})`:''}"${n.test?'}':']'}\n`;
  for(const edge of edges) mermaid+=`  ${edge.from} -->${edge.label?`|${edge.label}|`:''} ${edge.to}\n`;
  fs.writeFileSync(path.join(out,`${g.id}.mmd`),mermaid);
  let md=`# CFG: ${g.name}\n\nFuente: \`${g.file}\`. SHA-256: \`${sourceHash}\`.\n\n## Cálculo formal\n\nN = ${record.N}; E = ${record.E}; P = 1.\n\n**V(G) = E − N + 2P = ${record.E} − ${record.N} + 2 = ${vg}**.\n\n**V(G) = decisiones + 1 = ${predicates} + 1 = ${vg}**; coincide con el inventario ESLint.\n\n## Grafo\n\n\`\`\`mermaid\n${mermaid}\`\`\`\n\n## Caminos de prueba seleccionados\n\nSe recorrieron ${traces.length} entradas en el **modelo**, con ${unique} rutas distintas y ${covered.size}/${edges.length} aristas del CFG. El conjunto seleccionado tiene rango ${basis.length} sobre GF(2), comprobado con vectores de incidencia de aristas. Cada fila agrega una ruta linealmente independiente al conjunto anterior.\n\n**Son casos diseñados: aún no ejecutados contra las funciones reales.** El rango corresponde al dominio de entradas enumerado y al alcance del modelo, no acredita cobertura dinámica.\n\n| Caso | Entradas / precondiciones | Camino de nodos | Resultado esperado |\n|---|---|---|---|\n`;
  for(const t of basis) md+=`| ${t.id} | \`${JSON.stringify(t.input)}\` | ${t.route.join(' → ')} | ${String(t.expected)} |\n`;
  md+='\nLos JSON incluyen decisiones Sí/No y todas las entradas enumeradas, incluidas variantes con igual ruta y distinto resultado booleano. Consultar el plan para fronteras, restricciones y excepciones externas.\n';
  fs.writeFileSync(path.join(out,`${g.id}.md`),md);
  summary.push({name:g.name,N:record.N,E:record.E,vg,rank:basis.length,distinctRoutes:unique,coveredEdges:`${covered.size}/${edges.length}`});
}
fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify(summary,null,2));
