import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));
const docker='C:/Program Files/Docker/Docker/resources/bin/docker.exe';
process.env.PATH=path.dirname(docker)+path.delimiter+process.env.PATH;
for(const d of ['.runtime','reports','grafana/provisioning/datasources','grafana/provisioning/dashboards','grafana/dashboards']) fs.mkdirSync(path.join(dir,d),{recursive:true});
const envfile=path.join(dir,'.runtime/perf.env');
if(!fs.existsSync(envfile)) fs.writeFileSync(envfile,`DB_PASSWORD=${crypto.randomBytes(24).toString('hex')}\nJWT_SECRET=${crypto.randomBytes(32).toString('hex')}\nGRAFANA_PASSWORD=${crypto.randomBytes(18).toString('hex')}\n`);
export function dc(args,input,allowFailure=false) {
  const r=spawnSync(docker,['compose','--env-file',envfile,'-f',path.join(dir,'compose.yml'),...args],{cwd:dir,input,encoding:'utf8',maxBuffer:30*1024*1024,stdio:input===undefined?'inherit':undefined});
  if(input!==undefined) {if(r.stdout)process.stdout.write(r.stdout);if(r.stderr)process.stderr.write(r.stderr);}
  if(r.error)throw r.error;
  if(r.status!==0&&!allowFailure)throw Error(`Docker exit ${r.status}`);
  return r.status;
}
function provisioning() {
  fs.writeFileSync(path.join(dir,'grafana/provisioning/datasources/influx.yml'),`apiVersion: 1\ndatasources:\n  - name: k6\n    uid: k6\n    type: influxdb\n    access: proxy\n    url: http://influxdb:8086\n    database: k6\n    isDefault: true\n    jsonData:\n      httpMode: GET\n  - name: resources\n    uid: resources\n    type: influxdb\n    access: proxy\n    url: http://influxdb:8086\n    database: telegraf\n    jsonData:\n      httpMode: GET\n`);
  fs.writeFileSync(path.join(dir,'grafana/provisioning/dashboards/default.yml'),`apiVersion: 1\nproviders:\n  - name: CityFix SQA\n    folder: CityFix SQA\n    type: file\n    options:\n      path: /var/lib/grafana/dashboards\n`);
  const specs=[
    ['Usuarios virtuales','k6',`SELECT max("value") FROM "vus" WHERE $timeFilter AND "run_id" =~ /^$run$/ GROUP BY time(5s) fill(null)`,'short'],
    ['Solicitudes HTTP / segundo','k6',`SELECT count("value") / 5 FROM "http_req_duration" WHERE $timeFilter AND "run_id" =~ /^$run$/ AND "phase"='workload' GROUP BY time(5s) fill(0)`,'reqps'],
    ['Latencia p95 por operación (ms)','k6',`SELECT percentile("value",95) FROM "http_req_duration" WHERE $timeFilter AND "run_id" =~ /^$run$/ AND "phase"='workload' GROUP BY time(5s),"name" fill(null)`,'ms'],
    ['Errores HTTP (%)','k6',`SELECT mean("value") * 100 FROM "http_req_failed" WHERE $timeFilter AND "run_id" =~ /^$run$/ AND "phase"='workload' GROUP BY time(5s) fill(null)`,'percent'],
    ['CPU contenedores (% de un núcleo)','resources',`SELECT mean("usage_percent") FROM "docker_container_cpu" WHERE $timeFilter GROUP BY time(5s),"container_name" fill(null)`,'percent'],
    ['Memoria contenedores','resources',`SELECT mean("usage") FROM "docker_container_mem" WHERE $timeFilter GROUP BY time(5s),"container_name" fill(null)`,'bytes'],
    ['Conexiones PostgreSQL','resources',`SELECT mean("numbackends") FROM "postgresql" WHERE $timeFilter GROUP BY time(5s) fill(null)`,'short'],
    ['Errores de contrato (%)','k6',`SELECT mean("value") * 100 FROM "contract_errors" WHERE $timeFilter AND "run_id" =~ /^$run$/ GROUP BY time(5s) fill(null)`,'percent'],
  ];
  const panels=specs.map(([title,ds,query,unit],i)=>({id:i+1,title,type:'timeseries',datasource:{type:'influxdb',uid:ds},gridPos:{x:(i%2)*12,y:Math.floor(i/2)*8,w:12,h:8},targets:[{refId:'A',rawQuery:true,resultFormat:'time_series',query}],fieldConfig:{defaults:{unit,custom:{drawStyle:'line',lineWidth:2,fillOpacity:8}},overrides:[]},options:{legend:{displayMode:'list',placement:'bottom'},tooltip:{mode:'multi'}}}));
  fs.writeFileSync(path.join(dir,'grafana/dashboards/cityfix.json'),JSON.stringify({uid:'cityfix-sqa',title:'CityFix · línea base SQA',schemaVersion:39,version:1,timezone:'utc',refresh:'5s',time:{from:'now-15m',to:'now'},templating:{list:[{name:'run',type:'query',datasource:{type:'influxdb',uid:'k6'},query:'SHOW TAG VALUES FROM "http_req_duration" WITH KEY = "run_id"',refresh:1,multi:false,includeAll:true,allValue:'.*',current:{text:'All',value:'$__all'}}]},panels},null,2));
}
const action=process.argv[2];
if(action==='up') {provisioning();dc(['up','-d','--build']);}
else if(action==='seed') {dc(['exec','-T','app','/app/node_modules/.bin/tsx','prisma/seed.ts']);dc(['exec','-T','db','psql','-U','cityfix_perf','-d','cityfix_sqa_perf','-v','ON_ERROR_STOP=1'],fs.readFileSync(path.join(dir,'seed.sql'),'utf8'));}
else if(action==='run') {
  const mode=process.argv[3]||'preflight';if(!['preflight','nominal','stress'].includes(mode))throw Error('Unknown mode');
  const imageResult=spawnSync(docker,['inspect','--format','{{.Config.Image}}|{{.Image}}','cityfix-sqa-perf-app-1'],{encoding:'utf8'});
  if(imageResult.status!==0)throw Error('No running performance API');
  const [appImage,appImageId]=imageResult.stdout.trim().split('|');
  const variant=appImage.endsWith(':optimized')?'optimized':'baseline';
  const id=`${variant}-${mode}-${new Date().toISOString().replace(/[:.]/g,'-')}`;
  const start=new Date().toISOString();
  const profileSHA256=crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,'k6/read-profile.js'))).digest('hex');
  const exit=dc(['run','--rm','-T','-e',`MODE=${mode}`,'-e',`RUN_ID=${id}`,'k6','run','/scripts/read-profile.js'],undefined,true);
  const summaryFile=path.join(dir,'reports',`${id}-summary.json`);
  if(fs.existsSync(summaryFile)) {const s=JSON.parse(fs.readFileSync(summaryFile));delete s.setup_data;fs.writeFileSync(summaryFile,JSON.stringify(s,null,2));}
  const entry={id,mode,variant,appImage,appImageId,start,end:new Date().toISOString(),exit,profileSHA256};
  fs.writeFileSync(path.join(dir,'reports',`${id}-run.json`),JSON.stringify(entry,null,2));
  process.exitCode=exit;
} else if(action==='status') dc(['ps']);
else if(action==='diagnose') dc(['exec','-T','db','psql','-U','cityfix_perf','-d','cityfix_sqa_perf','-v','ON_ERROR_STOP=1','-P','pager=off'],fs.readFileSync(path.join(dir,'diagnose.sql'),'utf8'));
else if(action==='diagnose-optimized') dc(['exec','-T','db','psql','-U','cityfix_perf','-d','cityfix_sqa_perf','-v','ON_ERROR_STOP=1','-P','pager=off'],fs.readFileSync(path.join(dir,'diagnose-optimized.sql'),'utf8'));
else if(action==='stop') dc(['stop']);
else if(action==='logs') dc(['logs','--tail','35',...process.argv.slice(3)]);
else throw Error('Use: node tests-performance/lab.mjs up|seed|run [preflight|nominal|stress]|status|logs|stop');
