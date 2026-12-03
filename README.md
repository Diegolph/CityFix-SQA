# CityFix

Reportes ciudadanos de incidencias urbanas en **Oaxaca de Juárez**: baches, luminarias apagadas, basura, fugas…
La ciudadanía reporta con foto y ubicación desde el celular (o la web) y el municipio los atiende desde un panel web.

## Portafolio Integral de SQA

**Cierre documental: 2 de diciembre de 2026.** Auditoría del backend REST y schemas compartidos, con línea base `504da54d14b8512309e222665f7189b7e6fba0c7` y una optimización posterior identificada por [hashes e imagen](tests-performance/reports/optimization-change.json). La entrega se versiona en la rama `sqa/auditoria-calidad`; consultar su historial y PR para la revisión. Los hashes del experimento identifican las fuentes medidas antes del commit de cierre.

**Dictamen:** apto para demostración académica controlada con datos sintéticos; liberación productiva no recomendada con los hallazgos actuales. El nominal optimizado cumple el SLO del laboratorio, pero siguen abiertos AUTH-01, IMG-01, dependencias afectadas y el incumplimiento bajo estrés. La calidad de la auditoría no implica que todas las pruebas del producto deban aprobar.

### Recorrido de la entrega

| Dimensión de la rúbrica | Evidencia principal | Resultado / límite |
|---|---|---|
| Inspección estática y métricas | [Inventario, tres CFG y CBO/LCOM](metrics-static/README.md); [deuda, duplicación y dependencias](metrics-static/reports/technical-debt-summary.md) | V(G)=11/9/7. LCOM1 de instancia N/A en la única clase propia; adaptación modular explícita. Análisis estático de la línea base. |
| Arnés funcional | [Caminos y cobertura](tests-functional/reports/unit-summary.md); [colección Postman](tests-functional/postman/cityfix-api.postman_collection.json); [regresión API/smoke](tests-performance/reports/regression/api-summary.md) | 188/188 caminos; 59/59 integración posteriores; Postman 390/393 aserciones, un caso fallido conocido; smoke 6/6. |
| Rendimiento y observabilidad | [Laboratorio k6/InfluxDB/Grafana](tests-performance/README.md); [antes/después y capturas](tests-performance/reports/optimization-comparison.md) | Nominal: p95 5 001.05 → 136.46 ms, errores 91.15 % → 0 %. Estrés posterior aún falla: 22.82 % de errores. |
| Dictamen y evaluación de calidad | [Matriz ISO 25010](docs/sqa/matriz-iso25010.md); [dictamen final](docs/sqa/dictamen-final.md); [hallazgos](tests-functional/findings.md) | Modelo 2011 de ocho características/31 subcaracterísticas, edición declarada. Estados parciales y no evaluados; sin certificación ni puntuación ISO inventada. |

Leer primero el dictamen, después la matriz y finalmente los reportes enlazados. Las métricas estáticas y cobertura inicial no se presentan como una nueva medición global después de optimizar. El README de cada dimensión explica comandos y alcance. Web, móvil y CI remoto no se ejecutaron como parte de este cierre.

El [registro de verificación documental](docs/sqa/verification.json) conserva los controles ejecutados y hashes de los documentos principales. Comprueba cifras y enlaces locales; no sustituye nuevas pruebas del producto ni valida conformidad ISO.

### Reproducción del portafolio

Requisitos comprobados: Docker Desktop con contenedores Linux; Node/npm y dependencias fijadas. Contratos/caja blanca se ejecutaron con Node 24.22.3; rendimiento con Node 22.23.5 dentro de Docker. La migración de índices requiere PostgreSQL con `pg_trgm` disponible y permiso para instalar la extensión.

```powershell
# Desde la raíz: dependencias del producto y de instrumentos aislados
npm ci
npm ci --prefix metrics-static
npm ci --prefix tests-functional

# Verificar documentación, enlaces y cifras contra los reportes conservados
node docs/sqa/verify-portfolio.mjs
```

Para repetir mediciones, seguir [estática](metrics-static/README.md), [funcional](tests-functional/README.md) y [rendimiento](tests-performance/README.md). Usar directorios nuevos de resultados para conservar la evidencia previa. El arnés DB usa `cityfix_test` y bases nuevas de contratos; el rendimiento usa `cityfix_sqa_perf`, separada de la demo. El laboratorio de contratos necesita PostgreSQL de desarrollo activo y puertos 3100–3102 libres; el de rendimiento usa API 3200 y Grafana 3001.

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

## CI y publicación de imágenes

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
