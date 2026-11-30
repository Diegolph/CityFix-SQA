# CityFix

Reportes ciudadanos de incidencias urbanas en **Oaxaca de Juárez**: baches, luminarias apagadas, basura, fugas…
La ciudadanía reporta con foto y ubicación desde el celular (o la web) y el municipio los atiende desde un panel web.

```mermaid
flowchart LR
  M["App móvil<br/>Expo · React Native"] -->|REST + JWT| API
  W["Web<br/>React · Vite<br/>panel + vista ciudadana"] -->|/api vía proxy| API
  API["API REST<br/>Express · Zod · Prisma"] --> DB[("PostgreSQL")]
  API --> F[["Fotos<br/>backend/uploads"]]
  S["shared/<br/>tipos, DTOs y schemas Zod"] -.-> M & W & API
```

## Roles

| Rol | Qué hace | Dónde |
|---|---|---|
| **Ciudadano** | Se registra, levanta reportes con foto y ubicación, sigue su avance y comenta | App móvil y `/mis-reportes` en la web |
| **Operador** | Atiende los reportes que tiene asignados: cambia su estado y comenta | Panel web |
| **Administrador** | Todo lo anterior, más asignar responsables, categorías y roles de usuarios | Panel web |

Ciclo de un reporte: `PENDING` → `IN_PROGRESS` → `RESOLVED` o `REJECTED`. Cada cambio de estado y de responsable
queda en el historial del reporte.

## Estructura (monorepo con npm workspaces)

| Carpeta | Qué es | Documentación |
|---|---|---|
| [`backend/`](backend) | API REST: Express, Prisma (PostgreSQL), Zod, JWT con refresh rotatorio, subida de imágenes | [backend/README.md](backend/README.md) (referencia de la API) |
| [`web/`](web) | Panel del municipio y vista ciudadana: React, React Router, React Query, Redux Toolkit | [web/README.md](web/README.md) |
| [`shared/`](shared) | Tipos, DTOs y schemas Zod que usan backend y web (`@cityfix/shared`) | — |
| [`mobile/`](mobile) | App Expo para ciudadanos (proyecto aparte, no es workspace) | — |

## Arranque rápido

Requisitos: Node 22+, Docker (para PostgreSQL).

```bash
docker compose -f docker-compose.dev.yml up -d   # PostgreSQL en localhost:5432
npm install                                      # instala backend, web y shared
cp backend/.env.example backend/.env             # cambia JWT_ACCESS_SECRET (mín. 32 caracteres)
npm run db:migrate                               # crea las tablas
npm run db:seed                                  # categorías + cuentas de prueba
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

**App móvil:**

```bash
cd mobile && npm install && npx expo start
```

Define `EXPO_PUBLIC_API_URL` con la IP de tu computadora (p. ej. `http://192.168.1.20:3000/api`), no `localhost`,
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

Cobertura del web: `npm run test:coverage -w @cityfix/web` (mínimo 80 %).

## Docker

Stack completo con un comando (PostgreSQL + API + Web en `http://localhost:8080`, ejecuta migraciones al iniciar):

```bash
docker compose up -d --build
docker compose exec backend npm run db:seed   # opcional: categorías y cuentas de prueba
```

- `docker-compose.yml`: stack completo (`db`, `backend`, `web`), configurable con `WEB_PORT`, `JWT_ACCESS_SECRET` y credenciales de PostgreSQL.
- `docker-compose.dev.yml`: solo PostgreSQL para desarrollo local.
- `backend/Dockerfile` y `web/Dockerfile`: imágenes independientes (contexto = raíz del monorepo). Ver [backend/README.md](backend/README.md#docker) y [web/README.md](web/README.md#docker).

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

| Parte | Estado |
|---|---|
| API (auth, reportes, categorías, comentarios, asignación, estadísticas, usuarios) | Listo (con tests de integración) |
| Web: panel del municipio y vista ciudadana | Listo (con tests unitarios, 98 % de cobertura, y E2E) |
| Docker (backend, web y compose completo) | Listo |
| App móvil: login, registro e inicio | En progreso (falta cámara, GPS, modo sin conexión y conectar el registro a la API) |
| GitHub Actions | Pendiente |
