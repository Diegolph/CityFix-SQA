# Línea base del entorno SQA

Fecha: 2026-12-02 (America/Mexico_City).

## Versión bajo auditoría

- Repositorio: https://github.com/YeisenK/CityFix
- Commit inicial: `504da54d14b8512309e222665f7189b7e6fba0c7`.
- Rama local: `sqa/auditoria-calidad`.
- SHA-256 de `package-lock.json`: `6E07016CBACBABA584D59711C252326EFA433168974D876596C6F394C5C21BB5`.
- Node.js: `v24.22.3`; npm: `11.19.1`; Prisma Client: `6.19.3`.
- El CI del proyecto usa Node 22. Las mediciones deben registrar la versión efectivamente utilizada; no asumir equivalencia con aquel entorno.

## Preparación y verificaciones ejecutadas

1. Clonado el repositorio y creada la rama de auditoría desde el commit indicado.
2. Ejecutado `npm ci --no-audit --no-fund`: 562 paquetes instalados, sin cambiar el archivo de bloqueo.
3. Creado `backend/.env` desde el ejemplo con secreto JWT aleatorio. Git ignora este archivo; no incluirlo en la entrega.
4. Ejecutado `npx prisma generate --schema=backend/prisma/schema.prisma`: correcto.
5. Ejecutado `npm run lint --workspace @cityfix/backend`: correcto.
6. Ejecutado `npm run build --workspace @cityfix/backend`: correcto. Este comando ejecuta `tsc --noEmit`; valida tipos, no produce un paquete de producción.

La instalación conservó las versiones fijadas. Las advertencias de dependencias obsoletas son indicios a analizar en el reporte de deuda técnica, no una auditoría completa de vulnerabilidades.

## Arranque y pruebas comprobados

Docker Desktop 4.101.0 instalado mediante winget; motor operativo en el contexto `desktop-linux` (WSL2). PostgreSQL 16 iniciado con `docker-compose.dev.yml`, en el contenedor `cityfix-db-1`.

- Creadas bases locales separadas: `cityfix` y `cityfix_test`.
- Aplicadas correctamente las siete migraciones en la base de desarrollo; la preparación de Vitest aplica las de pruebas.
- Cargadas las cuentas y 80 reportes de demostración en la base de desarrollo.
- Ejecutado `npm run test:coverage` en `backend/`: **9 archivos, 45 pruebas aprobadas**, duración 18.56 s.
- Cobertura local: **97.78 % de sentencias/líneas, 93.07 % de ramas y 98.98 % de funciones**. Alcance: `backend/src/**`, excluye `server.ts`, conforme a `backend/vitest.config.ts`.
- Reporte HTML local generado en `backend/coverage/index.html` (Git ignora `coverage/`).
- API iniciada en `http://localhost:3000`; comprobación HTTP real: `GET /api/health` → **200**, cuerpo `{"status":"ok"}`.

## Reproducción local

Una vez operativo Docker, desde la raíz:

```powershell
docker compose -f docker-compose.dev.yml up -d
docker compose -f docker-compose.dev.yml exec -T db pg_isready -U cityfix
docker compose -f docker-compose.dev.yml exec -T db psql -U cityfix -d postgres -tAc "SELECT datname FROM pg_database WHERE datname = 'cityfix_test'"
# Solo si la consulta anterior no devuelve cityfix_test:
docker compose -f docker-compose.dev.yml exec -T db createdb -U cityfix cityfix_test
```

En `backend/`:

```powershell
npx.cmd prisma migrate deploy
npm.cmd run db:seed:demo
npm.cmd run test:coverage
npm.cmd run dev
```

Desde otra terminal:

```powershell
Invoke-RestMethod http://localhost:3000/api/health
```

El seed y las pruebas deben utilizar exclusivamente las bases locales recién creadas: `cityfix` y `cityfix_test`. Las pruebas vacían tablas de la base de pruebas. No apuntar las variables de conexión a datos reales.

### Hallazgo de configuración ENV-01

La ejecución directa de `npm run db:seed:demo`, después de crear `backend/.env`, falló en `prisma.category.upsert()` con `Environment variable not found: DATABASE_URL`. El CLI de Prisma sí carga `.env` durante las migraciones, pero los scripts `tsx prisma/seed.ts` y `tsx prisma/seed-demo.ts` no lo cargan automáticamente en esta ejecución.

Se logró completar el seed exportando únicamente la conexión de esta base local en la terminal antes del comando:

```powershell
$env:DATABASE_URL = 'postgresql://cityfix:cityfix@localhost:5432/cityfix'
npm.cmd run db:seed:demo
```

El código del seed no fue corregido aún: conservar este caso como evidencia de reproducibilidad y deuda de configuración. La API se inició con `node --require dotenv/config --import tsx src/server.ts` desde `backend/`.

## Evidencia aún no producida en este entorno

- Colección Postman y smoke independiente.
- Métricas de complejidad, acoplamiento y cohesión.
- Reportes de deuda técnica y vulnerabilidades.
- Carga, estrés, Grafana y optimización antes/después.

Los resultados previos de GitHub Actions son antecedentes; las 45 pruebas y la cobertura indicadas arriba sí corresponden a esta ejecución local.
