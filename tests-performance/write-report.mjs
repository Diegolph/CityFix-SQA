import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),reports=path.join(dir,'reports');
const results=JSON.parse(fs.readFileSync(path.join(reports,'performance-summary.json'))).filter(x=>x.run.id.startsWith('baseline-'));
const valid=results.filter(x=>x.overall?.n>0);
const measured=valid.filter(x=>x.run.mode!=='preflight');
const fmt=(v,n=2)=>Number.isFinite(v)?v.toFixed(n):'—';
let md=`# Línea base de rendimiento de CityFix\n\nFecha: 2 de diciembre de 2026. Commit auditado: \`504da54d14b8512309e222665f7189b7e6fba0c7\`. No se aplicaron optimizaciones al producto.\n\nEl laboratorio y sus supuestos están definidos en [README](../README.md); las versiones, digests y recursos efectivos se conservan en [environment.json](environment.json). API y PostgreSQL tienen un núcleo cada uno. No son resultados de producción ni tráfico real.\n\n## Resultado de los perfiles\n\nSLO fijado antes de medir: p95 < 500 ms; errores HTTP < 1 %; errores de contrato < 1 %. Se excluyen login/logout de los umbrales HTTP. Los timeouts se conservan como errores y latencias censuradas a 5 s; el servidor puede seguir trabajando después de que el cliente abandona.\n\n| Perfil | Peticiones de carga | p95 k6 (ms) | p99 k6 (ms) | Error HTTP | Error contrato | Cumple SLO | Salida k6 |\n|---|---:|---:|---:|---:|---:|---|---:|\n`;
for(const x of measured) {
 const s=JSON.parse(fs.readFileSync(path.join(reports,`${x.run.id}-summary.json`))),m=s.metrics;
 const latency=m['http_req_duration{phase:workload}'],err=m['http_req_failed{phase:workload}'];
 const pass=Object.values(m).every(v=>Object.values(v.thresholds||{}).every(t=>t.ok));
 md+=`| ${x.run.mode} | ${x.overall.n} | ${fmt(latency.values['p(95)'])} | ${fmt(latency.values['p(99)'])} | ${fmt(err.values.rate*100)} % | ${fmt(m.contract_errors.values.rate*100)} % | ${pass?'Sí':'No'} | ${x.run.exit} |\n`;
}
md+='\nLos percentiles de esta tabla proceden del resumen k6. Las siguientes tablas se calculan a partir de las muestras de InfluxDB y pueden variar ligeramente por el estimador de percentiles. El error de contrato incluye los errores HTTP: no se suman ambas tasas.\n';
for(const x of measured) {
 md+=`\n## ${x.run.mode}: evidencia por operación y etapa\n\nEjecución: \`${x.run.id}\`. Inicio de escenario aproximado: ${new Date(x.epoch).toISOString()} UTC. [Resumen k6](${x.run.id}-summary.json), [consultas y muestras agregadas](${x.run.id}-evidence.json), [captura real de Grafana](${x.run.id}-grafana.png).\n\n| Operación | Solicitudes | Media ms | p95 ms | p99 ms |\n|---|---:|---:|---:|---:|\n`;
 for(const o of x.operations)md+=`| ${o.name} | ${o.n} | ${fmt(o.mean)} | ${fmt(o.p95)} | ${fmt(o.p99)} |\n`;
 md+='\n| Intervalo | Destino VU | Solicitudes | Solicitudes/s | Éxitos/s | p95 ms | Error HTTP | Incumple |\n|---|---:|---:|---:|---:|---:|---:|---|\n';
 for(const w of x.stages)md+=`| ${w.label} (${w.from}–${w.to} s) | ${w.target} | ${w.n} | ${fmt(w.requestsPerSecond)} | ${fmt(w.successfulPerSecond)} | ${fmt(w.p95)} | ${fmt(w.error_rate*100)} % | ${w.violatesSLO?'Sí':'No'} |\n`;
 md+='\nEl cociente solicitudes/segundo incluye respuestas fallidas. Las etapas de estrés son rampas, no mesetas: su destino no es una capacidad sostenible.\n\n| Contenedor | CPU media (% núcleo) | CPU máxima muestreada | Memoria máxima MiB |\n|---|---:|---:|---:|\n';
 for(const c of x.resources)md+=`| ${c.container_name} | ${fmt(c.mean_cpu)} | ${fmt(c.max_cpu)} | ${fmt((x.memory.find(m=>m.container_name===c.container_name)?.max_bytes||0)/1048576)} |\n`;
 md+=`\nConexiones PostgreSQL máximas observadas: ${x.connections[0]?.max_connections??'sin muestra'}. La media de CPU cubre el escenario y su breve cierre; Telegraf toma muestras cada 5 s.\n`;
 if(x.firstDegradationWindow) {const w=x.firstDegradationWindow;md+=`\nPrimera ventana de 10 s con al menos 10 respuestas que incumple algún criterio: ${w.time}, concurrencia muestreada ${w.min_vus}–${w.max_vus} VU, p95 ${fmt(w.p95)} ms y errores ${fmt(w.error_rate*100)} %. Es una frontera exploratoria observada; no demuestra un límite exacto ni separa efectos acumulados de cola.\n`;}
 md+='\nEstados HTTP contabilizados: '+x.statuses.map(s=>`${s.status==='0'?'0 (sin respuesta HTTP/timeout)':s.status}: ${s.n}`).join('; ')+'.\n';
}
md+='\n## Comprobación del arnés y límites\n\n';
if(fs.existsSync(path.join(reports,'recovery.json'))) {
 const recovery=JSON.parse(fs.readFileSync(path.join(reports,'recovery.json'))),good=recovery.samples.filter(s=>s.status===200&&s.body?.status==='ok');
 md+=`Después del estrés, la comprobación de salud obtuvo ${good.length}/${recovery.samples.length} respuestas HTTP 200 con SELECT 1 correcto durante aproximadamente un minuto. Primera respuesta válida: ${good[0]?.started??'ninguna'} (${fmt(good[0]?.durationMs)} ms). Esto prueba recuperación de salud/DB en ese intervalo, no cumplimiento del SLO bajo nueva carga. [Muestras de recuperación](recovery.json). El preflight posterior repite las seis operaciones; sus resultados se enumeran abajo.\n\n`;
}
for(const x of valid.filter(x=>x.run.mode==='preflight'))md+=`- ${x.run.id}: ${x.overall.n} operaciones de carga, p95 Influx ${fmt(x.overall.p95)} ms, salida ${x.run.exit}.\n`;
md+='\nEl primer intento de preflight no inició usuarios al usar una rampa de 0 a 1 VU; sólo ejecutó login/logout. Se conserva como incidencia del arnés y se excluye de resultados de rendimiento. Se corrigió a un VU constante y se añadió una condición de al menos una solicitud exitosa para evitar un aprobado sin carga. Las exportaciones omiten los datos de sesión de setup; no publicar credenciales ni tokens.\n\nUna sola ejecución por perfil, mezcla probabilística, datos sintéticos repetidos y host compartido limitan la generalización. Los percentiles altos con timeouts de 5 s son un límite observado por el cliente, no la duración final de las consultas. El generador comparte host; su CPU y memoria figuran para evaluar su interferencia. No se certifican escrituras, login concurrente, móvil, UI, WAN ni estabilidad prolongada.\n\n## Siguiente comparación\n\nInvestigar las consultas conservadas en `nominal-db-activity.txt` y los planes de `diagnostics.txt`: búsqueda ILIKE sobre texto sin índice especializado, agregado de comentarios y ordenación del mapa. Los planes representativos se ejecutan fuera de las cargas y no equivalen al tiempo HTTP completo. El mapa también obtiene un total que descarta. Seleccionar una corrección localizada, verificar contratos y repetir el mismo perfil con calentamiento y recursos equivalentes. La mejora y sus resultados antes/después siguen pendientes; no se atribuye ninguna ganancia aún.\n';
if(fs.existsSync(path.join(reports,'diagnostics.txt'))) {
 const timings=[...fs.readFileSync(path.join(reports,'diagnostics.txt'),'utf8').matchAll(/Execution Time: ([\d.]+) ms/g)].map(x=>Number(x[1]));
 let diagnosis='## Diagnóstico de las consultas\n\n[Consultas activas](nominal-db-activity.txt) y [planes EXPLAIN ANALYZE](diagnostics.txt) confirman recorridos secuenciales para ILIKE y agregados de comentarios. La saturación de CPU de PostgreSQL y el bajo consumo del generador respaldan un cuello de botella en DB para este escenario. Los [errores P2024/P2028](stress-app-errors.txt) muestran espera por conexiones/transacciones, asociada a esa saturación.\n\n| Plan representativo sin carga concurrente | Tiempo SQL ms |\n|---|---:|\n';
 for(const [i,label] of ['Conteo de búsqueda bache','Búsqueda de 20 reportes con agregado de comentarios','Mapa de 1000 reportes con agregado de comentarios'].entries())diagnosis+=`| ${label} | ${fmt(timings[i])} |\n`;
 diagnosis+='\nEl plan del mapa utiliza trabajadores paralelos que comparten el núcleo asignado a PostgreSQL. Estos tiempos omiten otras consultas de relaciones y serialización; no equivalen al tiempo HTTP completo ni prueban una ganancia después de optimizar.\n\n';
 md=md.replace('## Siguiente comparación',diagnosis+'## Siguiente comparación').replace('Investigar las consultas conservadas','Se revisaron las consultas conservadas');
}
fs.writeFileSync(path.join(reports,'performance-baseline.md'),md);console.log('Informe de línea base generado.');
