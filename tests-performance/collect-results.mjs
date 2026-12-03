import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));
const reports=path.join(dir,'reports');
async function query(db,q) {
  const u=new URL('http://127.0.0.1:8086/query');u.searchParams.set('db',db);u.searchParams.set('q',q);
  const r=await fetch(u);if(!r.ok)throw Error(`Influx HTTP ${r.status}`);
  const j=await r.json();if(j.error||j.results?.some(x=>x.error))throw Error(JSON.stringify(j));return j;
}
function rows(j) {return j.results.flatMap(r=>(r.series||[]).flatMap(s=>s.values.map(v=>({...s.tags,...Object.fromEntries(s.columns.map((c,i)=>[c,v[i]]))}))));}
const runfiles=fs.readdirSync(reports).filter(f=>f.endsWith('-run.json'));
const aggregates=[];
for(const f of runfiles) {
  const run=JSON.parse(fs.readFileSync(path.join(reports,f)));
  const id=run.id;
  const startResult=await query('k6',`SELECT last("value") FROM "test_epoch" WHERE "run_id"='${id}'`);
  const epoch=rows(startResult)[0]?.last;
  if(!epoch)continue;
  const base=`"run_id"='${id}' AND "phase"='workload'`;
  const latency=await query('k6',`SELECT count("value") AS n,mean("value") AS mean,percentile("value",50) AS p50,percentile("value",95) AS p95,percentile("value",99) AS p99,max("value") AS max FROM "http_req_duration" WHERE ${base} GROUP BY "name"`);
  const overall=await query('k6',`SELECT count("value") AS n,mean("value") AS mean,percentile("value",95) AS p95,percentile("value",99) AS p99 FROM "http_req_duration" WHERE ${base}`);
  const statuses=await query('k6',`SELECT count("value") AS n FROM "http_req_duration" WHERE ${base} GROUP BY "status"`);
  const windows=run.mode==='stress' ? [0,1,2,3,4].map(i=>({label:`rampa ${i+1}`,from:i*60,to:(i+1)*60,target:[20,50,100,200,400][i]})) : run.mode==='nominal' ? [{label:'estable 20 VU',from:30,to:210,target:20}] : [];
  const stages=[];
  for(const w of windows) {
    const where=`${base} AND time >= '${new Date(epoch+w.from*1000).toISOString()}' AND time < '${new Date(epoch+w.to*1000).toISOString()}'`;
    const l=rows(await query('k6',`SELECT count("value") AS n,mean("value") AS mean,percentile("value",95) AS p95,percentile("value",99) AS p99 FROM "http_req_duration" WHERE ${where}`))[0]||{};
    const e=rows(await query('k6',`SELECT mean("value") AS error_rate FROM "http_req_failed" WHERE ${where}`))[0]||{};
    const successes=rows(await query('k6',`SELECT sum("value") AS successful FROM "successful_requests" WHERE "run_id"='${id}' AND time >= '${new Date(epoch+w.from*1000).toISOString()}' AND time < '${new Date(epoch+w.to*1000).toISOString()}'`))[0]?.successful||0;
    stages.push({...w,...l,...e,successful:successes,successfulPerSecond:successes/(w.to-w.from),requestsPerSecond:(l.n||0)/(w.to-w.from),violatesSLO:(l.p95>=500||e.error_rate>=.01)});
  }
  const from=new Date(epoch).toISOString(),to=run.end;
  const resources=await query('telegraf',`SELECT mean("usage_percent") AS mean_cpu,max("usage_percent") AS max_cpu FROM "docker_container_cpu" WHERE time >= '${from}' AND time <= '${to}' GROUP BY "container_name"`);
  const memory=await query('telegraf',`SELECT max("usage") AS max_bytes FROM "docker_container_mem" WHERE time >= '${from}' AND time <= '${to}' GROUP BY "container_name"`);
  const connections=await query('telegraf',`SELECT max("numbackends") AS max_connections FROM "postgresql" WHERE time >= '${from}' AND time <= '${to}'`);
  const series=await query('k6',`SELECT percentile("value",95) AS p95,count("value") AS n FROM "http_req_duration" WHERE ${base} GROUP BY time(10s) fill(null)`);
  const vus=await query('k6',`SELECT min("value") AS min_vus,max("value") AS max_vus FROM "vus" WHERE "run_id"='${id}' GROUP BY time(10s) fill(null)`);
  const failures=await query('k6',`SELECT mean("value") AS error_rate FROM "http_req_failed" WHERE ${base} GROUP BY time(10s) fill(null)`);
  const timeWindows=rows(series).filter(x=>x.n>=10).map(x=>({...x,...rows(vus).find(v=>v.time===x.time),...rows(failures).find(v=>v.time===x.time)}));
  const firstDegradationWindow=timeWindows.find(x=>x.p95>=500||x.error_rate>=.01);
  const full={run,epoch,latency,overall,statuses,resources,memory,connections,stages,series,vus,failures,firstDegradationWindow};
  fs.writeFileSync(path.join(reports,`${id}-evidence.json`),JSON.stringify(full,null,2));
  const result={run,epoch,operations:rows(latency),overall:rows(overall)[0],statuses:rows(statuses),stages,firstDegradationWindow,resources:rows(resources),memory:rows(memory),connections:rows(connections)};
  aggregates.push(result);
  if(run.mode!=='preflight' && !fs.existsSync(path.join(reports,`${id}-grafana.png`))) {
    const env=Object.fromEntries(fs.readFileSync(path.join(dir,'.runtime/perf.env'),'utf8').trim().split('\n').map(x=>x.split('=')));
    const url=new URL('http://127.0.0.1:3001/render/d/cityfix-sqa/cityfix');
    for(const [k,v] of Object.entries({orgId:'1',from:String(epoch),to:String(Date.parse(to)),width:'1600',height:'1700',tz:'UTC','var-run':id}))url.searchParams.set(k,v);
    const r=await fetch(url,{headers:{Authorization:'Basic '+Buffer.from(`sqa:${env.GRAFANA_PASSWORD}`).toString('base64')},signal:AbortSignal.timeout(60000)});
    if(!r.ok)throw Error(`Grafana render ${r.status}: ${(await r.text()).slice(0,250)}`);
    const bytes=Buffer.from(await r.arrayBuffer());if(bytes.subarray(1,4).toString()!=='PNG')throw Error('Render is not PNG');
    fs.writeFileSync(path.join(reports,`${id}-grafana.png`),bytes);
  }
}
fs.writeFileSync(path.join(reports,'performance-summary.json'),JSON.stringify(aggregates,null,2));
console.log(JSON.stringify(aggregates,null,2));
