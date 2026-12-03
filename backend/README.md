# CityFix API

Express + Prisma (PostgreSQL) + Zod. Los schemas y DTOs compartidos viven en `shared/` (`@cityfix/shared`).

## Arranque local

```bash
docker compose -f docker-compose.dev.yml up -d   # Postgres (desde la raíz)
npm ci                                           # desde la raíz (workspaces)
cp backend/.env.example backend/.env             # y ajustar JWT_ACCESS_SECRET (≥32 chars)
cd backend
npx prisma generate
npx prisma migrate deploy
node --require dotenv/config --import tsx prisma/seed.ts
npm run dev                                      # http://localhost:3000/api
npm test                                         # BD aislada cityfix_test; debe existir antes
```

Variables de entorno (validadas con Zod al arrancar): `DATABASE_URL`, `JWT_ACCESS_SECRET`, `ACCESS_TTL` (15m),
`REFRESH_TTL_DAYS` (7), `PORT`, `UPLOAD_DIR`, `AUTH_RATE_LIMIT_MAX` (10), `API_RATE_LIMIT_MAX` (300),
`TRUST_PROXY` (1 detrás de nginx/compose).

El seed carga `.env` explícitamente (ENV-01). La migración de optimización requiere PostgreSQL con `pg_trgm` y permiso para instalar la extensión; planificar creación de índices si hay tráfico. Para crear `cityfix_test` una sola vez, desde la raíz y con la DB activa: `docker compose -f docker-compose.dev.yml exec -T db createdb -U cityfix cityfix_test`. Las pruebas vacían tablas de esa base; no usar una conexión a datos reales. [Portafolio y dictamen SQA](../docs/sqa/dictamen-final.md).

## Convenciones

- Base URL: `/api`. JSON salvo `POST /reports` (multipart).
- Healthcheck: `GET /api/health` (público) verifica conexión con PostgreSQL (`200 { "status": "ok" }` o `503` si la BD no responde).
- Autenticación: `Authorization: Bearer <accessToken>`.
- IDs: UUID. Fechas: ISO 8601.
- Paginación: `?page=1&limit=20` (limit máx. 100) → `{ data: [...], meta: { page, limit, total, totalPages } }`.
- Errores, siempre con este formato:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Datos inválidos", "details": { "email": ["Invalid email"] } } }
```

| Status | code | Cuándo |
|---|---|---|
| 400 | `VALIDATION_ERROR` / `BAD_REQUEST` / `UPLOAD_ERROR` | Datos, id, JSON o imagen inválidos |
| 401 | `UNAUTHORIZED` | Sin token, token expirado o credenciales malas |
| 403 | `FORBIDDEN` | Sin permisos (rol, no eres el dueño o el reporte no está asignado a ti) |
| 404 | `NOT_FOUND` | Recurso o ruta inexistente |
| 409 | `CONFLICT` | Email/categoría duplicada, categoría con reportes |
| 429 | `RATE_LIMITED` | Demasiadas solicitudes (headers `RateLimit-*`) |

## Auth

| Método y ruta | Body | Respuesta |
|---|---|---|
| `POST /auth/register` | `{ name, email, password }` (pass 8–72) | 201 `{ user, accessToken, refreshToken }` |
| `POST /auth/login` | `{ email, password }` | 200 `{ user, accessToken, refreshToken }` |
| `POST /auth/refresh` | `{ refreshToken }` | 200 `{ accessToken, refreshToken }` |
| `POST /auth/logout` | `{ refreshToken }` | 204 (idempotente) |
| `GET /auth/me` (requiere token) | — | 200 `UserDto` |

`register` y `login` tienen límite de 10 intentos / 15 min por IP.

**Cómo manejar los tokens en web y móvil**
- El access token dura 15 min. Al recibir 401 en una petición, llama a `/auth/refresh` **una sola vez** (si hay varias peticiones
  fallando a la vez, que compartan esa misma llamada) y reintenta.
- El refresh token **rota en cada uso**: guarda siempre el nuevo y descarta el viejo.
- Si un refresh token ya usado se presenta otra vez, se asume robo y se **revoca toda la sesión**: el siguiente refresh da 401
  y hay que volver a hacer login.
- Si `/auth/refresh` da 401, borra los tokens y manda al usuario a login.
- Móvil: guarda el refresh token en almacenamiento seguro (Keychain/Keystore).

## Categories

| Ruta | Acceso | Body |
|---|---|---|
| `GET /categories` | autenticado | — → `[{ id, name }]` |
| `POST /categories` | admin | `{ name }` → 201 |
| `PUT /categories/:id` | admin | `{ name }` |
| `DELETE /categories/:id` | admin | 204; 409 si tiene reportes |

## Reports

`ReportDto`: `{ id, title, description, imageUrl, latitude, longitude, status, category:{id,name}, author:{id,name}, assignee:{id,name}|null, commentsCount, createdAt, updatedAt }`.
`status`: `OPEN | ASSIGNED | IN_PROGRESS | RESOLVED | REJECTED`.

**Ciclo de estados**
- Un reporte nuevo es `OPEN` (sin responsable).
- Asignar un responsable a un `OPEN` lo pasa a `ASSIGNED`; quitárselo a un `ASSIGNED` lo regresa a `OPEN`. Ambos cambios
  quedan en el historial. Lo mismo ocurre si bajar a un usuario a `CITIZEN` le quita sus asignaciones.
- Cambiar o quitar el responsable de un reporte en otro estado no modifica el estado.
- Por `PATCH /reports/:id/status`: `ASSIGNED` exige que haya responsable y `OPEN` exige que no lo haya (400).

| Ruta | Acceso | Notas |
|---|---|---|
| `GET /reports` | autenticado | Filtros: `status`, `categoryId`, `authorId`, `assigneeId` (UUID o `none` = sin asignar), `q` (título/descripción), `sortBy` (`createdAt\|updatedAt\|status`), `order` (`asc\|desc`), `page`, `limit` |
| `GET /reports/map` | autenticado | Reportes con ubicación, sin paginar (máx. 1000; primero los abiertos y, dentro de cada estado, los recientes) → `ReportDto[]`. Filtros: `status`, `categoryId`, `authorId`, `assigneeId`, `q` |
| `GET /reports/:id` | autenticado | |
| `POST /reports` | ciudadano | **multipart/form-data**: `title` (3–120), `description` (10–2000), `categoryId`, `latitude?`, `longitude?`, `image?`, `clientId?` (UUID; si se repite, devuelve el reporte ya creado en vez de duplicarlo) |
| `PUT /reports/:id` | dueño o admin | `{ title?, description?, categoryId?, latitude?, longitude? }` (`null` limpia la coordenada). El dueño solo mientras esté `OPEN` |
| `PATCH /reports/:id/status` | admin u operador | `{ status }`; registra historial. 400 si ya tiene ese estado o rompe la regla de `ASSIGNED`/`OPEN`. El operador solo en reportes asignados a él |
| `PATCH /reports/:id/assignee` | admin | `{ assigneeId }` (UUID de un operador/admin, o `null` para quitar). 400 si es ciudadano o no existe |
| `DELETE /reports/:id` | dueño o admin | 204; borra también la imagen |
| `GET /reports/:id/history` | operador, admin o autor del reporte | `[{ id, from, to, changedBy:{id,name}, createdAt }]` (`from` es `null` en la creación) |
| `GET /reports/:id/assignments` | admin u operador | `[{ id, from, to, changedBy:{id,name}, reason, createdAt }]`. `from`/`to` son `{id,name}` o `null` (sin asignar). `reason`: `MANUAL` (un admin lo cambió) o `ROLE_CHANGE` (se quitó al bajar al responsable a ciudadano). Reasignar al mismo responsable no agrega entrada |

**Imagen**: campo `image`, JPEG/PNG/WebP, máx. 5 MB (se valida el contenido real, no solo el MIME). `imageUrl` es una ruta
relativa (`/uploads/<uuid>.png`); se sirve desde el mismo host de la API: `http://host:3000` + `imageUrl`.

```bash
curl -X POST http://localhost:3000/api/reports \
  -H "Authorization: Bearer $TOKEN" \
  -F title="Bache en la esquina" -F description="Bache profundo frente al Zócalo" \
  -F categoryId=$CAT -F latitude=17.0607 -F longitude=-96.7253 -F image=@foto.png
```

## Límites municipales

`GET /geo/municipalities` (público): GeoJSON de 15 municipios de la zona metropolitana de Oaxaca
(`properties: { name, osmId, center:[lat,lng] }`). Fuente: OpenStreetMap, licencia ODbL (mostrar atribución).

## Comments

`CommentDto`: `{ id, content, reportId, author:{id,name}, createdAt }`.

| Ruta | Acceso | Notas |
|---|---|---|
| `GET /reports/:id/comments` | autenticado | Paginado, más antiguos primero |
| `POST /reports/:id/comments` | autenticado | `{ content }` (1–1000) → 201 |
| `DELETE /comments/:id` | autor o admin | 204 |

## Roles

`CITIZEN` (por defecto al registrarse), `OPERATOR` (atiende los reportes que le asignan) y `ADMIN`.

## Users (admin)

| Ruta | Notas |
|---|---|
| `GET /users` | Paginado. Filtros: `role`, `q` (nombre/email) → `UserDto[]` |
| `PATCH /users/:id/role` | `{ role }`. 400 si es tu propio usuario. Al pasar a `CITIZEN` se quitan sus reportes asignados y queda registrado en `/reports/:id/assignments`. Revoca sus refresh tokens: el rol nuevo aplica al volver a entrar (su access token actual dura hasta 15 min) |

## Stats (admin u operador)

| Ruta | Respuesta |
|---|---|
| `GET /stats/reports-by-status` | `{ total, unassigned, byStatus: { OPEN, ASSIGNED, IN_PROGRESS, RESOLVED, REJECTED } }` |
| `GET /stats/reports-by-category` | `[{ id, name, count }]` (incluye categorías con 0) |

Son públicas únicamente `POST /auth/register|login|refresh|logout`, `GET /health`, `GET /geo/municipalities` y las fotos
de `/uploads`. El resto requiere `Authorization: Bearer <accessToken>`.

## Estructura

```
src/routes → controllers → services → repositories (Prisma)
src/middlewares   authenticate, requireRole, validate(zod), upload, rateLimit, error
src/lib           AppError, asyncHandler, paginación, archivos
tests/            Supertest contra cityfix_test
```

## Docker

Con `docker compose` es obligatorio definir `JWT_ACCESS_SECRET` en el `.env` de la raíz. Los datos de demostración
están bloqueados en producción salvo con `ALLOW_DEMO_SEED=true`.

`backend/Dockerfile` usa build multi-stage con `node:22-alpine`, ejecuta como usuario no-root (`node`), aplica
`prisma migrate deploy` al arrancar y expone el puerto `3000`. El contexto de build es la **raíz** del monorepo:

```bash
docker build -f backend/Dockerfile -t cityfix-backend .
docker run -p 3000:3000 \
  -e DATABASE_URL=postgresql://cityfix:cityfix@host.docker.internal:5432/cityfix \
  -e JWT_ACCESS_SECRET=cambia-este-secreto-de-al-menos-32-caracteres \
  cityfix-backend
```

En el stack completo (`docker-compose.yml` en la raíz) se levanta junto con PostgreSQL y nginx;
para ejecutar el seed dentro del contenedor: `docker compose exec backend npm run db:seed`.
