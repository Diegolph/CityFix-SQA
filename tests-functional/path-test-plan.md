# Plan de pruebas de caminos — CityFix

Estado: **ejecutada la suite de caja blanca: 188/188 aprobadas**. Ver [resultados y alcance](reports/unit-summary.md) y [hallazgos](findings.md). Los recorridos de los JSON CFG siguen siendo modelos estáticos: sus entradas sí se ejecutaron sobre funciones reales, pero no se reconstruyó una traza dinámica de cada nodo. Posteriormente se ejecutaron Postman y smoke, incluyendo permisos/Zod; ver [contratos HTTP](reports/api-summary.md). Algunas variantes de formatos válidos y pruebas de concurrencia siguen pendientes.

Versión de producto: `504da54d14b8512309e222665f7189b7e6fba0c7`. Las fuentes medidas no se modificaron. Cada CFG registra su SHA-256 para detectar cambios antes de reutilizar la evidencia.

## Alcance y convenciones

- Unidad: una función, con entrada y salida únicas; todos los `return` y `throw` explícitos confluyen en la salida del grafo.
- Se descomponen los cortocircuitos `&&` y los accesos `?.` de acuerdo con la política ESLint classic ya declarada. `Sí`/`No` describen la condición del nodo; no necesariamente el resultado final.
- Las llamadas a dependencias se consideran bloques atómicos que resuelven correctamente en el CFG principal. Sus rechazos, fallos del sistema de archivos y fallos de limpieza se prueban como casos complementarios. Agregar cada excepción implícita a estos grafos cambiaría E, N y V(G); no se mezclan ambas convenciones.
- En `isRealImage`, `finally` se ejecuta antes de entregar el booleano. Se supone cierre correcto para el cálculo principal. El resultado de una comparación retornada es un valor, no una nueva bifurcación de control.
- En `changeStatus`, `getOrThrow`, repositorios y `toReportDto` son dependencias; se preparan reportes coherentes con el dominio (`OPEN` sin responsable; `ASSIGNED` con responsable). ADMIN/OPERATOR son los roles admitidos por la ruta. La comprobación del rol CITIZEN corresponde al middleware y a integración.

## Cálculos y caminos seleccionados

| Función | N | E | P | E − N + 2P | Decisiones + 1 | Rango de caminos factibles seleccionados |
|---|---:|---:|---:|---:|---:|---:|
| errorHandler | 26 | 35 | 1 | 11 | 10 + 1 = 11 | 10 |
| reportService.changeStatus | 17 | 24 | 1 | 9 | 8 + 1 = 9 | 9 |
| isRealImage | 13 | 18 | 1 | 7 | 6 + 1 = 7 | 7 |

Los grafos, las secuencias completas de nodos, los predicados Sí/No, las entradas y los resultados esperados están en:

- [errorHandler](../metrics-static/reports/cfg/error-handler.md).
- [changeStatus](../metrics-static/reports/cfg/change-status.md).
- [isRealImage](../metrics-static/reports/cfg/real-image.md).

Se seleccionaron **26 recorridos linealmente independientes dentro de sus respectivos grafos**. No se suman sus rangos como si fueran un solo CFG. Se verificó el incremento de rango con vectores de incidencia de aristas sobre GF(2). El rango de V(G) es estructural; las restricciones de los datos pueden impedir alcanzar una base ejecutable de esa dimensión. La independencia se calcula sobre las rutas del modelo; debe confirmarse su correspondencia al ejecutar las pruebas reales.

### Restricción de factibilidad de errorHandler

Los nodos D5 y D8 preguntan si **el mismo `err` es null/undefined**. No hay reasignación de `err` entre ambos. Para errores ordinarios, sin getters/proxies con efectos laterales, no es factible llegar a D8 con D5=No y D8=Sí, ni con D5=Sí y D8=No. Además, tras D5=No, `undefined === 'MulterError'` es falso; tras D8=No, `undefined === 'entity.parse.failed'` es falso.

La enumeración de 40 combinaciones representativas produce 22 rutas distintas, rango 10 y cobertura de todas las aristas del modelo. Esto **no permite afirmar 11 caminos independientes ejecutados**. La restricción de nulidad acopla las dos bifurcaciones opcionales; se conserva V(G)=11 como métrica sintáctica y se documenta la dimensión factible observada. Añadir más casos con la misma ruta no aumenta el rango.

Los casos null/undefined se ejecutarán directamente contra el middleware para comprobar robustez defensiva: Express normalmente no invoca el manejador de errores cuando se llama `next(null)` o `next(undefined)`. No se presentarán como flujos HTTP nominales.

## Preparación y oráculos por función

### errorHandler

Preparar dobles de `res.status().json()`, de `removeUpload` y de `console.error`. Verificar status, código, mensaje, ausencia de filtración y una sola respuesta. Restaurar los dobles y el entorno entre casos.

| Partición | Entrada concreta | Oráculo |
|---|---|---|
| Error de dominio | `new AppError(418, 'test', 'APP_TEST', {campo:'valor'})` | 418; conserva código, mensaje y detalles |
| Restricción Prisma | `PrismaClientKnownRequestError` P2002/P2003/P2025 con versión del cliente | 409/409/404; sin texto interno de Prisma |
| Código Prisma no mapeado | Instancia real de error Prisma, código P9999 | 500 INTERNAL; mensaje genérico |
| Límite de carga | `{name:'MulterError',code:'LIMIT_FILE_SIZE',message:'interno'}` | 400 UPLOAD_ERROR; mensaje «La imagen excede 5 MB» |
| Otro error de carga | `{name:'MulterError',code:'LIMIT_UNEXPECTED_FILE',message:'campo inesperado'}` | 400 UPLOAD_ERROR; mensaje recibido |
| JSON inválido | `{type:'entity.parse.failed'}` | 400 BAD_REQUEST, «JSON inválido» |
| Error desconocido | `new Error('dato interno')` | 500; no expone dato interno ni stack |
| Nulidad defensiva | null y undefined, en llamadas directas separadas | 500; no lanza por leer name/type |
| Limpieza | Error AppError con y sin `req.file.filename` | Invoca removeUpload una vez solo con archivo; la invocación no espera su resolución |
| Registro | Error desconocido en entorno test y development | No escribe en consola en test; sí escribe en development; respuesta genérica en ambos |

P2003 y P2025 son **variantes semánticas adicionales**, aunque compartan camino con P2002. «Archivo presente» en el modelo se traduce a `{filename:'fixture.png'}`; el resto de propiedades de Request se simula solo cuando la función las necesita.

### reportService.changeStatus

Preparar un reporte con fechas reales, categoría, autor, `_count.comments`, responsable nullable y estado. Simular `reportRepo.findById` y `reportRepo.changeStatus`, no todo el servicio. Usar IDs UUID válidos al pasar por HTTP; los identificadores simbólicos de los JSON solo representan igualdad/diferencia en pruebas unitarias.

| Partición | Preparación | Oráculo |
|---|---|---|
| Operador sin asignación | OPERATOR, reporte OPEN, assignee=null | AppError 403; no persiste |
| Operador ajeno | OPERATOR, reporte ASSIGNED a otro usuario | AppError 403; no persiste |
| Operador responsable | OPERATOR, reporte ASSIGNED al actor, destino IN_PROGRESS | Persiste una vez y devuelve DTO |
| Sin cambio | ADMIN, estado actual igual al destino | AppError 400; no persiste |
| Asignación sin responsable | ADMIN, OPEN sin responsable → ASSIGNED | AppError 400; no persiste |
| Estado asignado válido | ADMIN, IN_PROGRESS con responsable → ASSIGNED | Persiste y devuelve DTO |
| Reapertura con responsable | ADMIN, ASSIGNED con responsable → OPEN | AppError 400; no persiste |
| Reapertura sin responsable | ADMIN, IN_PROGRESS sin responsable → OPEN | Persiste y devuelve DTO |
| Cambio nominal | ADMIN, OPEN sin responsable → IN_PROGRESS | Comportamiento actual: permitido; contrastar la transición con requisitos antes de llamarlo defecto |

Los nueve recorridos independientes concretos son los del CFG; las filas anteriores organizan las particiones de negocio y complementan aquella base. En cada excepción se comprueba que el repositorio no haya sido invocado para modificar datos. En éxito, comprobar argumentos `(id, estadoAnterior, destino, actor.id)` y DTO, no solo la ausencia de errores.

Pruebas complementarias: reporte inexistente → 404 desde `getOrThrow`; fallo de lectura/escritura de BD → rechazo propagado; ciudadano → 403 en la ruta antes del servicio; destino fuera del enum → 400 en Zod. Estas rutas de dependencias no aumentan artificialmente el V(G) de la función.

### isRealImage

Usar archivos temporales de pruebas y eliminarlos al finalizar. Los 10 casos enumerados en `real-image.json` cubren siete rutas; tres entradas adicionales comprueban resultados verdaderos en comparaciones que no cambian el camino.

| Casos | Datos | Resultado actual esperado |
|---|---|---|
| JPEG 1–4 | Byte 0 incorrecto; byte 1 incorrecto; byte 2 incorrecto; prefijo FF D8 FF | false; false; false; true |
| PNG 5–6 | Firma incorrecta; firma de ocho bytes correcta | false; true |
| WebP 7–9 | Sin RIFF; RIFF sin WEBP en offset 8; RIFF y WEBP correctos | false; false; true |
| MIME 10 | text/plain | false |

Fronteras a añadir: longitudes JPEG 0/2/3 bytes, PNG 7/8 bytes y WebP 11/12 bytes; MIME correcto con firma de otro formato; MIME no admitido con firma válida. El buffer se rellena con ceros: no asumir que una lectura corta lanza una excepción.

La función **solo verifica firmas**. Que un prefijo corto sea aceptado no prueba que el archivo pueda decodificarse como imagen. Añadir archivos completos válidos y archivos truncados con firma correcta; separar «resultado actual» de «validez completa del formato» y evaluar el requisito antes de clasificar el hallazgo.

Excepciones adicionales: archivo inexistente → rechazo de `fs.open` sin handle que cerrar; fallo de lectura → cierre en finally y rechazo; fallo de cierre → rechazo, aunque la firma coincida. Comprobar el cierre con dobles específicos para esos casos. No incluir esas aristas en la cifra 7 del CFG principal.

## Relación con pruebas existentes

`backend/tests/reports.test.ts`, `statusPermissions.test.ts` y `assignments.test.ts` ya comprueban varios contratos y permisos por HTTP. Esto no acredita automáticamente la base de caminos de cada función. La suite específica de caja blanca debe registrar IDs del plan en los nombres de casos y aportar resultados/cobertura propios.

## Criterios de cierre

1. Implementar casos sobre las funciones reales y conservar resultados JUnit/JSON.
2. Registrar cada caso como aprobado/fallido/no ejecutado; comparar contrato esperado con comportamiento observado.
3. Revisar cobertura de decisiones y condiciones, incluidos cortocircuitos y retornos booleanos; no sustituirla por el porcentaje global del backend.
4. Mantener explícitas las restricciones de factibilidad y las dependencias fuera del CFG.
5. No marcar esta sección como «pruebas ejecutadas» hasta disponer de la evidencia dinámica.
