# Método de acoplamiento y cohesión

## Qué se mide y qué no

CityFix organiza el backend mediante módulos, funciones y objetos de servicio/repositorio. No es correcto tratar cada archivo como una clase sin declarar una adaptación. Este análisis presenta **dos niveles separados**: clases reales y estructura modular. El JSON conserva imports, símbolos, pares de operaciones, grupos y hashes de fuentes para revisar cada cifra.

La bibliografía base define CBO y LCOM sobre clases; el enfoque de componentes conexos añade relaciones por datos y métodos. Aquí usamos esas ideas como referencia, con una adaptación explícita a TypeScript y módulos funcionales: [Chidamber y Kemerer, 1994](https://sites.pitt.edu/~ckemerer/CK%20research%20papers/MetricForOOD_ChidamberKemerer94.pdf) y [Hitz y Montazeri, 1995, §IV](https://www.isys.uni-klu.ac.at/PDF/1995-0043-MHBM.pdf).

La adaptación es una decisión de esta auditoría; **no convierte los resultados modulares en mediciones CK clásicas ni acredita automáticamente que el profesor acepte esa equivalencia**.

## Alcance reproducible

- 38 módulos de `backend/src/` y 9 de `shared/src/`: 47 archivos `.ts`, sin `.d.ts`.
- Se excluyen dependencias de terceros, código generado de Prisma, seeds, pruebas, web y móvil del conjunto de unidades analizadas. Los paquetes/built-ins importados se enumeran aparte.
- TypeScript resuelve los imports y sus símbolos. `@cityfix/shared` se resuelve al archivo real del workspace; no se cuenta como paquete externo.
- Se separan `import type` y especificadores `type` dentro de imports mixtos. Cada par de módulos se cuenta una sola vez por variante.
- El grafo es de **dependencias declaradas por imports y reexports**, no de llamadas observadas ni del JavaScript emitido. `export *` cuenta como arista declarada runtime aunque su destino exporte solo tipos. Se conserva un grafo con tipos como variante adicional.
- Las dependencias se atribuyen al destino directo del import. Importar el barrel `shared/src/index.ts` no suma automáticamente todas sus reexportaciones al Ce de cada consumidor.
- Imports dinámicos, reflection, inyección de dependencias en tiempo de ejecución y lectura de recursos por rutas de texto no se infieren. La búsqueda inicial no encontró `require()`/`import()` en las fuentes del alcance. Los archivos JSON de datos no son módulos de esta medición.

## Acoplamiento modular

Para un módulo M, con R(M) destinos internos de sus imports/reexports runtime y A(M) módulos internos que lo importan:

```text
Ce(M) = |R(M)|
Ca(M) = |A(M)|
CBO_module_proxy(M) = |R(M) ∪ A(M)|
I(M) = Ce(M) / (Ca(M) + Ce(M))
```

`I` es N/A si Ca+Ce=0. Es una proporción de direcciones de dependencia, no una puntuación de defectos.

La variante `CBO_module_all` utiliza la unión de destinos/dependientes de ejecución y de tipos. Dependencias externas y módulos estándar se presentan como listas separadas: no se suman paquetes, clases y archivos en una cifra sin unidad homogénea. `node:fs/promises` y `node:fs` se agrupan como el mismo módulo estándar `node:fs`; los subpaths de paquetes se agrupan por paquete.

Un hub con Ca alto puede centralizar correctamente una responsabilidad, como errores o persistencia. Ce alto puede ser esperable en una raíz de composición/rutas. No se usan umbrales universales para declarar una God Class a partir de estos números.

## Cohesión de módulos: dos proxies basados en LCOM4

**Nodos:** funciones de nivel superior, variables cuyo valor es una función y métodos/propiedades funcionales de objetos definidos a nivel superior. Se reconoce el callback de `asyncHandler` como cuerpo del handler expuesto. Una llamada arbitraria con callback, como `schema.refine(fn)`, no convierte el resultado en una operación. Los callbacks anidados pertenecen al cuerpo de su operación, sin nodos independientes. Callbacks solo registrados en llamadas a routers o dentro de configuraciones no son operaciones de esta variante.

El conteo de operaciones es deliberadamente distinto del inventario de 155 funciones de complejidad, que sí incluye callbacks individuales. No se debe comparar directamente ambos denominadores.

**Aristas no dirigidas, variante local:** dos operaciones se conectan si una referencia el símbolo de la otra (incluido pasarlo como callback), o si ambas acceden a un mismo binding de dato/constante a nivel de módulo. Las variables que contienen los propios objetos con métodos no conectan por sí solas todas sus operaciones.

**Identidad de símbolos:** se comparan bindings resueltos por TypeScript, no coincidencias de nombres. Un parámetro llamado igual que un import no equivale a acceder a ese import. Se ignoran referencias puramente de tipos.

```text
LCOM4_module_local = número de componentes conexos del grafo local
```

La variante `LCOM4_module_resources` añade aristas cuando ambas operaciones usan el mismo binding importado en ejecución, como `prisma` o `reportService`. Su diferencia respecto a la variante local es un análisis de sensibilidad: compartir infraestructura puede conectar todo un módulo sin demostrar una única responsabilidad semántica.

Con cero operaciones, el resultado es N/A; con una sola, el 1 es trivial. Variables locales compartidas pueden ser constantes de configuración, no atributos mutables. Por tanto, ambas variantes miden **afinidad estructural léxica**, no prueban cohesión semántica ni reemplazan el análisis manual de responsabilidades. Los números no son comparables directamente con LCOM4 de clases de otra herramienta.

## Clases reales: CBO de referencias y LCOM1 de instancia

Se enumeran solo declaraciones de clase presentes en los archivos del alcance. El CBO de clase usado aquí cuenta **referencias explícitas salientes a símbolos de otras clases**, excluyendo autorreferencia y herencia, que se informa aparte. No incorpora consumidores que sean módulos funcionales como si fueran otras clases. Por eso la dependencia entrante del módulo `AppError.ts` se informa en Ca, no se oculta ni se confunde con su CBO de clase.

Para LCOM1 se elige la siguiente convención operativa: comparar métodos de instancia declarados con cuerpo, excluyendo constructor, métodos estáticos y miembros heredados. Para cada método se identifican accesos `this.atributo` a atributos de instancia propios. Las propiedades de parámetros del constructor (`public statusCode`, etc.) sí se reconocen como atributos.

```text
P = número de pares de métodos sin atributos propios compartidos
Q = número de pares de métodos con al menos un atributo propio compartido
LCOM1 = max(P − Q, 0)
```

Con menos de dos métodos comparables se informa **N/A**, junto con P y Q, para evitar interpretar el 0 algebraico de un conjunto vacío como cohesión perfecta. Esta exclusión es una convención declarada del análisis, no una afirmación de que todas las herramientas CK implementen las mismas reglas.

Resultado aplicable a CityFix: `AppError` tiene tres atributos propios, un constructor y cinco fábricas estáticas; no tiene métodos de instancia comparables. LCOM1 es N/A. Su CBO de referencias salientes, excluida la herencia de Error, es 0. Es un resultado poco discriminante en este backend; no permite concluir que todo el sistema tenga bajo acoplamiento.

## Verificación del instrumento

Seis casos de referencia independientes del código de CityFix verifican separación de tipos/runtime, deduplicación, identidad de símbolos ante sombreado, componentes locales/con imports, clases solo estáticas, cálculo de pares LCOM1, ciclos y reexports, y exclusión de callbacks de validación como operaciones exportadas. No son pruebas del producto ni se suman a las 188 pruebas funcionales.

```powershell
node --test metrics-static/structure-analysis.test.mjs
node metrics-static/measure-structure.mjs
```

Las pruebas del instrumento no certifican un análisis estático general para todo TypeScript. El método está acotado a las formas encontradas en esta versión; cambios de estilo, aliases del wrapper, acceso calculado a atributos o clases anónimas requieren ampliar/revisar el analizador. Los grafos y resultados deben interpretarse junto con el código fuente.
