# Portafolio Integral de SQA
## Auditoría de Calidad y Observabilidad de Software

Proyecto: CityFix, backend REST de reportes ciudadanos.
Asignatura: Calidad de Software.
Materia de origen del SUT: Programación Web.
Estudiante: [NOMBRE COMPLETO].
Institución: [INSTITUCIÓN].
Docente: [NOMBRE DEL DOCENTE].
Grupo: [GRUPO].
Fecha de entrega: [FECHA DE ENTREGA].
Versión: borrador para revisión; mediciones del 2 de diciembre de 2026.

## Resumen

Se auditó el backend de CityFix para determinar su calidad a partir de evidencia verificable. Se combinaron inspección estática, diseño de caminos, pruebas funcionales, carga y observabilidad. El sistema presenta fallos y deuda pendientes, pero la medición permitió implementar una mejora localizada y comprobar su efecto. En el laboratorio nominal, el p95 descendió de 5 001.05 a 136.46 ms y la tasa de errores HTTP de 91.15 % a cero. El estrés posterior mantuvo 22.82 % de errores, por lo que la mejora no acredita capacidad ilimitada ni preparación productiva.

La evidencia técnica de las cuatro dimensiones ya se encuentra integrada. Para cerrar la entrega administrativa falta completar la portada, revisar este borrador y confirmar el formato solicitado por el docente. También debe confirmarse si el curso utiliza ISO/IEC 25010:2011 o requiere adaptar la matriz a 2023. El merge es una decisión del equipo y no reemplaza la evaluación académica. No es necesario corregir todos los defectos para documentar una auditoría válida; deben conservarse sus resultados y límites.

Repositorio académico: https://github.com/Diegolph/CityFix-SQA. El historial y los anexos enlazados al commit original preservan la procedencia de la evidencia.

## 1. Propósito y objetivos

El objetivo general fue evaluar la calidad del backend construido previamente y fundamentar un dictamen con mediciones, en lugar de inferir calidad a partir de que la aplicación inicia o de que una suite aprueba.

Los objetivos específicos fueron calcular formalmente V(G) y sus caminos para tres funciones densas; evaluar acoplamiento y cohesión conforme a la arquitectura real; revisar deuda, duplicación y dependencias; verificar contratos HTTP y fronteras; identificar degradación bajo carga con telemetría; y aplicar una mejora con regresiones y comparación antes/después.

## 2. Proyecto seleccionado y alcance

CityFix permite registrar incidencias urbanas, asignarlas y seguir su atención. El backend utiliza Express, TypeScript, Zod, Prisma y PostgreSQL, con autenticación JWT y roles ciudadano, operador y administrador. Su estructura permite observar reglas, persistencia, validaciones y operaciones de lectura con distinta demanda de recursos.

Se eligió porque permite producir evidencia de las cuatro dimensiones y porque los resultados sirven al trabajo DevOps del equipo. La auditoría no exige que el producto esté terminado: exige delimitar el objeto y comprobar qué funciona y qué no. Se evaluaron backend y schemas compartidos. La UX web/móvil, aceptación ciudadana, restauración de respaldos y disponibilidad prolongada no formaron parte de los ensayos.

## 3. Método y trazabilidad

La secuencia fue: fijar versión y entorno; inventariar funciones; construir CFG y seleccionar caminos factibles; ejecutar pruebas y registrar hallazgos; analizar estructura/deuda; establecer perfiles y SLO antes de medir; capturar línea base; aplicar la optimización; repetir regresiones y carga; y emitir matriz y dictamen. No se sumaron pruebas de instrumentos a pruebas del producto ni alertas solapadas como vulnerabilidades independientes.

| Fase | Instrumentos | Producto de evidencia |
|---|---|---|
| Inspección | ESLint, SonarJS, analizador TypeScript y jscpd | Inventarios, CFG, CBO/LCOM, revisión de reglas y duplicación |
| Verificación | Vitest, cobertura V8, Supertest, Postman/Newman y smoke | Casos, oráculos, JSON, JUnit y registro de incumplimientos |
| Rendimiento | Docker Compose, k6, InfluxDB, Telegraf y Grafana | Etapas, percentiles, errores, CPU/memoria y capturas |
| Evaluación | Matriz ISO 25010 y revisión técnica | Estados por subcaracterística, dictamen y prioridades |

Los datos de carga son sintéticos. La línea base corresponde al commit 504da54d14b8512309e222665f7189b7e6fba0c7. La mejora medida se identifica mediante hashes de fuentes y una imagen propia; posteriormente se publicó en el commit bde3d65e131f257a2a04f00de8345b1aac7a15d9. La evidencia está en el [repositorio de entrega](https://github.com/YeisenK/CityFix/tree/bde3d65e131f257a2a04f00de8345b1aac7a15d9) y el [PR de integración](https://github.com/YeisenK/CityFix/pull/1). Su estado de revisión debe consultarse en GitHub; no condiciona los resultados de las mediciones.

## 4. Resultados y dictamen técnico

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

## 5. Trazabilidad de caminos y oráculos

Un oráculo es la condición que determina si una respuesta es correcta. La selección no se limita a esperar HTTP 200: considera rechazo, argumentos de persistencia y conservación de datos. Los casos siguientes ilustran las particiones; las bases completas y los grafos se conservan como anexos verificables.

| Unidad / entrada | Resultado esperado | Qué se comprueba |
|---|---|---|
| errorHandler, error de aplicación | Estado y cuerpo definidos por AppError | Traducción del error al contrato HTTP |
| changeStatus, operador ajeno al reporte | Rechazo 403 | No se persiste el cambio |
| changeStatus, asignar estado ASSIGNED sin responsable | Rechazo 400 | Regla de consistencia del dominio |
| changeStatus, responsable válido y cambio permitido | DTO actualizado | Argumentos y llamada de persistencia |
| isRealImage, firma truncada reconocible | Comportamiento actual caracterizado | Un caso aprobado puede revelar IMG-01, no certificar el formato |

[Grafo completo de errorHandler](../../metrics-static/reports/cfg/error-handler.md), [grafo de changeStatus](../../metrics-static/reports/cfg/change-status.md) y [grafo de isRealImage](../../metrics-static/reports/cfg/real-image.md). Cada anexo incluye nodos, predicados, aristas, caminos y cálculo. El [plan de pruebas](../../tests-functional/path-test-plan.md) vincula entradas, fronteras y oráculos; el [resumen de caja blanca](../../tests-functional/reports/unit-summary.md) conserva ejecución y límites de cobertura.

## 6. Evidencia visual de rendimiento

Las figuras son recortes de capturas reales de Grafana, sin modificar los valores. Se muestran usuarios, tasa HTTP, latencia y errores. Las capturas completas enlazadas en el informe antes/después incluyen además CPU, memoria, conexiones y errores de contrato. Los percentiles de las gráficas son por ventana de 5 segundos, distintos del percentil global de cada ejecución.

## 7. Matriz de calidad completa

## Matriz de calificación del entregable

La calificación de 1 a 5 es una **valoración académica del auditor para este entregable**, no una puntuación prescrita por ISO, ni la nota de la profesora, ni el porcentaje de tests dividido entre veinte. Escala: 1=incumplimiento generalizado; 2=funcionamiento con defectos materiales abiertos; 3=funcionamiento parcial con limitaciones relevantes; 4=criterios evaluados mayormente satisfechos con limitaciones menores; 5=criterios evaluados satisfechos sin hallazgos materiales abiertos. Se permiten medios puntos. No se asigna 5 a aspectos sin evaluar ni se promedian las cinco características como certificación global.

| Característica ISO 25010 | Evidencia / Métrica en el Portafolio | Resultado cuantitativo | Calificación (1 a 5) | Diagnóstico técnico |
|---|---|---|---:|---|
| Adecuación Funcional | Caja blanca, integración y Postman; E03/E04/E10 de la matriz detallada | 188/188 y 59/59 (100 %); Postman 91/92 solicitudes (98.91 %), 390/393 aserciones (99.24 %) | 3.0 | Los flujos ensayados funcionan, pero AUTH-01 e IMG-01 son incumplimientos materiales y falta aceptación completa de requisitos. El alto porcentaje no justifica 5. |
| Eficiencia de Desempeño | p95 y throughput útil nominal; k6/Grafana, E08/E09 | Nominal posterior: p95 global 136.46 ms; estable 19.17 éxitos/s y p95 143.23 ms; 0 % errores | 3.5 | Cumple nominal definido y mejora notablemente; estrés posterior no cumple. Ensayo único de lecturas sintéticas y coste de escrituras sin medir impiden una nota superior. |
| Fiabilidad | Errores bajo estrés y recuperación; E08/E11 | Estrés posterior 22.82 % errores; salud posterior 12/12 y preflight 66/66 | 2.5 | Recupera al retirar carga, pero conserva fallos en saturación. No se probaron failover, restauración ni disponibilidad prolongada. |
| Mantenibilidad | V(G), CBO/LCOM y deuda; E01/E02/E06/E10 | V(G) medio 1.70/155 funciones, máximo 11; 8 avisos ampliados revisados; duplicación 0 % a 50 tokens y 0.49 % a 30; LCOM1 de AppError N/A | 3.0 | Cambio localizado con regresiones correctas; persisten complejidad, ternario y acoplamiento del mapper. Proxies modulares declarados, sin fabricar métricas de clases. |
| Seguridad | Autenticación, roles, entradas y dependencias; E04/E05/E06 | Un caso AUTH-01 con 3 aserciones fallidas; 3 imágenes truncadas aceptadas; 5 entradas altas de paquetes backend/shared en npm y Multer adicional por revisión manual | 2.0 | Permisos y tokens tienen pruebas positivas, pero los defectos confirmados y dependencias pendientes impiden recomendar producción. No hay pentest ni cobertura exhaustiva de amenazas. |

Las otras características y sus aspectos no evaluados se conservan en la matriz detallada; no se les inventa una calificación numérica sin evidencia. Los ejemplos de la consigna (95 %, 380 ms y notas 4.5, etc.) no se utilizaron como resultados del proyecto.

## Modelo y reglas de evaluación

Se adopta explícitamente **ISO/IEC 25010:2011**, modelo de ocho características y 31 subcaracterísticas, como referencia académica para esta entrega. La rúbrica proporcionada no especifica edición. ISO identifica esa edición como retirada y sustituida, entre otras, por **ISO/IEC 25010:2023**, cuyo modelo de producto tiene nueve características. Esta matriz no se presenta como una evaluación de la edición 2023 ni como certificación. Si el curso exige 2023, debe adaptarse la taxonomía y ampliar los aspectos evaluados. Fuentes: [ficha ISO de 2011](https://www.iso.org/standard/35733.html), [ficha ISO de 2023](https://www.iso.org/standard/78176.html).

Los criterios siguientes son decisiones operativas de esta auditoría, no umbrales numéricos impuestos por ISO. **C:** cumple el criterio en el alcance indicado. **P:** evidencia parcial o aceptación condicionada. **NC:** incumplimiento observado del criterio. **NE:** no evaluado por falta de pruebas pertinentes; no significa defecto ni aprobado. No se promedian los estados ni se inventa una nota ISO global. Una característica agrupa resultados distintos y no se declara aprobada por una sola prueba positiva.

**Identidad:** línea base `504da54d14b8512309e222665f7189b7e6fba0c7`; la optimización es un cambio local posterior, identificado por [hashes de fuentes e imagen](../../tests-performance/reports/optimization-change.json). Los análisis estáticos conservados pertenecen a la línea base; no se atribuyen automáticamente al código modificado. Las cifras actuales de funcionalidad proceden de las regresiones posteriores.

## Adecuación funcional

| ID | Subcaracterística | Criterio y alcance | Evidencia y resultado | Estado | Conclusión / acción |
|---|---|---|---|---|---|
| ISO-F01 | Completitud funcional | Trazar operaciones implementadas y contrastar con requisitos aprobados. | E04: 28/28 operaciones HTTP declaradas visitadas; no existe en esta auditoría un catálogo de requisitos aprobado por usuarios. | P | Hay cobertura de rutas implementadas; no prueba que estén todas las funciones necesarias. Validar requisitos y RULE-01. |
| ISO-F02 | Corrección funcional | Rechazar credenciales diferentes y archivos inválidos, conservando contratos. | E04: 390/393 aserciones; API-089 acepta otra contraseña tras el byte 72. E05: tres imágenes truncadas aceptadas por HTTP. | NC | AUTH-01 e IMG-01 permanecen abiertos; tres aserciones fallidas no son tres defectos independientes. |
| ISO-F03 | Pertinencia funcional | Comprobar que las operaciones permiten resolver tareas ciudadanas/municipales. | E04 verifica flujos API con fixtures, sin aceptación de ciudadanos, operadores o municipio. | P | Funciones utilizables en el arnés; falta validación de tareas y reglas con el responsable del producto. |

## Eficiencia de desempeño

| ID | Subcaracterística | Criterio y alcance | Evidencia y resultado | Estado | Conclusión / acción |
|---|---|---|---|---|---|
| ISO-E01 | Comportamiento temporal | Nominal de hasta 20 VU: p95 < 500 ms y errores HTTP/contrato < 1 %. | E08: antes 5 001.05 ms/91.15 % error; después 136.46 ms/0 %. Estrés posterior: 2 239.58 ms/22.82 %. | P | Nominal cumple; estrés no. No generalizar el aprobado a cualquier carga. |
| ISO-E02 | Utilización de recursos | Correlacionar CPU/memoria con carga y latencia, conservando recursos. | E08: CPU media DB nominal 95.68 % → 12.83 % de un núcleo. API nominal posterior 32.08 %; llega aproximadamente al núcleo en estrés. | P | Trabajo SQL reducido; el límite observado se desplaza hacia la API. No se midió coste de escritura de los índices. |
| ISO-E03 | Capacidad | Identificar el primer incumplimiento de SLO y el máximo probado. | E08: estrés progresivo hasta 400 VU; primera ventana posterior rechazada con 42–46 VU muestreados. | NC | El rango de estrés probado no satisface el SLO. Ese intervalo exploratorio no determina capacidad sostenible exacta. |

## Compatibilidad

| ID | Subcaracterística | Criterio y alcance | Evidencia y resultado | Estado | Conclusión / acción |
|---|---|---|---|---|---|
| ISO-C01 | Coexistencia | Evaluar convivencia con otros sistemas y recursos compartidos representativos. | E09 registra un host Docker compartido, sin experimento específico de interferencia. | NE | Compartir host no acredita coexistencia; diseñar comparación con cargas vecinas controladas. |
| ISO-C02 | Interoperabilidad | Verificar intercambio HTTP/JSON con un cliente independiente. | E04: Newman ejecuta 92 solicitudes, 28 operaciones y schemas; cero errores de transporte; conserva AUTH-01. | P | Contratos comprobados para ese cliente; no se ejecutaron integraciones completas web/móvil o de terceros. |

## Usabilidad

| ID | Subcaracterística | Criterio y alcance | Evidencia y resultado | Estado | Conclusión / acción |
|---|---|---|---|---|---|
| ISO-U01 | Reconocibilidad de la adecuación | Usuarios identifican qué tareas resuelve el producto. | No hubo estudio de usuarios o interfaces en el alcance. | NE | Evaluar con ciudadanos y personal municipal. |
| ISO-U02 | Aprendizabilidad | Medir aprendizaje de tareas y ayuda necesaria. | No hay mediciones de primera utilización. | NE | Definir tareas, participantes y tiempo de aprendizaje. |
| ISO-U03 | Operabilidad | Medir ejecución de tareas en interfaz y control del flujo. | Las pruebas son API; no se ejecutaron pruebas de interacción del usuario final. | NE | No equiparar HTTP 200 con buena operabilidad. |
| ISO-U04 | Protección frente a errores del usuario | Entradas inválidas reciben rechazo comprensible y consistente. | E04 verifica HTTP 400 y schemas; E05 muestra imágenes truncadas aceptadas. No se evalúa la presentación en UI. | P | Validaciones parciales de backend; corregir IMG-01 y probar mensajes en clientes. |
| ISO-U05 | Estética de la interfaz | Evaluar presentación de web/móvil con criterios declarados. | No se inspeccionaron interfaces como parte de este portafolio. | NE | Sin calificación visual inventada. |
| ISO-U06 | Accesibilidad | Evaluar acceso con tecnologías de asistencia y necesidades diversas. | No se realizaron pruebas de accesibilidad. | NE | Auditoría específica de los clientes pendiente. |

## Fiabilidad

| ID | Subcaracterística | Criterio y alcance | Evidencia y resultado | Estado | Conclusión / acción |
|---|---|---|---|---|---|
| ISO-R01 | Madurez | Evidencia de comportamiento consistente en ejecuciones representativas. | E03: 188/188 caminos; E10: 59/59 integración; E04 conserva un incumplimiento. Ensayos cortos. | P | Buen soporte de regresión; sin historial de operación ni prueba prolongada. |
| ISO-R02 | Disponibilidad | Responder correctamente en el intervalo y cargas definidos. | E08: nominal posterior sin errores; estrés con 22.82 %; E11: salud posterior 12/12 durante aproximadamente un minuto. | P | Disponibilidad puntual observada; no se calculó SLA/uptime de producción. |
| ISO-R03 | Tolerancia a fallos | Mantener funciones ante fallos de componentes deliberadamente introducidos. | No se apagaron DB, red o nodos ni se probaron réplicas/failover. | NE | El estrés no sustituye la inyección de fallos. |
| ISO-R04 | Recuperabilidad | Recuperar servicio/datos después de una perturbación. | E11: salud 12/12 y preflight posterior 66/66 operaciones correctas tras estrés. No hubo restauración de respaldos. | P | Recuperación observada al retirar carga; recuperación de datos/desastre sin evaluar. |

## Seguridad

| ID | Subcaracterística | Criterio y alcance | Evidencia y resultado | Estado | Conclusión / acción |
|---|---|---|---|---|---|
| ISO-S01 | Confidencialidad | Rechazar accesos sin token/rol y no exponer hashes en DTO. | E04 prueba 401/403 y respuestas sin passwordHash; E06 registra dependencias afectadas y un hotspot CORS. | P | Controles presentes; sin pentest, evaluación TLS o análisis completo de exposición. |
| ISO-S02 | Integridad | Proteger modificaciones con roles, validación y consistencia de datos. | E04/E10 prueban permisos, FK, asignaciones y conteos; IMG-01 y RULE-01 siguen abiertos. | P | No se acreditan todas las entradas, concurrencia de escrituras ni reglas del dominio. |
| ISO-S03 | No repudio | Acreditar evidencia verificable de acciones que no pueda alterarse sin detección. | Hay historiales funcionales, sin firma, sellado o prueba de inmutabilidad. | NE | Historial persistido no demuestra no repudio. |
| ISO-S04 | Responsabilidad | Vincular acciones a la identidad del actor. | E04/E10 verifican historiales de estado/asignación y roles. No se auditó retención o integridad del logging operativo. | P | Trazabilidad funcional parcial; falta auditoría operativa completa. |
| ISO-S05 | Autenticidad | Contraseñas distintas no deben autenticar la misma cuenta. | E04: API-089 devuelve 200 frente al 401 esperado, por diferencias posteriores al byte 72. | NC | Corregir AUTH-01 y conservar la prueba como regresión. |

## Mantenibilidad

En el instrumento de clases, AppError tiene CBO explícito saliente 0 hacia otras clases propias y LCOM1 no aplicable; se excluye la herencia nativa de Error según la convención declarada. No confundir ese CBO con su centralidad como módulo (nueve consumidores internos).

| ID | Subcaracterística | Criterio y alcance | Evidencia y resultado | Estado | Conclusión / acción |
|---|---|---|---|---|---|
| ISO-M01 | Modularidad | Medir dependencias, ciclos y relaciones de cohesión según la arquitectura real. | E02: 47 módulos/100 dependencias runtime internas, sin ciclos múltiples; proxy CBO auth=9/reportService=8; STR-01. | P | Separación de capas observable; centralidad y dependencia del mapper requieren revisión. Proxies no equivalen al CBO clásico. |
| ISO-M02 | Reusabilidad | Identificar contratos/helpers compartidos y dependencias que dificultan su reutilización. | E02: shared y helpers comunes; user.service obtiene toUserDto de auth.service. E06: un clon pequeño a umbral sensible. | P | No hay justificación para duplicar componentes sólo para bajar métricas; extraer mapper es propuesta pendiente. |
| ISO-M03 | Analizabilidad | Localizar componentes complejos y deuda con método trazable. | E01: V(G)=11/9/7 y CFG formales; E06: ocho avisos ampliados revisados, con falsos positivos contextualizados. | P | Análisis reproducible de la línea base; complejidad y deuda persisten. No es prueba de ausencia de defectos. |
| ISO-M04 | Modificabilidad | Aplicar una mejora manteniendo los contratos comprobados. | E08/E10: optimización de consultas, 14 pruebas nuevas de equivalencia; 59/59 backend y 188/188 caminos; Postman conserva sólo el caso previo. | P | Cambio localizado verificado; no acredita que todo cambio futuro sea seguro ni todas las escrituras equivalentes. |
| ISO-M05 | Capacidad de ser probado | Definir oráculos, entradas y resultados repetibles para funciones seleccionadas. | E01/E03: 26 entradas de bases factibles enlazadas a ejecuciones; 188/188 pruebas, sentencias y contadores de ramas cubiertos en los tres rangos. | C | Cumple para las tres funciones seleccionadas; no significa cobertura total del backend, todos los caminos o MC/DC. |

## Portabilidad

| ID | Subcaracterística | Criterio y alcance | Evidencia y resultado | Estado | Conclusión / acción |
|---|---|---|---|---|---|
| ISO-P01 | Adaptabilidad | Comparar comportamiento en plataformas y configuraciones objetivo. | E09: host Windows/Node 24 para contratos y Linux/Node 22 para rendimiento; no existe suite equivalente completa por plataforma. | NE | Ejecutar el mismo plan en los entornos requeridos; versiones distintas no prueban equivalencia. |
| ISO-P02 | Instalabilidad | Levantar API/DB y telemetría con configuración explícita. | E07/E09: Docker y ocho migraciones en laboratorio; ENV-01 requiere cargar dotenv para seed; pg_trgm requiere disponibilidad/permiso. | P | Instalación local demostrada e instrucciones corregidas; no validada instalación limpia en otra máquina o producción. |
| ISO-P03 | Reemplazabilidad | Sustituir un componente/producto preservando servicio y migración de datos. | No hubo sustitución de DB, backend ni proveedor. | NE | Contenedores e interfaces documentadas no prueban reemplazabilidad. |

## Registro de evidencia

| ID | Evidencia verificable | Versión / límite |
|---|---|---|
| E01 | [Complejidad](../../metrics-static/reports/complexity.md); CFG de [errorHandler](../../metrics-static/reports/cfg/error-handler.md), [changeStatus](../../metrics-static/reports/cfg/change-status.md), [isRealImage](../../metrics-static/reports/cfg/real-image.md) | Línea base; E−N+2 con un componente. errorHandler: V(G)=11, rango factible 10; no se inventa un camino independiente adicional. |
| E02 | [Método CBO/LCOM](../../metrics-static/structure-methodology.md), [resultados](../../metrics-static/reports/coupling-cohesion.md), [diagnóstico](../../metrics-static/reports/structure-diagnosis.md) | Línea base. Una clase propia, AppError, sin pares de métodos de instancia: LCOM1 N/A. Proxies modulares explícitos; seis verificaciones del instrumento. |
| E03 | [Caja blanca y cobertura](../../tests-functional/reports/unit-summary.md), [plan de caminos](../../tests-functional/path-test-plan.md), [regresión posterior](../../tests-performance/reports/optimized-unit-tests.json) | 188/188; los porcentajes V8 de rangos no se generalizan al sistema. |
| E04 | [Postman/smoke posteriores](../../tests-performance/reports/regression/api-summary.md), [resultados JSON](../../tests-performance/reports/regression/newman-report.json) | 92 requests, 390/393 aserciones, 28/28 operaciones; AUTH-01 abierto. |
| E05 | [Registro de hallazgos](../../tests-functional/findings.md), [sonda de imágenes](../../tests-functional/reports/image-signature-http.json) | IMG-01 confirmado en línea base y sin corrección posterior. |
| E06 | [Deuda/duplicación](../../metrics-static/reports/technical-debt-summary.md), [revisión de seguridad](../../metrics-static/reports/technical-debt-review.md) | Auditorías de dependencias separadas por alcance; entradas afectadas no equivalen a vulnerabilidades únicas ni a explotación confirmada. |
| E07 | [Preparación inicial](../../metrics-static/baseline-setup.md) | Registro histórico de instalación y 45 pruebas iniciales; no es cobertura posterior a la mejora. |
| E08 | [Línea base de rendimiento](../../tests-performance/reports/performance-baseline.md), [comparación antes/después](../../tests-performance/reports/optimization-comparison.md) | Dataset sintético; un ensayo por perfil/versión; API y DB de un núcleo cada una; capturas reales de Grafana. |
| E09 | [Entorno original](../../tests-performance/reports/environment.json), [entorno posterior](../../tests-performance/reports/environment-optimized.json), [configuración de carga](../../tests-performance/README.md) | Pool 8 y límites de solicitudes elevados sólo en laboratorio; Node/Prisma/Express y lock sin cambio. |
| E10 | [59 pruebas de integración](../../tests-performance/reports/optimized-backend-tests.json), [14 casos nuevos](../../backend/tests/reportReadOptimization.test.ts) | Incluyen DB real y equivalencia con consulta previa; separados del arnés de caminos con mocks. |
| E11 | [Recuperación posterior](../../tests-performance/reports/recovery-optimized.json), [resumen de mediciones](../../tests-performance/reports/performance-summary.json) | Salud 12/12; último preflight optimizado 66/66 operaciones; período corto, sin restauración de datos. |
| E12 | [Verificación de evidencia](../../tests-performance/reports/evidence-verification-comparison.json), [identidad de la mejora](../../tests-performance/reports/optimization-change.json) | Conteos k6/Influx, telemetría, PNG y ausencia de credenciales generadas en reportes comprobados. |

## Conclusión de la matriz

La mejora satisface el SLO nominal del laboratorio, conserva los contratos comprobados y deja evidencia cuantitativa de mayor eficiencia. No cierra autenticación, validación de archivos, dependencias afectadas ni capacidad bajo estrés. Tampoco permite aprobar características sin ensayos pertinentes. El [dictamen final](dictamen-final.md) traduce estos resultados en restricciones de uso y prioridades.

## 8. Pendientes para entrega y para evolución del producto

Para la entrega: sustituir los campos de portada; revisar terminología, extensión y formato con el docente; confirmar la edición ISO requerida; y adjuntar o enlazar el repositorio en la plataforma del curso. El paquete de evidencia y la mejora ya están publicados en la rama de SQA. No se ejecutaron ensayos nuevos para elaborar este documento: se integraron los resultados conservados.

Para el producto: corregir AUTH-01, revisar y actualizar dependencias afectadas, mejorar validación de imágenes y perfilar el límite posterior de API. Las pruebas de respaldo, accesibilidad, aceptación, escrituras y disponibilidad prolongada exigen planes propios. Son pendientes de calidad del sistema, no vacíos que deban rellenarse con aprobaciones inventadas.

## 9. Fuentes y anexos de consulta

[1] ISO, [ISO/IEC 25010:2011](https://www.iso.org/standard/35733.html). Modelo académico declarado; edición retirada.

[2] ISO, [ISO/IEC 25010:2023](https://www.iso.org/standard/78176.html). Edición posterior, diferenciada de la matriz utilizada.

[3] CityFix, [metodología de acoplamiento y cohesión](../../metrics-static/structure-methodology.md), con convenciones, fórmulas, referencias y verificaciones del instrumento.

[4] CityFix, [análisis estático y deuda técnica](../../metrics-static/reports/technical-debt-summary.md) y [revisión de alcanzabilidad y prioridades](../../metrics-static/reports/technical-debt-review.md).

[5] CityFix, [regresión funcional posterior](../../tests-performance/reports/regression/api-summary.md) y [pruebas del backend](../../tests-performance/reports/optimized-backend-tests.json).

[6] CityFix, [comparación de rendimiento](../../tests-performance/reports/optimization-comparison.md), [identidad del cambio](../../tests-performance/reports/optimization-change.json) y [verificación de evidencia](../../tests-performance/reports/evidence-verification-comparison.json).

[7] CityFix, [README y recorrido de la entrega](../../README.md). Contiene instrucciones y requisitos de reproducción.
