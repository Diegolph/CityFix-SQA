import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),samples=[];
const variant=process.argv[2];
if(variant&&!['optimized','baseline'].includes(variant))throw Error('Invalid variant');
const deadline=Date.now()+60000;
do {
 const started=new Date().toISOString(),clock=performance.now();
 let status=0,body=null,error;
 try {const r=await fetch('http://127.0.0.1:3200/api/health',{signal:AbortSignal.timeout(5000)});status=r.status;body=await r.json();}
 catch(e){error=e.name;}
 samples.push({started,status,body,error,durationMs:performance.now()-clock});
 await new Promise(r=>setTimeout(r,5000));
} while(Date.now()<deadline);
fs.writeFileSync(path.join(dir,variant==='optimized'?'reports/recovery-optimized.json':'reports/recovery.json'),JSON.stringify({scope:'GET /api/health after stress, includes SELECT 1; not full API recovery',samples},null,2));
console.log(JSON.stringify(samples,null,2));
