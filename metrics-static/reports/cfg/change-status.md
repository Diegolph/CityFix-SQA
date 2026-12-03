# CFG: reportService.changeStatus

Fuente: `backend/src/services/report.service.ts`. SHA-256: `dc9bede17085312b6722174b1c2d2c90faf87250ebff46904d830437f8cc2be0`.

## Cálculo formal

N = 17; E = 24; P = 1.

**V(G) = E − N + 2P = 24 − 17 + 2 = 9**.

**V(G) = decisiones + 1 = 8 + 1 = 9**; coincide con el inventario ESLint.

## Grafo

```mermaid
flowchart TD
  S["S: Entrada y await getOrThrow(id) (L88)"]
  D1{"D1: Actor es OPERATOR (&& izquierdo) (L90)"}
  D2{"D2: assignee presente (?.id) (L90)"}
  ID["ID: Leer assignee.id (L90)"]
  NO_ID["NO_ID: Valor assignee.id = undefined (L90)"]
  D3{"D3: assignee.id distinto de actor.id (L90)"}
  FORBIDDEN["FORBIDDEN: Lanzar AppError 403 (L91)"]
  D4{"D4: Estado actual igual al solicitado (L93)"}
  SAME["SAME: Lanzar 400: mismo estado (L93)"]
  D5{"D5: Destino ASSIGNED (&& izquierdo) (L94)"}
  D6{"D6: Sin responsable (!assignee) (L94)"}
  NEED["NEED: Lanzar 400: falta responsable (L95)"]
  D7{"D7: Destino OPEN (&& izquierdo) (L97)"}
  D8{"D8: Responsable presente (L97)"}
  REMOVE["REMOVE: Lanzar 400: quitar responsable (L98)"]
  SAVE["SAVE: await repo.changeStatus y toReportDto (L100)"]
  X["X: Salida normal o excepción explícita (L101)"]
  S --> D1
  D1 -->|Sí| D2
  D1 -->|No| D4
  D2 -->|Sí| ID
  D2 -->|No| NO_ID
  ID --> D3
  NO_ID --> D3
  D3 -->|Sí| FORBIDDEN
  D3 -->|No| D4
  FORBIDDEN --> X
  D4 -->|Sí| SAME
  D4 -->|No| D5
  SAME --> X
  D5 -->|Sí| D6
  D5 -->|No| D7
  D6 -->|Sí| NEED
  D6 -->|No| D7
  NEED --> X
  D7 -->|Sí| D8
  D7 -->|No| SAVE
  D8 -->|Sí| REMOVE
  D8 -->|No| SAVE
  REMOVE --> X
  SAVE --> X
```

## Caminos de prueba seleccionados

Se recorrieron 120 entradas en el **modelo**, con 12 rutas distintas y 24/24 aristas del CFG. El conjunto seleccionado tiene rango 9 sobre GF(2), comprobado con vectores de incidencia de aristas. Cada fila agrega una ruta linealmente independiente al conjunto anterior.

**Son casos diseñados: aún no ejecutados contra las funciones reales.** El rango corresponde al dominio de entradas enumerado y al alcance del modelo, no acredita cobertura dinámica.

| Caso | Entradas / precondiciones | Camino de nodos | Resultado esperado |
|---|---|---|---|
| change-status-01 | `{"role":"ADMIN","actor":"actor-1","assignee":null,"current":"OPEN","target":"OPEN"}` | S → D1 → D4 → SAME → X | throw 400 same |
| change-status-02 | `{"role":"ADMIN","actor":"actor-1","assignee":null,"current":"OPEN","target":"ASSIGNED"}` | S → D1 → D4 → D5 → D6 → NEED → X | throw 400 need assignee |
| change-status-03 | `{"role":"ADMIN","actor":"actor-1","assignee":null,"current":"OPEN","target":"IN_PROGRESS"}` | S → D1 → D4 → D5 → D7 → SAVE → X | DTO actualizado; HTTP 200 desde controlador |
| change-status-06 | `{"role":"ADMIN","actor":"actor-1","assignee":null,"current":"IN_PROGRESS","target":"OPEN"}` | S → D1 → D4 → D5 → D7 → D8 → SAVE → X | DTO actualizado; HTTP 200 desde controlador |
| change-status-21 | `{"role":"ADMIN","actor":"actor-1","assignee":"actor-1","current":"ASSIGNED","target":"OPEN"}` | S → D1 → D4 → D5 → D7 → D8 → REMOVE → X | throw 400 remove assignee |
| change-status-27 | `{"role":"ADMIN","actor":"actor-1","assignee":"actor-1","current":"IN_PROGRESS","target":"ASSIGNED"}` | S → D1 → D4 → D5 → D6 → D7 → SAVE → X | DTO actualizado; HTTP 200 desde controlador |
| change-status-61 | `{"role":"OPERATOR","actor":"actor-1","assignee":null,"current":"OPEN","target":"OPEN"}` | S → D1 → D2 → NO_ID → D3 → FORBIDDEN → X | throw 403 |
| change-status-81 | `{"role":"OPERATOR","actor":"actor-1","assignee":"actor-1","current":"ASSIGNED","target":"OPEN"}` | S → D1 → D2 → ID → D3 → D4 → D5 → D7 → D8 → REMOVE → X | throw 400 remove assignee |
| change-status-101 | `{"role":"OPERATOR","actor":"actor-1","assignee":"other-2","current":"ASSIGNED","target":"OPEN"}` | S → D1 → D2 → ID → D3 → FORBIDDEN → X | throw 403 |

Los JSON incluyen decisiones Sí/No y todas las entradas enumeradas, incluidas variantes con igual ruta y distinto resultado booleano. Consultar el plan para fronteras, restricciones y excepciones externas.
