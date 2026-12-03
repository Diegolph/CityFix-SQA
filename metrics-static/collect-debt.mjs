import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import sonar from 'eslint-plugin-sonarjs';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'..');
const productRequire=createRequire(path.join(root,'package.json'));
const {ESLint}=productRequire('eslint'),tseslint=productRequire('typescript-eslint');
const out=path.join(here,'reports/debt');fs.mkdirSync(out,{recursive:true});
const scopes=['backend/src/**/*.ts','shared/src/**/*.ts'];
const configFile=path.join(root,'backend/eslint.config.js');
const baseline=new ESLint({cwd:root,overrideConfigFile:configFile});
const original=await baseline.lintFiles(scopes);
fs.writeFileSync(path.join(out,'eslint-existing.json'),JSON.stringify(original,null,2)+'\n');
const extra={
  ...sonar.configs.recommended.rules,
  complexity:['warn',{max:10,variant:'classic'}],
  'max-lines-per-function':['warn',{max:80,skipBlankLines:true,skipComments:true}],
  'max-depth':['warn',3],
  'max-params':['warn',4],
};
const enhanced=new ESLint({cwd:root,overrideConfigFile:configFile,overrideConfig:[{
  files:scopes,
  languageOptions:{parser:tseslint.parser,parserOptions:{project:path.join(root,'backend/tsconfig.json'),tsconfigRootDir:root}},
  plugins:{sonarjs:sonar},rules:extra,
}]});
const results=await enhanced.lintFiles(scopes);
fs.writeFileSync(path.join(out,'eslint-sonar.json'),JSON.stringify(results,null,2)+'\n');
const summarize=rs=>({files:rs.length,filesWithFindings:rs.filter(r=>r.messages.length).length,errors:rs.reduce((n,r)=>n+r.errorCount,0),warnings:rs.reduce((n,r)=>n+r.warningCount,0),fatal:rs.reduce((n,r)=>n+r.fatalErrorCount,0)});
const rules=Object.fromEntries([...new Set(results.flatMap(r=>r.messages.map(m=>m.ruleId)))].filter(Boolean).map(id=>[id,{count:results.flatMap(r=>r.messages).filter(m=>m.ruleId===id).length,url:enhanced.getRulesMetaForResults(results)[id]?.docs?.url??null}]));
const manifest={at:new Date().toISOString(),scope:scopes,versions:{node:process.version,eslint:productRequire('eslint/package.json').version,parser:productRequire('typescript-eslint/package.json').version,sonarjs:JSON.parse(fs.readFileSync(path.join(here,'node_modules/eslint-plugin-sonarjs/package.json'))).version,jscpd:JSON.parse(fs.readFileSync(path.join(here,'node_modules/jscpd/package.json'))).version},recommendedSonarRuleCount:Object.keys(sonar.configs.recommended.rules).length,additionalRules:extra,existing:summarize(original),enhanced:summarize(results),rules};
for(const scope of ['backend-only','backend-shared','sensitivity']){
  const dest=path.join(out,`jscpd-${scope}`);fs.mkdirSync(dest,{recursive:true});
  const minTokens=scope==='sensitivity'?30:50,minLines=scope==='sensitivity'?3:5;
  const args=[path.join(here,'node_modules/jscpd/run-jscpd.js'),'backend/src',...(scope!=='backend-only'?['shared/src']:[]),'--format','typescript','--min-tokens',String(minTokens),'--min-lines',String(minLines),'--mode','mild','--reporters','json,html','--output',dest,'--ignore','**/*.json,**/*.d.ts','--workers','1'];
  const r=spawnSync(process.execPath,args,{cwd:root,encoding:'utf8',maxBuffer:10*1024*1024,windowsHide:true,timeout:120000});
  fs.writeFileSync(path.join(dest,'execution.log'),(r.stdout??'')+(r.stderr??''));
  manifest[`jscpd_${scope}`]={exitCode:r.status,error:r.error?.message??null,command:['node',...args].join(' '),minTokens,minLines,mode:'mild'};
  if(r.status!==0)console.error(`jscpd ${scope}: ${r.error?.message??r.stderr}`);
}
fs.writeFileSync(path.join(out,'debt-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({...manifest,additionalRules:undefined},null,2));
if(manifest.enhanced.fatal||manifest.existing.fatal||Object.keys(manifest).filter(k=>k.startsWith('jscpd_')).some(k=>manifest[k].exitCode!==0))process.exitCode=2;
