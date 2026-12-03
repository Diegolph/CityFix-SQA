# Inventario de complejidad ciclomática

Commit: `504da54d14b8512309e222665f7189b7e6fba0c7`. Node v24.22.3; ESLint 9.39.5.

backend/src/**/*.ts; callbacks medidos por separado; excluye shared, seeds, tests, web y móvil.

## Método

ESLint classic: if, ternario, operadores lógicos, bucles, catch, case no default, parámetros por defecto, asignación lógica y segmentos opcionales. Base 1 por función.

Se calcula V(G) = decisiones + 1. Coinciden número de funciones y multiconjunto de V(G) por archivo con la regla complexity de ESLint; no es una validación independiente del CFG.

El umbral 0 permite inventariar todas las funciones: estas advertencias de medición **no son un conteo de defectos**. Los grafos con E y N y la demostración de caminos independientes están pendientes. El conteo depende de la política declarada; contar solo if/bucles produciría otros valores.

Archivos: 38. Funciones: 155.

## Clasificación

| Función | Archivo | Línea | Decisiones | V(G) |
|---|---|---:|---:|---:|
| errorHandler | backend/src/middlewares/error.ts | 15 | 10 | 11 |
| reportService.changeStatus | backend/src/services/report.service.ts | 87 | 8 | 9 |
| isRealImage | backend/src/lib/files.ts | 14 | 6 | 7 |
| reportService.assign | backend/src/services/report.service.ts | 103 | 6 | 7 |
| <callback@39:25> | backend/src/repositories/report.repo.ts | 39 | 5 | 6 |
| reportService.create | backend/src/services/report.service.ts | 61 | 5 | 6 |
| authService.login | backend/src/services/auth.service.ts | 50 | 4 | 5 |
| authService.refresh | backend/src/services/auth.service.ts | 60 | 4 | 5 |
| reportService.update | backend/src/services/report.service.ts | 75 | 4 | 5 |
| authenticate | backend/src/middlewares/authenticate.ts | 13 | 3 | 4 |
| <callback@24:3> | backend/src/middlewares/upload.ts | 24 | 3 | 4 |
| categoryService.update | backend/src/services/category.service.ts | 15 | 3 | 4 |
| commentService.remove | backend/src/services/comment.service.ts | 28 | 3 | 4 |
| buildWhere | backend/src/services/report.service.ts | 32 | 3 | 4 |
| userService.updateRole | backend/src/services/user.service.ts | 25 | 3 | 4 |
| <callback@27:3> | backend/src/middlewares/authenticate.ts | 27 | 2 | 3 |
| <callback@9:3> | backend/src/middlewares/validate.ts | 9 | 2 | 3 |
| <callback@18:25> | backend/src/repositories/user.repo.ts | 18 | 2 | 3 |
| cleanup | backend/src/server.ts | 8 | 2 | 3 |
| categoryService.remove | backend/src/services/category.service.ts | 22 | 2 | 3 |
| assertCanModify | backend/src/services/report.service.ts | 28 | 2 | 3 |
| reportService.history | backend/src/services/report.service.ts | 130 | 2 | 3 |
| <callback@10:24> | backend/src/controllers/report.controller.ts | 10 | 1 | 2 |
| constructor | backend/src/lib/AppError.ts | 2 | 1 | 2 |
| unauthorized | backend/src/lib/AppError.ts | 11 | 1 | 2 |
| forbidden | backend/src/lib/AppError.ts | 12 | 1 | 2 |
| notFound | backend/src/lib/AppError.ts | 13 | 1 | 2 |
| removeUpload | backend/src/lib/files.ts | 8 | 1 | 2 |
| skip | backend/src/middlewares/rateLimit.ts | 16 | 1 | 2 |
| authLimiter | backend/src/middlewares/rateLimit.ts | 20 | 1 | 2 |
| fileFilter | backend/src/middlewares/upload.ts | 18 | 1 | 2 |
| validate | backend/src/middlewares/validate.ts | 8 | 1 | 2 |
| refreshTokenRepo.create | backend/src/repositories/refreshToken.repo.ts | 6 | 1 | 2 |
| refreshTokenRepo.deleteExpired | backend/src/repositories/refreshToken.repo.ts | 15 | 1 | 2 |
| <callback@11:26> | backend/src/routes/index.ts | 11 | 1 | 2 |
| shutdown | backend/src/server.ts | 23 | 1 | 2 |
| <callback@29:16> | backend/src/server.ts | 29 | 1 | 2 |
| <callback@34:16> | backend/src/server.ts | 34 | 1 | 2 |
| issueTokens | backend/src/services/auth.service.ts | 20 | 1 | 2 |
| authService.register | backend/src/services/auth.service.ts | 39 | 1 | 2 |
| authService.logout | backend/src/services/auth.service.ts | 83 | 1 | 2 |
| authService.me | backend/src/services/auth.service.ts | 92 | 1 | 2 |
| categoryService.create | backend/src/services/category.service.ts | 10 | 1 | 2 |
| assertReport | backend/src/services/comment.service.ts | 12 | 1 | 2 |
| getOrThrow | backend/src/services/report.service.ts | 22 | 1 | 2 |
| statsService.reportsByStatus | backend/src/services/stats.service.ts | 5 | 1 | 2 |
| userService.list | backend/src/services/user.service.ts | 9 | 1 | 2 |
| <callback@13:77> | backend/src/config/env.ts | 13 | 0 | 1 |
| <callback@5:26> | backend/src/controllers/auth.controller.ts | 5 | 0 | 1 |
| <callback@6:23> | backend/src/controllers/auth.controller.ts | 6 | 0 | 1 |
| <callback@7:25> | backend/src/controllers/auth.controller.ts | 7 | 0 | 1 |
| <callback@8:24> | backend/src/controllers/auth.controller.ts | 8 | 0 | 1 |
| <callback@12:20> | backend/src/controllers/auth.controller.ts | 12 | 0 | 1 |
| <callback@5:22> | backend/src/controllers/category.controller.ts | 5 | 0 | 1 |
| <callback@6:24> | backend/src/controllers/category.controller.ts | 6 | 0 | 1 |
| <callback@7:24> | backend/src/controllers/category.controller.ts | 7 | 0 | 1 |
| <callback@8:24> | backend/src/controllers/category.controller.ts | 8 | 0 | 1 |
| <callback@7:22> | backend/src/controllers/report.controller.ts | 7 | 0 | 1 |
| <callback@8:21> | backend/src/controllers/report.controller.ts | 8 | 0 | 1 |
| <callback@9:21> | backend/src/controllers/report.controller.ts | 9 | 0 | 1 |
| <callback@12:24> | backend/src/controllers/report.controller.ts | 12 | 0 | 1 |
| <callback@13:30> | backend/src/controllers/report.controller.ts | 13 | 0 | 1 |
| <callback@15:24> | backend/src/controllers/report.controller.ts | 15 | 0 | 1 |
| <callback@16:29> | backend/src/controllers/report.controller.ts | 16 | 0 | 1 |
| <callback@17:24> | backend/src/controllers/report.controller.ts | 17 | 0 | 1 |
| <callback@18:25> | backend/src/controllers/report.controller.ts | 18 | 0 | 1 |
| <callback@20:30> | backend/src/controllers/report.controller.ts | 20 | 0 | 1 |
| <callback@24:31> | backend/src/controllers/report.controller.ts | 24 | 0 | 1 |
| <callback@26:31> | backend/src/controllers/report.controller.ts | 26 | 0 | 1 |
| <callback@5:26> | backend/src/controllers/stats.controller.ts | 5 | 0 | 1 |
| <callback@6:28> | backend/src/controllers/stats.controller.ts | 6 | 0 | 1 |
| <callback@6:22> | backend/src/controllers/user.controller.ts | 6 | 0 | 1 |
| <callback@7:28> | backend/src/controllers/user.controller.ts | 7 | 0 | 1 |
| badRequest | backend/src/lib/AppError.ts | 10 | 0 | 1 |
| conflict | backend/src/lib/AppError.ts | 14 | 0 | 1 |
| asyncHandler | backend/src/lib/asyncHandler.ts | 4 | 0 | 1 |
| <callback@5:3> | backend/src/lib/asyncHandler.ts | 5 | 0 | 1 |
| uploadsDir | backend/src/lib/files.ts | 5 | 0 | 1 |
| imageUrlFor | backend/src/lib/files.ts | 6 | 0 | 1 |
| <callback@10:75> | backend/src/lib/files.ts | 10 | 0 | 1 |
| paginate | backend/src/lib/pagination.ts | 3 | 0 | 1 |
| requireRole | backend/src/middlewares/authenticate.ts | 26 | 0 | 1 |
| notFoundHandler | backend/src/middlewares/error.ts | 13 | 0 | 1 |
| <callback@5:38> | backend/src/middlewares/rateLimit.ts | 5 | 0 | 1 |
| handler | backend/src/middlewares/rateLimit.ts | 5 | 0 | 1 |
| make | backend/src/middlewares/rateLimit.ts | 9 | 0 | 1 |
| destination | backend/src/middlewares/upload.ts | 11 | 0 | 1 |
| filename | backend/src/middlewares/upload.ts | 12 | 0 | 1 |
| categoryRepo.list | backend/src/repositories/category.repo.ts | 4 | 0 | 1 |
| categoryRepo.findById | backend/src/repositories/category.repo.ts | 5 | 0 | 1 |
| categoryRepo.findByName | backend/src/repositories/category.repo.ts | 6 | 0 | 1 |
| categoryRepo.create | backend/src/repositories/category.repo.ts | 7 | 0 | 1 |
| categoryRepo.update | backend/src/repositories/category.repo.ts | 8 | 0 | 1 |
| categoryRepo.delete | backend/src/repositories/category.repo.ts | 9 | 0 | 1 |
| categoryRepo.countReports | backend/src/repositories/category.repo.ts | 10 | 0 | 1 |
| commentRepo.listByReport | backend/src/repositories/comment.repo.ts | 6 | 0 | 1 |
| commentRepo.findById | backend/src/repositories/comment.repo.ts | 13 | 0 | 1 |
| commentRepo.create | backend/src/repositories/comment.repo.ts | 14 | 0 | 1 |
| commentRepo.delete | backend/src/repositories/comment.repo.ts | 16 | 0 | 1 |
| refreshTokenRepo.findByHash | backend/src/repositories/refreshToken.repo.ts | 5 | 0 | 1 |
| refreshTokenRepo.revokeFamily | backend/src/repositories/refreshToken.repo.ts | 10 | 0 | 1 |
| refreshTokenRepo.revokeAllForUser | backend/src/repositories/refreshToken.repo.ts | 12 | 0 | 1 |
| refreshTokenRepo.revokeIfActive | backend/src/repositories/refreshToken.repo.ts | 19 | 0 | 1 |
| reportRepo.list | backend/src/repositories/report.repo.ts | 14 | 0 | 1 |
| reportRepo.findByClientId | backend/src/repositories/report.repo.ts | 21 | 0 | 1 |
| reportRepo.findById | backend/src/repositories/report.repo.ts | 23 | 0 | 1 |
| reportRepo.create | backend/src/repositories/report.repo.ts | 24 | 0 | 1 |
| reportRepo.update | backend/src/repositories/report.repo.ts | 29 | 0 | 1 |
| reportRepo.changeStatus | backend/src/repositories/report.repo.ts | 31 | 0 | 1 |
| reportRepo.assign | backend/src/repositories/report.repo.ts | 38 | 0 | 1 |
| reportRepo.assignments | backend/src/repositories/report.repo.ts | 54 | 0 | 1 |
| reportRepo.delete | backend/src/repositories/report.repo.ts | 64 | 0 | 1 |
| reportRepo.history | backend/src/repositories/report.repo.ts | 65 | 0 | 1 |
| statsRepo.countByStatus | backend/src/repositories/stats.repo.ts | 5 | 0 | 1 |
| <callback@6:25> | backend/src/repositories/stats.repo.ts | 6 | 0 | 1 |
| statsRepo.categoriesWithCount | backend/src/repositories/stats.repo.ts | 10 | 0 | 1 |
| userRepo.findByEmail | backend/src/repositories/user.repo.ts | 5 | 0 | 1 |
| userRepo.findById | backend/src/repositories/user.repo.ts | 6 | 0 | 1 |
| userRepo.list | backend/src/repositories/user.repo.ts | 7 | 0 | 1 |
| userRepo.updateRole | backend/src/repositories/user.repo.ts | 17 | 0 | 1 |
| <callback@24:31> | backend/src/repositories/user.repo.ts | 24 | 0 | 1 |
| <callback@26:71> | backend/src/repositories/user.repo.ts | 26 | 0 | 1 |
| <callback@27:43> | backend/src/repositories/user.repo.ts | 27 | 0 | 1 |
| <callback@27:79> | backend/src/repositories/user.repo.ts | 27 | 0 | 1 |
| <callback@30:32> | backend/src/repositories/user.repo.ts | 30 | 0 | 1 |
| userRepo.create | backend/src/repositories/user.repo.ts | 37 | 0 | 1 |
| <callback@11:34> | backend/src/routes/geo.routes.ts | 11 | 0 | 1 |
| <callback@17:37> | backend/src/server.ts | 17 | 0 | 1 |
| <callback@28:14> | backend/src/server.ts | 28 | 0 | 1 |
| <callback@33:14> | backend/src/server.ts | 33 | 0 | 1 |
| <callback@38:23> | backend/src/server.ts | 38 | 0 | 1 |
| <callback@39:22> | backend/src/server.ts | 39 | 0 | 1 |
| toUserDto | backend/src/services/auth.service.ts | 16 | 0 | 1 |
| <callback@75:44> | backend/src/services/auth.service.ts | 75 | 0 | 1 |
| authService.cleanupExpiredTokens | backend/src/services/auth.service.ts | 88 | 0 | 1 |
| dto | backend/src/services/category.service.ts | 5 | 0 | 1 |
| categoryService.list | backend/src/services/category.service.ts | 8 | 0 | 1 |
| toDto | backend/src/services/comment.service.ts | 8 | 0 | 1 |
| commentService.list | backend/src/services/comment.service.ts | 17 | 0 | 1 |
| commentService.create | backend/src/services/comment.service.ts | 23 | 0 | 1 |
| toReportDto | backend/src/services/report.service.ts | 15 | 0 | 1 |
| reportService.list | backend/src/services/report.service.ts | 46 | 0 | 1 |
| reportService.map | backend/src/services/report.service.ts | 53 | 0 | 1 |
| reportService.get | backend/src/services/report.service.ts | 59 | 0 | 1 |
| reportService.remove | backend/src/services/report.service.ts | 115 | 0 | 1 |
| reportService.assignments | backend/src/services/report.service.ts | 122 | 0 | 1 |
| <callback@124:51> | backend/src/services/report.service.ts | 124 | 0 | 1 |
| <callback@135:47> | backend/src/services/report.service.ts | 135 | 0 | 1 |
| <callback@9:52> | backend/src/services/stats.service.ts | 9 | 0 | 1 |
| statsService.reportsByCategory | backend/src/services/stats.service.ts | 12 | 0 | 1 |
| <callback@14:21> | backend/src/services/stats.service.ts | 14 | 0 | 1 |
| signAccessToken | backend/src/services/token.service.ts | 8 | 0 | 1 |
| verifyAccessToken | backend/src/services/token.service.ts | 14 | 0 | 1 |
| generateRefreshToken | backend/src/services/token.service.ts | 18 | 0 | 1 |
| hashToken | backend/src/services/token.service.ts | 19 | 0 | 1 |

## Predicados de las tres primeras funciones

### errorHandler: V(G) = 10 + 1 = 11

backend/src/middlewares/error.ts:15

| Predicado | Línea | Tipo | Código (fragmento) |
|---|---:|---|---|
| P1 | 17 | IfStatement  | `if (req.file) void removeUpload(req.file.filename);` |
| P2 | 18 | IfStatement  | `if (err instanceof AppError) { return res.status(err.statusCode).json({ error: { code: err.code, message: err.message, details: err.details } }); }` |
| P3 | 22 | IfStatement  | `if (err instanceof Prisma.PrismaClientKnownRequestError) { const mapped = PRISMA_ERROR_MAP[err.code]; if (mapped) return res.status(mapped.status).json({ error: { code: mapped.code` |
| P4 | 24 | IfStatement  | `if (mapped) return res.status(mapped.status).json({ error: { code: mapped.code, message: mapped.message } });` |
| P5 | 26 | IfStatement  | `if (err?.name === 'MulterError') { const message = err.code === 'LIMIT_FILE_SIZE' ? 'La imagen excede 5 MB' : err.message; return res.status(400).json({ error: { code: 'UPLOAD_ERRO` |
| P6 | 26 | MemberExpression  | `err?.name` |
| P7 | 27 | ConditionalExpression  | `err.code === 'LIMIT_FILE_SIZE' ? 'La imagen excede 5 MB' : err.message` |
| P8 | 30 | IfStatement  | `if (err?.type === 'entity.parse.failed') { return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'JSON inválido' } }); }` |
| P9 | 30 | MemberExpression  | `err?.type` |
| P10 | 33 | IfStatement  | `if (env.NODE_ENV !== 'test') console.error(err);` |

### reportService.changeStatus: V(G) = 8 + 1 = 9

backend/src/services/report.service.ts:87

| Predicado | Línea | Tipo | Código (fragmento) |
|---|---:|---|---|
| P1 | 90 | IfStatement  | `if (actor.role === 'OPERATOR' && report.assignee?.id !== actor.id) { throw AppError.forbidden('Este reporte no está asignado a ti'); }` |
| P2 | 90 | LogicalExpression && | `actor.role === 'OPERATOR' && report.assignee?.id !== actor.id` |
| P3 | 90 | MemberExpression  | `report.assignee?.id` |
| P4 | 93 | IfStatement  | `if (report.status === dto.status) throw AppError.badRequest('El reporte ya tiene ese estado');` |
| P5 | 94 | IfStatement  | `if (dto.status === 'ASSIGNED' && !report.assignee) { throw AppError.badRequest('Asigna un responsable para marcarlo como asignado'); }` |
| P6 | 94 | LogicalExpression && | `dto.status === 'ASSIGNED' && !report.assignee` |
| P7 | 97 | IfStatement  | `if (dto.status === 'OPEN' && report.assignee) { throw AppError.badRequest('Quita el responsable para reabrir el reporte'); }` |
| P8 | 97 | LogicalExpression && | `dto.status === 'OPEN' && report.assignee` |

### isRealImage: V(G) = 6 + 1 = 7

backend/src/lib/files.ts:14

| Predicado | Línea | Tipo | Código (fragmento) |
|---|---:|---|---|
| P1 | 19 | IfStatement  | `if (mime === 'image/jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;` |
| P2 | 19 | LogicalExpression && | `buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff` |
| P3 | 19 | LogicalExpression && | `buf[0] === 0xff && buf[1] === 0xd8` |
| P4 | 20 | IfStatement  | `if (mime === 'image/png') return buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));` |
| P5 | 21 | IfStatement  | `if (mime === 'image/webp') return buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';` |
| P6 | 21 | LogicalExpression && | `buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP'` |
