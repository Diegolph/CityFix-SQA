# Línea base de rendimiento de CityFix

Fecha: 2 de diciembre de 2026. Commit auditado: `504da54d14b8512309e222665f7189b7e6fba0c7`. No se aplicaron optimizaciones al producto.

El laboratorio y sus supuestos están definidos en [README](../README.md); las versiones, digests y recursos efectivos se conservan en [environment.json](environment.json). API y PostgreSQL tienen un núcleo cada uno. No son resultados de producción ni tráfico real.

## Resultado de los perfiles

SLO fijado antes de medir: p95 < 500 ms; errores HTTP < 1 %; errores de contrato < 1 %. Se excluyen login/logout de los umbrales HTTP. Los timeouts se conservan como errores y latencias censuradas a 5 s; el servidor puede seguir trabajando después de que el cliente abandona.

| Perfil | Peticiones de carga | p95 k6 (ms) | p99 k6 (ms) | Error HTTP | Error contrato | Cumple SLO | Salida k6 |
|---|---:|---:|---:|---:|---:|---|---:|
| nominal | 791 | 5001.05 | 5001.33 | 91.15 % | 91.15 % | No | 99 |
| stress | 7966 | 5001.02 | 5001.26 | 98.53 % | 98.53 % | No | 99 |

Los percentiles de esta tabla proceden del resumen k6. Las siguientes tablas se calculan a partir de las muestras de InfluxDB y pueden variar ligeramente por el estimador de percentiles. El error de contrato incluye los errores HTTP: no se suman ambas tasas.

## nominal: evidencia por operación y etapa

Ejecución: `baseline-nominal-2026-12-02T23-07-27-050Z`. Inicio de escenario aproximado: 2026-12-02T23:07:28.021Z UTC. [Resumen k6](baseline-nominal-2026-12-02T23-07-27-050Z-summary.json), [consultas y muestras agregadas](baseline-nominal-2026-12-02T23-07-27-050Z-evidence.json), [captura real de Grafana](baseline-nominal-2026-12-02T23-07-27-050Z-grafana.png).

| Operación | Solicitudes | Media ms | p95 ms | p99 ms |
|---|---:|---:|---:|---:|
| detail | 73 | 4788.75 | 5001.08 | 5001.33 |
| health | 30 | 4535.63 | 5001.02 | 5001.28 |
| list | 201 | 4621.31 | 5001.14 | 5001.32 |
| map | 132 | 4681.89 | 5001.03 | 5001.32 |
| search | 262 | 4877.62 | 5001.06 | 5001.35 |
| stats | 93 | 1866.08 | 2006.54 | 2021.20 |

| Intervalo | Destino VU | Solicitudes | Solicitudes/s | Éxitos/s | p95 ms | Error HTTP | Incumple |
|---|---:|---:|---:|---:|---:|---:|---|
| estable 20 VU (30–210 s) | 20 | 638 | 3.54 | 0.02 | 5001.05 | 99.37 % | Sí |

El cociente solicitudes/segundo incluye respuestas fallidas. Las etapas de estrés son rampas, no mesetas: su destino no es una capacidad sostenible.

| Contenedor | CPU media (% núcleo) | CPU máxima muestreada | Memoria máxima MiB |
|---|---:|---:|---:|
| cityfix-sqa-perf-app-1 | 5.57 | 22.79 | 92.35 |
| cityfix-sqa-perf-db-1 | 95.68 | 98.33 | 337.05 |
| cityfix-sqa-perf-k6-run-7a02a94f16d5 | 1.01 | 1.90 | 32.18 |

Conexiones PostgreSQL máximas observadas: 16. La media de CPU cubre el escenario y su breve cierre; Telegraf toma muestras cada 5 s.

Primera ventana de 10 s con al menos 10 respuestas que incumple algún criterio: 2026-12-02T23:07:30Z, concurrencia muestreada 1–7 VU, p95 2296.57 ms y errores 0.00 %. Es una frontera exploratoria observada; no demuestra un límite exacto ni separa efectos acumulados de cola.

Estados HTTP contabilizados: 0 (sin respuesta HTTP/timeout): 636; 200: 70; 500: 85.

## stress: evidencia por operación y etapa

Ejecución: `baseline-stress-2026-12-02T23-12-05-931Z`. Inicio de escenario aproximado: 2026-12-02T23:12:07.028Z UTC. [Resumen k6](baseline-stress-2026-12-02T23-12-05-931Z-summary.json), [consultas y muestras agregadas](baseline-stress-2026-12-02T23-12-05-931Z-evidence.json), [captura real de Grafana](baseline-stress-2026-12-02T23-12-05-931Z-grafana.png).

| Operación | Solicitudes | Media ms | p95 ms | p99 ms |
|---|---:|---:|---:|---:|
| detail | 781 | 4931.75 | 5001.01 | 5001.20 |
| health | 423 | 4925.14 | 5001.02 | 5001.19 |
| list | 1954 | 4952.07 | 5001.03 | 5001.24 |
| map | 1209 | 4960.56 | 5001.05 | 5001.26 |
| search | 2811 | 4977.73 | 5001.04 | 5001.32 |
| stats | 788 | 1968.95 | 2006.45 | 2027.95 |

| Intervalo | Destino VU | Solicitudes | Solicitudes/s | Éxitos/s | p95 ms | Error HTTP | Incumple |
|---|---:|---:|---:|---:|---:|---:|---|
| rampa 1 (0–60 s) | 20 | 166 | 2.77 | 1.95 | 5001.24 | 29.52 % | Sí |
| rampa 2 (60–120 s) | 50 | 385 | 6.42 | 0.00 | 5001.01 | 100.00 % | Sí |
| rampa 3 (120–180 s) | 100 | 835 | 13.92 | 0.00 | 5001.04 | 100.00 % | Sí |
| rampa 4 (180–240 s) | 200 | 1692 | 28.20 | 0.00 | 5001.02 | 100.00 % | Sí |
| rampa 5 (240–300 s) | 400 | 3363 | 56.05 | 0.00 | 5001.00 | 100.00 % | Sí |

El cociente solicitudes/segundo incluye respuestas fallidas. Las etapas de estrés son rampas, no mesetas: su destino no es una capacidad sostenible.

| Contenedor | CPU media (% núcleo) | CPU máxima muestreada | Memoria máxima MiB |
|---|---:|---:|---:|
| cityfix-sqa-perf-app-1 | 12.32 | 41.43 | 137.50 |
| cityfix-sqa-perf-db-1 | 95.50 | 104.86 | 298.09 |
| cityfix-sqa-perf-k6-run-1ba0401e793d | 4.08 | 15.94 | 128.67 |

Conexiones PostgreSQL máximas observadas: 16. La media de CPU cubre el escenario y su breve cierre; Telegraf toma muestras cada 5 s.

Primera ventana de 10 s con al menos 10 respuestas que incumple algún criterio: 2026-12-02T23:12:10Z, concurrencia muestreada 1–4 VU, p95 716.57 ms y errores 0.00 %. Es una frontera exploratoria observada; no demuestra un límite exacto ni separa efectos acumulados de cola.

Estados HTTP contabilizados: 0 (sin respuesta HTTP/timeout): 7079; 200: 117; 500: 770.

## Comprobación del arnés y límites

Después del estrés, la comprobación de salud obtuvo 12/12 respuestas HTTP 200 con SELECT 1 correcto durante aproximadamente un minuto. Primera respuesta válida: 2026-12-02T23:18:00.002Z (57.55 ms). Esto prueba recuperación de salud/DB en ese intervalo, no cumplimiento del SLO bajo nueva carga. [Muestras de recuperación](recovery.json). El preflight posterior repite las seis operaciones; sus resultados se enumeran abajo.

- baseline-preflight-2026-12-02T23-06-52-686Z: 42 operaciones de carga, p95 Influx 382.04 ms, salida 0.
- baseline-preflight-2026-12-02T23-19-14-564Z: 36 operaciones de carga, p95 Influx 387.53 ms, salida 0.

El primer intento de preflight no inició usuarios al usar una rampa de 0 a 1 VU; sólo ejecutó login/logout. Se conserva como incidencia del arnés y se excluye de resultados de rendimiento. Se corrigió a un VU constante y se añadió una condición de al menos una solicitud exitosa para evitar un aprobado sin carga. Las exportaciones omiten los datos de sesión de setup; no publicar credenciales ni tokens.

Una sola ejecución por perfil, mezcla probabilística, datos sintéticos repetidos y host compartido limitan la generalización. Los percentiles altos con timeouts de 5 s son un límite observado por el cliente, no la duración final de las consultas. El generador comparte host; su CPU y memoria figuran para evaluar su interferencia. No se certifican escrituras, login concurrente, móvil, UI, WAN ni estabilidad prolongada.

## Diagnóstico de las consultas

[Consultas activas](nominal-db-activity.txt) y [planes EXPLAIN ANALYZE](diagnostics.txt) confirman recorridos secuenciales para ILIKE y agregados de comentarios. La saturación de CPU de PostgreSQL y el bajo consumo del generador respaldan un cuello de botella en DB para este escenario. Los [errores P2024/P2028](stress-app-errors.txt) muestran espera por conexiones/transacciones, asociada a esa saturación.

| Plan representativo sin carga concurrente | Tiempo SQL ms |
|---|---:|
| Conteo de búsqueda bache | 151.31 |
| Búsqueda de 20 reportes con agregado de comentarios | 214.18 |
| Mapa de 1000 reportes con agregado de comentarios | 284.08 |

El plan del mapa utiliza trabajadores paralelos que comparten el núcleo asignado a PostgreSQL. Estos tiempos omiten otras consultas de relaciones y serialización; no equivalen al tiempo HTTP completo ni prueban una ganancia después de optimizar.

## Siguiente comparación

Se revisaron las consultas conservadas en `nominal-db-activity.txt` y los planes de `diagnostics.txt`: búsqueda ILIKE sobre texto sin índice especializado, agregado de comentarios y ordenación del mapa. Los planes representativos se ejecutan fuera de las cargas y no equivalen al tiempo HTTP completo. El mapa también obtiene un total que descarta. Seleccionar una corrección localizada, verificar contratos y repetir el mismo perfil con calentamiento y recursos equivalentes. La mejora y sus resultados antes/después siguen pendientes; no se atribuye ninguna ganancia aún.
