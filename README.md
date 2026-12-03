# CityFix-SQA — Portafolio de Calidad de Software

Reportes ciudadanos de incidencias urbanas en **Oaxaca de Juárez**: baches, luminarias apagadas, basura, fugas…
La ciudadanía reporta con foto y ubicación desde el celular (o la web) y el municipio los atiende desde un panel web.

Este es el repositorio académico independiente de la auditoría de CityFix para Calidad de Software. El SUT proviene de **Programación Web** y del trabajo del equipo en [YeisenK/CityFix](https://github.com/YeisenK/CityFix). [Origen, atribución y separación de entregas](ORIGEN-Y-ALCANCE.md).

## Entrega académica en línea

**Este repositorio es la evidencia completa del Portafolio Integral de SQA.** El README desarrolla los apartados solicitados y enlaza los resultados originales. La revisión puede realizarse en GitHub sin descargar el documento Word, iniciar la aplicación ni tener acceso al entorno local.

| Contenido para evaluación | Acceso directo |
|---|---|
| SUT, endpoints, resultados, cuello de botella y conclusiones | Apartados 1 a 5, 8 y 9 de este README, debajo de esta guía |
| Complejidad y grafos de flujo | [errorHandler](metrics-static/reports/cfg/error-handler.md), [changeStatus](metrics-static/reports/cfg/change-status.md), [isRealImage](metrics-static/reports/cfg/real-image.md) |
| Acoplamiento/cohesión y deuda técnica | [CBO/LCOM](metrics-static/reports/coupling-cohesion.md), [deuda y duplicación](metrics-static/reports/technical-debt-summary.md), [revisión de vulnerabilidades](metrics-static/reports/technical-debt-review.md) |
| Pruebas y cobertura | [Caja blanca](tests-functional/reports/unit-summary.md), [Postman y smoke posteriores](tests-performance/reports/regression/api-summary.md), [59 pruebas de integración](tests-performance/reports/optimized-backend-tests.json) |
| Carga, estrés y capturas | [Comparación antes/después](tests-performance/reports/optimization-comparison.md); capturas incrustadas en el apartado 4 del README |
| Matriz ISO con calificación de 1 a 5 y diagnóstico | Apartado 8 del README y [matriz completa](docs/sqa/matriz-iso25010.md) |
| Dictamen y reporte general | [Dictamen final](docs/sqa/dictamen-final.md), [reporte general navegable](docs/sqa/reporte-general.md) |
| Evidencia y reproducción | [Registro de verificación](docs/sqa/verification.json), [origen del SUT](ORIGEN-Y-ALCANCE.md) e instrucciones de cada dimensión |

La carpeta entrega conserva un [borrador Word complementario](entrega/Portafolio_SQA_CityFix_Borrador.docx); no es necesario descargarlo para evaluar el portafolio. Los informes detallados y las imágenes forman parte del repositorio. Los defectos abiertos se conservan como hallazgos de la auditoría, sin convertirlos en pruebas aprobadas. La publicación académica no integra cambios en el repositorio del equipo.

## SQA

Auditoría del backend de CityFix realizada el 2 de diciembre de 2026. Línea base: `504da54d14b8512309e222665f7189b7e6fba0c7`. La mejora posterior y sus regresiones están identificadas por [hashes e imagen](tests-performance/reports/optimization-change.json). Los resultados de la línea base no se presentan como mediciones nuevas del código optimizado.

### 1. Descripción del Sistema Bajo Prueba (SUT)

**Materia previa: Programación Web.** CityFix permite a ciudadanos registrar incidencias urbanas de Oaxaca y al personal municipal asignarlas, actualizar su estado y consultar su seguimiento. El SUT de esta auditoría es su API REST y los schemas compartidos; no se evaluó la experiencia de usuario de web/móvil.

**Arquitectura:** clientes web/móvil → rutas HTTP y middlewares → controladores → servicios → repositorios Prisma → PostgreSQL. Las imágenes se almacenan en uploads. Hay autenticación JWT, refresh tokens rotatorios y roles CITIZEN, OPERATOR y ADMIN.

| Elemento | Tecnología / versión observada |
|---|---|
| Lenguaje y framework | TypeScript y Express 4.22.3 |
| Persistencia y validación | Prisma 6.19.3, PostgreSQL 16 y Zod 3.25.76 |
| Clientes del proyecto | React/Vite y Expo/React Native; fuera del alcance de auditoría de UI |
| Entornos de ejecución | Node 24.22.3 para contratos locales; Node 22.23.5 en Docker para rendimiento |
| Instrumentos | ESLint/SonarJS, jscpd, Vitest/V8, Supertest, Postman/Newman, k6, InfluxDB, Telegraf y Grafana |

**Endpoints evaluados:** 28/28 operaciones declaradas visitadas por 92 solicitudes de Postman; base `/api`. Visitar una operación no equivale a probar todas sus combinaciones. [Trazabilidad de cada caso y ruta](tests-performance/reports/regression/api-summary.md).

| Método | Endpoint (base /api) |
|---|---|
| GET | `/health` |
| POST | `/auth/register` |
| POST | `/auth/login` |
| POST | `/auth/refresh` |
| POST | `/auth/logout` |
| GET | `/auth/me` |
| GET | `/categories` |
| POST | `/categories` |
| PUT | `/categories/:id` |
| DELETE | `/categories/:id` |
| GET | `/users` |
| PATCH | `/users/:id/role` |
| GET | `/stats/reports-by-status` |
| GET | `/stats/reports-by-category` |
| GET | `/geo/municipalities` |
| GET | `/reports` |
| GET | `/reports/map` |
| POST | `/reports` |
| GET | `/reports/:id` |
| PUT | `/reports/:id` |
| PATCH | `/reports/:id/status` |
| PATCH | `/reports/:id/assignee` |
| DELETE | `/reports/:id` |
| GET | `/reports/:id/history` |
| GET | `/reports/:id/assignments` |
| GET | `/reports/:id/comments` |
| POST | `/reports/:id/comments` |
| DELETE | `/comments/:id` |

### 2. Resultados de inspección estática

Se inventariaron **155 funciones en 38 archivos del backend**. El promedio V(G) es **1.70** sobre ese inventario, incluidos callbacks; no es el promedio de clases ni únicamente de las tres seleccionadas. El máximo es **11**. Se seleccionaron las funciones más densas; isRealImage empata en tercer lugar con assign.

| Función densa | Nodos N | Aristas E | Componentes P | V(G)=E−N+2P | Base factible seleccionada |
|---|---:|---:|---:|---:|---:|
| errorHandler | 26 | 35 | 1 | 11 | Rango 10 |
| reportService.changeStatus | 17 | 24 | 1 | 9 | Rango 9 |
| isRealImage | 13 | 18 | 1 | 7 | Rango 7 |

[Grafos, predicados y cálculos completos](metrics-static/README.md). En errorHandler se repite una condición de nulidad sobre el mismo error: V(G)=11 sintáctico no implica once caminos factibles independientes. Se conservaron la restricción y los 26 recorridos seleccionados en los tres grafos.

**Clases, acoplamiento y cohesión:** el backend usa principalmente módulos/objetos de funciones. Su única clase propia es AppError: CBO explícito saliente hacia clases propias=0, excluida herencia nativa, y LCOM1 de instancia **N/A**, porque no tiene pares de métodos de instancia comparables. No se identificó una God Class mediante esas métricas. Se analizaron además 47 módulos y 100 dependencias runtime internas: sin ciclos de más de un módulo; proxy CBO auth.service=9 y report.service=8. La dependencia de user.service del mapper ubicado en auth.service es STR-01. [Método y límites](metrics-static/structure-methodology.md), [diagnóstico estructural](metrics-static/reports/structure-diagnosis.md).

**Deuda detectada:** ESLint existente, 0 avisos/47 fuentes; perfil ampliado, 8 avisos revisados: 2 observaciones de mantenibilidad, 1 hotspot CORS y 5 falsos positivos/decisiones contextualizadas. Persisten complejidad 11 frente al umbral local 10 y un ternario anidado. jscpd: 0 clones a 50 tokens/5 líneas; al bajar a 30 tokens/3 líneas, 1 clon de 38 tokens y 0.49 % de líneas duplicadas. npm audit backend/shared producción: 5 entradas altas, originadas en 3 avisos directos con propagación; Multer fue identificado además por contraste manual con mantenedores. No son cinco explotaciones HTTP confirmadas. [Resumen cuantitativo](metrics-static/reports/technical-debt-summary.md) y [revisión](metrics-static/reports/technical-debt-review.md).

### 3. Resultados de pruebas funcionales

| Suite / alcance | Resultado | Tasa de éxito |
|---|---|---:|
| Caja blanca de tres funciones | 188/188 pruebas aprobadas | 100 % |
| Integración backend posterior a la mejora | 59/59; incluye 14 nuevas de equivalencia | 100 % |
| Postman, solicitudes sin aserciones fallidas | 91/92 | 98.91 % |
| Postman, aserciones | 390/393 | 99.24 % |
| Smoke positivo | 6/6 | 100 % |

**Cobertura alcanzada:** la suite inicial de 45 pruebas de integración midió 97.78 % de sentencias/líneas, 93.07 % de ramas y 98.98 % de funciones en backend/src excluyendo server.ts. Es una medición de la línea base, no una cobertura global nueva tras optimizar. En los rangos de las tres funciones seleccionadas, el arnés dirigido cubrió 19/19, 14/14 y 13/13 sentencias y 17/17, 15/15 y 14/14 contadores V8 de rama. En los tres archivos completos, incluidos métodos no seleccionados, obtuvo 50.96 % de sentencias, 100 % de ramas y 25 % de funciones. No se generalizan esos porcentajes a todo el backend ni se afirma MC/DC.

Las tres aserciones Postman fallidas pertenecen a **un caso**, API-089/AUTH-01: dos contraseñas distintas después del byte 72 autentican la misma cuenta. Cero errores de transporte. Se comprobó 401/401/401/429 con límite aislado y el smoke negativo falló al faltar el servidor, como debía. [Cobertura y caminos](tests-functional/reports/unit-summary.md), [cobertura inicial](metrics-static/baseline-setup.md), [regresión Postman/smoke](tests-performance/reports/regression/api-summary.md).

### 4. Resultados de rendimiento y observabilidad

Dataset sintético: 50 000 reportes y 150 000 comentarios. API: 1 CPU/768 MiB; PostgreSQL: 1 CPU/1 GiB; pool de 8 conexiones. Nominal: rampa a 20 VU, 3 min estables y descenso. Estrés: rampas hasta 20, 50, 100, 200 y 400 VU. SLO académico previo: p95 < 500 ms y errores HTTP/contrato < 1 %. Se elevaron los límites de solicitudes sólo en el laboratorio para que una única IP no agotara la cuota original de 300/min.

| Perfil / versión | Solicitudes | p95 ms | Errores HTTP | Cumple SLO |
|---|---:|---:|---:|---|
| Nominal anterior | 791 | 5 001.05 | 91.15 % | No |
| Nominal optimizado | 4 035 | 136.46 | 0 % | Sí, en este escenario |
| Estrés anterior | 7 966 | 5 001.02 | 98.53 % | No |
| Estrés optimizado | 20 979 | 2 239.58 | 22.82 % | No |

En los 180 s estables del nominal, el throughput útil pasó de **0.02 a 19.17 respuestas válidas/s**; p95 posterior de ese intervalo=143.23 ms, diferente del 136.46 ms global. El primer incumplimiento posterior de latencia se observó en una ventana con 42–46 VU muestreados: no es una capacidad sostenible exacta. Tras retirar estrés: salud 12/12 y preflight 66/66 correctos. [Perfiles, controles y resultados completos](tests-performance/reports/optimization-comparison.md).

**Capturas reales de Grafana:** abrir las imágenes para leerlas a tamaño completo. Los paneles representan ventanas de 5 s; no confundirlas con percentiles globales. Cada captura incluye carga, tasa HTTP, percentiles, errores, CPU, memoria y conexiones.

Nominal antes:

![Grafana nominal anterior](tests-performance/reports/baseline-nominal-2026-12-02T23-07-27-050Z-grafana.png)

Nominal después:

![Grafana nominal optimizado](tests-performance/reports/optimized-nominal-2026-12-02T23-33-10-448Z-grafana.png)

Estrés antes:

![Grafana estrés anterior](tests-performance/reports/baseline-stress-2026-12-02T23-12-05-931Z-grafana.png)

Estrés después:

![Grafana estrés optimizado](tests-performance/reports/optimized-stress-2026-12-02T23-37-24-642Z-grafana.png)

### 5. Diagnóstico de cuello de botella y refactorización

**Causa sustentada:** las consultas activas y EXPLAIN ANALYZE mostraron búsquedas ILIKE con recorridos secuenciales y agregados de comentarios antes de limitar reportes. PostgreSQL consumía en promedio 95.68 % de su núcleo nominal, frente a poco CPU de API/generador. El mapa calculaba un total que descartaba.

**Cambio aplicado:** paginar primero; agrupar comentarios sólo para IDs devueltos; evitar el count total del mapa; añadir GIN trigram sobre título y descripción y B-tree compuesto sobre estado/fecha descendente. Se conserva el total que usa la paginación del listado. Fuente: [repositorio de reportes](backend/src/repositories/report.repo.ts), [servicio](backend/src/services/report.service.ts), [migración](backend/prisma/migrations/20261202233000_optimize_report_reads/migration.sql).

**Efecto y límites:** el p95 nominal bajó 97.27 % y la CPU media DB nominal pasó a 12.83 %; con estrés la API llega aproximadamente a un núcleo mientras DB conserva margen. Se mide el paquete de cambios, no la contribución aislada de cada índice. La nueva transacción RepeatableRead/timeout 10 s tiene maxWait predeterminado de 2 s; los rechazos P2028 más tempranos influyen en la latencia de estrés, que no se presenta como ganancia pura de capacidad. Los índices requieren pg_trgm, ocupan espacio y agregan coste de escritura no medido. Una ejecución por perfil/versión, mezcla probabilística y host compartido limitan la generalización.

### 8. Matriz de Calidad del Producto (ISO/IEC 25010)

La calificación de 1 a 5 es una **valoración académica del auditor para este entregable**, no una puntuación prescrita por ISO, ni la nota de la profesora, ni el porcentaje de tests dividido entre veinte. Escala: 1=incumplimiento generalizado; 2=funcionamiento con defectos materiales abiertos; 3=funcionamiento parcial con limitaciones relevantes; 4=criterios evaluados mayormente satisfechos con limitaciones menores; 5=criterios evaluados satisfechos sin hallazgos materiales abiertos. Se permiten medios puntos. No se asigna 5 a aspectos sin evaluar ni se promedian las cinco características como certificación global.

| Característica ISO 25010 | Evidencia / Métrica en el Portafolio | Resultado cuantitativo | Calificación (1 a 5) | Diagnóstico técnico |
|---|---|---|---:|---|
| Adecuación Funcional | Caja blanca, integración y Postman; E03/E04/E10 de la matriz detallada | 188/188 y 59/59 (100 %); Postman 91/92 solicitudes (98.91 %), 390/393 aserciones (99.24 %) | 3.0 | Los flujos ensayados funcionan, pero AUTH-01 e IMG-01 son incumplimientos materiales y falta aceptación completa de requisitos. El alto porcentaje no justifica 5. |
| Eficiencia de Desempeño | p95 y throughput útil nominal; k6/Grafana, E08/E09 | Nominal posterior: p95 global 136.46 ms; estable 19.17 éxitos/s y p95 143.23 ms; 0 % errores | 3.5 | Cumple nominal definido y mejora notablemente; estrés posterior no cumple. Ensayo único de lecturas sintéticas y coste de escrituras sin medir impiden una nota superior. |
| Fiabilidad | Errores bajo estrés y recuperación; E08/E11 | Estrés posterior 22.82 % errores; salud posterior 12/12 y preflight 66/66 | 2.5 | Recupera al retirar carga, pero conserva fallos en saturación. No se probaron failover, restauración ni disponibilidad prolongada. |
| Mantenibilidad | V(G), CBO/LCOM y deuda; E01/E02/E06/E10 | V(G) medio 1.70/155 funciones, máximo 11; 8 avisos ampliados revisados; duplicación 0 % a 50 tokens y 0.49 % a 30; LCOM1 de AppError N/A | 3.0 | Cambio localizado con regresiones correctas; persisten complejidad, ternario y acoplamiento del mapper. Proxies modulares declarados, sin fabricar métricas de clases. |
| Seguridad | Autenticación, roles, entradas y dependencias; E04/E05/E06 | Un caso AUTH-01 con 3 aserciones fallidas; 3 imágenes truncadas aceptadas; 5 entradas altas de paquetes backend/shared en npm y Multer adicional por revisión manual | 2.0 | Permisos y tokens tienen pruebas positivas, pero los defectos confirmados y dependencias pendientes impiden recomendar producción. No hay pentest ni cobertura exhaustiva de amenazas. |

Las otras características y sus aspectos no evaluados se conservan en la matriz detallada; no se les inventa una calificación numérica sin evidencia. Los ejemplos de la consigna (95 %, 380 ms y notas 4.5, etc.) no se utilizaron como resultados del proyecto.


### 9. Dictamen y conclusiones de SQA

**¿El software está listo para producción o es suficientemente bueno?** Es suficientemente bueno para demostración académica controlada con datos sintéticos y límites explícitos. No se recomienda producción: permanecen AUTH-01, IMG-01, dependencias afectadas y errores bajo estrés. El SLO nominal aprobado no certifica todo el producto.

**¿Qué deuda técnica y vicios previos se descubrieron?** Conteos y agregados innecesarios, búsquedas/ordenación sin índices adecuados, concentración de decisiones en errorHandler, ternario anidado, dependencia evitable del mapper con autenticación, validación superficial de imágenes y manejo de contraseñas que no diferencia bytes posteriores al límite de bcrypt. Las reglas de transición deben contrastarse con requisitos. CORS es un hotspot revisable y las dependencias requieren análisis de alcanzabilidad, no conteo ciego de alertas.

**¿Qué aprendizaje de arquitectura y aseguramiento se obtuvo?** Una aplicación puede aprobar sus pruebas existentes y conservar defectos no contemplados. Los CFG orientan caminos y oráculos; la arquitectura determina si CK de clases es aplicable o exige una adaptación modular declarada. Los planes SQL y la telemetría permiten encontrar trabajo evitable; las regresiones y condiciones conservadas permiten atribuir una mejora observada sin inventar ausencia de riesgos. Optimizar desplaza el límite y obliga a medir de nuevo.

Se responden las tres preguntas de cierre proporcionadas en la consigna. [Dictamen ampliado](docs/sqa/dictamen-final.md), [matriz de 31 subcaracterísticas](docs/sqa/matriz-iso25010.md) y [hallazgos](tests-functional/findings.md).


### Reproducción del portafolio

Requisitos : Docker Desktop con contenedores Linux; Node/npm y dependencias fijadas. Contratos/caja blanca se ejecutaron con Node 24.22.3; rendimiento con Node 22.23.5 dentro de Docker. La migración de índices requiere PostgreSQL con `pg_trgm` disponible y permiso para instalar la extensión.

```powershell
# Desde la raíz: dependencias del producto y de instrumentos aislados
npm ci
npm ci --prefix metrics-static
npm ci --prefix tests-functional

# Verificar documentación, enlaces y cifras contra los reportes conservados
node docs/sqa/verify-portfolio.mjs
```

Para repetir mediciones: [estática](metrics-static/README.md), [funcional](tests-functional/README.md) y [rendimiento](tests-performance/README.md). Usar directorios nuevos de resultados para conservar la evidencia previa. El arnés DB usa `cityfix_test` y bases nuevas de contratos; el rendimiento usa `cityfix_sqa_perf`, separada de la demo. El laboratorio de contratos necesita PostgreSQL de desarrollo activo y puertos 3100–3102 libres; el de rendimiento usa API 3200 y Grafana 3001.

Newman conserva salida 1 por AUTH-01; k6 conserva salida 99 si incumple umbrales. No convertir esas salidas en aprobaciones: consultar los reportes. Una ejecución nueva puede variar por muestreo/carga del host; el audit de dependencias también puede cambiar con los avisos publicados. Las carpetas `.runtime`, `.env`, `node_modules` y cobertura HTML local no forman parte de la evidencia pública. No se requiere una cuenta de Grafana Cloud: las capturas y los datos están conservados; el panel local requiere los servicios activos.

```mermaid
flowchart LR
  M["App móvil<br/>Expo · React Native"] -->|REST + JWT| API
  W["Web<br/>React · Vite<br/>panel + vista ciudadana"] -->|/api| P["Proxy nginx"]
  P --> API
  API["API REST<br/>Express · Zod · Prisma"] --> DB[("PostgreSQL")]
  API --> F[["Fotos<br/>backend/uploads"]]
  S["shared/<br/>tipos, DTOs y schemas Zod"] -.-> M & W & API
```

## Roles

| Rol | Qué hace | Dónde |
|---|---|---|
| **Ciudadano** | Se registra, levanta reportes con foto y ubicación, sigue su avance y comenta | App móvil y `/mis-reportes` en la web |
| **Operador** | Atiende los reportes que tiene asignados: cambia su estado y comenta | Panel web |
| **Administrador** | Gestiona todos los reportes, asigna responsables y administra categorías y roles de usuarios | Panel web |

Solo la cuenta de ciudadano puede crear reportes. Para consultar la API hay que iniciar sesión.

## Estados del reporte

```mermaid
stateDiagram-v2
  [*] --> OPEN: el ciudadano reporta
  OPEN --> ASSIGNED: el admin asigna responsable
  ASSIGNED --> OPEN: se quita el responsable
  ASSIGNED --> IN_PROGRESS: operador o admin
  IN_PROGRESS --> RESOLVED: operador o admin
  ASSIGNED --> REJECTED: operador o admin
  IN_PROGRESS --> REJECTED: operador o admin
  RESOLVED --> [*]
  REJECTED --> [*]
```

El diagrama muestra el recorrido habitual. Operador y administrador también pueden corregir un estado a mano, con dos
límites: `ASSIGNED` exige responsable y `OPEN` exige que no lo haya. El operador solo cambia los reportes que tiene
asignados. Cada cambio de estado y de responsable queda en el historial.

## Modelo de datos

```mermaid
erDiagram
  User ||--o{ Report : "crea"
  User |o--o{ Report : "atiende"
  Category ||--o{ Report : "clasifica"
  Report ||--o{ Comment : "tiene"
  User ||--o{ Comment : "escribe"
  Report ||--o{ StatusHistory : "registra"
  User ||--o{ StatusHistory : "cambia"
  Report ||--o{ AssignmentHistory : "registra"
  User ||--o{ AssignmentHistory : "asigna"
  User ||--o{ RefreshToken : "abre sesión"

  User {
    uuid id
    string name
    string email
    string passwordHash
    Role role
  }
  Category {
    uuid id
    string name
  }
  Report {
    uuid id
    string title
    string description
    string imageUrl
    float latitude
    float longitude
    ReportStatus status
    uuid authorId
    uuid assigneeId
    uuid categoryId
    uuid clientId
    datetime createdAt
  }
  Comment {
    uuid id
    string content
    uuid reportId
    uuid authorId
  }
  StatusHistory {
    uuid id
    ReportStatus from
    ReportStatus to
    uuid changedBy
  }
  AssignmentHistory {
    uuid id
    uuid fromId
    uuid toId
    uuid changedById
    string reason
  }
  RefreshToken {
    uuid id
    string tokenHash
    string familyId
    datetime expiresAt
    datetime revokedAt
  }
```

## Estructura (monorepo con npm workspaces)

| Carpeta | Qué es | Documentación |
|---|---|---|
| [`backend/`](backend) | API REST: Express, Prisma (PostgreSQL), Zod, JWT con refresh rotatorio, subida de imágenes | [backend/README.md](backend/README.md) (referencia de la API) |
| [`web/`](web) | Panel del municipio y vista ciudadana: React, React Router, React Query, Redux Toolkit | [web/README.md](web/README.md) |
| [`shared/`](shared) | Tipos, DTOs y schemas Zod que usan backend y web (`@cityfix/shared`) | — |
| [`mobile/`](mobile) | App Expo (proyecto aparte, no es workspace) | [mobile/README.md](mobile/README.md) |
| [`proxy/`](proxy) | nginx de entrada del stack Docker | — |
| [`metrics-static/`](metrics-static) | Métricas, CFG, acoplamiento/cohesión y deuda técnica | [Guía estática](metrics-static/README.md) |
| [`tests-functional/`](tests-functional) | Caminos, Postman, smoke y registro de hallazgos | [Guía funcional](tests-functional/README.md) |
| [`tests-performance/`](tests-performance) | k6, telemetría y optimización antes/después | [Guía de rendimiento](tests-performance/README.md) |
| [`docs/sqa/`](docs/sqa) | Matriz ISO 25010, dictamen y verificación documental | [Dictamen](docs/sqa/dictamen-final.md) |

## Arranque rápido

Requisitos: Node 22+, Docker (para PostgreSQL); pg_trgm y permiso CREATE para la nueva migración. Este arranque es de desarrollo/demo; las mediciones usan bases separadas.

```bash
docker compose -f docker-compose.dev.yml up -d   # PostgreSQL en localhost:5432
npm ci                                           # instala las versiones fijadas
cp backend/.env.example backend/.env             # cambia JWT_ACCESS_SECRET (mín. 32 caracteres)
cd backend
npx prisma generate
npx prisma migrate deploy                        # aplica las migraciones versionadas
node --require dotenv/config --import tsx prisma/seed.ts
# Opcional: 80 reportes; cargar .env también en este proceso
node --require dotenv/config --import tsx prisma/seed-demo.ts
cd ..
```

En dos terminales:

```bash
npm run dev        # API en http://localhost:3000/api
```

```bash
npm run dev:web    # Web en http://localhost:5173
```

Cuentas de prueba que crea el seed (solo para desarrollo):

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@cityfix.local` | `Admin1234!` |
| Operador | `operador@cityfix.local` | `Operador1234!` |

Los ciudadanos se registran desde la app o en `/registro`.

Los comandos de seed anteriores cargan `.env` explícitamente (ENV-01); no asumir que ejecutar `npm run db:seed` a solas carga ese archivo. Las pruebas DB requieren `cityfix_test` existente y aplican sus migraciones; consultar la [preparación del entorno](metrics-static/baseline-setup.md) antes de ejecutarlas por primera vez. No apuntarlas a datos de la demo o producción.

`db:seed:demo` agrega reportes en Oaxaca de Juárez con historial, asignaciones y comentarios, más ciudadanos
(`maria@`, `juan@`, `ana@`, `carlos@`, `lucia@demo.cityfix.local`) y operadores (`pedro@`, `rosa@demo.cityfix.local`),
todos con la contraseña `Demo1234!`. Se puede correr varias veces sin duplicar. No usar en producción.

**App móvil:**

```bash
cd mobile && npm install && npx expo start
```

Copia `mobile/.env.example` a `mobile/.env` y define `EXPO_PUBLIC_API_URL` con la IP de tu computadora (p. ej. `http://192.168.1.20:3000/api`), no `localhost`,
para que el celular alcance la API.

## Scripts de la raíz

| Script | Qué hace |
|---|---|
| `npm run dev` / `npm run dev:web` | API / web en modo desarrollo |
| `npm run build` | Typecheck y build de todos los workspaces |
| `npm run lint` | ESLint (`backend`, `shared` y `web`) |
| `npm test` | Tests de backend (Supertest + BD aislada `cityfix_test`) y web (Vitest) |
| `npm run test:e2e` | E2E con Playwright contra backend y BD reales (`cityfix_e2e`) |
| `npm run db:migrate` / `npm run db:seed` | Migraciones y datos de prueba |

Cobertura (mínimo 80 %): `npm run test:coverage -w @cityfix/backend` y `npm run test:coverage -w @cityfix/web`.
El móvil tiene sus propios scripts: `lint`, `typecheck`, `test` y `test:coverage` dentro de `mobile/`.

## Docker

Stack completo con un comando. Solo el proxy publica un puerto (`http://localhost:8080`); la API ejecuta las
migraciones al arrancar.

```mermaid
flowchart LR
  N["Navegador"] -->|:8080| P["proxy (nginx)"]
  P -->|/api y /uploads| B["backend"]
  P -->|resto| W["web (nginx, estáticos)"]
  B --> D[("db (PostgreSQL)")]
```

```bash
cp .env.example .env        # define JWT_ACCESS_SECRET y POSTGRES_PASSWORD
docker compose up -d --build --wait
docker compose exec backend npm run db:seed                                  # categorías y cuentas de prueba
docker compose exec -e ALLOW_DEMO_SEED=true backend npm run db:seed:demo     # opcional, solo para una demo
```

- `JWT_ACCESS_SECRET` y `POSTGRES_PASSWORD` son obligatorios y no tienen valor por defecto. La contraseña va dentro
  de una URL, así que conviene generarla con `openssl rand -hex 24`.
- PostgreSQL fija la contraseña al crear el volumen. Si el stack ya se había levantado antes con otra, pon esa misma
  en `.env` o cambia la contraseña en la base; `docker compose down -v` también lo resuelve, pero borra datos y fotos.
- El proxy añade las cabeceras de seguridad, incluida la Content-Security-Policy (permite las teselas de OpenStreetMap
  y Esri), y pasa la IP real al backend (`TRUST_PROXY=1`) para el límite de peticiones.
- El stack sirve HTTP. Para exponerlo en internet hay que poner TLS delante.
- `docker-compose.yml` usa su propio proyecto (`cityfix-stack`); `docker-compose.dev.yml` es solo PostgreSQL para
  desarrollo, con otra base de datos.

## CI y publicación de imágenes del proyecto original

Este apartado describe la configuración del grupo como referencia histórica, conservada en referencia-ci/ci-original.yml. En CityFix-SQA sólo se ejecuta .github/workflows/sqa-docs.yml, sin publicación de imágenes ni despliegue automático.


`.github/workflows/ci.yml` corre en cada pull request y en cada push a `main`: lint, build, tests con cobertura y E2E;
lint, tipos, tests y empaquetado de la app móvil; y el stack Docker completo probado a través del proxy.

En un push a `main`, si todo lo anterior pasa, publica las imágenes `cityfix-backend`, `cityfix-web` y `cityfix-proxy`
en GitHub Container Registry (etiquetas `latest` y el hash del commit). Es una entrega de imágenes: no arranca ningún
servidor. Para usarlas:

```bash
IMAGE_PREFIX=ghcr.io/yeisenk/cityfix docker compose pull backend web proxy
IMAGE_PREFIX=ghcr.io/yeisenk/cityfix docker compose up -d --no-build
```

Si los paquetes son privados hace falta `docker login ghcr.io` antes.

## Equipo y reglas de trabajo

| Área | Responsabilidad |
|---|---|
| Backend | API, autenticación, base de datos, tests de integración |
| Web | Panel del municipio, vista ciudadana, tests E2E |
| Móvil | App Expo: cámara, GPS, modo sin conexión |
| DevOps | Docker, compose, GitHub Actions, `shared/` |

- Cambios a `main` por pull request con al menos una revisión y CI en verde.
- Los cambios a `shared/` se avisan antes, porque afectan a backend, web y móvil.
- Después de hacer pull con migraciones nuevas: `npm run db:migrate` y `npm run db:seed`.

## Estado

Web/móvil y partes del despliegue conservan el estado declarado por el equipo; no constituyen verificaciones de esta auditoría. El estado de calidad del backend se rige por el dictamen SQA anterior.

| Parte | Estado |
|---|---|
| API (auth, reportes, categorías, comentarios, asignación, estadísticas, usuarios) | Implementada y auditada; mejora nominal verificada, hallazgos de calidad abiertos |
| Web: panel del municipio y vista ciudadana | Listo (con tests unitarios y E2E) |
| Docker (proxy, web, backend y base de datos) | Listo |
| App móvil: auth, reportes con foto y GPS, mapa, comentarios y modo sin conexión | En pruebas en Android; iOS sin probar |
| Mapas interactivos en web (ciudadano y panel) y móvil | Listo |
| GitHub Actions: lint, tests, build, E2E, móvil, Docker y publicación de imágenes | Configurado |
