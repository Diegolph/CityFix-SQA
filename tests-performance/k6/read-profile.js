import http from 'k6/http';
import { check, sleep, fail } from 'k6';
import { Rate, Counter, Gauge } from 'k6/metrics';

const contractErrors = new Rate('contract_errors');
const successful = new Counter('successful_requests');
const epoch = new Gauge('test_epoch');
const mode = __ENV.MODE || 'nominal';
const run = __ENV.RUN_ID || 'manual';
const base = 'http://app:3000/api';
const stages = mode === 'preflight' ? [{duration:'12s',target:1}] : mode === 'nominal' ? [
  {duration:'30s',target:20},{duration:'3m',target:20},{duration:'30s',target:0},
] : [
  {duration:'1m',target:20},{duration:'1m',target:50},{duration:'1m',target:100},
  {duration:'1m',target:200},{duration:'1m',target:400},{duration:'30s',target:0},
];
export const options = {
  scenarios: {read_mix: mode==='preflight' ? {executor:'constant-vus',vus:1,duration:'12s',gracefulStop:'10s'} :
    {executor:'ramping-vus',startVUs:0,stages,gracefulRampDown:'10s',gracefulStop:'10s'}},
  thresholds: {
    'http_req_duration{phase:workload}': ['p(95)<500'],
    'http_req_failed{phase:workload}': ['rate<0.01'],
    contract_errors: ['rate<0.01'],
    successful_requests: ['count>0'],
  },
  tags: {run_id:run, mode},
  systemTags: ['status','method','name','scenario','expected_response'],
  summaryTrendStats: ['avg','min','med','max','p(90)','p(95)','p(99)'],
};
export function setup() {
  const r=http.post(`${base}/auth/login`,JSON.stringify({email:'admin@cityfix.local',password:'Admin1234!'}),
    {headers:{'Content-Type':'application/json'},tags:{name:'login',phase:'setup'},timeout:'10s'});
  if(r.status!==200 || !r.json('accessToken')) fail(`Login failed: HTTP ${r.status}`);
  epoch.add(Date.now());
  return {token:r.json('accessToken'), refresh:r.json('refreshToken')};
}
function execute(kind,token) {
  const i=1+Math.floor(Math.random()*50000);
  const id=`10000000-0000-4000-8000-${String(i).padStart(12,'0')}`;
  const paths={search:'/reports?q=bache&limit=20',list:'/reports?limit=20',map:'/reports/map',
    detail:`/reports/${id}`,stats:'/stats/reports-by-status',health:'/health'};
  const r=http.get(base+paths[kind],{headers:{Authorization:`Bearer ${token}`},
    tags:{name:kind,phase:'workload'},timeout:'5s'});
  let body; try {body=r.json();} catch {body=null;}
  const valid=r.status===200 && body!==null &&
    (kind==='list'||kind==='search' ? Array.isArray(body.data) && body.meta.total>0 : kind==='map' ? Array.isArray(body) && body.length===1000 :
      kind==='detail' ? body.id===id : kind==='health' ? body.status==='ok' : body.total===50000);
  check(r,{'HTTP 200 and expected body':()=>valid},{endpoint:kind});
  contractErrors.add(!valid,{endpoint:kind});
  if(valid) successful.add(1,{endpoint:kind});
}
export default function(data) {
  if(mode==='preflight') {
    for(const kind of ['search','list','map','detail','stats','health']) execute(kind,data.token);
  } else {
    const r=Math.random();
    execute(r<.35?'search':r<.60?'list':r<.75?'map':r<.85?'detail':r<.95?'stats':'health',data.token);
  }
  sleep(mode==='stress'?.5:1);
}
export function teardown(data) {
  http.post(`${base}/auth/logout`,JSON.stringify({refreshToken:data.refresh}),
    {headers:{'Content-Type':'application/json'},tags:{name:'logout',phase:'teardown'},timeout:'10s'});
}
export function handleSummary(data) {
  // k6 includes setup_data (tokens). Keep only evidence safe to publish.
  const {setup_data, ...safe}=data;
  return {[`/results/${run}-summary.json`]:JSON.stringify(safe,null,2),stdout:JSON.stringify({run,metrics:data.metrics},null,2)+'\n'};
}
