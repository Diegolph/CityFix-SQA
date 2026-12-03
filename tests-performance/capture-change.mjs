import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.dirname(dir),reports=path.join(dir,'reports');
const docker='C:/Program Files/Docker/Docker/resources/bin/docker.exe';
function run(file,args){const r=spawnSync(file,args,{cwd:root,encoding:'utf8'});if(r.status!==0)throw Error(r.stderr);return r.stdout.trim();}
const files=['backend/src/repositories/report.repo.ts','backend/src/services/report.service.ts','backend/prisma/schema.prisma','backend/prisma/migrations/20261202233000_optimize_report_reads/migration.sql'];
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
const hashes=Object.fromEntries(files.map(f=>[f,sha(fs.readFileSync(path.join(root,f)))]));
const deployed=JSON.parse(run(docker,['exec','cityfix-sqa-perf-app-1','node','-e',`const fs=require('fs'),c=require('crypto');console.log(JSON.stringify(Object.fromEntries(${JSON.stringify(files)}.map(f=>[f,c.createHash('sha256').update(fs.readFileSync('/app/'+f)).digest('hex')]))));`]));
assert.deepEqual(deployed,hashes,'Running image matches the optimized product files');
const before=JSON.parse(fs.readFileSync(path.join(reports,'environment.json'))),after=JSON.parse(fs.readFileSync(path.join(reports,'environment-optimized.json')));
assert.equal(before.lockSHA256,after.lockSHA256,'Dependencies unchanged');
assert.deepEqual(before.host,after.host,'Same Docker CPU/memory');
for(const name of ['cityfix-sqa-perf-app-1','cityfix-sqa-perf-db-1']) {
 const a=before.containers.find(x=>x.name===name),b=after.containers.find(x=>x.name===name);
 assert.equal(a.memoryBytes,b.memoryBytes);assert.equal(a.nanoCPUs,b.nanoCPUs);
}
assert.equal(before.containers.find(x=>x.name.endsWith('db-1')).image,after.containers.find(x=>x.name.endsWith('db-1')).image,'Same PostgreSQL image');
assert.equal(before.appVersions,after.appVersions,'Same Node/Prisma/Express versions');
fs.writeFileSync(path.join(reports,'optimized-source.patch'),run('git',['diff','HEAD','--',...files])+'\n');
fs.writeFileSync(path.join(reports,'optimization-change.json'),JSON.stringify({at:new Date().toISOString(),baseCommit:run('git',['rev-parse','HEAD']),version:'working tree; no new commit created',files:hashes,deployedFilesVerified:true,dependenciesAndResourceLimitsVerified:true,migration:files.at(-1),scope:'Page-first report reads + bounded comment aggregation + no unused map total + GIN trigram and map order indexes',limitations:'Bundle comparison does not isolate the individual contribution of each change; write overhead and short/common search terms are not benchmarked.'},null,2));
console.log('Fuentes de la imagen, dependencias y recursos equivalentes: verificados.');
