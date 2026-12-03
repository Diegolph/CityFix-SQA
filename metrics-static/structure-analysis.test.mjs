import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {analyzeStructure} from './structure-analysis.mjs';
const root=fs.mkdtempSync(path.join(os.tmpdir(),'cityfix-structure-'));
const fixtures={
  'store.ts':'export const store={read(){return 1}};export interface Shape {id:string}',
  'client.ts':`import {store,type Shape} from './store';const local=1;function helper(){return local;}
    export const api={one(){return helper()},two(){return local},three(){return store.read()},four(){return store.read()}};
    export function shadow(store:{read:()=>number}){return store.read();}`,
  'types.ts':"import type {Shape} from './store';export function identity(x:Shape){return x;}",
  'factory.ts':"export class FactoryError extends Error {constructor(public status:number){super('x')}static bad(){return new FactoryError(400)}}",
  'stateful.ts':'export class Stateful {private a=0;private b=0;first(){return this.a}second(){return this.b}third(){return this.a}}',
  'cycle-a.ts':"import './cycle-b';export const a=1;",
  'cycle-b.ts':"import './cycle-a';export const b=1;",
  'barrel.ts':"export * from './store';",
  'consumer.ts':"import {store} from './barrel';export const read=()=>store.read();",
  'schema.ts':'const fake={refine(fn:(v:number)=>number){return fn(1)}};export const schema=fake.refine(x=>x+1);',
};
for(const [name,source] of Object.entries(fixtures))fs.writeFileSync(path.join(root,name),source);
const report=analyzeStructure(root,Object.keys(fixtures).map(f=>path.join(root,f)),{types:[]});
const row=f=>report.modules.find(m=>m.file===f);
after(()=>{const relative=path.relative(os.tmpdir(),root);assert(!relative.startsWith('..')&&!path.isAbsolute(relative)&&relative.startsWith('cityfix-structure-'));fs.rmSync(root,{recursive:true,force:true});});
test('separa import type de dependencias de ejecución y deduplica destinos',()=>{
  assert.equal(row('types.ts').Ce,0);assert.deepEqual(row('types.ts').dependenciesAll,['store.ts']);
  assert.equal(row('client.ts').Ce,1);assert.equal(report.imports.find(i=>i.file==='client.ts').types,true);
});
test('cohesión usa identidad de símbolos y no confunde un parámetro con el import',()=>{
  assert.equal(row('client.ts').operations.length,6);
  assert.equal(row('client.ts').LCOM4_module_local,4);
  assert.equal(row('client.ts').LCOM4_module_resources,3);
  assert.deepEqual(row('client.ts').operations.find(o=>o.name==='shadow').importedResources,[]);
  assert(row('client.ts').localGroups.some(g=>g.join(',')==='api.one,api.two,helper'));
});
test('LCOM de clase no atribuye cohesión perfecta a una fábrica solo estática',()=>{
  const factory=report.classes.find(c=>c.name==='FactoryError');
  assert.equal(factory.LCOM1,null);assert.equal(factory.instanceMethods.length,0);
  assert.deepEqual(factory.attributes,['status']);assert.equal(factory.CBO_class_explicit_out,0);
});
test('LCOM1 cuenta pares que comparten o no atributos',()=>{
  const c=report.classes.find(c=>c.name==='Stateful');assert.equal(c.P,2);assert.equal(c.Q,1);assert.equal(c.LCOM1,1);
});
test('detecta ciclos y distingue import directo de reexportación',()=>{
  assert.deepEqual(report.runtimeCycles,[['cycle-a.ts','cycle-b.ts']]);
  assert.deepEqual(row('consumer.ts').dependenciesRuntime,['barrel.ts']);
  assert.deepEqual(row('barrel.ts').dependenciesRuntime,['store.ts']);
  assert.equal(row('cycle-a.ts').CBO_module_proxy,1); // Unión, no Ca+Ce=2.
});
test('un callback de validación no se confunde con una operación exportada',()=>{
  assert.deepEqual(row('schema.ts').operations.map(o=>o.name),['fake.refine']);
});
