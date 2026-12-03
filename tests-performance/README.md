# CityFix · laboratorio de rendimiento SQA

Conserva la línea base del backend original y la comparación con la optimización de consultas de reportes. El escenario es una hipótesis académica reproducible, no una estimación del tráfico real. Las pruebas sólo apuntan al contenedor `app` de este proyecto Compose.

La [línea base](reports/performance-baseline.md) conserva el estado anterior. La [comparación antes/después](reports/optimization-comparison.md) identifica las fuentes modificadas, controles, regresiones y resultados de la mejora. Los hallazgos de seguridad previos siguen pendientes.

## Preparación y ejecución

Desde la raíz de CityFix, con Docker Desktop iniciado:

Esta secuencia vuelve a medir la versión optimizada y conserva cada run por fecha/ID, pero actualiza los agregados y las muestras de recuperación posteriores. Respaldar esos resúmenes si se desea conservar exactamente una entrega previa. Para leer el portafolio no hace falta ejecutar carga ni iniciar Grafana; las capturas están guardadas.

```powershell
node tests-performance/lab.mjs up
node tests-performance/lab.mjs seed
node tests-performance/lab.mjs run preflight
node tests-performance/lab.mjs run nominal
node tests-performance/lab.mjs run stress
node tests-performance/recovery.mjs optimized
node tests-performance/lab.mjs run preflight
node tests-performance/lab.mjs diagnose-optimized > tests-performance/reports/diagnostics-optimized.txt
node tests-performance/collect-results.mjs
node tests-performance/compare-results.mjs
node tests-performance/verify-evidence.mjs
```

`up` crea las credenciales aleatorias en `.runtime/perf.env` (ignorado), construye el Dockerfile con el código actual en la imagen `cityfix-sqa-perf:optimized` y provisiona Grafana. La imagen original `cityfix-sqa-perf:baseline` se conserva localmente. `seed` es idempotente y rechaza cualquier base cuyo nombre no sea `cityfix_sqa_perf`. No borra datos. La demo en el puerto 3000 y su base siguen separadas.

Los nuevos runs se identifican por la imagen de la API y registran su ID y el hash del script k6. Para repetir la comparación posterior: `node tests-performance/record-environment.mjs optimized`, `node tests-performance/capture-change.mjs`, los mismos preflight/nominal/stress y luego `node tests-performance/collect-results.mjs`, `node tests-performance/compare-results.mjs` y `node tests-performance/verify-evidence.mjs`. `write-report.mjs` genera exclusivamente el informe de la línea base anterior. La reproducción del antes requiere las fuentes del commit original y una base sin la nueva migración: cambiar sólo la etiqueta de la imagen después de migrar la DB no reproduce la línea base.

La mejora cambia lecturas paginadas, elimina un total no usado por el mapa y agrega índices. La migración `20261202233000_optimize_report_reads` requiere `pg_trgm` y permiso para instalar su extensión; se aplica al arrancar el contenedor de laboratorio. La transacción de lectura usa RepeatableRead y timeout de 10 s. Los índices cuestan espacio y trabajo en escrituras, aspectos que esta carga de lectura no mide. La creación normal de índices puede bloquear escrituras; planificar su despliegue con tráfico. [Soporte de índices ILIKE y limitaciones de patrones cortos en PostgreSQL 16](https://www.postgresql.org/docs/16/pgtrgm.html).

API: http://127.0.0.1:3200/api/health. Grafana: http://127.0.0.1:3001/d/cityfix-sqa/cityfix (usuario `sqa`; contraseña local en `.runtime/perf.env`). No publicar ese archivo. InfluxDB sólo se expone en loopback, sin autenticación, para este laboratorio local. Telegraf tiene acceso al socket Docker para medir contenedores; el montaje `ro` no limita los métodos de la API Docker. No reutilizar esta configuración en servidores compartidos. Para detener sin perder datos: `node tests-performance/lab.mjs stop`.

## Configuración controlada

- API: Node 22 Alpine, `NODE_ENV=production`, bcrypt 12, 1 CPU, 768 MiB, pool Prisma de 8 conexiones y espera de pool de 10 s.
- PostgreSQL 16 Alpine: 1 CPU, 1 GiB; base y volumen exclusivos.
- Dataset: 50 000 reportes, 150 000 comentarios, 50 000 eventos de estado, 1 000 ciudadanos sintéticos más admin/operador, seis categorías del seed original. Cada reporte tiene ubicación; el mapa devuelve su máximo de 1 000. Descripciones repetidas sintéticas y distribución uniforme de estados/categorías: limitación de representatividad.
- Imágenes con versión explícita; sus identificadores/digests se conservan en la evidencia de entorno. Los tags pueden cambiar: usar los digests registrados para réplica exacta.
- Se elevan API_RATE_LIMIT_MAX a 1 000 000/min y AUTH_RATE_LIMIT_MAX a 1 000/15 min únicamente aquí. El valor original de 300/min para una única IP impediría medir capacidad. Estas cifras no certifican el despliegue con la política original; el comportamiento 429 ya tiene evidencia funcional.
- Autenticación: login admin una vez por ejecución; token compartido para lecturas; logout al terminar. No se mide capacidad de login, bcrypt concurrente, escrituras, subida de imágenes, frontend, móvil o red WAN. La creación de refresh token ocurre sólo en setup.

## Perfiles y criterios definidos antes de ejecutar

La mezcla probabilística contiene búsqueda `q=bache` 35 %, listado 25 %, mapa 15 %, detalle aleatorio 10 %, estadísticas de estado 10 % y salud con DB 5 %. Los porcentajes reales varían con el muestreo. Perfil cerrado: cada VU espera la respuesta y luego piensa 1 s en nominal o 0.5 s en estrés; VU no equivale a solicitudes por segundo. Timeout HTTP: 5 s; ramp-down y parada permiten 10 s adicionales.

| Perfil | Etapas | Propósito |
|---|---|---|
| Preflight | 12 s, 1 VU; recorre las seis operaciones | Validar datos, contratos y telemetría |
| Nominal | 30 s 0→20 VU, 180 s a 20, 30 s 20→0 | Evaluar carga sostenida |
| Estrés | Cinco rampas de 60 s hasta 20, 50, 100, 200 y 400 VU; 30 s a cero | Localizar degradación y recuperación |

SLO académico: p95 HTTP < 500 ms y errores HTTP < 1 %, con errores de contrato < 1 %. Son criterios de esta auditoría, pendientes de validación con el dueño del producto. Login/logout se excluyen del SLO HTTP mediante `phase:workload`. Un cuerpo inválido con HTTP 200 se contabiliza como error de contrato. `k6` conserva un código de salida no cero cuando incumple umbrales; no equivale a fallo del arnés.

El punto de degradación se informa por intervalo observado, cuando p95 ≥ 500 ms o errores ≥ 1 %. Las etapas son rampas: su destino no es concurrencia constante ni una capacidad exacta. Si no se observa caída total, no se afirma haberla observado. La comparación antes/después debe usar el mismo entorno, dataset, límites, mezcla y duración, con nuevas ejecuciones identificadas y calentamiento equivalente.

## Evidencia y límites

`reports/` conserva resumen k6, inicio/fin y código de salida, consultas agregadas de Influx y capturas reales de Grafana. El recolector usa muestras individuales de Influx para percentiles por operación/etapa y ventanas de 10 s; puede diferir ligeramente del estimador del resumen k6. El gráfico muestra p95 por ventanas de 5 s, no el percentil global. Telegraf mide cada 5 s; puede omitir picos menores. CPU 100 % representa aproximadamente un núcleo ocupado. Los demás procesos y la telemetría comparten Docker Desktop con la API y DB: no extrapolar capacidad a producción.

El generador y la API comparten host; conservar consumo del generador para descartar que éste sea el límite. La prueba no demuestra disponibilidad prolongada ni recuperación ante fallos. Un solo experimento por perfil es exploratorio; repetir varias veces para una estimación estable o una comparación antes/después defendible.

Fuentes primarias: [salida k6 a InfluxDB](https://grafana.com/docs/k6/latest/results-output/real-time/influxdb/), [umbrales k6](https://grafana.com/docs/k6/latest/using-k6/thresholds/), [provisión Grafana](https://grafana.com/docs/grafana/latest/administration/provisioning/).
