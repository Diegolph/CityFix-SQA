import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),reports=path.join(dir,'reports');
const all=JSON.parse(fs.readFileSync(path.join(reports,'performance-summary.json')));
const read=f=>JSON.parse(fs.readFileSync(path.join(reports,f)));
const fmt=(x,n=2)=>Number.isFinite(x)?x.toFixed(n):'—';
const change=read('optimization-change.json'),env=read('environment-optimized.json');
const regression=read('regression/api-summary.json');
const backend=read('optimized-backend-tests.json'),unit=read('optimized-unit-tests.json');
assert.equal(backend.numFailedTests,0);assert.equal(unit.numFailedTests,0);
assert.equal(regression.assertionsFailed,3);assert.equal(regression.failedRequests.length,1);assert(regression.failedRequests[0].name.startsWith('API-089'));
assert.equal(regression.transportErrors,0);assert.equal(regression.smoke.passed,6);assert(regression.rateLimit.ok);assert.equal(regression.negativeSmoke.exitCode,1);
let md='# Optimización de consultas: comparación antes/después\n\nLa mejora se aplicó sobre el commit `'+change.baseCommit+'` como cambios locales sin commit nuevo. [Identidad y hashes de las fuentes ejecutadas](optimization-change.json), [cambios de código](optimized-source.patch) y [migración](../../backend/prisma/migrations/20261202233000_optimize_report_reads/migration.sql). El archivo patch no incluye la migración nueva porque aún no está versionada; su contenido y hash se conservan por separado.\n\n## Cambio implementado\n\nSe limita la página antes de agrupar comentarios; sólo se cuentan comentarios para los IDs devueltos. El mapa evita calcular un total que nunca utiliza. Se añadieron índices GIN trigram para título/descripción y un índice compuesto por estado/fecha descendente para el mapa. Los filtros y el formato de respuesta se conservan. La lectura de página, relaciones y conteos utiliza una transacción RepeatableRead con timeout de 10 s, para mantener una instantánea coherente. Es un conjunto de cambios: el experimento mide su efecto combinado, sin atribuir ganancias individuales a cada componente.\n\n## Controles del experimento\n\nSe conservaron el dataset de 50 000 reportes/150 000 comentarios, la misma base y volumen, la imagen PostgreSQL, Node/Prisma/Express, lockfile, pool de 8 conexiones, límites elevados del laboratorio y recursos: API 1 CPU/768 MiB; DB 1 CPU/1 GiB. La imagen del backend cambió para incluir las fuentes y migración. [Entorno original](environment.json) y [optimizado](environment-optimized.json). Los hashes de fuentes dentro de la imagen coinciden con el código local.\n\nEl mismo script k6 mantuvo mezcla, pausas, timeouts, etapas y umbrales: p95 < 500 ms; errores HTTP/contrato < 1 %. Hubo preflight de las seis operaciones antes de medir cada versión; la DB quedó caliente en ambos casos. La mezcla es probabilística: las proporciones efectivas y la secuencia no son idénticas. Se trata de una ejecución por perfil y versión; no es una estimación estadística estable ni una prueba de producción.\n\n## Resultados globales\n\n| Perfil | Versión | Solicitudes de carga | p95 ms | p99 ms | Error HTTP | Error contrato | Cumple todos los umbrales |\n|---|---|---:|---:|---:|---:|---:|---|\n';
const pairs=[];
for(const mode of ['nominal','stress']) {
 const before=all.filter(x=>x.run.mode===mode&&x.run.id.startsWith('baseline-')).at(-1);
 const after=all.filter(x=>x.run.mode===mode&&x.run.id.startsWith('optimized-')).at(-1);
 assert(before&&after,`${mode} requires before and after`);
 const pair={mode,before,after};
 for(const [variant,r] of [['antes',before],['después',after]]) {
   const s=read(`${r.run.id}-summary.json`),m=s.metrics;
   const duration=m['http_req_duration{phase:workload}'].values,error=m['http_req_failed{phase:workload}'].values.rate;
   const passes=Object.values(m).every(v=>Object.values(v.thresholds||{}).every(t=>t.ok));
   pair[variant==='antes'?'beforeMetrics':'afterMetrics']={p95:duration['p(95)'],p99:duration['p(99)'],errorRate:error,contractErrorRate:m.contract_errors.values.rate,passes,successes:m.successful_requests.values.count};
   md+=`| ${mode} | ${variant} | ${r.overall.n} | ${fmt(duration['p(95)'])} | ${fmt(duration['p(99)'])} | ${fmt(error*100)} % | ${fmt(m.contract_errors.values.rate*100)} % | ${passes?'Sí':'No'} |\n`;
 }
 if(before.run.profileSHA256)assert.equal(before.run.profileSHA256,after.run.profileSHA256,'Same k6 source hash');
 pair.p95ReductionPercent=(1-pair.afterMetrics.p95/pair.beforeMetrics.p95)*100;
 pair.errorReductionPercentagePoints=(pair.beforeMetrics.errorRate-pair.afterMetrics.errorRate)*100;
 pairs.push(pair);
}
md+='\nLos percentiles globales provienen de k6. El p95 original cercano a 5 s está censurado por el timeout: no significa que el servidor terminase en ese tiempo. Los errores de contrato incluyen errores HTTP y no se suman. El mayor número de peticiones después es consecuencia del perfil cerrado: al responder más rápido, cada VU completa más ciclos. No es una carga de llegada fija ni un factor de capacidad de producción.\n';
for(const p of pairs) {
 md+=`\n## ${p.mode}: detalle comparable\n\nReducción observada de p95: ${fmt(p.p95ReductionPercent)} %. Reducción de errores HTTP: ${fmt(p.errorReductionPercentagePoints)} puntos porcentuales.\n\n| Etapa | Éxitos/s antes | Éxitos/s después | p95 antes ms | p95 después ms | Error antes | Error después |\n|---|---:|---:|---:|---:|---:|---:|\n`;
 for(const [i,a] of p.after.stages.entries()) {const b=p.before.stages[i];assert(b&&b.from===a.from&&b.to===a.to&&b.target===a.target);md+=`| ${a.label}, destino ${a.target} VU | ${fmt(b.successfulPerSecond)} | ${fmt(a.successfulPerSecond)} | ${fmt(b.p95)} | ${fmt(a.p95)} | ${fmt(b.error_rate*100)} % | ${fmt(a.error_rate*100)} % |\n`;}
 md+='\nEl throughput útil cuenta respuestas con contrato válido por segundo; no cuenta fallos como capacidad. Las etapas de estrés son rampas de 60 s, no cargas constantes.\n\n| Operación | p95 antes ms | p95 después ms | n antes | n después |\n|---|---:|---:|---:|---:|\n';
 for(const op of p.after.operations) {const b=p.before.operations.find(x=>x.name===op.name);md+=`| ${op.name} | ${fmt(b?.p95)} | ${fmt(op.p95)} | ${b?.n} | ${op.n} |\n`;}
 md+='\n| Recurso | CPU media antes (% núcleo) | CPU media después | Memoria máx. antes MiB | Memoria máx. después MiB |\n|---|---:|---:|---:|---:|\n';
 for(const [label,suffix] of [['API','app-1'],['PostgreSQL','db-1'],['Generador','k6-run-']]) {
  const b=p.before.resources.find(x=>x.container_name.includes(suffix)),a=p.after.resources.find(x=>x.container_name.includes(suffix));
  md+=`| ${label} | ${fmt(b?.mean_cpu)} | ${fmt(a?.mean_cpu)} | ${fmt(p.before.memory.find(x=>x.container_name===b?.container_name)?.max_bytes/1048576)} | ${fmt(p.after.memory.find(x=>x.container_name===a?.container_name)?.max_bytes/1048576)} |\n`;
 }
 md+=`\n[Grafana antes](${p.before.run.id}-grafana.png) · [Grafana después](${p.after.run.id}-grafana.png) · [Resumen k6 después](${p.after.run.id}-summary.json) · [Métricas y etapas después](${p.after.run.id}-evidence.json).\n`;
 const w=p.after.firstDegradationWindow;
 md+=w?`\nPrimera ventana de 10 s con al menos 10 respuestas que incumple un criterio después de optimizar: ${w.time}, ${w.min_vus}–${w.max_vus} VU muestreados, p95 ${fmt(w.p95)} ms, error ${fmt(w.error_rate*100)} %. Es una frontera exploratoria, no capacidad sostenible exacta.\n`:'\nNo se observó una ventana de 10 s con al menos 10 respuestas que incumpliera los criterios en este perfil; no se extrapola fuera del máximo probado.\n';
}
md+=`\n## Regresiones y riesgos pendientes\n\n- Backend: ${backend.numPassedTests}/${backend.numTotalTests} pruebas aprobadas, incluidas 14 nuevas contra las consultas originales (filtros, paginación, relaciones, comentarios cero/no cero, mapa y límite 1000). [Resultados](optimized-backend-tests.json).\n- Caminos de las tres funciones: ${unit.numPassedTests}/${unit.numTotalTests} aprobadas. [Resultados](optimized-unit-tests.json).\n- Postman: ${regression.assertionsPassed}/${regression.assertions} aserciones, ${regression.requestsPassing}/${regression.requests} solicitudes sin fallas; 0 errores de transporte; smoke ${regression.smoke.passed}/${regression.smoke.total}; 429 y smoke negativo correctos. Permanece únicamente AUTH-01 (API-089), ya presente antes; esta optimización no lo corrige. [Resumen de contratos](regression/api-summary.md).\n- TypeScript y ESLint aprobaron. No se actualizó ninguna dependencia. Las vulnerabilidades y otros hallazgos anteriores no se consideran resueltos.\n\nLa migración requiere pg_trgm disponible y permiso CREATE para instalar la extensión. Los índices ocupan espacio y añaden coste a escrituras; este experimento no cuantifica ese coste. Patrones cortos sin trigramas o muy frecuentes pueden seguir siendo costosos. Los índices normales pueden bloquear escrituras durante su creación: planificar despliegue en un entorno con tráfico; aquí sólo se aplicó en laboratorio, bases de prueba y contratos. La demo no se migró.\n\n[Diagnóstico SQL posterior](diagnostics-optimized.txt) contiene planes representativos separados de la carga. Las consultas por componente no equivalen al tiempo HTTP completo. La mejora se acepta como evidencia local de eficiencia; para capacidad productiva se requieren tráfico real, varias repeticiones, escrituras y recursos representativos.\n`;
if(fs.existsSync(path.join(reports,'recovery-optimized.json'))) {
 const r=read('recovery-optimized.json');md+=`\nRecuperación de salud posterior: ${r.samples.filter(x=>x.status===200).length}/${r.samples.length} respuestas 200 en aproximadamente un minuto. [Muestras](recovery-optimized.json).\n`;
}
md+='\n## Interpretación del límite posterior\n\nEn estrés la API alcanza aproximadamente un núcleo de CPU, mientras PostgreSQL conserva margen; esto apunta a un nuevo límite en la API, sin identificar todavía una función específica mediante profiling. Se conservan [errores P2028 posteriores](optimized-stress-app-errors.txt). La lectura pasó de una transacción por arreglo a una interactiva: además del timeout explícito de 10 s, conserva maxWait=2 s por defecto de Prisma 6 ([documentación oficial](https://www.prisma.io/docs/orm/v6/prisma-client/queries/transactions)). No se igualó ese presupuesto de adquisición con la cola de conexión del arreglo original. Por ello, parte de la menor latencia en estrés puede reflejar rechazos más tempranos; no debe interpretarse como ganancia pura de capacidad. La evidencia principal de aceptación es la carga nominal con cero errores y los contratos conservados. El estrés sigue rechazado por sus propios umbrales.\n';
if(fs.existsSync(path.join(reports,'diagnostics-optimized.txt'))) {
 const d=fs.readFileSync(path.join(reports,'diagnostics-optimized.txt'),'utf8');
 const times=[...d.matchAll(/Execution Time: ([\d.]+) ms/g)].map(m=>Number(m[1]));
 md+='\n## Planes SQL posteriores sin carga\n\n| Componente representativo | Tiempo ms |\n|---|---:|\n';
 for(const [i,label] of ['Conteo ILIKE con índices trigram','Página de búsqueda, 20 reportes sin agregado global','Comentarios de esos 20 IDs (subconsulta equivalente)','Página del mapa, 1000 reportes con índice compuesto','Comentarios de los 1000 IDs del mapa (subconsulta equivalente)'].entries())md+=`| ${label} | ${fmt(times[i])} |\n`;
 md+='\nLos planes confirman uso de índices; no son una traza literal de todas las consultas Prisma. Los nuevos índices ocupan aproximadamente 8.4 MiB en este dataset (2 376 + 4 664 + 1 552 KiB). El coste de escrituras sigue sin medir. No sumar estos componentes como si fueran una medición HTTP; el antes/después comparable está en las cargas k6.\n';
}
fs.writeFileSync(path.join(reports,'optimization-comparison.json'),JSON.stringify({at:new Date().toISOString(),environment:env,change,pairs},null,2));
fs.writeFileSync(path.join(reports,'optimization-comparison.md'),md);
console.log(JSON.stringify(pairs.map(p=>({mode:p.mode,before:p.beforeMetrics,after:p.afterMetrics,p95ReductionPercent:p.p95ReductionPercent})),null,2));
