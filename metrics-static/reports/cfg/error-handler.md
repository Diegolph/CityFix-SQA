# CFG: errorHandler

Fuente: `backend/src/middlewares/error.ts`. SHA-256: `6dc0fde2919172b88ad3787c07fed5af63051b151cc18bc9b4dfb69fce222697`.

## Cálculo formal

N = 26; E = 35; P = 1.

**V(G) = E − N + 2P = 35 − 26 + 2 = 11**.

**V(G) = decisiones + 1 = 10 + 1 = 11**; coincide con el inventario ESLint.

## Grafo

```mermaid
flowchart TD
  S["S: Entrada (L15)"]
  D1{"D1: req.file presente (L17)"}
  CLEAN["CLEAN: Solicitar eliminación sin await (L17)"]
  D2{"D2: err instanceof AppError (L18)"}
  APP["APP: Responder statusCode y cuerpo AppError (L19)"]
  D3{"D3: Error conocido de Prisma (L22)"}
  MAP["MAP: Consultar PRISMA_ERROR_MAP (L23)"]
  D4{"D4: Código Prisma mapeado (L24)"}
  PRISMA["PRISMA: Responder código HTTP mapeado (L24)"]
  D5{"D5: err no es null ni undefined (?.name) (L26)"}
  NAME["NAME: Leer err.name (L26)"]
  NO_NAME["NO_NAME: Valor name = undefined (L26)"]
  D6{"D6: name es MulterError (L26)"}
  D7{"D7: code es LIMIT_FILE_SIZE (L27)"}
  SIZE["SIZE: Seleccionar mensaje de límite 5 MB (L27)"]
  OTHER_UPLOAD["OTHER_UPLOAD: Usar mensaje del error (L27)"]
  UPLOAD["UPLOAD: Responder 400 UPLOAD_ERROR (L28)"]
  D8{"D8: err no es null ni undefined (?.type) (L30)"}
  TYPE["TYPE: Leer err.type (L30)"]
  NO_TYPE["NO_TYPE: Valor type = undefined (L30)"]
  D9{"D9: type es entity.parse.failed (L30)"}
  PARSE["PARSE: Responder 400 BAD_REQUEST (L31)"]
  D10{"D10: NODE_ENV distinto de test (L33)"}
  LOG["LOG: console.error (L33)"]
  INTERNAL["INTERNAL: Responder 500 sin detalles internos (L34)"]
  X["X: Salida (L35)"]
  S --> D1
  D1 -->|Sí| CLEAN
  D1 -->|No| D2
  CLEAN --> D2
  D2 -->|Sí| APP
  D2 -->|No| D3
  APP --> X
  D3 -->|Sí| MAP
  D3 -->|No| D5
  MAP --> D4
  D4 -->|Sí| PRISMA
  D4 -->|No| D5
  PRISMA --> X
  D5 -->|Sí| NAME
  D5 -->|No| NO_NAME
  NAME --> D6
  NO_NAME --> D6
  D6 -->|Sí| D7
  D6 -->|No| D8
  D7 -->|Sí| SIZE
  D7 -->|No| OTHER_UPLOAD
  SIZE --> UPLOAD
  OTHER_UPLOAD --> UPLOAD
  UPLOAD --> X
  D8 -->|Sí| TYPE
  D8 -->|No| NO_TYPE
  TYPE --> D9
  NO_TYPE --> D9
  D9 -->|Sí| PARSE
  D9 -->|No| D10
  PARSE --> X
  D10 -->|Sí| LOG
  D10 -->|No| INTERNAL
  LOG --> INTERNAL
  INTERNAL --> X
```

## Caminos de prueba seleccionados

Se recorrieron 40 entradas en el **modelo**, con 22 rutas distintas y 35/35 aristas del CFG. El conjunto seleccionado tiene rango 10 sobre GF(2), comprobado con vectores de incidencia de aristas. Cada fila agrega una ruta linealmente independiente al conjunto anterior.

**Son casos diseñados: aún no ejecutados contra las funciones reales.** El rango corresponde al dominio de entradas enumerado y al alcance del modelo, no acredita cobertura dinámica.

| Caso | Entradas / precondiciones | Camino de nodos | Resultado esperado |
|---|---|---|---|
| error-handler-01 | `{"kind":"app","environment":"test","file":false}` | S → D1 → D2 → APP → X | 418 APP_TEST |
| error-handler-02 | `{"kind":"prisma","code":"P2002","environment":"test","file":false}` | S → D1 → D2 → D3 → MAP → D4 → PRISMA → X | 409 CONFLICT |
| error-handler-05 | `{"kind":"prisma","code":"P9999","environment":"test","file":false}` | S → D1 → D2 → D3 → MAP → D4 → D5 → NAME → D6 → D8 → TYPE → D9 → D10 → INTERNAL → X | 500 INTERNAL |
| error-handler-06 | `{"kind":"multer","code":"LIMIT_FILE_SIZE","environment":"test","file":false}` | S → D1 → D2 → D3 → D5 → NAME → D6 → D7 → SIZE → UPLOAD → X | 400 UPLOAD_ERROR |
| error-handler-07 | `{"kind":"multer","code":"LIMIT_UNEXPECTED_FILE","environment":"test","file":false}` | S → D1 → D2 → D3 → D5 → NAME → D6 → D7 → OTHER_UPLOAD → UPLOAD → X | 400 UPLOAD_ERROR |
| error-handler-08 | `{"kind":"parse","environment":"test","file":false}` | S → D1 → D2 → D3 → D5 → NAME → D6 → D8 → TYPE → D9 → PARSE → X | 400 BAD_REQUEST |
| error-handler-09 | `{"kind":"generic","environment":"test","file":false}` | S → D1 → D2 → D3 → D5 → NAME → D6 → D8 → TYPE → D9 → D10 → INTERNAL → X | 500 INTERNAL |
| error-handler-10 | `{"kind":"nullish","environment":"test","file":false}` | S → D1 → D2 → D3 → D5 → NO_NAME → D6 → D8 → NO_TYPE → D9 → D10 → INTERNAL → X | 500 INTERNAL |
| error-handler-11 | `{"kind":"app","environment":"test","file":true}` | S → D1 → CLEAN → D2 → APP → X | 418 APP_TEST |
| error-handler-25 | `{"kind":"prisma","code":"P9999","environment":"development","file":false}` | S → D1 → D2 → D3 → MAP → D4 → D5 → NAME → D6 → D8 → TYPE → D9 → D10 → LOG → INTERNAL → X | 500 INTERNAL |

Los JSON incluyen decisiones Sí/No y todas las entradas enumeradas, incluidas variantes con igual ruta y distinto resultado booleano. Consultar el plan para fronteras, restricciones y excepciones externas.
