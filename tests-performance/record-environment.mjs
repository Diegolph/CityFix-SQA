import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.dirname(dir);
const variant=process.argv[2]||'optimized';
if(!['baseline','optimized'].includes(variant))throw Error('Invalid variant');
const docker='C:/Program Files/Docker/Docker/resources/bin/docker.exe';
function exec(file,args){const r=spawnSync(file,args,{cwd:root,encoding:'utf8'});if(r.status!==0)throw Error(r.stderr);return r.stdout.trim();}
const info=JSON.parse(exec(docker,['info','--format','{{json .}}']));
const images=[`cityfix-sqa-perf:${variant}`,'postgres:16-alpine','influxdb:1.8','telegraf:1.32-alpine','grafana/grafana:11.3.0','grafana/grafana-image-renderer:3.11.6','grafana/k6:0.54.0'];
const im=images.map(image=>{const [x]=JSON.parse(exec(docker,['image','inspect',image]));return {image,id:x.Id,repoDigests:x.RepoDigests,created:x.Created,architecture:x.Architecture};});
const containers=['cityfix-sqa-perf-app-1','cityfix-sqa-perf-db-1','cityfix-sqa-perf-telegraf-1'].map(n=>{
 const [x]=JSON.parse(exec(docker,['inspect',n]));return {name:n,image:x.Image,memoryBytes:x.HostConfig.Memory,nanoCPUs:x.HostConfig.NanoCpus};
});
if(containers[0].image!==im[0].id)throw Error('Requested variant does not match the running API image; evidence not overwritten');
const report={recordedAt:new Date().toISOString(),commit:exec('git',['rev-parse','HEAD']),branch:exec('git',['branch','--show-current']),trackedDiff:exec('git',['diff','--stat','HEAD']),host:{engine:info.ServerVersion,os:info.OperatingSystem,architecture:info.Architecture,ncpu:info.NCPU,memoryBytes:info.MemTotal},images:im,containers,
 appVersions:exec(docker,['exec','cityfix-sqa-perf-app-1','node','-e',`console.log(JSON.stringify({node:process.version,prisma:require('/app/node_modules/@prisma/client/package.json').version,express:require('/app/node_modules/express/package.json').version}))`]),
 lockSHA256: (await import('node:crypto')).createHash('sha256').update(fs.readFileSync(path.join(root,'package-lock.json'))).digest('hex')};
fs.writeFileSync(path.join(dir,variant==='baseline'?'reports/environment.json':'reports/environment-optimized.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
