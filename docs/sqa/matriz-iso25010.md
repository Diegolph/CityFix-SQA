# Matriz de calidad ISO/IEC 25010 — CityFix

**Fecha de cierre:** 2 de diciembre de 2026, America/Mexico_City. **Objeto:** backend REST y schemas compartidos; evidencia estática de la línea base y verificación funcional/rendimiento antes y después de optimizar consultas.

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
