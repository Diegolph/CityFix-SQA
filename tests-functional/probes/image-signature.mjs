// Sonda solo local: crea reportes de prueba y elimina únicamente los IDs que crea.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const base = 'http://localhost:3000/api';
const evidence = { date: new Date().toISOString(), base, scope: 'API local con BD demo; se eliminan los reportes creados', cases: [] };
let tokens;
try {
  const health = await fetch(`${base}/health`);
  if (!health.ok) throw new Error(`health: ${health.status}`);
  const login = await fetch(`${base}/auth/login`, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'maria@demo.cityfix.local',password:'Demo1234!'})});
  if (!login.ok) throw new Error(`login demo: ${login.status}`);
  tokens = await login.json();
  const headers = {Authorization:`Bearer ${tokens.accessToken}`};
  const response = await fetch(`${base}/categories`,{headers});
  if(!response.ok) throw new Error(`categories: ${response.status}`);
  const categories = await response.json();
  if (!categories[0]?.id) throw new Error('Falta categoría demo');
  for (const fixture of [
    {id:'IMG-HTTP-JPEG3',mime:'image/jpeg',filename:'truncated.jpg',bytes:[255,216,255]},
    {id:'IMG-HTTP-PNG8',mime:'image/png',filename:'truncated.png',bytes:[137,80,78,71,13,10,26,10]},
    {id:'IMG-HTTP-WEBP12',mime:'image/webp',filename:'truncated.webp',bytes:[...Buffer.from('RIFF0000WEBP')]},
  ]) {
    const item = {id:fixture.id,mime:fixture.mime,bytes:fixture.bytes.length};
    evidence.cases.push(item);
    let createdId;
    try {
      const form = new FormData();
      form.set('title',`SQA ${fixture.id}`); form.set('description','Sonda SQA de archivo truncado: eliminación al finalizar.');
      form.set('categoryId',categories[0].id);
      form.set('image',new Blob([new Uint8Array(fixture.bytes)],{type:fixture.mime}),fixture.filename);
      const created = await fetch(`${base}/reports`,{method:'POST',headers,body:form});
      item.status = created.status;
      const body = await created.json();
      if (created.status === 201 && body.id) {
        createdId = body.id;
        item.created = true;
        if(body.imageUrl) {
          const download = await fetch(`http://localhost:3000${body.imageUrl}`);
          const buffer = await download.arrayBuffer();
          item.download = {status:download.status,bytes:buffer.byteLength};
        }
      } else item.errorCode = body.error?.code;
    } finally {
      if(createdId) {
        const deletion = await fetch(`${base}/reports/${createdId}`,{method:'DELETE',headers});
        item.cleanupStatus = deletion.status;
        if(deletion.status!==204) throw new Error(`No se pudo eliminar reporte SQA ${createdId}`);
      }
    }
  }
} catch (error) { evidence.error = error.message; process.exitCode = 1; }
finally {
  if (tokens?.refreshToken) {
    try { const r=await fetch(`${base}/auth/logout`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({refreshToken:tokens.refreshToken})}); evidence.logoutStatus=r.status; }
    catch { evidence.logoutStatus='no disponible'; }
  }
  fs.mkdirSync(path.join(root,'tests-functional/reports'),{recursive:true});
  fs.writeFileSync(path.join(root,'tests-functional/reports/image-signature-http.json'),JSON.stringify(evidence,null,2)+'\n');
  console.log(JSON.stringify(evidence,null,2));
}
