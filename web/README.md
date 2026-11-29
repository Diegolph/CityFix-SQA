# CityFix · Web admin

Panel de administración en React + TypeScript (Vite). Lo usan los administradores del municipio para gestionar
los reportes que llegan desde la app móvil.

## Stack

- **React Router v6**: rutas protegidas (`ProtectedRoute`), filtros en la URL.
- **Redux Toolkit**: solo para la sesión (`store/sessionSlice.ts`).
- **React Query**: todos los datos del servidor (`hooks/queries.ts`), con invalidación tras cada mutación.
- **@cityfix/shared**: DTOs y schemas Zod compartidos con el backend (p. ej. `categorySchema` para validar el formulario).

## Arranque local

Con el backend corriendo en `http://localhost:3000` (ver `backend/README.md`):

```bash
npm install            # desde la raíz (workspaces)
npm run dev -w @cityfix/web   # http://localhost:5173
```

Logins de prueba (del seed): `admin@cityfix.local` / `Admin1234!` y `operador@cityfix.local` / `Operador1234!`.
Solo entran usuarios con rol `ADMIN` u `OPERATOR`; un ciudadano recibe un mensaje y se cierra su sesión.

En desarrollo, Vite reenvía `/api` y `/uploads` al backend (`API_PROXY_TARGET`, por defecto `http://localhost:3000`),
así que no hace falta `VITE_API_URL`. En producción, `VITE_API_URL` es el origen del backend; vacío = mismo origen (nginx).

| Script | |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Typecheck + build a `dist/` |
| `npm test` | Vitest + Testing Library (jsdom) |

## Pantallas

| Ruta | Qué hace | Quién |
|---|---|---|
| `/login` | Inicio de sesión | — |
| `/` | Dashboard: conteo por estado, sin asignar, por categoría; asignados a mí y recientes | ambos |
| `/reports` | Lista con búsqueda, filtros (estado, categoría, responsable), orden y paginación | ambos |
| `/reports/:id` | Detalle: foto, ubicación, historial, comentarios. Cambiar estado (operador: solo si es suyo) | ambos |
| `/reports/:id` | Asignar responsable y eliminar reporte | admin |
| `/categories` | Alta, edición y baja de categorías | admin |
| `/users` | Buscar usuarios y cambiar su rol (p. ej. ciudadano → operador) | admin |

## Sesión y tokens

- El access token vive en memoria; el refresh token en `localStorage`, para restaurar la sesión al recargar.
- Ante un 401, `api/client.ts` hace **una sola** llamada a `/auth/refresh` compartida por todas las peticiones
  que fallen a la vez (el refresh token rota y reusarlo revocaría la sesión) y reintenta.
- Si el refresh falla, se limpian los tokens y se manda al login.

## Permisos

`lib/permissions.ts` concentra las reglas de UI (qué botones se muestran) y `RequireRole` protege las rutas de admin.
El backend vuelve a validar todo, así que ocultar un botón es solo comodidad.
