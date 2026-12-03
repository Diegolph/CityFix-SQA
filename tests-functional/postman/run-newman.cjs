const fs=require('node:fs');
const path=require('node:path');
const newman=require('newman');
const base=process.env.SQA_BASE_URL||'http://127.0.0.1:3100/api';
if(!['localhost','127.0.0.1','[::1]'].includes(new URL(base).hostname))throw new Error('Runner autorizado solo contra host local');
const here=__dirname,root=path.resolve(here,'..');
const reports=process.env.SQA_REPORT_DIR||path.join(root,'reports');
const environment=JSON.parse(fs.readFileSync(path.join(here,'cityfix-local.postman_environment.json')));
for(const [key,value] of Object.entries({baseUrl:base,expiredToken:process.env.SQA_EXPIRED_TOKEN||'expired.invalid.token'})){
  const item=environment.values.find(x=>x.key===key);item.value=value;
}
const scrubString=s=>String(s).replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g,'[JWT REDACTADO]').replace(/[A-Za-z0-9_-]{64,}/g,'[VALOR LARGO REDACTADO]');
function scrub(value){if(Array.isArray(value))return value.map(scrub);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,/token|password|authorization/i.test(k)?'[REDACTADO]':scrub(v)]));return typeof value==='string'?scrubString(value):value;}
const escape=s=>scrubString(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
newman.run({collection:JSON.parse(fs.readFileSync(path.join(here,'cityfix-api.postman_collection.json'))),environment,workingDir:root,reporters:[],timeoutRequest:10000,timeoutScript:5000},(error,summary)=>{
  fs.mkdirSync(reports,{recursive:true});
  if(error){console.error(scrubString(error.message));process.exitCode=2;return;}
  const executions=summary.run.executions.map(e=>{
    let responseBody;try{responseBody=scrub(JSON.parse(e.response.stream.toString()));}catch{responseBody=e.response?{bytes:e.response.stream?.length??0}:null;}
    return {name:e.item.name,method:e.request.method,url:e.request.url.toString(),status:e.response?.code??null,responseTimeMs:e.response?.responseTime??null,responseBody,assertions:(e.assertions||[]).map(a=>({name:a.assertion,passed:!a.error,...(a.error?{error:scrubString(a.error.message)}:{})})),...(e.requestError?{requestError:scrubString(e.requestError.message)}:{})};
  });
  const failureList=executions.flatMap(e=>e.assertions.filter(a=>!a.passed).map(a=>({request:e.name,assertion:a.name,error:a.error})));
  const assertions=executions.flatMap(e=>e.assertions);
  const report={at:new Date().toISOString(),base,newman:require('newman/package.json').version,stats:summary.run.stats,assertionCount:assertions.length,assertionsPassed:assertions.filter(a=>a.passed).length,assertionsFailed:failureList.length,requestErrors:executions.filter(e=>e.requestError).length,failures:failureList,executions};
  fs.writeFileSync(path.join(reports,'newman-report.json'),JSON.stringify(report,null,2)+'\n');
  let xml=`<?xml version="1.0" encoding="UTF-8"?>\n<testsuites tests="${assertions.length}" failures="${failureList.length}"><testsuite name="CityFix Postman contracts" tests="${assertions.length}" failures="${failureList.length}">`;
  for(const e of executions)for(const a of e.assertions)xml+=`<testcase classname="${escape(e.name)}" name="${escape(a.name)}">${a.passed?'':`<failure message="${escape(a.error)}"/>`}</testcase>`;
  fs.writeFileSync(path.join(reports,'junit-api.xml'),xml+'</testsuite></testsuites>\n');
  console.log(`POSTMAN: ${executions.length} requests; ${report.assertionsPassed}/${report.assertionCount} aserciones aprobadas; ${failureList.length} fallidas; ${report.requestErrors} errores de transporte.`);
  for(const f of failureList)console.log(`FAIL ${f.request}: ${f.assertion}: ${f.error}`);
  // Incluir errores de scripts/prerequest además de fallos de aserción y transporte.
  if(summary.run.failures.length||failureList.length||report.requestErrors)process.exitCode=1;
});
