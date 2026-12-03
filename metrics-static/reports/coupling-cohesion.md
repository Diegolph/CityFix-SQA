# Acoplamiento y cohesión — CityFix

Fecha UTC: 2026-12-02T22:11:30.549Z. Commit: `504da54d14b8512309e222665f7189b7e6fba0c7`. Node v24.22.3; TypeScript 5.9.3.

Se analizaron 47 módulos TypeScript: backend/src y shared/src. No se incluyen node_modules, tests, seeds, web ni móvil. [Metodología y límites](../structure-methodology.md).

## Dependencias y cohesión por módulo

| Módulo | Ca runtime | Ce runtime | CBO proxy runtime | CBO proxy con tipos | I | Operaciones | Componentes locales | Componentes con imports |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| shared/src/index.ts | 7 | 8 | 15 | 24 | 0.5333 | 0 | N/A | N/A |
| backend/src/lib/AppError.ts | 9 | 0 | 9 | 9 | 0 | 0 | N/A | N/A |
| backend/src/lib/prisma.ts | 9 | 0 | 9 | 9 | 0 | 0 | N/A | N/A |
| backend/src/services/auth.service.ts | 3 | 6 | 9 | 10 | 0.6667 | 8 | 3 | 1 |
| backend/src/routes/index.ts | 1 | 7 | 8 | 8 | 0.875 | 0 | N/A | N/A |
| backend/src/services/report.service.ts | 1 | 7 | 8 | 8 | 0.875 | 14 | 1 | 1 |
| backend/src/config/env.ts | 7 | 0 | 7 | 7 | 0 | 0 | N/A | N/A |
| backend/src/middlewares/authenticate.ts | 5 | 2 | 7 | 8 | 0.2857 | 2 | 2 | 1 |
| backend/src/routes/auth.routes.ts | 1 | 5 | 6 | 6 | 0.8333 | 0 | N/A | N/A |
| backend/src/routes/report.routes.ts | 1 | 5 | 6 | 6 | 0.8333 | 0 | N/A | N/A |
| backend/src/app.ts | 1 | 4 | 5 | 5 | 0.8 | 0 | N/A | N/A |
| backend/src/controllers/report.controller.ts | 1 | 4 | 5 | 5 | 0.8 | 13 | 13 | 2 |
| backend/src/lib/asyncHandler.ts | 5 | 0 | 5 | 5 | 0 | 1 | 1 | 1 |
| backend/src/middlewares/validate.ts | 4 | 1 | 5 | 5 | 0.2 | 1 | 1 | 1 |
| backend/src/routes/category.routes.ts | 1 | 4 | 5 | 5 | 0.8 | 0 | N/A | N/A |
| backend/src/routes/user.routes.ts | 1 | 4 | 5 | 5 | 0.8 | 0 | N/A | N/A |
| backend/src/services/comment.service.ts | 1 | 4 | 5 | 6 | 0.8 | 5 | 2 | 1 |
| backend/src/services/user.service.ts | 1 | 4 | 5 | 6 | 0.8 | 2 | 2 | 1 |
| backend/src/controllers/user.controller.ts | 1 | 3 | 4 | 4 | 0.75 | 2 | 2 | 1 |
| backend/src/lib/files.ts | 3 | 1 | 4 | 4 | 0.25 | 4 | 3 | 2 |
| backend/src/middlewares/error.ts | 1 | 3 | 4 | 4 | 0.75 | 2 | 2 | 1 |
| backend/src/repositories/user.repo.ts | 3 | 1 | 4 | 4 | 0.25 | 5 | 5 | 1 |
| backend/src/server.ts | 0 | 4 | 4 | 4 | 1 | 2 | 2 | 2 |
| backend/src/controllers/auth.controller.ts | 1 | 2 | 3 | 3 | 0.6667 | 5 | 5 | 1 |
| backend/src/controllers/category.controller.ts | 1 | 2 | 3 | 3 | 0.6667 | 4 | 4 | 1 |
| backend/src/controllers/stats.controller.ts | 1 | 2 | 3 | 3 | 0.6667 | 2 | 2 | 1 |
| backend/src/lib/pagination.ts | 3 | 0 | 3 | 4 | 0 | 1 | 1 | 1 |
| backend/src/middlewares/rateLimit.ts | 2 | 1 | 3 | 3 | 0.3333 | 3 | 1 | 1 |
| backend/src/middlewares/upload.ts | 1 | 2 | 3 | 3 | 0.6667 | 0 | N/A | N/A |
| backend/src/repositories/category.repo.ts | 2 | 1 | 3 | 3 | 0.3333 | 7 | 7 | 1 |
| backend/src/repositories/report.repo.ts | 2 | 1 | 3 | 3 | 0.3333 | 10 | 4 | 1 |
| backend/src/routes/stats.routes.ts | 1 | 2 | 3 | 3 | 0.6667 | 0 | N/A | N/A |
| backend/src/services/category.service.ts | 1 | 2 | 3 | 4 | 0.6667 | 5 | 2 | 1 |
| backend/src/services/token.service.ts | 2 | 1 | 3 | 4 | 0.3333 | 4 | 4 | 2 |
| shared/src/common.ts | 3 | 0 | 3 | 3 | 0 | 0 | N/A | N/A |
| shared/src/user.ts | 1 | 2 | 3 | 3 | 0.6667 | 0 | N/A | N/A |
| backend/src/repositories/comment.repo.ts | 1 | 1 | 2 | 2 | 0.5 | 4 | 3 | 1 |
| backend/src/repositories/refreshToken.repo.ts | 1 | 1 | 2 | 2 | 0.5 | 6 | 6 | 1 |
| backend/src/repositories/stats.repo.ts | 1 | 1 | 2 | 2 | 0.5 | 2 | 2 | 1 |
| backend/src/services/stats.service.ts | 1 | 1 | 2 | 3 | 0.5 | 2 | 2 | 1 |
| shared/src/auth.ts | 2 | 0 | 2 | 2 | 0 | 0 | N/A | N/A |
| shared/src/report.ts | 1 | 1 | 2 | 3 | 0.5 | 3 | 1 | 1 |
| backend/src/routes/geo.routes.ts | 1 | 0 | 1 | 2 | 0 | 0 | N/A | N/A |
| shared/src/category.ts | 1 | 0 | 1 | 1 | 0 | 0 | N/A | N/A |
| shared/src/comment.ts | 1 | 0 | 1 | 1 | 0 | 0 | N/A | N/A |
| shared/src/geo.ts | 1 | 0 | 1 | 1 | 0 | 0 | N/A | N/A |
| shared/src/stats.ts | 1 | 0 | 1 | 2 | 0 | 0 | N/A | N/A |

Ca/Ce cuentan solo módulos internos del alcance. El proxy CBO es la unión de dependencias y dependientes, no su suma. Las dependencias externas se listan aparte; las variantes locales/con imports son proxies de cohesión de módulos, no LCOM clásico de clases. Un valor N/A significa que no hay operaciones locales según la política declarada.

## Clases reales

### AppError

Fuente: backend/src/lib/AppError.ts:1.

- Herencia (separada del CBO): extends Error.
- Atributos de instancia propios: code, details, statusCode.
- Constructores: 1. Métodos estáticos: badRequest, unauthorized, forbidden, notFound, conflict.
- Métodos de instancia (sin constructor): ninguno.
- CBO de referencias explícitas salientes a otras clases, sin herencia ni autorreferencia: **0**. Referencias: ninguna.
- LCOM1 de instancia: **N/A**; P=0, Q=0. No hay al menos dos métodos de instancia comparables; el 0 de pares no se interpreta como cohesión perfecta.

## Ciclos entre módulos de ejecución

No se encontraron componentes fuertemente conexos de más de un módulo en el grafo de imports/reexports runtime declarado.

La ausencia de ciclos en este grafo no prueba ausencia de acoplamiento dinámico o de dependencias ocultas.

## Evidencia por módulo

### shared/src/index.ts

- Depende de: shared/src/auth.ts, shared/src/category.ts, shared/src/comment.ts, shared/src/common.ts, shared/src/geo.ts, shared/src/report.ts, shared/src/stats.ts, shared/src/user.ts.
- Usado por: backend/src/controllers/report.controller.ts, backend/src/controllers/user.controller.ts, backend/src/routes/auth.routes.ts, backend/src/routes/category.routes.ts, backend/src/routes/report.routes.ts, backend/src/routes/user.routes.ts, backend/src/services/report.service.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: ninguno.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
### backend/src/lib/AppError.ts

- Depende de: ningún módulo interno en runtime.
- Usado por: backend/src/middlewares/authenticate.ts, backend/src/middlewares/error.ts, backend/src/middlewares/upload.ts, backend/src/middlewares/validate.ts, backend/src/services/auth.service.ts, backend/src/services/category.service.ts, backend/src/services/comment.service.ts, backend/src/services/report.service.ts, backend/src/services/user.service.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: ninguno.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
### backend/src/lib/prisma.ts

- Depende de: ningún módulo interno en runtime.
- Usado por: backend/src/repositories/category.repo.ts, backend/src/repositories/comment.repo.ts, backend/src/repositories/refreshToken.repo.ts, backend/src/repositories/report.repo.ts, backend/src/repositories/stats.repo.ts, backend/src/repositories/user.repo.ts, backend/src/routes/index.ts, backend/src/server.ts, backend/src/services/auth.service.ts.
- Paquetes/built-ins runtime: @prisma/client. Solo tipos externos: ninguno.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
### backend/src/services/auth.service.ts

- Depende de: backend/src/config/env.ts, backend/src/lib/AppError.ts, backend/src/lib/prisma.ts, backend/src/repositories/refreshToken.repo.ts, backend/src/repositories/user.repo.ts, backend/src/services/token.service.ts.
- Usado por: backend/src/controllers/auth.controller.ts, backend/src/server.ts, backend/src/services/user.service.ts.
- Paquetes/built-ins runtime: bcryptjs, node:crypto. Solo tipos externos: @prisma/client.
- Grupos locales: [authService.cleanupExpiredTokens]; [authService.login, authService.me, authService.refresh, authService.register, issueTokens, toUserDto]; [authService.logout].
- Grupos con recursos importados: [authService.cleanupExpiredTokens, authService.login, authService.logout, authService.me, authService.refresh, authService.register, issueTokens, toUserDto].

| Operación A | Operación B | Referencia entre operaciones | Dato local compartido |
|---|---|---|---|
| toUserDto | authService.register | sí |  |
| toUserDto | authService.login | sí |  |
| toUserDto | authService.me | sí |  |
| issueTokens | authService.register | sí |  |
| issueTokens | authService.login | sí |  |
| issueTokens | authService.refresh | sí |  |
### backend/src/routes/index.ts

- Depende de: backend/src/lib/prisma.ts, backend/src/routes/auth.routes.ts, backend/src/routes/category.routes.ts, backend/src/routes/geo.routes.ts, backend/src/routes/report.routes.ts, backend/src/routes/stats.routes.ts, backend/src/routes/user.routes.ts.
- Usado por: backend/src/app.ts.
- Paquetes/built-ins runtime: express. Solo tipos externos: ninguno.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
### backend/src/services/report.service.ts

- Depende de: backend/src/lib/AppError.ts, backend/src/lib/files.ts, backend/src/lib/pagination.ts, backend/src/repositories/category.repo.ts, backend/src/repositories/report.repo.ts, backend/src/repositories/user.repo.ts, shared/src/index.ts.
- Usado por: backend/src/controllers/report.controller.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: @prisma/client.
- Grupos locales: [assertCanModify, buildWhere, getOrThrow, reportService.assign, reportService.assignments, reportService.changeStatus, reportService.create, reportService.get, reportService.history, reportService.list, reportService.map, reportService.remove, reportService.update, toReportDto].
- Grupos con recursos importados: [assertCanModify, buildWhere, getOrThrow, reportService.assign, reportService.assignments, reportService.changeStatus, reportService.create, reportService.get, reportService.history, reportService.list, reportService.map, reportService.remove, reportService.update, toReportDto].

| Operación A | Operación B | Referencia entre operaciones | Dato local compartido |
|---|---|---|---|
| toReportDto | reportService.list | sí |  |
| toReportDto | reportService.map | sí |  |
| toReportDto | reportService.get | sí |  |
| toReportDto | reportService.create | sí |  |
| toReportDto | reportService.update | sí |  |
| toReportDto | reportService.changeStatus | sí |  |
| toReportDto | reportService.assign | sí |  |
| getOrThrow | reportService.get | sí |  |
| getOrThrow | reportService.update | sí |  |
| getOrThrow | reportService.changeStatus | sí |  |
| getOrThrow | reportService.assign | sí |  |
| getOrThrow | reportService.remove | sí |  |
| getOrThrow | reportService.assignments | sí |  |
| getOrThrow | reportService.history | sí |  |
| assertCanModify | reportService.update | sí |  |
| assertCanModify | reportService.remove | sí |  |
| buildWhere | reportService.list | sí |  |
| buildWhere | reportService.map | sí |  |
### backend/src/config/env.ts

- Depende de: ningún módulo interno en runtime.
- Usado por: backend/src/app.ts, backend/src/lib/files.ts, backend/src/middlewares/error.ts, backend/src/middlewares/rateLimit.ts, backend/src/server.ts, backend/src/services/auth.service.ts, backend/src/services/token.service.ts.
- Paquetes/built-ins runtime: dotenv, zod. Solo tipos externos: ninguno.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
### backend/src/middlewares/authenticate.ts

- Depende de: backend/src/lib/AppError.ts, backend/src/services/token.service.ts.
- Usado por: backend/src/routes/auth.routes.ts, backend/src/routes/category.routes.ts, backend/src/routes/report.routes.ts, backend/src/routes/stats.routes.ts, backend/src/routes/user.routes.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: express.
- Grupos locales: [authenticate]; [requireRole].
- Grupos con recursos importados: [authenticate, requireRole].
### backend/src/routes/auth.routes.ts

- Depende de: backend/src/controllers/auth.controller.ts, backend/src/middlewares/authenticate.ts, backend/src/middlewares/rateLimit.ts, backend/src/middlewares/validate.ts, shared/src/index.ts.
- Usado por: backend/src/routes/index.ts.
- Paquetes/built-ins runtime: express. Solo tipos externos: ninguno.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
### backend/src/routes/report.routes.ts

- Depende de: backend/src/controllers/report.controller.ts, backend/src/middlewares/authenticate.ts, backend/src/middlewares/upload.ts, backend/src/middlewares/validate.ts, shared/src/index.ts.
- Usado por: backend/src/routes/index.ts.
- Paquetes/built-ins runtime: express. Solo tipos externos: ninguno.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
### backend/src/app.ts

- Depende de: backend/src/config/env.ts, backend/src/middlewares/error.ts, backend/src/middlewares/rateLimit.ts, backend/src/routes/index.ts.
- Usado por: backend/src/server.ts.
- Paquetes/built-ins runtime: cors, express, helmet, node:path. Solo tipos externos: ninguno.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
### backend/src/controllers/report.controller.ts

- Depende de: backend/src/lib/asyncHandler.ts, backend/src/services/comment.service.ts, backend/src/services/report.service.ts, shared/src/index.ts.
- Usado por: backend/src/routes/report.routes.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: ninguno.
- Grupos locales: [reportController.assign]; [reportController.assignments]; [reportController.changeStatus]; [reportController.create]; [reportController.createComment]; [reportController.get]; [reportController.history]; [reportController.list]; [reportController.listComments]; [reportController.map]; [reportController.remove]; [reportController.removeComment]; [reportController.update].
- Grupos con recursos importados: [reportController.assign, reportController.assignments, reportController.changeStatus, reportController.create, reportController.get, reportController.history, reportController.list, reportController.map, reportController.remove, reportController.update]; [reportController.createComment, reportController.listComments, reportController.removeComment].
### backend/src/lib/asyncHandler.ts

- Depende de: ningún módulo interno en runtime.
- Usado por: backend/src/controllers/auth.controller.ts, backend/src/controllers/category.controller.ts, backend/src/controllers/report.controller.ts, backend/src/controllers/stats.controller.ts, backend/src/controllers/user.controller.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: express.
- Grupos locales: [asyncHandler].
- Grupos con recursos importados: [asyncHandler].
### backend/src/middlewares/validate.ts

- Depende de: backend/src/lib/AppError.ts.
- Usado por: backend/src/routes/auth.routes.ts, backend/src/routes/category.routes.ts, backend/src/routes/report.routes.ts, backend/src/routes/user.routes.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: express, zod.
- Grupos locales: [validate].
- Grupos con recursos importados: [validate].
### backend/src/routes/category.routes.ts

- Depende de: backend/src/controllers/category.controller.ts, backend/src/middlewares/authenticate.ts, backend/src/middlewares/validate.ts, shared/src/index.ts.
- Usado por: backend/src/routes/index.ts.
- Paquetes/built-ins runtime: express. Solo tipos externos: ninguno.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
### backend/src/routes/user.routes.ts

- Depende de: backend/src/controllers/user.controller.ts, backend/src/middlewares/authenticate.ts, backend/src/middlewares/validate.ts, shared/src/index.ts.
- Usado por: backend/src/routes/index.ts.
- Paquetes/built-ins runtime: express. Solo tipos externos: ninguno.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
### backend/src/services/comment.service.ts

- Depende de: backend/src/lib/AppError.ts, backend/src/lib/pagination.ts, backend/src/repositories/comment.repo.ts, backend/src/repositories/report.repo.ts.
- Usado por: backend/src/controllers/report.controller.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: ninguno.
- Grupos locales: [assertReport, commentService.create, commentService.list, toDto]; [commentService.remove].
- Grupos con recursos importados: [assertReport, commentService.create, commentService.list, commentService.remove, toDto].

| Operación A | Operación B | Referencia entre operaciones | Dato local compartido |
|---|---|---|---|
| toDto | commentService.list | sí |  |
| toDto | commentService.create | sí |  |
| assertReport | commentService.list | sí |  |
| assertReport | commentService.create | sí |  |
### backend/src/services/user.service.ts

- Depende de: backend/src/lib/AppError.ts, backend/src/lib/pagination.ts, backend/src/repositories/user.repo.ts, backend/src/services/auth.service.ts.
- Usado por: backend/src/controllers/user.controller.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: @prisma/client.
- Grupos locales: [userService.list]; [userService.updateRole].
- Grupos con recursos importados: [userService.list, userService.updateRole].
### backend/src/controllers/user.controller.ts

- Depende de: backend/src/lib/asyncHandler.ts, backend/src/services/user.service.ts, shared/src/index.ts.
- Usado por: backend/src/routes/user.routes.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: ninguno.
- Grupos locales: [userController.list]; [userController.updateRole].
- Grupos con recursos importados: [userController.list, userController.updateRole].
### backend/src/lib/files.ts

- Depende de: backend/src/config/env.ts.
- Usado por: backend/src/middlewares/error.ts, backend/src/middlewares/upload.ts, backend/src/services/report.service.ts.
- Paquetes/built-ins runtime: node:fs, node:path. Solo tipos externos: ninguno.
- Grupos locales: [imageUrlFor]; [isRealImage]; [removeUpload, uploadsDir].
- Grupos con recursos importados: [imageUrlFor]; [isRealImage, removeUpload, uploadsDir].

| Operación A | Operación B | Referencia entre operaciones | Dato local compartido |
|---|---|---|---|
| uploadsDir | removeUpload | sí |  |
### backend/src/middlewares/error.ts

- Depende de: backend/src/config/env.ts, backend/src/lib/AppError.ts, backend/src/lib/files.ts.
- Usado por: backend/src/app.ts.
- Paquetes/built-ins runtime: @prisma/client. Solo tipos externos: express.
- Grupos locales: [errorHandler]; [notFoundHandler].
- Grupos con recursos importados: [errorHandler, notFoundHandler].
### backend/src/repositories/user.repo.ts

- Depende de: backend/src/lib/prisma.ts.
- Usado por: backend/src/services/auth.service.ts, backend/src/services/report.service.ts, backend/src/services/user.service.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: @prisma/client.
- Grupos locales: [userRepo.create]; [userRepo.findByEmail]; [userRepo.findById]; [userRepo.list]; [userRepo.updateRole].
- Grupos con recursos importados: [userRepo.create, userRepo.findByEmail, userRepo.findById, userRepo.list, userRepo.updateRole].
### backend/src/server.ts

- Depende de: backend/src/app.ts, backend/src/config/env.ts, backend/src/lib/prisma.ts, backend/src/services/auth.service.ts.
- Usado por: ningún módulo del alcance en runtime.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: ninguno.
- Grupos locales: [cleanup]; [shutdown].
- Grupos con recursos importados: [cleanup]; [shutdown].
### backend/src/controllers/auth.controller.ts

- Depende de: backend/src/lib/asyncHandler.ts, backend/src/services/auth.service.ts.
- Usado por: backend/src/routes/auth.routes.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: ninguno.
- Grupos locales: [authController.login]; [authController.logout]; [authController.me]; [authController.refresh]; [authController.register].
- Grupos con recursos importados: [authController.login, authController.logout, authController.me, authController.refresh, authController.register].
### backend/src/controllers/category.controller.ts

- Depende de: backend/src/lib/asyncHandler.ts, backend/src/services/category.service.ts.
- Usado por: backend/src/routes/category.routes.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: ninguno.
- Grupos locales: [categoryController.create]; [categoryController.list]; [categoryController.remove]; [categoryController.update].
- Grupos con recursos importados: [categoryController.create, categoryController.list, categoryController.remove, categoryController.update].
### backend/src/controllers/stats.controller.ts

- Depende de: backend/src/lib/asyncHandler.ts, backend/src/services/stats.service.ts.
- Usado por: backend/src/routes/stats.routes.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: ninguno.
- Grupos locales: [statsController.byCategory]; [statsController.byStatus].
- Grupos con recursos importados: [statsController.byCategory, statsController.byStatus].
### backend/src/lib/pagination.ts

- Depende de: ningún módulo interno en runtime.
- Usado por: backend/src/services/comment.service.ts, backend/src/services/report.service.ts, backend/src/services/user.service.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: ninguno.
- Grupos locales: [paginate].
- Grupos con recursos importados: [paginate].
### backend/src/middlewares/rateLimit.ts

- Depende de: backend/src/config/env.ts.
- Usado por: backend/src/app.ts, backend/src/routes/auth.routes.ts.
- Paquetes/built-ins runtime: express-rate-limit. Solo tipos externos: express.
- Grupos locales: [authLimiter, handler, make].
- Grupos con recursos importados: [authLimiter, handler, make].

| Operación A | Operación B | Referencia entre operaciones | Dato local compartido |
|---|---|---|---|
| handler | make | sí |  |
| make | authLimiter | sí |  |
### backend/src/middlewares/upload.ts

- Depende de: backend/src/lib/AppError.ts, backend/src/lib/files.ts.
- Usado por: backend/src/routes/report.routes.ts.
- Paquetes/built-ins runtime: multer, node:crypto, node:fs. Solo tipos externos: express.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
### backend/src/repositories/category.repo.ts

- Depende de: backend/src/lib/prisma.ts.
- Usado por: backend/src/services/category.service.ts, backend/src/services/report.service.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: ninguno.
- Grupos locales: [categoryRepo.countReports]; [categoryRepo.create]; [categoryRepo.delete]; [categoryRepo.findById]; [categoryRepo.findByName]; [categoryRepo.list]; [categoryRepo.update].
- Grupos con recursos importados: [categoryRepo.countReports, categoryRepo.create, categoryRepo.delete, categoryRepo.findById, categoryRepo.findByName, categoryRepo.list, categoryRepo.update].
### backend/src/repositories/report.repo.ts

- Depende de: backend/src/lib/prisma.ts.
- Usado por: backend/src/services/comment.service.ts, backend/src/services/report.service.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: @prisma/client.
- Grupos locales: [reportRepo.assign, reportRepo.changeStatus, reportRepo.create, reportRepo.findByClientId, reportRepo.findById, reportRepo.list, reportRepo.update]; [reportRepo.assignments]; [reportRepo.delete]; [reportRepo.history].
- Grupos con recursos importados: [reportRepo.assign, reportRepo.assignments, reportRepo.changeStatus, reportRepo.create, reportRepo.delete, reportRepo.findByClientId, reportRepo.findById, reportRepo.history, reportRepo.list, reportRepo.update].

| Operación A | Operación B | Referencia entre operaciones | Dato local compartido |
|---|---|---|---|
| reportRepo.list | reportRepo.findByClientId | no | reportInclude |
| reportRepo.list | reportRepo.findById | no | reportInclude |
| reportRepo.list | reportRepo.create | no | reportInclude |
| reportRepo.list | reportRepo.update | no | reportInclude |
| reportRepo.list | reportRepo.changeStatus | no | reportInclude |
| reportRepo.list | reportRepo.assign | no | reportInclude |
| reportRepo.findByClientId | reportRepo.findById | no | reportInclude |
| reportRepo.findByClientId | reportRepo.create | no | reportInclude |
| reportRepo.findByClientId | reportRepo.update | no | reportInclude |
| reportRepo.findByClientId | reportRepo.changeStatus | no | reportInclude |
| reportRepo.findByClientId | reportRepo.assign | no | reportInclude |
| reportRepo.findById | reportRepo.create | no | reportInclude |
| reportRepo.findById | reportRepo.update | no | reportInclude |
| reportRepo.findById | reportRepo.changeStatus | no | reportInclude |
| reportRepo.findById | reportRepo.assign | no | reportInclude |
| reportRepo.create | reportRepo.update | no | reportInclude |
| reportRepo.create | reportRepo.changeStatus | no | reportInclude |
| reportRepo.create | reportRepo.assign | no | reportInclude |
| reportRepo.update | reportRepo.changeStatus | no | reportInclude |
| reportRepo.update | reportRepo.assign | no | reportInclude |
| reportRepo.changeStatus | reportRepo.assign | no | reportInclude |
### backend/src/routes/stats.routes.ts

- Depende de: backend/src/controllers/stats.controller.ts, backend/src/middlewares/authenticate.ts.
- Usado por: backend/src/routes/index.ts.
- Paquetes/built-ins runtime: express. Solo tipos externos: ninguno.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
### backend/src/services/category.service.ts

- Depende de: backend/src/lib/AppError.ts, backend/src/repositories/category.repo.ts.
- Usado por: backend/src/controllers/category.controller.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: ninguno.
- Grupos locales: [categoryService.create, categoryService.list, categoryService.update, dto]; [categoryService.remove].
- Grupos con recursos importados: [categoryService.create, categoryService.list, categoryService.remove, categoryService.update, dto].

| Operación A | Operación B | Referencia entre operaciones | Dato local compartido |
|---|---|---|---|
| dto | categoryService.list | sí |  |
| dto | categoryService.create | sí |  |
| dto | categoryService.update | sí |  |
### backend/src/services/token.service.ts

- Depende de: backend/src/config/env.ts.
- Usado por: backend/src/middlewares/authenticate.ts, backend/src/services/auth.service.ts.
- Paquetes/built-ins runtime: jsonwebtoken, node:crypto. Solo tipos externos: jsonwebtoken.
- Grupos locales: [generateRefreshToken]; [hashToken]; [signAccessToken]; [verifyAccessToken].
- Grupos con recursos importados: [generateRefreshToken, hashToken]; [signAccessToken, verifyAccessToken].
### shared/src/common.ts

- Depende de: ningún módulo interno en runtime.
- Usado por: shared/src/index.ts, shared/src/report.ts, shared/src/user.ts.
- Paquetes/built-ins runtime: zod. Solo tipos externos: ninguno.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
### shared/src/user.ts

- Depende de: shared/src/auth.ts, shared/src/common.ts.
- Usado por: shared/src/index.ts.
- Paquetes/built-ins runtime: zod. Solo tipos externos: ninguno.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
### backend/src/repositories/comment.repo.ts

- Depende de: backend/src/lib/prisma.ts.
- Usado por: backend/src/services/comment.service.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: ninguno.
- Grupos locales: [commentRepo.create, commentRepo.listByReport]; [commentRepo.delete]; [commentRepo.findById].
- Grupos con recursos importados: [commentRepo.create, commentRepo.delete, commentRepo.findById, commentRepo.listByReport].

| Operación A | Operación B | Referencia entre operaciones | Dato local compartido |
|---|---|---|---|
| commentRepo.listByReport | commentRepo.create | no | include |
### backend/src/repositories/refreshToken.repo.ts

- Depende de: backend/src/lib/prisma.ts.
- Usado por: backend/src/services/auth.service.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: @prisma/client.
- Grupos locales: [refreshTokenRepo.create]; [refreshTokenRepo.deleteExpired]; [refreshTokenRepo.findByHash]; [refreshTokenRepo.revokeAllForUser]; [refreshTokenRepo.revokeFamily]; [refreshTokenRepo.revokeIfActive].
- Grupos con recursos importados: [refreshTokenRepo.create, refreshTokenRepo.deleteExpired, refreshTokenRepo.findByHash, refreshTokenRepo.revokeAllForUser, refreshTokenRepo.revokeFamily, refreshTokenRepo.revokeIfActive].
### backend/src/repositories/stats.repo.ts

- Depende de: backend/src/lib/prisma.ts.
- Usado por: backend/src/services/stats.service.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: ninguno.
- Grupos locales: [statsRepo.categoriesWithCount]; [statsRepo.countByStatus].
- Grupos con recursos importados: [statsRepo.categoriesWithCount, statsRepo.countByStatus].
### backend/src/services/stats.service.ts

- Depende de: backend/src/repositories/stats.repo.ts.
- Usado por: backend/src/controllers/stats.controller.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: ninguno.
- Grupos locales: [statsService.reportsByCategory]; [statsService.reportsByStatus].
- Grupos con recursos importados: [statsService.reportsByCategory, statsService.reportsByStatus].
### shared/src/auth.ts

- Depende de: ningún módulo interno en runtime.
- Usado por: shared/src/index.ts, shared/src/user.ts.
- Paquetes/built-ins runtime: zod. Solo tipos externos: ninguno.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
### shared/src/report.ts

- Depende de: shared/src/common.ts.
- Usado por: shared/src/index.ts.
- Paquetes/built-ins runtime: zod. Solo tipos externos: ninguno.
- Grupos locales: [coerceCoord, nullableCoord, optionalCoord].
- Grupos con recursos importados: [coerceCoord, nullableCoord, optionalCoord].

| Operación A | Operación B | Referencia entre operaciones | Dato local compartido |
|---|---|---|---|
| coerceCoord | optionalCoord | sí |  |
| coerceCoord | nullableCoord | sí |  |
### backend/src/routes/geo.routes.ts

- Depende de: ningún módulo interno en runtime.
- Usado por: backend/src/routes/index.ts.
- Paquetes/built-ins runtime: express, node:fs, node:path. Solo tipos externos: ninguno.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
### shared/src/category.ts

- Depende de: ningún módulo interno en runtime.
- Usado por: shared/src/index.ts.
- Paquetes/built-ins runtime: zod. Solo tipos externos: ninguno.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
### shared/src/comment.ts

- Depende de: ningún módulo interno en runtime.
- Usado por: shared/src/index.ts.
- Paquetes/built-ins runtime: zod. Solo tipos externos: ninguno.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
### shared/src/geo.ts

- Depende de: ningún módulo interno en runtime.
- Usado por: shared/src/index.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: ninguno.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
### shared/src/stats.ts

- Depende de: ningún módulo interno en runtime.
- Usado por: shared/src/index.ts.
- Paquetes/built-ins runtime: ninguno. Solo tipos externos: ninguno.
- Grupos locales: N/A.
- Grupos con recursos importados: N/A.
