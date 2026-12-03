# Dictamen técnico final de calidad — CityFix

**Fecha:** 2 de diciembre de 2026, America/Mexico_City. **Tipo:** auditoría académica de calidad del backend REST. **Marco:** [matriz ISO/IEC 25010:2011](matriz-iso25010.md), con edición y límites declarados. **Línea base:** `504da54d14b8512309e222665f7189b7e6fba0c7`. **Mejora posterior:** cambios locales identificados por [hashes de fuentes y versión de imagen](../../tests-performance/reports/optimization-change.json); en el momento de medir no existía un commit de cierre; el historial de la rama identifica su versionado posterior.

## Opinión técnica

**Se considera apto para una demostración académica controlada del backend, con datos sintéticos y restricciones documentadas. No se recomienda su liberación a producción con los hallazgos actuales.**

La decisión se sustenta en contratos y pruebas repetibles, análisis estático con revisión manual y una mejora medible de rendimiento. La carga nominal posterior cumple los criterios fijados para el laboratorio. Sin embargo, permanece un fallo de autenticación confirmado por HTTP, se aceptan imágenes truncadas, existen dependencias afectadas pendientes de atención y el estrés sigue incumpliendo los umbrales. Esta opinión no certifica el producto ni garantiza una calificación del curso: distingue la calidad de la evidencia de auditoría de la calidad del software auditado.

## Objeto, versiones y exclusiones

Se examinaron fuentes del backend y schemas compartidos, complejidad de tres funciones, estructura de módulos, dependencias, contratos HTTP y lecturas bajo carga. La línea base estática y sus hashes se conservan sin sustituirlos por resultados del código optimizado. El cambio posterior modifica consultas de reportes y agrega índices; no actualiza dependencias. El lock del producto conserva SHA-256 `6e07016cbacbaba584d59711c252326efa433168974d876596c6f394c5c21bb5`.

Quedan fuera de esta opinión la experiencia web/móvil, accesibilidad, pruebas de aceptación con ciudadanos, instalación limpia en otra máquina, ejecución completa de CI remoto, TLS de producción, pruebas de intrusión exhaustivas, alta disponibilidad, restauración de respaldos y desempeño de escrituras. La existencia de archivos o workflows para esas tareas no se presenta como ejecución de esta auditoría.

## Fundamentos por dimensión de la rúbrica

### Inspección estática y métricas

El inventario de línea base contiene 155 funciones en 38 archivos del backend. Se seleccionaron las siguientes, incluyendo el empate del tercer lugar:

| Función | Nodos | Aristas | Componentes | V(G)=E−N+2P | Base factible seleccionada |
|---|---:|---:|---:|---:|---:|
| errorHandler | 26 | 35 | 1 | 11 | Rango 10 |
| reportService.changeStatus | 17 | 24 | 1 | 9 | Rango 9 |
| isRealImage | 13 | 18 | 1 | 7 | Rango 7 |

Los [grafos y cálculos](../../metrics-static/README.md) explicitan la política de operadores lógicos/accesos opcionales. En errorHandler, condiciones acopladas limitan el conjunto factible modelado; V(G)=11 sintáctico no autoriza a inventar un undécimo camino independiente. Se distingue la traza inferida del grafo de una instrumentación dinámica de predicados.

La [inspección estructural](../../metrics-static/reports/structure-diagnosis.md) analiza 47 módulos y 100 dependencias internas de ejecución, sin ciclos de más de un módulo en ese grafo. El proxy CBO de auth.service es 9 y el de report.service 8. La adaptación modular de cohesión distingue afinidad local y recursos importados. La única clase propia es AppError; sin pares de métodos de instancia comparables, LCOM1 es N/A. No se fabricaron clases ni se interpretó un cero trivial como cohesión perfecta. Si el docente exige exclusivamente métricas CK de clases con métodos de instancia, esta limitación de aplicabilidad debe revisarse con él; el análisis modular no se disfraza de CK clásico.

El [análisis de deuda](../../metrics-static/reports/technical-debt-summary.md) encontró cero avisos con el perfil ESLint existente y ocho con SonarJS/límites ampliados: dos observaciones de mantenibilidad, un hotspot CORS y cinco avisos revisados como falsos positivos o decisiones contextualizadas. No son ocho defectos confirmados. jscpd detectó cero clones a 50 tokens/5 líneas; al reducir a 30 tokens/3 líneas detectó uno, de 38 tokens, equivalente al 0.49 % de las líneas elegibles de esa ejecución.

El filtro de dependencias backend/shared de producción señaló cinco entradas altas de paquetes, originadas en tres avisos directos y propagadas por dependencias. No son cinco explotaciones remotas demostradas. El contraste con los mantenedores detectó además avisos que afectan a Multer y que npm audit no señaló. Los cuatro registros críticos del monorepo completo pertenecen al alcance de desarrollo/herramientas; el arnés Newman se audita por separado. No deben sumarse alcances solapados ni ocultarse sus condiciones de exposición. [Revisión y fuentes](../../metrics-static/reports/technical-debt-review.md).

### Arnés funcional

El [arnés de caja blanca](../../tests-functional/reports/unit-summary.md) aprobó 188/188 pruebas: 42 de errores, 123 de cambios de estado y 23 de firmas de imagen. En los rangos de las tres funciones se cubrieron todas las sentencias y contadores V8 de rama registrados. Esto no demuestra cobertura total del backend, todos los caminos factibles ni MC/DC. Las pruebas de firmas que caracterizan el comportamiento actual pueden aprobar y, a la vez, revelar una validación insuficiente.

Tras optimizar, se aprobaron 59/59 pruebas del backend, incluidas 14 nuevas que comparan las consultas anteriores y posteriores para filtros, paginación, relaciones, comentarios y el mapa de hasta 1 000 reportes. Las 188 pruebas de caminos continuaron aprobando; TypeScript y ESLint aprobaron. La cobertura inicial de 97.78 % de sentencias y 93.07 % de ramas corresponde a 45 pruebas anteriores, no a una nueva medición global de cobertura después del cambio.

La [regresión Postman/smoke](../../tests-performance/reports/regression/api-summary.md) ejecutó 92 solicitudes sobre 28/28 operaciones declaradas: 390/393 aserciones aprobadas y cero errores de transporte. Las tres aserciones fallidas pertenecen al único caso API-089/AUTH-01: contraseñas distintas después del byte 72 autentican la misma cuenta. Se conserva el 200 observado frente al 401 esperado. Smoke aprobó 6/6; la secuencia de rate limit fue 401/401/401/429 y el smoke con servidor ausente falló como correspondía. No se oculta la salida no cero de Newman ni se declara una suite API totalmente aprobada.

### Rendimiento y observabilidad

El laboratorio aislado utiliza PostgreSQL 16, API con Node 22, InfluxDB, Telegraf y Grafana. API: un núcleo y 768 MiB; DB: un núcleo y 1 GiB; pool de ocho conexiones. Dataset: 50 000 reportes, 150 000 comentarios y 50 000 eventos de estado, con usuarios sintéticos. Los límites de solicitudes se elevaron únicamente en el laboratorio, porque el límite original de 300/min para una sola IP habría medido la política de acceso en lugar de la capacidad.

Se fijó antes de ejecutar: p95 < 500 ms y errores HTTP/contrato < 1 %. El nominal sube a 20 VU, sostiene esa carga tres minutos y desciende; el estrés usa rampas de un minuto hasta 20, 50, 100, 200 y 400 VU. Son perfiles cerrados, con pausas de 1 s/0.5 s y timeout HTTP de 5 s. No equivalen a una llegada constante ni a tráfico real validado.

| Perfil / versión | Solicitudes | p95 ms | Errores HTTP | Criterios |
|---|---:|---:|---:|---|
| Nominal anterior | 791 | 5 001.05 | 91.15 % | No cumple |
| Nominal optimizado | 4 035 | 136.46 | 0 % | Cumple en este laboratorio |
| Estrés anterior | 7 966 | 5 001.02 | 98.53 % | No cumple |
| Estrés optimizado | 20 979 | 2 239.58 | 22.82 % | No cumple |

Las consultas activas y EXPLAIN ANALYZE mostraron búsquedas secuenciales y agregación de comentarios antes de limitar resultados. La intervención pagina primero, cuenta comentarios sólo para los IDs devueltos, evita el total descartado por el mapa y agrega índices trigram y de estado/fecha. Se mide el efecto combinado; no se atribuye una ganancia individual a cada cambio.

La reducción nominal observada del p95 es **97.27 %**, con cero errores. El throughput útil durante los 180 s estables pasó de 0.02 a 19.17 respuestas válidas/s; la CPU media de DB en el nominal completo pasó de 95.68 % a 12.83 % de un núcleo. Al responder más rápido, cada VU completa más ciclos; el incremento de solicitudes no es un factor directo de capacidad productiva.

En estrés posterior la primera ventana rechazada se observó con 42–46 VU muestreados. La API llega aproximadamente a un núcleo mientras DB conserva margen; no se perfiló una función específica para atribuirle esa saturación. Persisten errores P2028. La nueva transacción interactiva añade un presupuesto de adquisición por defecto de 2 s, distinto de la cola del arreglo original: rechazos más tempranos influyen en los percentiles de estrés. Por eso la aceptación se fundamenta en el nominal sin errores, no en interpretar la menor latencia de respuestas fallidas como capacidad ganada.

La recuperación posterior produjo 12/12 respuestas de salud correctas y un preflight de 66/66 operaciones correctas. No acredita recuperación de respaldos ni estabilidad prolongada. La [comparación completa](../../tests-performance/reports/optimization-comparison.md) conserva resúmenes, etapas, recursos, hashes, planes SQL y capturas reales antes/después. Se verificó la concordancia de conteos k6/Influx y que los reportes no contengan credenciales generadas.

## Deuda residual y prioridades

| Prioridad propuesta | Pendiente | Criterio para cerrar |
|---|---|---|
| Antes de producción | AUTH-01: aceptación de contraseñas distintas tras el byte 72. | Corrección revisada; API-089 debe devolver 401 y toda la regresión de autenticación conservar su contrato. |
| Antes de producción | DEP-02/Multer y otros avisos de dependencias según alcanzabilidad. | Actualizaciones compatibles, revisión de avisos, nuevo audit por alcance y regresiones de carga/archivos; no sólo ausencia de una alerta. |
| Antes de producción | IMG-01: imágenes truncadas aceptadas. | Validación suficiente del formato; casos HTTP y unitarios que rechacen truncados y acepten imágenes válidas. |
| Capacidad del escenario | PERF-01/02: incumplimiento bajo estrés y saturación posterior de API. | Perfilar CPU/colas, definir carga de negocio y repetir ensayos; no ampliar recursos o tiempos sin documentar el cambio de condiciones. |
| Requisitos / mantenimiento | RULE-01, mapper STR-01, ternario DEBT-02, complejidad DEBT-01 y política CORS. | Acuerdo de requisitos o cambio localizado, pruebas y nueva revisión de la métrica correspondiente. |
| Operación | Instalación limpia, TLS, observabilidad prolongada, respaldos/restauración y aceptación de usuarios. | Ensayos específicos con criterios y evidencias. Son pendientes, no aprobados por ausencia de fallos. |

Las prioridades son una propuesta técnica, no una clasificación CVSS. Los índices requieren pg_trgm, permisos y espacio; pueden bloquear escrituras al crearse y añaden mantenimiento. El coste en escrituras no se midió. La demostración debe usar datos de prueba y el laboratorio descrito; no debe interpretarse como autorización de uso con información ciudadana real.

## Resolución de cierre académico

La auditoría entrega las cuatro dimensiones con evidencia y restricciones trazables: métricas/CFG, arnés funcional, carga/observabilidad y evaluación de calidad. La matriz identifica aspectos parciales y no evaluados, en lugar de convertirlos en aprobados. La mejora demuestra que las mediciones sirven para orientar cambios y verificar su efecto, conservando fallos que requieren atención.

**Dictamen del producto:** calidad parcial, con mejora de eficiencia nominal demostrada y liberación productiva no recomendada en el estado auditado. **Estado de la documentación:** matriz, dictamen y navegación del portafolio integrados. La entrega académica se publica de forma independiente en Diegolph/CityFix-SQA. La incorporación de cambios al repositorio del equipo se decide por separado. La valoración académica corresponde al docente; no se afirma una nota automática por haber ejecutado las herramientas.

## Respuestas explícitas de cierre del entregable

**¿El software está listo para producción o es suficientemente bueno?** Es suficientemente bueno para demostración académica controlada con datos sintéticos y límites explícitos. No se recomienda producción: permanecen AUTH-01, IMG-01, dependencias afectadas y errores bajo estrés. El SLO nominal aprobado no certifica todo el producto.

**¿Qué deuda técnica y vicios previos se descubrieron?** Conteos y agregados innecesarios, búsquedas/ordenación sin índices adecuados, concentración de decisiones en errorHandler, ternario anidado, dependencia evitable del mapper con autenticación, validación superficial de imágenes y manejo de contraseñas que no diferencia bytes posteriores al límite de bcrypt. Las reglas de transición deben contrastarse con requisitos. CORS es un hotspot revisable y las dependencias requieren análisis de alcanzabilidad, no conteo ciego de alertas.

**¿Qué aprendizaje de arquitectura y aseguramiento se obtuvo?** Una aplicación puede aprobar sus pruebas existentes y conservar defectos no contemplados. Los CFG orientan caminos y oráculos; la arquitectura determina si CK de clases es aplicable o exige una adaptación modular declarada. Los planes SQL y la telemetría permiten encontrar trabajo evitable; las regresiones y condiciones conservadas permiten atribuir una mejora observada sin inventar ausencia de riesgos. Optimizar desplaza el límite y obliga a medir de nuevo.

El texto recibido anuncia cuatro preguntas, pero enumera tres: se responden esas tres. Si existe una cuarta en la consigna original, debe incorporarse antes de cerrar la entrega. [Dictamen ampliado](dictamen-final.md), [matriz de 31 subcaracterísticas](matriz-iso25010.md) y [hallazgos](../../tests-functional/findings.md).
