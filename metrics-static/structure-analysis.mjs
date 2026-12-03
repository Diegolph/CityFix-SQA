import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';

const key = p => path.resolve(p).replaceAll('\\','/').toLowerCase();
const sorted = values => [...new Set(values)].sort();
function components(names, edges) {
  const remaining=new Set(names),groups=[];
  while(remaining.size){const start=remaining.values().next().value,group=[],todo=[start];remaining.delete(start);
    while(todo.length){const n=todo.pop();group.push(n);for(const e of edges){const next=e.a===n?e.b:e.b===n?e.a:null;if(next&&remaining.delete(next))todo.push(next);}}
    groups.push(group.sort());
  }
  return groups.sort((a,b)=>a[0].localeCompare(b[0]));
}
function peel(n){while(n&&(ts.isAsExpression(n)||ts.isSatisfiesExpression(n)||ts.isParenthesizedExpression(n)||ts.isNonNullExpression(n)))n=n.expression;return n;}
function functionBody(n){n=peel(n);if(!n)return null;if(ts.isArrowFunction(n)||ts.isFunctionExpression(n))return n;
  // asyncHandler devuelve un handler. Una llamada arbitraria con callback (p. ej.
  // Zod.refine) no convierte el valor resultante en una operación del módulo.
  if(ts.isCallExpression(n)&&ts.isIdentifier(n.expression)&&n.expression.text==='asyncHandler')return n.arguments.map(peel).find(x=>ts.isArrowFunction(x)||ts.isFunctionExpression(x))??null;return null;}
function isReference(n){const p=n.parent;
  if(ts.isShorthandPropertyAssignment(p))return true;
  if(p.name===n&&!(ts.isPropertyAccessExpression(p)))return false;
  return !(ts.isImportSpecifier(p)||ts.isImportClause(p)||ts.isNamespaceImport(p)||ts.isExportSpecifier(p));
}
export function analyzeStructure(root, files, options={}){
  const compilerOptions={target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,strict:true,skipLibCheck:true,esModuleInterop:true,resolveJsonModule:true,noEmit:true,types:['node'],...options};
  const program=ts.createProgram(files,compilerOptions),checker=program.getTypeChecker();
  const rel=f=>path.relative(root,f).replaceAll('\\','/');
  const scoped=new Map(files.map(f=>[key(f),rel(f)]));
  const sourceFiles=files.map(f=>program.getSourceFile(f));
  if(sourceFiles.some(x=>!x))throw new Error('Fuente no cargada por TypeScript');
  const rows=[],imports=[],classes=[],unresolved=[];
  const symbolAt=n=>ts.isShorthandPropertyAssignment(n.parent)?checker.getShorthandAssignmentValueSymbol(n.parent):checker.getSymbolAtLocation(n);
  function refs(node){const set=new Set();function walk(n){if(ts.isTypeNode(n))return;if(ts.isIdentifier(n)&&isReference(n)){const s=symbolAt(n);if(s)set.add(s);}ts.forEachChild(n,walk);}walk(node);return set;}
  for(const sf of sourceFiles){
    const file=rel(sf.fileName),operations=[],localData=new Map(),runtimeImports=new Map();
    const line=n=>sf.getLineAndCharacterOfPosition(n.getStart(sf)).line+1;
    function operation(name,node,binding){const symbol=checker.getSymbolAtLocation(binding);operations.push({name,node,symbol,line:line(node),references:refs(node)});}
    for(const st of sf.statements){
      if((ts.isImportDeclaration(st)||ts.isExportDeclaration(st))&&st.moduleSpecifier&&ts.isStringLiteral(st.moduleSpecifier)){
        const spec=st.moduleSpecifier.text;
        const c=ts.isImportDeclaration(st)?st.importClause:null;
        const bindings=[];
        if(c?.name)bindings.push({node:c.name,type:!!c.isTypeOnly});
        if(c?.namedBindings){if(ts.isNamespaceImport(c.namedBindings))bindings.push({node:c.namedBindings.name,type:!!c.isTypeOnly});else for(const x of c.namedBindings.elements)bindings.push({node:x.name,type:!!c.isTypeOnly||!!x.isTypeOnly});}
        let runtime=!st.isTypeOnly,types=!!st.isTypeOnly;
        if(ts.isImportDeclaration(st)){runtime=!c||bindings.some(x=>!x.type);types=bindings.some(x=>x.type)||!!c?.isTypeOnly;}
        else if(st.exportClause&&ts.isNamedExports(st.exportClause)){runtime=!st.isTypeOnly&&st.exportClause.elements.some(x=>!x.isTypeOnly);types=!!st.isTypeOnly||st.exportClause.elements.some(x=>x.isTypeOnly);}
        let target;
        const resolved=ts.resolveModuleName(spec,sf.fileName,compilerOptions,ts.sys).resolvedModule;
        if(resolved){const physical=fs.existsSync(resolved.resolvedFileName)?fs.realpathSync(resolved.resolvedFileName):resolved.resolvedFileName;target=scoped.get(key(physical))??scoped.get(key(resolved.resolvedFileName));}
        if(!target&&spec.startsWith('.'))unresolved.push({file,line:line(st),specifier:spec,resolved:resolved?.resolvedFileName??null});
        const external=target?null:spec.startsWith('node:')?spec.split('/')[0]:spec.startsWith('@')?spec.split('/').slice(0,2).join('/'):spec.split('/')[0];
        imports.push({file,line:line(st),specifier:spec,target:target??null,external,runtime,types,kind:ts.isImportDeclaration(st)?'import':'reexport'});
        for(const b of bindings)if(!b.type){const symbol=checker.getSymbolAtLocation(b.node);if(symbol)runtimeImports.set(symbol,`${b.node.text} ← ${spec}`);}
      }
      if(ts.isFunctionDeclaration(st)&&st.name&&st.body)operation(st.name.text,st,st.name);
      if(ts.isVariableStatement(st))for(const decl of st.declarationList.declarations){
        if(!ts.isIdentifier(decl.name))continue;
        const init=peel(decl.initializer),body=functionBody(init);
        if(body){operation(decl.name.text,body,decl.name);continue;}
        const props=init&&ts.isObjectLiteralExpression(init)?init.properties:[];
        let count=0;
        for(const prop of props){const body=ts.isMethodDeclaration(prop)?prop:ts.isPropertyAssignment(prop)?functionBody(prop.initializer):null;
          if(body&&prop.name){operation(`${decl.name.text}.${prop.name.getText(sf)}`,body,prop.name);count++;}}
        if(!count){const symbol=checker.getSymbolAtLocation(decl.name);if(symbol)localData.set(symbol,decl.name.text);}
      }
      // También cuenta clases reales; no objetos con métodos ni interfaces.
      function collectClass(n){if(ts.isClassDeclaration(n)&&n.name)classes.push({file,node:n,symbol:checker.getSymbolAtLocation(n.name),name:n.name.text,line:line(n)});ts.forEachChild(n,collectClass);}
      collectClass(st);
    }
    const localEdges=[],resourceEdges=[];
    for(let a=0;a<operations.length;a++)for(let b=a+1;b<operations.length;b++){
      const x=operations[a],y=operations[b];
      const calls=x.references.has(y.symbol)||y.references.has(x.symbol);
      const sharedLocal=[...localData].filter(([s])=>x.references.has(s)&&y.references.has(s)).map(([,name])=>name);
      const sharedImports=[...runtimeImports].filter(([s])=>x.references.has(s)&&y.references.has(s)).map(([,name])=>name);
      if(calls||sharedLocal.length)localEdges.push({a:x.name,b:y.name,operationReference:calls,sharedLocal});
      if(calls||sharedLocal.length||sharedImports.length)resourceEdges.push({a:x.name,b:y.name,operationReference:calls,sharedLocal,sharedImports});
    }
    const names=operations.map(x=>x.name),groups=components(names,localEdges),resourceGroups=components(names,resourceEdges);
    rows.push({file,operations:operations.map(x=>({name:x.name,line:x.line,localData:[...localData].filter(([s])=>x.references.has(s)).map(([,n])=>n),importedResources:[...runtimeImports].filter(([s])=>x.references.has(s)).map(([,n])=>n)})),localEdges,resourceEdges,localGroups:groups,resourceGroups,LCOM4_module_local:names.length?groups.length:null,LCOM4_module_resources:names.length?resourceGroups.length:null});
  }
  for(const row of rows){
    const outgoing=imports.filter(e=>e.file===row.file&&e.target&&e.target!==row.file),incoming=imports.filter(e=>e.target===row.file&&e.file!==row.file);
    row.dependenciesRuntime=sorted(outgoing.filter(e=>e.runtime).map(e=>e.target));
    row.dependentsRuntime=sorted(incoming.filter(e=>e.runtime).map(e=>e.file));
    row.dependenciesAll=sorted(outgoing.filter(e=>e.runtime||e.types).map(e=>e.target));
    row.dependentsAll=sorted(incoming.filter(e=>e.runtime||e.types).map(e=>e.file));
    row.externalRuntime=sorted(imports.filter(e=>e.file===row.file&&!e.target&&e.runtime).map(e=>e.external));
    row.externalTypes=sorted(imports.filter(e=>e.file===row.file&&!e.target&&e.types).map(e=>e.external));
    row.Ca=row.dependentsRuntime.length;row.Ce=row.dependenciesRuntime.length;
    row.CBO_module_proxy=sorted([...row.dependenciesRuntime,...row.dependentsRuntime]).length;
    row.CBO_module_all=sorted([...row.dependenciesAll,...row.dependentsAll]).length;
    row.instability=row.Ca+row.Ce?Number((row.Ce/(row.Ca+row.Ce)).toFixed(4)):null;
  }
  const classResults=classes.map(c=>{
    const members=c.node.members;
    const statics=members.filter(m=>ts.isMethodDeclaration(m)&&m.modifiers?.some(x=>x.kind===ts.SyntaxKind.StaticKeyword));
    const methods=members.filter(m=>ts.isMethodDeclaration(m)&&m.body&&!m.modifiers?.some(x=>x.kind===ts.SyntaxKind.StaticKeyword));
    const attributes=members.filter(m=>ts.isPropertyDeclaration(m)&&!m.modifiers?.some(x=>x.kind===ts.SyntaxKind.StaticKeyword)).map(m=>m.name.getText());
    for(const ctor of members.filter(ts.isConstructorDeclaration))for(const p of ctor.parameters)if(p.modifiers?.some(m=>[ts.SyntaxKind.PublicKeyword,ts.SyntaxKind.PrivateKeyword,ts.SyntaxKind.ProtectedKeyword,ts.SyntaxKind.ReadonlyKeyword].includes(m.kind)))attributes.push(p.name.getText());
    const methodAttributes=methods.map(m=>{const used=new Set();function walk(n){if(ts.isPropertyAccessExpression(n)&&n.expression.kind===ts.SyntaxKind.ThisKeyword&&attributes.includes(n.name.text))used.add(n.name.text);ts.forEachChild(n,walk);}walk(m);return {name:m.name.getText(),attributes:[...used].sort()};});
    let P=0,Q=0;for(let a=0;a<methodAttributes.length;a++)for(let b=a+1;b<methodAttributes.length;b++)if(methodAttributes[a].attributes.some(x=>methodAttributes[b].attributes.includes(x)))Q++;else P++;
    const referenced=new Set();
    function walk(n){if(ts.isHeritageClause(n))return;if(ts.isIdentifier(n)&&isReference(n)){let symbol=checker.getSymbolAtLocation(n);if(symbol?.flags&ts.SymbolFlags.Alias)symbol=checker.getAliasedSymbol(symbol);if(symbol&&symbol!==c.symbol&&symbol.declarations?.some(d=>ts.isClassDeclaration(d)||ts.isClassExpression(d)))referenced.add(checker.getFullyQualifiedName(symbol));}ts.forEachChild(n,walk);}walk(c.node);
    return {name:c.name,file:c.file,line:c.line,constructorCount:members.filter(ts.isConstructorDeclaration).length,staticMethods:statics.map(m=>m.name.getText()),instanceMethods:methodAttributes,attributes:sorted(attributes),heritage:c.node.heritageClauses?.map(x=>x.getText())??[],CBO_class_explicit_out:referenced.size,coupledClasses:[...referenced].sort(),LCOM1:methods.length>=2?Math.max(P-Q,0):null,P,Q,LCOM1Applicable:methods.length>=2,applicationClassPeers:classes.filter(x=>x!==c).map(x=>x.name)};
  });
  const reach=(from,to,seen=new Set())=>{if(from===to)return true;if(seen.has(from))return false;seen.add(from);return rows.find(r=>r.file===from).dependenciesRuntime.some(x=>reach(x,to,seen));};
  const cycleGroups=[],unvisited=new Set(rows.map(r=>r.file));
  for(const row of rows)if(unvisited.has(row.file)){const group=rows.filter(x=>reach(row.file,x.file)&&reach(x.file,row.file)).map(x=>x.file);for(const x of group)unvisited.delete(x);if(group.length>1)cycleGroups.push(group.sort());}
  if(unresolved.length)throw new Error(`Imports relativos fuera de alcance o sin resolver: ${JSON.stringify(unresolved)}`);
  rows.sort((a,b)=>b.CBO_module_proxy-a.CBO_module_proxy||a.file.localeCompare(b.file));
  return {typescript:ts.version,scopeFiles:files.length,imports,modules:rows,classes:classResults,runtimeCycles:cycleGroups};
}
