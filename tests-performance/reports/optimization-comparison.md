# Optimización de consultas: comparación antes/después

La mejora se aplicó sobre el commit `504da54d14b8512309e222665f7189b7e6fba0c7` como cambios locales sin commit nuevo. [Identidad y hashes de las fuentes ejecutadas](optimization-change.json), [cambios de código](optimized-source.patch) y [migración](../../backend/prisma/migrations/20261202233000_optimize_report_reads/migration.sql). El archivo patch no incluye la migración nueva porque aún no está versionada; su contenido y hash se conservan por separado.

## Cambio implementado

Se limita la página antes de agrupar comentarios; sólo se cuentan comentarios para los IDs devueltos. El mapa evita calcular un total que nunca utiliza. Se añadieron índices GIN trigram para título/descripción y un índice compuesto por estado/fecha descendente para el mapa. Los filtros y el formato de respuesta se conservan. La lectura de página, relaciones y conteos utiliza una transacción RepeatableRead con timeout de 10 s, para mantener una instantánea coherente. Es un conjunto de cambios: el experimento mide su efecto combinado, sin atribuir ganancias individuales a cada componente.

## Controles del experimento

Se conservaron el dataset de 50 000 reportes/150 000 comentarios, la misma base y volumen, la imagen PostgreSQL, Node/Prisma/Express, lockfile, pool de 8 conexiones, límites elevados del laboratorio y recursos: API 1 CPU/768 MiB; DB 1 CPU/1 GiB. La imagen del backend cambió para incluir las fuentes y migración. [Entorno original](environment.json) y [optimizado](environment-optimized.json). Los hashes de fuentes dentro de la imagen coinciden con el código local.

El mismo script k6 mantuvo mezcla, pausas, timeouts, etapas y umbrales: p95 < 500 ms; errores HTTP/contrato < 1 %. Hubo preflight de las seis operaciones antes de medir cada versión; la DB quedó caliente en ambos casos. La mezcla es probabilística: las proporciones efectivas y la secuencia no son idénticas. Se trata de una ejecución por perfil y versión; no es una estimación estadística estable ni una prueba de producción.

## Resultados globales

| Perfil | Versión | Solicitudes de carga | p95 ms | p99 ms | Error HTTP | Error contrato | Cumple todos los umbrales |
|---|---|---:|---:|---:|---:|---:|---|
| nominal | antes | 791 | 5001.05 | 5001.33 | 91.15 % | 91.15 % | No |
| nominal | después | 4035 | 136.46 | 205.17 | 0.00 % | 0.00 % | Sí |
| stress | antes | 7966 | 5001.02 | 5001.26 | 98.53 % | 98.53 % | No |
| stress | después | 20979 | 2239.58 | 2384.90 | 22.82 % | 22.82 % | No |

Los percentiles globales provienen de k6. El p95 original cercano a 5 s está censurado por el timeout: no significa que el servidor terminase en ese tiempo. Los errores de contrato incluyen errores HTTP y no se suman. El mayor número de peticiones después es consecuencia del perfil cerrado: al responder más rápido, cada VU completa más ciclos. No es una carga de llegada fija ni un factor de capacidad de producción.

## nominal: detalle comparable

Reducción observada de p95: 97.27 %. Reducción de errores HTTP: 91.15 puntos porcentuales.

| Etapa | Éxitos/s antes | Éxitos/s después | p95 antes ms | p95 después ms | Error antes | Error después |
|---|---:|---:|---:|---:|---:|---:|
| estable 20 VU, destino 20 VU | 0.02 | 19.17 | 5001.05 | 143.23 | 99.37 % | 0.00 % |

El throughput útil cuenta respuestas con contrato válido por segundo; no cuenta fallos como capacidad. Las etapas de estrés son rampas de 60 s, no cargas constantes.

| Operación | p95 antes ms | p95 después ms | n antes | n después |
|---|---:|---:|---:|---:|
| detail | 5001.08 | 48.55 | 73 | 403 |
| health | 5001.02 | 29.46 | 30 | 195 |
| list | 5001.14 | 123.06 | 201 | 1033 |
| map | 5001.03 | 195.96 | 132 | 625 |
| search | 5001.06 | 124.96 | 262 | 1376 |
| stats | 2006.54 | 76.07 | 93 | 403 |

| Recurso | CPU media antes (% núcleo) | CPU media después | Memoria máx. antes MiB | Memoria máx. después MiB |
|---|---:|---:|---:|---:|
| API | 5.57 | 32.08 | 92.35 | 92.75 |
| PostgreSQL | 95.68 | 12.83 | 337.05 | 162.25 |
| Generador | 1.01 | 6.71 | 32.18 | 69.52 |

[Grafana antes](baseline-nominal-2026-12-02T23-07-27-050Z-grafana.png) · [Grafana después](optimized-nominal-2026-12-02T23-33-10-448Z-grafana.png) · [Resumen k6 después](optimized-nominal-2026-12-02T23-33-10-448Z-summary.json) · [Métricas y etapas después](optimized-nominal-2026-12-02T23-33-10-448Z-evidence.json).

No se observó una ventana de 10 s con al menos 10 respuestas que incumpliera los criterios en este perfil; no se extrapola fuera del máximo probado.

## stress: detalle comparable

Reducción observada de p95: 55.22 %. Reducción de errores HTTP: 75.71 puntos porcentuales.

| Etapa | Éxitos/s antes | Éxitos/s después | p95 antes ms | p95 después ms | Error antes | Error después |
|---|---:|---:|---:|---:|---:|---:|
| rampa 1, destino 20 VU | 1.95 | 17.68 | 5001.24 | 127.36 | 29.52 % | 0.00 % |
| rampa 2, destino 50 VU | 0.00 | 49.37 | 5001.01 | 589.95 | 100.00 % | 0.00 % |
| rampa 3, destino 100 VU | 0.00 | 58.10 | 5001.04 | 1333.20 | 100.00 % | 0.00 % |
| rampa 4, destino 200 VU | 0.00 | 57.72 | 5001.02 | 2208.88 | 100.00 % | 9.75 % |
| rampa 5, destino 400 VU | 0.00 | 58.98 | 5001.00 | 2302.45 | 100.00 % | 48.02 % |

El throughput útil cuenta respuestas con contrato válido por segundo; no cuenta fallos como capacidad. Las etapas de estrés son rampas de 60 s, no cargas constantes.

| Operación | p95 antes ms | p95 después ms | n antes | n después |
|---|---:|---:|---:|---:|
| detail | 5001.01 | 2212.40 | 781 | 2073 |
| health | 5001.02 | 2183.19 | 423 | 1092 |
| list | 5001.03 | 2227.29 | 1954 | 5230 |
| map | 5001.05 | 2317.52 | 1209 | 3198 |
| search | 5001.04 | 2240.12 | 2811 | 7302 |
| stats | 2006.45 | 2168.90 | 788 | 2084 |

| Recurso | CPU media antes (% núcleo) | CPU media después | Memoria máx. antes MiB | Memoria máx. después MiB |
|---|---:|---:|---:|---:|
| API | 12.32 | 82.66 | 137.50 | 112.93 |
| PostgreSQL | 95.50 | 35.01 | 298.09 | 164.06 |
| Generador | 4.08 | 16.71 | 128.67 | 179.07 |

[Grafana antes](baseline-stress-2026-12-02T23-12-05-931Z-grafana.png) · [Grafana después](optimized-stress-2026-12-02T23-37-24-642Z-grafana.png) · [Resumen k6 después](optimized-stress-2026-12-02T23-37-24-642Z-summary.json) · [Métricas y etapas después](optimized-stress-2026-12-02T23-37-24-642Z-evidence.json).

Primera ventana de 10 s con al menos 10 respuestas que incumple un criterio después de optimizar: 2026-12-02T23:39:10Z, 42–46 VU muestreados, p95 635.71 ms, error 0.00 %. Es una frontera exploratoria, no capacidad sostenible exacta.

## Regresiones y riesgos pendientes

- Backend: 59/59 pruebas aprobadas, incluidas 14 nuevas contra las consultas originales (filtros, paginación, relaciones, comentarios cero/no cero, mapa y límite 1000). [Resultados](optimized-backend-tests.json).
- Caminos de las tres funciones: 188/188 aprobadas. [Resultados](optimized-unit-tests.json).
- Postman: 390/393 aserciones, 91/92 solicitudes sin fallas; 0 errores de transporte; smoke 6/6; 429 y smoke negativo correctos. Permanece únicamente AUTH-01 (API-089), ya presente antes; esta optimización no lo corrige. [Resumen de contratos](regression/api-summary.md).
- TypeScript y ESLint aprobaron. No se actualizó ninguna dependencia. Las vulnerabilidades y otros hallazgos anteriores no se consideran resueltos.

La migración requiere pg_trgm disponible y permiso CREATE para instalar la extensión. Los índices ocupan espacio y añaden coste a escrituras; este experimento no cuantifica ese coste. Patrones cortos sin trigramas o muy frecuentes pueden seguir siendo costosos. Los índices normales pueden bloquear escrituras durante su creación: planificar despliegue en un entorno con tráfico; aquí sólo se aplicó en laboratorio, bases de prueba y contratos. La demo no se migró.

[Diagnóstico SQL posterior](diagnostics-optimized.txt) contiene planes representativos separados de la carga. Las consultas por componente no equivalen al tiempo HTTP completo. La mejora se acepta como evidencia local de eficiencia; para capacidad productiva se requieren tráfico real, varias repeticiones, escrituras y recursos representativos.

Recuperación de salud posterior: 12/12 respuestas 200 en aproximadamente un minuto. [Muestras](recovery-optimized.json).

## Interpretación del límite posterior

En estrés la API alcanza aproximadamente un núcleo de CPU, mientras PostgreSQL conserva margen; esto apunta a un nuevo límite en la API, sin identificar todavía una función específica mediante profiling. Se conservan [errores P2028 posteriores](optimized-stress-app-errors.txt). La lectura pasó de una transacción por arreglo a una interactiva: además del timeout explícito de 10 s, conserva maxWait=2 s por defecto de Prisma 6 ([documentación oficial](https://www.prisma.io/docs/orm/v6/prisma-client/queries/transactions)). No se igualó ese presupuesto de adquisición con la cola de conexión del arreglo original. Por ello, parte de la menor latencia en estrés puede reflejar rechazos más tempranos; no debe interpretarse como ganancia pura de capacidad. La evidencia principal de aceptación es la carga nominal con cero errores y los contratos conservados. El estrés sigue rechazado por sus propios umbrales.

## Planes SQL posteriores sin carga

| Componente representativo | Tiempo ms |
|---|---:|
| Conteo ILIKE con índices trigram | 10.69 |
| Página de búsqueda, 20 reportes sin agregado global | 0.38 |
| Comentarios de esos 20 IDs (subconsulta equivalente) | 0.50 |
| Página del mapa, 1000 reportes con índice compuesto | 0.96 |
| Comentarios de los 1000 IDs del mapa (subconsulta equivalente) | 4.49 |

Los planes confirman uso de índices; no son una traza literal de todas las consultas Prisma. Los nuevos índices ocupan aproximadamente 8.4 MiB en este dataset (2 376 + 4 664 + 1 552 KiB). El coste de escrituras sigue sin medir. No sumar estos componentes como si fueran una medición HTTP; el antes/después comparable está en las cargas k6.
