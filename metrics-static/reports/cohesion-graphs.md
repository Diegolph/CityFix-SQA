# Grafos de cohesión local

Aristas: referencia a otra operación local o dato de módulo local compartido. Los imports no conectan operaciones en esta variante. No es un análisis semántico de responsabilidades.

## backend/src/services/report.service.ts

Componentes locales: 1; con recursos importados: 1.

```mermaid
flowchart LR
  O0["toReportDto"]
  O1["getOrThrow"]
  O2["assertCanModify"]
  O3["buildWhere"]
  O4["reportService.list"]
  O5["reportService.map"]
  O6["reportService.get"]
  O7["reportService.create"]
  O8["reportService.update"]
  O9["reportService.changeStatus"]
  O10["reportService.assign"]
  O11["reportService.remove"]
  O12["reportService.assignments"]
  O13["reportService.history"]
  O0 --- O4
  O0 --- O5
  O0 --- O6
  O0 --- O7
  O0 --- O8
  O0 --- O9
  O0 --- O10
  O1 --- O6
  O1 --- O8
  O1 --- O9
  O1 --- O10
  O1 --- O11
  O1 --- O12
  O1 --- O13
  O2 --- O8
  O2 --- O11
  O3 --- O4
  O3 --- O5
```

## backend/src/services/auth.service.ts

Componentes locales: 3; con recursos importados: 1.

```mermaid
flowchart LR
  O0["toUserDto"]
  O1["issueTokens"]
  O2["authService.register"]
  O3["authService.login"]
  O4["authService.refresh"]
  O5["authService.logout"]
  O6["authService.cleanupExpiredTokens"]
  O7["authService.me"]
  O0 --- O2
  O0 --- O3
  O0 --- O7
  O1 --- O2
  O1 --- O3
  O1 --- O4
```

## backend/src/repositories/report.repo.ts

Componentes locales: 4; con recursos importados: 1.

```mermaid
flowchart LR
  O0["reportRepo.list"]
  O1["reportRepo.findByClientId"]
  O2["reportRepo.findById"]
  O3["reportRepo.create"]
  O4["reportRepo.update"]
  O5["reportRepo.changeStatus"]
  O6["reportRepo.assign"]
  O7["reportRepo.assignments"]
  O8["reportRepo.delete"]
  O9["reportRepo.history"]
  O0 --- O1
  O0 --- O2
  O0 --- O3
  O0 --- O4
  O0 --- O5
  O0 --- O6
  O1 --- O2
  O1 --- O3
  O1 --- O4
  O1 --- O5
  O1 --- O6
  O2 --- O3
  O2 --- O4
  O2 --- O5
  O2 --- O6
  O3 --- O4
  O3 --- O5
  O3 --- O6
  O4 --- O5
  O4 --- O6
  O5 --- O6
```

## backend/src/controllers/report.controller.ts

Componentes locales: 13; con recursos importados: 2.

```mermaid
flowchart LR
  O0["reportController.list"]
  O1["reportController.map"]
  O2["reportController.get"]
  O3["reportController.create"]
  O4["reportController.update"]
  O5["reportController.changeStatus"]
  O6["reportController.assign"]
  O7["reportController.assignments"]
  O8["reportController.remove"]
  O9["reportController.history"]
  O10["reportController.listComments"]
  O11["reportController.createComment"]
  O12["reportController.removeComment"]
```
