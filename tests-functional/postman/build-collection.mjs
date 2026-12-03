import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const uuid={type:'string',pattern:'^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'};
const str={type:'string'}, date={type:'string',format:'date-time'};
const object=(properties,required=Object.keys(properties),additionalProperties=false)=>({type:'object',properties,required,additionalProperties});
const array=items=>({type:'array',items});
const nullable=s=>({anyOf:[s,{type:'null'}]});
const ref=object({id:uuid,name:str});
const user=object({id:uuid,name:str,email:{type:'string',format:'email'},role:{enum:['ADMIN','OPERATOR','CITIZEN']},createdAt:date});
const auth=object({user,accessToken:{type:'string',minLength:20},refreshToken:{type:'string',minLength:20}});
const pair=object({accessToken:{type:'string',minLength:20},refreshToken:{type:'string',minLength:20}});
const error=object({error:object({code:str,message:str,details:{}},['code','message'])});
const report=object({id:uuid,title:str,description:str,imageUrl:nullable(str),latitude:nullable({type:'number'}),longitude:nullable({type:'number'}),status:{enum:['OPEN','ASSIGNED','IN_PROGRESS','RESOLVED','REJECTED']},category:ref,author:ref,assignee:nullable(ref),commentsCount:{type:'integer',minimum:0},createdAt:date,updatedAt:date});
const comment=object({id:uuid,content:str,reportId:uuid,author:ref,createdAt:date});
const page=items=>object({data:array(items),meta:object({page:{type:'integer',minimum:1},limit:{type:'integer',minimum:1,maximum:100},total:{type:'integer',minimum:0},totalPages:{type:'integer',minimum:1}})});
const history=array(object({id:uuid,from:nullable(str),to:str,changedBy:ref,createdAt:date}));
const assignments=array(object({id:uuid,from:nullable(ref),to:nullable(ref),changedBy:ref,reason:{enum:['MANUAL','ROLE_CHANGE']},createdAt:date}));
const statuses=['OPEN','ASSIGNED','IN_PROGRESS','RESOLVED','REJECTED'];
const stats=object({total:{type:'integer',minimum:0},unassigned:{type:'integer',minimum:0},byStatus:object(Object.fromEntries(statuses.map(x=>[x,{type:'integer',minimum:0}])))});
const collection={info:{name:'CityFix — contratos SQA',schema:'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',description:'Contratos derivados de backend/README.md, shared/src y rutas en commit 504da54. Ejecutar en orden en entorno aislado. Los casos negativos conservan expectativas de contrato aunque fallen.'},variable:[],event:[],item:[]};
const manifest=[];
let index=0;
function add(folder,name,method,url,status,opts={}){
  const id=`API-${String(++index).padStart(3,'0')}`;
  let group=collection.item.find(x=>x.name===folder);
  if(!group){group={name:folder,item:[]};collection.item.push(group);}
  const headers=[];
  if(opts.auth)headers.push({key:'Authorization',value:`Bearer {{${opts.auth}Token}}`});
  let body;
  if(opts.form)body={mode:'formdata',formdata:Object.entries(opts.form).map(([key,value])=>typeof value==='object'?{key,type:'file',src:value.file}:{key,type:'text',value:String(value)})};
  else if(opts.body!==undefined || opts.raw!==undefined){headers.push({key:'Content-Type',value:'application/json'});body={mode:'raw',raw:opts.raw??JSON.stringify(opts.body),options:{raw:{language:'json'}}};}
  const scripts=[`pm.test('HTTP ${status}',()=>pm.response.to.have.status(${status}));`];
  if(status===204)scripts.push("pm.test('Respuesta vacía',()=>pm.expect(pm.response.text()).to.eql(''));");
  else {
    scripts.push("pm.test('Content-Type JSON',()=>pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json'));");
    if(opts.schema)scripts.push(`pm.test('Esquema JSON',()=>pm.response.to.have.jsonSchema(${JSON.stringify(opts.schema)}));`);
    if(status>=400){
      scripts.push(`pm.test('Esquema de error',()=>pm.response.to.have.jsonSchema(${JSON.stringify(error)}));`);
      if(opts.code)scripts.push(`pm.test('Código ${opts.code}',()=>pm.expect(pm.response.json()).to.have.nested.property('error.code','${opts.code}'));`);
      scripts.push("pm.test('Sin detalles internos de BD ni stack',()=>pm.expect(pm.response.text()).not.to.match(/PrismaClient|schema\\.prisma|Invalid[^\\n]*prisma\\.|passwordHash|\"stack\"/i));");
    }
  }
  if(opts.extra)scripts.push(opts.extra);
  if(opts.save)scripts.push(`if(pm.response.code===${status}){const b=pm.response.json(); ${opts.save}}`);
  group.item.push({name:`${id} ${name}`,request:{method,header:headers,url:`{{baseUrl}}${url}`,...(body?{body}:{})},event:[{listen:'test',script:{type:'text/javascript',exec:scripts}}]});
  manifest.push({id,name,folder,method,path:url,expected:status,route:opts.route??url.split('?')[0],contract:opts.contract??'backend/README.md y schemas compartidos'});
  return id;
}
const check=(label,code)=>`pm.test(${JSON.stringify(label)},()=>{${code}});`;
const saveAuth=who=>`pm.collectionVariables.set('${who}Token',b.accessToken);pm.collectionVariables.set('${who}Refresh',b.refreshToken);pm.collectionVariables.set('${who}Id',b.user.id);`;
const form={title:'Bache SQA {{runKey}}',description:'Descripción suficiente para comprobar el contrato de reportes.',categoryId:'{{categoryId}}'};
const formRoute='/reports';
add('01 Salud y autenticación','Health con BD','GET','/health',200,{schema:object({status:{enum:['ok']}})});
collection.item[0].item[0].event.unshift({listen:'prerequest',script:{type:'text/javascript',exec:["const k=pm.variables.replaceIn('{{$guid}}');pm.collectionVariables.set('runKey',k);pm.collectionVariables.set('clientId',pm.variables.replaceIn('{{$guid}}'));pm.collectionVariables.set('missingId',pm.variables.replaceIn('{{$guid}}'));pm.collectionVariables.set('emailA','sqa.a.'+k+'@example.test');pm.collectionVariables.set('emailB','sqa.b.'+k+'@example.test');pm.collectionVariables.set('emailUnicode','sqa.u.'+k+'@example.test');"]}});
add('01 Salud y autenticación','GeoJSON público','GET','/geo/municipalities',200,{schema:object({type:{enum:['FeatureCollection']},features:array({type:'object',required:['type','geometry','properties']})},['type','features'],true),extra:check('15 municipios',"pm.expect(pm.response.json().features.length).to.eql(15);")});
add('01 Salud y autenticación','Lectura sin token','GET','/reports',401,{code:'UNAUTHORIZED'});
add('01 Salud y autenticación','Token falsificado','GET','/auth/me',401,{auth:'invalid',code:'UNAUTHORIZED'});
add('01 Salud y autenticación','Login administrador','POST','/auth/login',200,{body:{email:'{{adminEmail}}',password:'{{adminPassword}}'},schema:auth,save:saveAuth('admin'),extra:check('Rol ADMIN',"pm.expect(pm.response.json().user.role).to.eql('ADMIN');")});
add('01 Salud y autenticación','Login operador','POST','/auth/login',200,{body:{email:'{{operatorEmail}}',password:'{{operatorPassword}}'},schema:auth,save:saveAuth('operator')});
add('01 Salud y autenticación','Registro ciudadano; no permite elegir ADMIN','POST','/auth/register',201,{body:{name:'Ciudadano SQA A',email:'{{emailA}}',password:'Password123!',role:'ADMIN'},schema:auth,save:saveAuth('a'),extra:check('No escalamiento al registrar',"pm.expect(pm.response.json().user.role).to.eql('CITIZEN');")});
add('01 Salud y autenticación','Segundo ciudadano','POST','/auth/register',201,{body:{name:'Ciudadano SQA B',email:'{{emailB}}',password:'Password123!'},schema:auth,save:saveAuth('b')});
add('01 Salud y autenticación','Correo duplicado','POST','/auth/register',409,{body:{name:'Duplicado',email:'{{emailA}}',password:'Password123!'},code:'CONFLICT'});
add('01 Salud y autenticación','Contraseña de siete caracteres','POST','/auth/register',400,{body:{name:'Corto',email:'short.{{runKey}}@example.test',password:'Abc1234'},code:'VALIDATION_ERROR'});
add('01 Salud y autenticación','Email inválido','POST','/auth/register',400,{body:{name:'Email',email:'no-email',password:'Password123!'},code:'VALIDATION_ERROR'});
add('01 Salud y autenticación','Credenciales incorrectas','POST','/auth/login',401,{body:{email:'{{emailA}}',password:'incorrecta'},code:'UNAUTHORIZED'});
add('01 Salud y autenticación','JSON malformado','POST','/auth/login',400,{raw:'{"email":',code:'BAD_REQUEST'});
add('01 Salud y autenticación','Identidad sin passwordHash','GET','/auth/me',200,{auth:'a',schema:user,extra:check('Identidad encadenada',"pm.expect(pm.response.json().id).to.eql(pm.collectionVariables.get('aId'));")});
add('01 Salud y autenticación','Token expirado','GET','/auth/me',401,{auth:'expired',code:'UNAUTHORIZED'});

add('02 Categorías','Ciudadano no administra categorías','POST','/categories',403,{auth:'a',body:{name:'Denegada'},code:'FORBIDDEN'});
add('02 Categorías','Nombre corto','POST','/categories',400,{auth:'admin',body:{name:'X'},code:'VALIDATION_ERROR'});
add('02 Categorías','Crear categoría','POST','/categories',201,{auth:'admin',body:{name:'SQA {{runKey}}'},schema:ref,save:"pm.collectionVariables.set('categoryId',b.id);"});
add('02 Categorías','Categoría duplicada','POST','/categories',409,{auth:'admin',body:{name:'SQA {{runKey}}'},code:'CONFLICT'});
add('02 Categorías','Listar categorías','GET','/categories',200,{auth:'a',schema:array(ref),extra:check('Incluye categoría creada',"pm.expect(pm.response.json().some(x=>x.id===pm.collectionVariables.get('categoryId'))).to.eql(true);")});
add('02 Categorías','Renombrar categoría','PUT','/categories/{{categoryId}}',200,{route:'/categories/:id',auth:'admin',body:{name:'SQA editada {{runKey}}'},schema:ref});
add('02 Categorías','Categoría inexistente','PUT','/categories/{{missingId}}',404,{route:'/categories/:id',auth:'admin',body:{name:'No existe'},code:'NOT_FOUND'});

add('03 Reportes y fronteras','ADMIN no crea reportes ciudadanos','POST',formRoute,403,{auth:'admin',form,code:'FORBIDDEN'});
add('03 Reportes y fronteras','Título menor al mínimo','POST',formRoute,400,{auth:'a',form:{...form,title:'ab'},code:'VALIDATION_ERROR'});
add('03 Reportes y fronteras','Título mayor al máximo','POST',formRoute,400,{auth:'a',form:{...form,title:'x'.repeat(121)},code:'VALIDATION_ERROR'});
add('03 Reportes y fronteras','Coordenadas sin pareja','POST',formRoute,400,{auth:'a',form:{...form,latitude:'17.06'},code:'VALIDATION_ERROR'});
add('03 Reportes y fronteras','Latitud fuera de rango','POST',formRoute,400,{auth:'a',form:{...form,latitude:'90.01',longitude:'-96'},code:'VALIDATION_ERROR'});
add('03 Reportes y fronteras','Categoría inexistente','POST',formRoute,400,{auth:'a',form:{...form,categoryId:'{{missingId}}'},code:'BAD_REQUEST'});
add('03 Reportes y fronteras','Subida de texto como PNG','POST',formRoute,400,{auth:'a',form:{...form,image:{file:'postman/fixtures/fake.png'}},code:'BAD_REQUEST'});
add('03 Reportes y fronteras','Crear reporte geolocalizado con PNG válido','POST',formRoute,201,{auth:'a',form:{...form,latitude:'17.0607',longitude:'-96.7253',clientId:'{{clientId}}',image:{file:'postman/fixtures/valid.png'}},schema:report,save:"pm.collectionVariables.set('reportId',b.id);pm.collectionVariables.set('imageUrl',b.imageUrl);",extra:check('Nuevo OPEN sin responsable',"const b=pm.response.json();pm.expect(b.status).to.eql('OPEN');pm.expect(b.assignee).to.eql(null);pm.expect(b.author.id).to.eql(pm.collectionVariables.get('aId'));")});
add('03 Reportes y fronteras','Reintento idempotente','POST',formRoute,201,{auth:'a',form:{...form,clientId:'{{clientId}}'},schema:report,extra:check('Mismo ID',"pm.expect(pm.response.json().id).to.eql(pm.collectionVariables.get('reportId'));")});
add('03 Reportes y fronteras','Listado paginado y filtro','GET','/reports?categoryId={{categoryId}}&limit=1&page=1',200,{route:'/reports',auth:'a',schema:page(report),extra:check('Una sola creación',"const b=pm.response.json();pm.expect(b.meta.total).to.eql(1);pm.expect(b.data.length).to.eql(1);pm.expect(b.meta.totalPages).to.eql(Math.max(1,Math.ceil(b.meta.total/b.meta.limit)));")});
add('03 Reportes y fronteras','Página cero','GET','/reports?page=0',400,{route:'/reports',auth:'a',code:'VALIDATION_ERROR'});
add('03 Reportes y fronteras','Límite 101','GET','/reports?limit=101',400,{route:'/reports',auth:'a',code:'VALIDATION_ERROR'});
add('03 Reportes y fronteras','Mapa filtrado','GET','/reports/map?categoryId={{categoryId}}',200,{route:'/reports/map',auth:'a',schema:array(report),extra:check('Punto incluido',"pm.expect(pm.response.json().some(x=>x.id===pm.collectionVariables.get('reportId'))).to.eql(true);")});
add('03 Reportes y fronteras','Consultar reporte','GET','/reports/{{reportId}}',200,{route:'/reports/:id',auth:'b',schema:report});
add('03 Reportes y fronteras','UUID inválido','GET','/reports/no-uuid',400,{route:'/reports/:id',auth:'a',code:'VALIDATION_ERROR'});
add('03 Reportes y fronteras','Reporte inexistente','GET','/reports/{{missingId}}',404,{route:'/reports/:id',auth:'a',code:'NOT_FOUND'});
add('03 Reportes y fronteras','Ajeno no edita','PUT','/reports/{{reportId}}',403,{route:'/reports/:id',auth:'b',body:{title:'No autorizado'},code:'FORBIDDEN'});
add('03 Reportes y fronteras','Actualización vacía','PUT','/reports/{{reportId}}',400,{route:'/reports/:id',auth:'a',body:{},code:'VALIDATION_ERROR'});
add('03 Reportes y fronteras','Autor edita OPEN','PUT','/reports/{{reportId}}',200,{route:'/reports/:id',auth:'a',body:{title:'Reporte editado SQA'},schema:report,extra:check('Título actualizado',"pm.expect(pm.response.json().title).to.eql('Reporte editado SQA');")});
add('03 Reportes y fronteras','No borra categoría con reportes','DELETE','/categories/{{categoryId}}',409,{route:'/categories/:id',auth:'admin',code:'CONFLICT'});

add('04 Permisos estados e historiales','Ciudadano no cambia estado','PATCH','/reports/{{reportId}}/status',403,{route:'/reports/:id/status',auth:'a',body:{status:'RESOLVED'},code:'FORBIDDEN'});
add('04 Permisos estados e historiales','Operador ajeno no cambia estado','PATCH','/reports/{{reportId}}/status',403,{route:'/reports/:id/status',auth:'operator',body:{status:'IN_PROGRESS'},code:'FORBIDDEN'});
add('04 Permisos estados e historiales','Enum de estado inválido','PATCH','/reports/{{reportId}}/status',400,{route:'/reports/:id/status',auth:'admin',body:{status:'INVALID'},code:'VALIDATION_ERROR'});
add('04 Permisos estados e historiales','ASSIGNED exige responsable','PATCH','/reports/{{reportId}}/status',400,{route:'/reports/:id/status',auth:'admin',body:{status:'ASSIGNED'},code:'BAD_REQUEST'});
add('04 Permisos estados e historiales','No asignar a ciudadano','PATCH','/reports/{{reportId}}/assignee',400,{route:'/reports/:id/assignee',auth:'admin',body:{assigneeId:'{{aId}}'},code:'BAD_REQUEST'});
add('04 Permisos estados e historiales','Asignar operador','PATCH','/reports/{{reportId}}/assignee',200,{route:'/reports/:id/assignee',auth:'admin',body:{assigneeId:'{{operatorId}}'},schema:report,extra:check('Asignación y estado',"const b=pm.response.json();pm.expect(b.status).to.eql('ASSIGNED');pm.expect(b.assignee.id).to.eql(pm.collectionVariables.get('operatorId'));")});
add('04 Permisos estados e historiales','Asignación idempotente','PATCH','/reports/{{reportId}}/assignee',200,{route:'/reports/:id/assignee',auth:'admin',body:{assigneeId:'{{operatorId}}'},schema:report});
add('04 Permisos estados e historiales','OPEN exige quitar responsable','PATCH','/reports/{{reportId}}/status',400,{route:'/reports/:id/status',auth:'admin',body:{status:'OPEN'},code:'BAD_REQUEST'});
add('04 Permisos estados e historiales','Autor no edita ASSIGNED','PUT','/reports/{{reportId}}',403,{route:'/reports/:id',auth:'a',body:{title:'No debe editar'},code:'FORBIDDEN'});
add('04 Permisos estados e historiales','Operador responsable inicia trabajo','PATCH','/reports/{{reportId}}/status',200,{route:'/reports/:id/status',auth:'operator',body:{status:'IN_PROGRESS'},schema:report,extra:check('IN_PROGRESS',"pm.expect(pm.response.json().status).to.eql('IN_PROGRESS');")});
add('04 Permisos estados e historiales','No repetir estado','PATCH','/reports/{{reportId}}/status',400,{route:'/reports/:id/status',auth:'operator',body:{status:'IN_PROGRESS'},code:'BAD_REQUEST'});
add('04 Permisos estados e historiales','Historial visible al autor','GET','/reports/{{reportId}}/history',200,{route:'/reports/:id/history',auth:'a',schema:history,extra:check('Secuencia de estados',"pm.expect(pm.response.json().map(x=>x.to)).to.eql(['OPEN','ASSIGNED','IN_PROGRESS']);")});
add('04 Permisos estados e historiales','Historial no visible a otro ciudadano','GET','/reports/{{reportId}}/history',403,{route:'/reports/:id/history',auth:'b',code:'FORBIDDEN'});
add('04 Permisos estados e historiales','Historial asignaciones sin duplicados','GET','/reports/{{reportId}}/assignments',200,{route:'/reports/:id/assignments',auth:'admin',schema:assignments,extra:check('Una sola asignación manual',"const b=pm.response.json();pm.expect(b.length).to.eql(1);pm.expect(b[0].reason).to.eql('MANUAL');")});
add('04 Permisos estados e historiales','Ciudadano no lee asignaciones','GET','/reports/{{reportId}}/assignments',403,{route:'/reports/:id/assignments',auth:'a',code:'FORBIDDEN'});

add('05 Comentarios y estadísticas','Comentario vacío','POST','/reports/{{reportId}}/comments',400,{route:'/reports/:id/comments',auth:'a',body:{content:''},code:'VALIDATION_ERROR'});
add('05 Comentarios y estadísticas','Crear comentario','POST','/reports/{{reportId}}/comments',201,{route:'/reports/:id/comments',auth:'b',body:{content:'Comentario SQA'},schema:comment,save:"pm.collectionVariables.set('commentId',b.id);"});
add('05 Comentarios y estadísticas','Listado de comentarios','GET','/reports/{{reportId}}/comments?limit=1',200,{route:'/reports/:id/comments',auth:'a',schema:page(comment),extra:check('Total de comentarios',"pm.expect(pm.response.json().meta.total).to.eql(1);")});
add('05 Comentarios y estadísticas','Conteo de comentarios en DTO','GET','/reports/{{reportId}}',200,{route:'/reports/:id',auth:'a',schema:report,extra:check('commentsCount=1',"pm.expect(pm.response.json().commentsCount).to.eql(1);")});
add('05 Comentarios y estadísticas','No borrar comentario ajeno','DELETE','/comments/{{commentId}}',403,{route:'/comments/:id',auth:'a',code:'FORBIDDEN'});
add('05 Comentarios y estadísticas','Autor borra comentario','DELETE','/comments/{{commentId}}',204,{route:'/comments/:id',auth:'b'});
add('05 Comentarios y estadísticas','Comentario eliminado','DELETE','/comments/{{commentId}}',404,{route:'/comments/:id',auth:'b',code:'NOT_FOUND'});
add('05 Comentarios y estadísticas','Ciudadano no lee estadísticas','GET','/stats/reports-by-status',403,{auth:'a',code:'FORBIDDEN'});
add('05 Comentarios y estadísticas','Estadísticas y suma de estados','GET','/stats/reports-by-status',200,{auth:'operator',schema:stats,extra:check('Total=sumatoria y positivos',"const b=pm.response.json();pm.expect(b.total).to.eql(Object.values(b.byStatus).reduce((a,v)=>a+v,0));pm.expect(b.unassigned).to.be.at.most(b.total);")});
add('05 Comentarios y estadísticas','Estadísticas por categoría','GET','/stats/reports-by-category',200,{auth:'admin',schema:array(object({id:uuid,name:str,count:{type:'integer',minimum:0}}))});

add('06 Administración y sesiones','Ciudadano no lista usuarios','GET','/users',403,{auth:'a',code:'FORBIDDEN'});
add('06 Administración y sesiones','Listado administrativo','GET','/users?limit=100',200,{route:'/users',auth:'admin',schema:page(user)});
add('06 Administración y sesiones','No cambiar su propio rol','PATCH','/users/{{adminId}}/role',400,{route:'/users/:id/role',auth:'admin',body:{role:'CITIZEN'},code:'BAD_REQUEST'});
add('06 Administración y sesiones','Promover segundo ciudadano','PATCH','/users/{{bId}}/role',200,{route:'/users/:id/role',auth:'admin',body:{role:'OPERATOR'},schema:user});
add('06 Administración y sesiones','Rol nuevo aplica tras login','POST','/auth/login',200,{body:{email:'{{emailB}}',password:'Password123!'},schema:auth,save:saveAuth('b'),extra:check('OPERATOR nuevo',"pm.expect(pm.response.json().user.role).to.eql('OPERATOR');")});
add('06 Administración y sesiones','Cambio de responsable','PATCH','/reports/{{reportId}}/assignee',200,{route:'/reports/:id/assignee',auth:'admin',body:{assigneeId:'{{bId}}'},schema:report});
add('06 Administración y sesiones','Bajar responsable a ciudadano','PATCH','/users/{{bId}}/role',200,{route:'/users/:id/role',auth:'admin',body:{role:'CITIZEN'},schema:user});
add('06 Administración y sesiones','Democión quita asignación sin alterar IN_PROGRESS','GET','/reports/{{reportId}}',200,{route:'/reports/:id',auth:'a',schema:report,extra:check('Sin responsable y estado conservado',"const b=pm.response.json();pm.expect(b.assignee).to.eql(null);pm.expect(b.status).to.eql('IN_PROGRESS');")});
add('06 Administración y sesiones','Historial ROLE_CHANGE','GET','/reports/{{reportId}}/assignments',200,{route:'/reports/:id/assignments',auth:'admin',schema:assignments,extra:check('Motivo de democión',"pm.expect(pm.response.json().at(-1).reason).to.eql('ROLE_CHANGE');")});
add('06 Administración y sesiones','Refresh revocado tras cambio de rol','POST','/auth/refresh',401,{body:{refreshToken:'{{bRefresh}}'},code:'UNAUTHORIZED'});
add('06 Administración y sesiones','Rotación del refresh ciudadano','POST','/auth/refresh',200,{body:{refreshToken:'{{aRefresh}}'},schema:pair,save:"pm.collectionVariables.set('oldARefresh',pm.collectionVariables.get('aRefresh'));pm.collectionVariables.set('aRefresh',b.refreshToken);pm.collectionVariables.set('aToken',b.accessToken);"});
add('06 Administración y sesiones','Reutilización de refresh antiguo','POST','/auth/refresh',401,{body:{refreshToken:'{{oldARefresh}}'},code:'UNAUTHORIZED'});
add('06 Administración y sesiones','Familia revocada por reutilización','POST','/auth/refresh',401,{body:{refreshToken:'{{aRefresh}}'},code:'UNAUTHORIZED'});

add('07 Limpieza y seguridad','Ajeno no borra reporte','DELETE','/reports/{{reportId}}',403,{route:'/reports/:id',auth:'b',code:'FORBIDDEN'});
add('07 Limpieza y seguridad','ADMIN elimina reporte','DELETE','/reports/{{reportId}}',204,{route:'/reports/:id',auth:'admin'});
add('07 Limpieza y seguridad','Reporte eliminado','GET','/reports/{{reportId}}',404,{route:'/reports/:id',auth:'a',code:'NOT_FOUND'});
add('07 Limpieza y seguridad','Eliminar categoría sin reportes','DELETE','/categories/{{categoryId}}',204,{route:'/categories/:id',auth:'admin'});
add('07 Limpieza y seguridad','Categoría ya eliminada','DELETE','/categories/{{categoryId}}',404,{route:'/categories/:id',auth:'admin',code:'NOT_FOUND'});
add('07 Limpieza y seguridad','Ruta inexistente','GET','/no-existe-sqa',404,{code:'NOT_FOUND'});
const unicode='á'.repeat(36);
add('07 Limpieza y seguridad','Unicode: registrar contraseña de 73 bytes','POST','/auth/register',201,{body:{name:'Unicode SQA',email:'{{emailUnicode}}',password:unicode+'A'},schema:auth,save:saveAuth('unicode'),contract:'registerSchema admite 37 caracteres; contraseña distinta debe autenticar como distinta'});
add('07 Limpieza y seguridad','Unicode: contraseña exacta','POST','/auth/login',200,{body:{email:'{{emailUnicode}}',password:unicode+'A'},schema:auth,save:saveAuth('unicode')});
add('07 Limpieza y seguridad','SEC-UNICODE: contraseña distinta después del byte 72','POST','/auth/login',401,{body:{email:'{{emailUnicode}}',password:unicode+'B'},code:'UNAUTHORIZED',contract:'Login debe rechazar una contraseña distinta de la registrada; bcrypt limita a 72 bytes'});
add('07 Limpieza y seguridad','Cerrar sesión administrador','POST','/auth/logout',204,{body:{refreshToken:'{{adminRefresh}}'}});
add('07 Limpieza y seguridad','Logout idempotente','POST','/auth/logout',204,{body:{refreshToken:'{{adminRefresh}}'}});
add('07 Limpieza y seguridad','Refresh después de logout','POST','/auth/refresh',401,{body:{refreshToken:'{{adminRefresh}}'},code:'UNAUTHORIZED'});

const env={name:'CityFix SQA local aislado',values:[
  ['baseUrl','http://127.0.0.1:3100/api'],['adminEmail','admin@cityfix.local'],['adminPassword','Admin1234!'],['operatorEmail','operador@cityfix.local'],['operatorPassword','Operador1234!'],['invalidToken','token-falsificado'],['expiredToken','token-expirado-se-inyecta-en-ejecucion']
].map(([key,value])=>({key,value,enabled:true,type:/Password|Token/.test(key)?'secret':'default'})),_postman_variable_scope:'environment'};
fs.mkdirSync(path.join(here,'fixtures'),{recursive:true});
fs.writeFileSync(path.join(here,'fixtures/valid.png'),Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==','base64'));
fs.writeFileSync(path.join(here,'fixtures/fake.png'),'esto no es una imagen');
fs.writeFileSync(path.join(here,'cityfix-api.postman_collection.json'),JSON.stringify(collection,null,2)+'\n');
fs.writeFileSync(path.join(here,'cityfix-local.postman_environment.json'),JSON.stringify(env,null,2)+'\n');
fs.writeFileSync(path.join(here,'contract-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(`${manifest.length} requests de contrato generados; expectativas negativas conservadas.`);
