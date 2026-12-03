# CFG: isRealImage

Fuente: `backend/src/lib/files.ts`. SHA-256: `3667a86f5ed80a7ff1a6995be565ee54c6aca8ec37933ece56ac36d5c1b2d533`.

## Cálculo formal

N = 13; E = 18; P = 1.

**V(G) = E − N + 2P = 18 − 13 + 2 = 7**.

**V(G) = decisiones + 1 = 6 + 1 = 7**; coincide con el inventario ESLint.

## Grafo

```mermaid
flowchart TD
  S["S: Abrir archivo y leer hasta 12 bytes (L15)"]
  D1{"D1: MIME JPEG (L19)"}
  D2{"D2: byte 0 igual FF (&& izquierdo) (L19)"}
  D3{"D3: byte 1 igual D8 (&& izquierdo) (L19)"}
  JPEG["JPEG: Retornar comparación byte 2 con FF (L19)"]
  D4{"D4: MIME PNG (L20)"}
  PNG["PNG: Retornar igualdad de firma PNG (8 bytes) (L20)"]
  D5{"D5: MIME WebP (L21)"}
  D6{"D6: bytes 0 a 3 son RIFF (&& izquierdo) (L21)"}
  WEBP["WEBP: Retornar igualdad bytes 8 a 11 con WEBP (L21)"]
  FALSE["FALSE: Retornar false (L19)"]
  CLOSE["CLOSE: finally: await fh.close() (L24)"]
  X["X: Salida con booleano (L26)"]
  S --> D1
  D1 -->|Sí| D2
  D1 -->|No| D4
  D2 -->|Sí| D3
  D2 -->|No| FALSE
  D3 -->|Sí| JPEG
  D3 -->|No| FALSE
  JPEG --> CLOSE
  D4 -->|Sí| PNG
  D4 -->|No| D5
  PNG --> CLOSE
  D5 -->|Sí| D6
  D5 -->|No| FALSE
  D6 -->|Sí| WEBP
  D6 -->|No| FALSE
  WEBP --> CLOSE
  FALSE --> CLOSE
  CLOSE --> X
```

## Caminos de prueba seleccionados

Se recorrieron 10 entradas en el **modelo**, con 7 rutas distintas y 18/18 aristas del CFG. El conjunto seleccionado tiene rango 7 sobre GF(2), comprobado con vectores de incidencia de aristas. Cada fila agrega una ruta linealmente independiente al conjunto anterior.

**Son casos diseñados: aún no ejecutados contra las funciones reales.** El rango corresponde al dominio de entradas enumerado y al alcance del modelo, no acredita cobertura dinámica.

| Caso | Entradas / precondiciones | Camino de nodos | Resultado esperado |
|---|---|---|---|
| real-image-01 | `{"mime":"image/jpeg","bytes":[0,0,0,0,0,0,0,0,0,0,0,0]}` | S → D1 → D2 → FALSE → CLOSE → X | false |
| real-image-02 | `{"mime":"image/jpeg","bytes":[255,0,0,0,0,0,0,0,0,0,0,0]}` | S → D1 → D2 → D3 → FALSE → CLOSE → X | false |
| real-image-03 | `{"mime":"image/jpeg","bytes":[255,216,0,0,0,0,0,0,0,0,0,0]}` | S → D1 → D2 → D3 → JPEG → CLOSE → X | false |
| real-image-05 | `{"mime":"image/png","bytes":[0,0,0,0,0,0,0,0,0,0,0,0]}` | S → D1 → D4 → PNG → CLOSE → X | false |
| real-image-07 | `{"mime":"image/webp","bytes":[0,0,0,0,0,0,0,0,0,0,0,0]}` | S → D1 → D4 → D5 → D6 → FALSE → CLOSE → X | false |
| real-image-08 | `{"mime":"image/webp","bytes":[82,73,70,70,48,48,48,48,70,65,73,76]}` | S → D1 → D4 → D5 → D6 → WEBP → CLOSE → X | false |
| real-image-10 | `{"mime":"text/plain","bytes":[0,0,0,0,0,0,0,0,0,0,0,0]}` | S → D1 → D4 → D5 → FALSE → CLOSE → X | false |

Los JSON incluyen decisiones Sí/No y todas las entradas enumeradas, incluidas variantes con igual ruta y distinto resultado booleano. Consultar el plan para fronteras, restricciones y excepciones externas.
