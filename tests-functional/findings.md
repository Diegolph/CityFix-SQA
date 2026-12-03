# Registro de hallazgos SQA — CityFix

Línea base auditada: `504da54d14b8512309e222665f7189b7e6fba0c7`. Registro iniciado el 2 de diciembre de 2026 (America/Mexico_City). La evidencia original se conserva. Después se implementó una optimización de consultas, identificada por hashes de fuentes e imagen; sus resultados aparecen en la revisión final de este registro.

## Estado y criterio de clasificación

- **Confirmado**: existe ejecución o evidencia directa del comportamiento.
- **Pendiente de requisito**: el comportamiento está medido, pero falta un criterio de aceptación para declararlo defecto funcional.
- **Limitación metodológica**: restringe lo que se puede concluir de las métricas; no es un fallo del producto.
- Las prioridades son propuestas para revisión, no una puntuación CVSS ni una certificación de seguridad.

| ID | Tipo / estado | Prioridad propuesta | Hallazgo | Evidencia |
|---|---|---|---|---|
| ENV-01 | Configuración, confirmado | Media | El seed ejecutado directamente no carga DATABASE_URL de backend/.env; requiere exportar la conexión en la terminal. | [Registro de preparación](../metrics-static/baseline-setup.md) |
| IMG-01 | Validación de entrada, comportamiento confirmado | Media | Archivos truncados con firma JPEG/PNG/WebP se aceptan como carga de imagen y quedan disponibles para descarga. | [Sonda HTTP](reports/image-signature-http.json), IMG-B03/B05/B07 |
| AUTH-01 | Autenticación, confirmado por HTTP | Media; corregir antes de producción | Dos contraseñas Unicode distintas después del byte 72 autentican la misma cuenta. | API-087/088/089 en [Newman](reports/newman-report.json) |
| RULE-01 | Regla funcional pendiente de requisito | Por determinar | La lógica permite ciertas transiciones sin una máquina de estados estricta: OPEN sin responsable → IN_PROGRESS; RESOLVED con responsable → IN_PROGRESS. | Casos de changeStatus en [unit-results.json](reports/unit-results.json) |
| MET-01 | Limitación metodológica documentada | No aplica | V(G)=11 de errorHandler no implica once rutas factibles independientes: los dos accesos opcionales comparten la condición de nulidad. | [CFG y base estática](../metrics-static/reports/cfg/error-handler.md), [trazabilidad de ejecución](reports/unit-summary.json) |
| MET-02 | Limitación metodológica documentada | No aplica | La suite dirigida cubre las funciones seleccionadas; no representa toda la API. Los porcentajes V8 no prueban MC/DC ni una traza dinámica completa. | [Resumen de cobertura](reports/unit-summary.md) |
| STR-01 | Dependencia arquitectónica confirmada | Baja/media | user.service importa toUserDto desde auth.service; un mapper de representación se obtiene de un servicio más amplio de autenticación. | [Diagnóstico estructural](../metrics-static/reports/structure-diagnosis.md) |
| STR-02 | Observación de cohesión, no defecto funcional | Por evaluar | auth.service tiene tres grupos de afinidad local y uno al incorporar recursos importados. | [Grupos y referencias](../metrics-static/reports/coupling-cohesion.md) |
| STR-03 | Observación de organización, no defecto funcional | Baja | report.controller agrupa diez handlers de reportes y tres de comentarios; los recursos importados distinguen ambas familias. | [Grafos de cohesión](../metrics-static/reports/cohesion-graphs.md) |
| MET-03 | Aplicabilidad de métricas de clases | No aplica | AppError es la única clase propia del alcance; no tiene pares de métodos de instancia para LCOM1. Las métricas de módulos se declaran como adaptación, no CK clásico. | [Metodología](../metrics-static/structure-methodology.md) |
| DEBT-01 | Mantenibilidad, confirmado | Baja | errorHandler tiene V(G)=11 frente al umbral elegido de 10; no representa un fallo funcional adicional. | [Revisión de deuda](../metrics-static/reports/technical-debt-review.md) |
| DEBT-02 | Legibilidad, confirmado | Baja | Ternario anidado en report.repo para calcular cambio OPEN/ASSIGNED. | [SonarJS y revisión](../metrics-static/reports/technical-debt-review.md) |
| DUP-01 | Repetición pequeña observada | Baja | Un clon de 38 tokens aparece solo al bajar el umbral a 30; la emisión de tokens ya tiene helper. | [Sensibilidad jscpd](../metrics-static/reports/debt/jscpd-sensitivity/jscpd-report.json) |
| CORS-01 | Hotspot de configuración | Por evaluar | Política CORS amplia; no se demostró acceso sin Bearer ni bypass de autorización. | [Revisión manual](../metrics-static/reports/technical-debt-review.md) |
| DEP-01 | Dependencias afectadas; alcanzabilidad no demostrada | Revisar antes de producción | Cinco entradas de paquetes en backend/shared producción propagan tres avisos directos; no son cinco explotaciones remotas. | [npm audit y contexto](../metrics-static/reports/technical-debt-summary.md) |
| DEP-02 | Dependencia afectada por avisos de mantenedores | Alta de actualización | Multer 1.4.5-lts.2 figura en avisos de disponibilidad; npm audit no lo señaló en esta corrida. No se ejecutó un ataque de agotamiento. | [Fuentes y alcance](../metrics-static/reports/technical-debt-review.md) |
| DEV-01 | Dependencias de desarrollo | Por alcance del aviso | El monorepo completo tiene cuatro entradas críticas en herramientas, no en el filtro backend producción. | [Auditorías separadas](../metrics-static/reports/security/) |
| TOOL-01 | Dependencias del arnés | Por alcance del aviso | Newman aislado tiene 19 entradas afectadas; no se instalaron en las dependencias del producto. | [Auditoría de herramientas](../metrics-static/reports/security/functional-tools.json) |
| PERF-01 | Confirmado en línea base; mitigado en nominal tras optimizar | Vigilar capacidad bajo estrés | Con 50 000 reportes y un núcleo por servicio, el nominal pasó de p95 ≈ 5 s y 91.15 % de errores a p95 136.46 ms y 0 % de errores. No representa capacidad de producción. | [Antes/después y Grafana](../tests-performance/reports/optimization-comparison.md) |
| PERF-02 | Saturación del pool, confirmado bajo carga | Alta; consecuencia asociada a PERF-01 | Se observan P2024 (espera de conexión de 10 s, pool 8) y P2028 (no iniciar transacción a tiempo), mientras PostgreSQL satura su CPU. No se cuentan como causas independientes ya demostradas. | [Errores de la API](../tests-performance/reports/stress-app-errors.txt), [consultas activas](../tests-performance/reports/nominal-db-activity.txt) |

## ENV-01 — Inicialización no reproducible solo con el archivo de ejemplo

**Reproducción observada:** crear `backend/.env`, aplicar migraciones y ejecutar `npm run db:seed:demo` desde backend. El CLI de Prisma aplica las migraciones, pero el script tsx falla con `Environment variable not found: DATABASE_URL` en `prisma.category.upsert()`.

**Alternativa comprobada:** exportar la conexión de la base local antes del seed. **Impacto:** un compañero que siga únicamente el archivo de entorno puede no lograr inicializar la demo. **Recomendación:** unificar carga y validación de variables en los comandos de arranque/seed y corregir la documentación. Pendiente de aplicar y repetir la prueba.

## IMG-01 — La firma no garantiza una imagen válida

**Entrada y resultado:**

| Caso de API | Contenido completo enviado | Crear reporte | Descargar archivo | Eliminar reporte SQA |
|---|---|---:|---:|---:|
| IMG-HTTP-JPEG3 | FF D8 FF (3 bytes) | 201 | 200; 3 bytes | 204 |
| IMG-HTTP-PNG8 | 89 50 4E 47 0D 0A 1A 0A (8 bytes) | 201 | 200; 8 bytes | 204 |
| IMG-HTTP-WEBP12 | RIFF0000WEBP (12 bytes) | 201 | 200; 12 bytes | 204 |

**Causa:** `isRealImage` compara únicamente firmas en un buffer de 12 bytes; no verifica la estructura completa ni decodifica los formatos. El middleware de subida usa este booleano para aceptar el archivo. Las tres entradas carecen del contenido necesario para constituir imágenes completas.

**Impacto demostrado:** se almacena y sirve contenido truncado como imagen de un reporte. **No demostrado:** ejecución de código, explotación del navegador, filtración o denegación de servicio.

**Criterio de aceptación propuesto para la corrección:** rechazar archivos no decodificables con 400, conservar la aceptación de imágenes válidas y limpiar archivos de solicitudes rechazadas. Confirmar este criterio como requisito de calidad antes de presentar el resultado como incumplimiento de un contrato formal.

**Recomendación:** validar estructura/decodificación con límites de recursos y tipos permitidos. No basta con exigir una longitud mínima. Después de aprobar y aplicar el cambio, agregar pruebas de regresión que exijan rechazo y repetir la sonda.

**Estado de las pruebas actuales:** IMG-B03/B05/B07 caracterizan y afirman el comportamiento observado (`true`). Que esas pruebas pasen **no significa que el archivo sea válido**, ni que el problema esté corregido. La sonda HTTP es un experimento de observación; informa status y limpieza, no contiene un umbral de aprobación del contrato de imágenes.

**Entorno y limpieza:** API local iniciada en esta auditoría, PostgreSQL demo, cuenta ciudadana demo. Se borraron solo los tres reportes creados por la sonda; se solicitó logout con resultado 204. No se publicaron tokens en la evidencia. La sonda no verifica la eliminación física del archivo después del borrado del reporte.

## RULE-01 — Transiciones de estado

La ejecución unitaria confirma que `changeStatus` comprueba asignación, igualdad de estados y coherencia de OPEN/ASSIGNED, pero no una tabla completa de transiciones. No se declara defecto sin confirmar si reabrir estados resueltos/rechazados y comenzar trabajo sin asignación está permitido para ADMIN.

**Siguiente verificación:** contrastar las transiciones con la presentación/requisitos del equipo y después diseñar aserciones de contrato HTTP. Las pruebas de esta etapa simulan el repositorio; no acreditan ausencia de condiciones de carrera ni integridad transaccional real.

## AUTH-01 — Límite en caracteres frente a límite de bytes de bcrypt

**Precondición:** cuenta de prueba recién creada en una BD aislada. Registro y login pasan por HTTP, Zod, el servicio real, bcrypt y PostgreSQL. No se simularon dependencias para estos casos.

**Reproducción:**

1. API-087 registra la contraseña de fixture `"á".repeat(36) + "A"`: 37 caracteres, 73 bytes UTF-8. Respuesta 201.
2. API-088 inicia sesión con esa misma contraseña: 200, como se esperaba.
3. API-089 inicia sesión con `"á".repeat(36) + "B"`: contraseña distinta, mismo prefijo de 72 bytes. **Esperado 401 UNAUTHORIZED; observado 200 con tokens.**

**Causa:** `shared/src/auth.ts` limita longitud de cadena (`min(8).max(72)`) y no bytes UTF-8. `authService` usa bcryptjs sin rechazar entradas superiores al límite efectivo de 72 bytes. Los sufijos A/B quedan fuera del material que diferencia el hash.

**Impacto y límite:** la autenticación acepta un valor distinto del registrado en este caso. No significa que cualquier contraseña funcione: el atacante necesitaría conocer o acertar el prefijo efectivo. No se atribuye un CVE ni una explotación contra cuentas reales.

**Recomendación:** definir explícitamente la política de longitud por bytes mientras se use bcrypt, aplicarla de forma consistente a registro/login y explicar el límite al usuario. Evaluar otra estrategia de hash si se requieren contraseñas Unicode más largas; no introducir un prehash improvisado. Añadir fronteras UTF-8 de 71/72/73 bytes y ASCII, y definir la migración/compatibilidad de cuentas ya existentes antes de cambiar el producto.

**Estado:** no corregido. Las expectativas de Postman se mantienen en 401; el laboratorio devuelve salida 1. Las tres aserciones fallidas (HTTP, esquema y código de error) corresponden a **este único incumplimiento**. Se repitió en dos bases nuevas; los reportes conservan la última corrida.

## Contratos HTTP y smoke — ejecución posterior

- Smoke positivo: **6/6** comprobaciones; health con BD, rechazo sin token, login, identidad, categorías y logout.
- Smoke negativo: servidor ausente → salida **1**, esperado. No se contabiliza como fallo del producto.
- Postman/Newman: **92 requests**, **91 sin aserciones fallidas**; **390/393 aserciones aprobadas (99.24%)** y cero errores de transporte.
- Se visitaron **28/28 operaciones JSON declaradas en las rutas**. Esto no demuestra todas las combinaciones, ni cubre exhaustivamente el servicio estático de archivos.
- Límite de intentos: prueba separada con límite 3 → **401, 401, 401, 429**, código RATE_LIMITED y headers correspondientes. Los límites de la colección principal se elevaron para evitar interferencia entre casos, sin cambiar el código del producto.
- Se validaron esquemas, IDs/tokens encadenados, permisos, casos frontera, duplicados, idempotencia, historiales, estadísticas, democión de roles, refresh rotado/reutilizado y logout.

Evidencia: [resumen y matriz por operación](reports/api-summary.md), [reporte HTML](reports/newman-report.html), [smoke](reports/smoke-result.json), [rate limiting](reports/rate-limit-result.json), [configuración de laboratorio](reports/contract-lab.json). La colección y el entorno importables están en `postman/`. Los tokens de sesión no se guardan en los reportes compartibles.

## Resultados positivos comprobados

- 188/188 pruebas unitarias aprobadas: 42 del manejador de errores, 123 del servicio de estados y 23 de imágenes.
- Se comprobaron códigos Prisma 409/404, errores genéricos sin el detalle interno usado en el fixture, rechazo por permisos/asignación y ausencia de escritura en los casos rechazados.
- Se comprobaron fronteras de firma y cierre de handles ante fallos de lectura. El fallo de cierre se propaga aun con firma coincidente.
- La configuración TypeScript del arnés pasó la comprobación de tipos.
- El análisis estructural posterior revisó 47 módulos y no encontró ciclos de más de un módulo en el grafo de imports/reexports runtime declarado. Seis pruebas del instrumento de medición aprobaron; no son pruebas del producto.

## Observaciones estructurales posteriores

El [diagnóstico de acoplamiento/cohesión](../metrics-static/reports/structure-diagnosis.md) documenta STR-01/02/03 y propuestas de mejora. Los hubs AppError y Prisma tienen nueve consumidores internos directos cada uno; eso no se clasifica automáticamente como mala práctica. Los 14 procedimientos de report.service forman un componente local mediante helpers compartidos, sin que ello demuestre cohesión semántica perfecta. Estas cifras no son defectos adicionales ni justifican refactorizar solo para reducir un indicador.

## Incidencias del arnés separadas del producto

Una ejecución preliminar falló porque se utilizó `toHaveBeenCalledExactlyOnceWith`, inexistente en Vitest 2.1.9. Se sustituyó por las comprobaciones compatibles de cantidad y argumentos y se repitió la suite sin cambiar entradas ni expectativas. Esa incidencia no se contabiliza como defecto de CityFix. El chequeo de tipos requirió incluir las declaraciones de Multer en el tsconfig aislado del arnés.

## Pendiente de auditar

Quedan las correcciones de los hallazgos ajenos a esta optimización y la integración final del portafolio (matriz ISO 25010, dictamen y README general). La optimización de rendimiento y su comparación antes/después ya se ejecutaron, con regresiones y límites documentados al final. No se presenta el sistema como listo para producción. AUTH-01 se conserva.

## Revisión posterior de deuda técnica y seguridad

Se conservan [los reportes cuantitativos](../metrics-static/reports/technical-debt-summary.md) y [la interpretación por hallazgo](../metrics-static/reports/technical-debt-review.md).

- El perfil ESLint existente produjo cero avisos en 47 fuentes. SonarJS y límites adicionales produjeron ocho: dos observaciones de mantenibilidad, un hotspot CORS y cinco avisos revisados como falsos positivos o decisiones intencionales. No se agregaron ocho defectos al catálogo.
- Las 17 comprobaciones puntuales de revisión aprobaron. Son evidencia complementaria de ese dictamen, no se suman a las 188 unitarias ni a las aserciones Postman.
- jscpd no encontró clones de 50 tokens o más. A 30 tokens detectó uno (0.49%); no se presenta el cero como ausencia absoluta de repetición.
- npm audit del backend/shared producción señaló cinco entradas de paquetes; las raíces son avisos de Zod, Effect y deepmerge-ts, con propagación a Prisma/config. Se revisaron sus precondiciones: no se demostró explotación por HTTP.
- El contraste manual con los avisos de Multer detectó una dependencia afectada que el escaneo automático omitió. La ruta de subida la usa después de autenticar y verificar el rol ciudadano. Se recomienda actualizarla con regresiones; no se intentó tumbar la API.
- Se separaron monorepo completo, producción y herramientas SQA. Los conteos se solapan y no deben sumarse ni presentarse como CVE únicos.

Durante esta revisión estática no se aplicaron correcciones ni actualizaciones del producto. La optimización posterior se registra por separado al final.

## Revisión posterior de rendimiento y observabilidad

Se preparó un laboratorio Docker separado de la demo con InfluxDB, Grafana, Telegraf y k6. Se elevaron los límites de solicitudes sólo en ese laboratorio para medir capacidad desde una única IP. PostgreSQL y API tienen un núcleo cada uno; el dataset sintético contiene 50 000 reportes y 150 000 comentarios. Es un escenario académico controlado, no tráfico real ni una certificación de capacidad de producción.

- Nominal hasta 20 VU: 791 solicitudes; 91.15 % de errores HTTP; p95 ≈ 5 s.
- Estrés progresivo hasta 400 VU: 7 966 solicitudes; 98.53 % de errores HTTP; p95 ≈ 5 s. Desde las rampas posteriores a la primera, el error llegó al 100 %; aumentar solicitudes fallidas por segundo no representa mayor capacidad útil.
- PostgreSQL mantuvo alrededor del 95–96 % de un núcleo en ambos perfiles. La API y el generador consumieron mucho menos CPU. Se observaron P2024/P2028 en servidor.
- EXPLAIN ANALYZE fuera de carga confirmó búsquedas secuenciales y agregados costosos. Son evidencia para seleccionar una optimización; no prueban todavía cuánto mejorará al cambiarla.
- Después del estrés hubo 12/12 respuestas de salud correctas y 36/36 comprobaciones de las seis operaciones correctas en el preflight posterior. Esto acredita recuperación en el intervalo observado, no estabilidad prolongada.

Los [resultados, recursos, etapas y capturas reales](../tests-performance/reports/performance-baseline.md) conservan los incumplimientos. Se verificaron los conteos entre k6 e Influx, la presencia de telemetría/capturas y la ausencia de credenciales generadas en los reportes públicos. Estas mediciones se realizaron antes de optimizar.

## Optimización posterior y regresiones

Se modificó la lectura de reportes para paginar antes de contar comentarios, agrupar sólo los IDs devueltos y evitar el total descartado por el mapa. Se agregaron índices trigram para búsqueda y un índice compuesto de estado/fecha. Las lecturas utilizan una instantánea RepeatableRead. La migración se aplicó en el laboratorio, cityfix_test y una base nueva de contratos; la demo no se migró.

La carga nominal repetida con iguales recursos y perfil produjo 4 035 solicitudes, cero errores y p95 136.46 ms. Se conservan también las etapas y el límite observado bajo estrés en el [informe antes/después](../tests-performance/reports/optimization-comparison.md). El conjunto de cambios se evalúa como una sola intervención; no se atribuye una ganancia individual a cada índice o cambio de consulta.

Regresiones: 59/59 pruebas del backend (14 nuevas de equivalencia de consultas), 188/188 pruebas de caminos, TypeScript y ESLint aprobados. Postman sigue en 390/393 aserciones, con el mismo AUTH-01 como único caso fallido y cero errores de transporte; smoke 6/6. [Contratos posteriores](../tests-performance/reports/regression/api-summary.md). No se considera corregido AUTH-01 ni los hallazgos de dependencias, imágenes o deuda técnica ajenos a esta intervención.

Los índices requieren espacio, mantenimiento en escrituras y disponibilidad de pg_trgm. Esos costes y el rendimiento de escrituras quedan sin medir. La creación de índices debe planificarse para un despliegue con tráfico. Se conservan [hashes de las fuentes e imagen ejecutadas](../tests-performance/reports/optimization-change.json), sin crear commit ni publicar cambios.

El estrés posterior produjo 20 979 solicitudes, 22.82 % de errores y p95 2 239.58 ms: mejora respecto de la línea base, pero sigue incumpliendo los umbrales. La primera ventana de latencia rechazada aparece con 42–46 VU muestreados; es exploratoria. La API satura un núcleo con DB todavía por debajo de su límite y aparecen P2028. La nueva transacción interactiva utiliza maxWait=2 s por defecto, por lo que los rechazos tempranos influyen en el percentil de estrés. No se presenta esa reducción de latencia como una ganancia pura de capacidad ni como soporte sostenible de 400 usuarios.
