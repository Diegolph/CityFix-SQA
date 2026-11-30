# CityFix · Web

## Mapas

Leaflet con teselas de OpenStreetMap (calles) y Esri (satélite); no requieren API key.

- `/mapa` (panel): agrupación de marcadores, mapa de calor, leyenda que filtra por estado, filtros por categoría,
  responsable y periodo, indicadores (abiertos, sin asignar, antigüedad) y cambio de estado o asignación desde el mapa.
- `/mis-reportes/mapa` (ciudadano): reportes de la ciudad, filtro por categoría, estado y "solo mis reportes".
- Al crear un reporte se marca el lugar tocando el mapa o con el GPS del navegador.
- Cada mapa lleva su leyenda de colores por estado (con "Símbolos" para categorías, grupos y calor) y el interruptor
  "Límites municipales" (preferencia recordada por usuario en el navegador).
- Filtro por municipio en ambos mapas y resumen de reportes sin resolver por municipio en el panel. Límites de
  `GET /api/geo/municipalities` (OpenStreetMap, ODbL); la asignación de cada reporte se calcula en el navegador.
- `e2e/a11y.spec.ts` revisa con axe (WCAG 2 A/AA, claro y oscuro) que no haya problemas graves ni críticos.

App web en React + TypeScript (Vite) con dos partes:

- **Panel del municipio** (operadores y administradores): gestionar los reportes que llegan de la app móvil.
- **Vista ciudadana**: registrarse, levantar un reporte con foto y ubicación, y seguir su avance.

## Stack

- **React Router v6**: rutas protegidas y por rol (`ProtectedRoute`, `RequireRole`), filtros en la URL.
- **Redux Toolkit**: solo para la sesión (`store/sessionSlice.ts`).
- **React Query**: todos los datos del servidor (`hooks/queries.ts`), con invalidación tras cada mutación.
- **@cityfix/shared**: DTOs y schemas Zod compartidos con el backend (los formularios validan con los mismos schemas).

## Arranque local

Con el backend corriendo en `http://localhost:3000` (ver `backend/README.md`), desde la raíz:

```bash
npm install
npm run dev:web      # http://localhost:5173
```

Cuentas de prueba (del seed): `admin@cityfix.local` / `Admin1234!` y `operador@cityfix.local` / `Operador1234!`.
Un ciudadano se crea desde `/registro`.

En desarrollo, Vite reenvía `/api` y `/uploads` al backend (`API_PROXY_TARGET`, por defecto `http://localhost:3000`),
así que no hace falta `VITE_API_URL`. En producción nginx hace lo mismo (ver **Docker**).

## Scripts (dentro de `web/`, o `npm run <script> -w @cityfix/web` desde la raíz)

| Script | |
|---|---|
| `dev` | Servidor de desarrollo |
| `build` | Typecheck + build a `dist/` |
| `lint` | ESLint (`no-explicit-any` es error; 0 warnings permitidos) |
| `test` | Vitest + Testing Library (jsdom) |
| `test:coverage` | Igual, con cobertura; **falla si baja de 80 %** (líneas, ramas, funciones) |
| `test:e2e` | Playwright contra backend y BD reales (ver abajo) |

Desde la raíz también: `npm run lint`, `npm test`, `npm run build` y `npm run test:e2e` (corren en todos los workspaces).

## Pantallas

| Ruta | Qué hace | Quién |
|---|---|---|
| `/login`, `/registro` | Entrar o crear cuenta de ciudadano. Cada quien cae en su inicio | — |
| `/` | Dashboard: conteo por estado, sin asignar, por categoría; asignados a mí y recientes | personal |
| `/reports` | Lista con búsqueda, filtros (estado, categoría, responsable), botón para limpiar filtros activos, orden y paginación | personal |
| `/reports/:id` | Detalle, foto ampliable en lightbox, historial (estados + asignaciones), comentarios. Cambiar estado (operador: solo si es suyo) | personal |
| `/reports/:id` | Edición en línea del reporte (cualquier estado), asignar responsable y eliminar reporte | admin |
| `/categories` | Alta, edición y baja de categorías | admin |
| `/users` | Buscar usuarios y cambiar su rol; avisa cuántos reportes pierde quien baja a ciudadano | admin |
| `/mis-reportes` | Mis reportes con filtros, opción para limpiar filtros activos y paginación | cualquiera con sesión |
| `/mis-reportes/nuevo` | Nuevo reporte: título, categoría, descripción, ubicación (GPS o a mano) y foto (JPG/PNG/WebP, 5 MB) con vista previa y opción para quitarla antes de enviar | cualquiera con sesión |
| `/mis-reportes/:id` | Seguimiento del reporte, foto ampliable en lightbox, edición en línea si está `PENDING` y comentarios (con opción para borrar los propios) | cualquiera con sesión |

Un ciudadano que abre una ruta del panel termina en `/mis-reportes`; un operador que abre una de admin, en `/`.

## Sesión y tokens

- El access token vive en memoria; el refresh token en `localStorage`, para restaurar la sesión al recargar.
- Ante un 401, `api/client.ts` hace **una sola** llamada a `/auth/refresh` compartida por todas las peticiones
  que fallen a la vez (el refresh token rota y reusarlo revocaría la sesión) y reintenta.
- Si el refresh falla, se limpian los tokens y se manda al login, que recuerda a qué página volver.
  Si la persona cerró sesión a propósito no se recuerda: quien entre después va a su propio inicio.

## Permisos

`lib/permissions.ts` concentra las reglas de UI (qué botones se muestran) y `RequireRole` protege las rutas.
El backend vuelve a validar todo, así que ocultar un botón es solo comodidad.

## Tests

- **Unitarios y de páginas** (`tests/`): Vitest + Testing Library. `tests/utils.tsx` trae `mockApi` (fetch falso por
  ruta, p. ej. `'GET /reports/:id'`) y `renderPage` (monta una página con sesión, React Query y router).
- **E2E** (`e2e/`): Playwright levanta el backend (puerto 3100) y Vite (5190) con una BD propia, `cityfix_e2e`.
  Antes de empezar aplica migraciones y el seed; **no borra datos**: cada test usa nombres con sufijo único,
  así que se puede correr las veces que sea.

```bash
npx playwright install chromium     # una vez
npm run test:e2e                    # usa postgresql://cityfix:cityfix@localhost:5432/cityfix_e2e
E2E_DATABASE_URL=postgresql://…/cityfix_e2e npm run test:e2e   # otra BD
```

Si falla, `test-results/` guarda captura y trace (`npx playwright show-trace <ruta>/trace.zip`).

## Docker

`web/Dockerfile` construye con Node y sirve con nginx (imagen final ~75 MB). nginx sirve la SPA, reenvía `/api` y
`/uploads` al backend (mismo origen, sin CORS), comprime, cachea `/assets` y `/uploads` un año y agrega headers de seguridad.
El contexto de build es la **raíz** del monorepo:

```bash
docker build -f web/Dockerfile -t cityfix-web .
docker run -p 8080:80 -e BACKEND_URL=http://backend:3000 cityfix-web
```

| Variable | Dónde | Default | |
|---|---|---|---|
| `BACKEND_URL` | runtime | `http://backend:3000` | A dónde reenvía nginx `/api` y `/uploads` |
| `VITE_API_URL` | build (`--build-arg`) | vacío | Solo si la API vive en otro dominio |

En el stack completo (`docker-compose.yml` en la raíz) se configura así (con `TRUST_PROXY=1` en el backend):

```yaml
web:
  build: { context: ., dockerfile: web/Dockerfile }
  ports: ["8080:80"]
  environment: { BACKEND_URL: http://backend:3000 }
  depends_on: [backend]
```

`GET /healthz` responde `ok` (lo usa el `HEALTHCHECK` de la imagen).
