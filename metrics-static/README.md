# Inspección estática de CityFix

## Evidencia disponible

- [Línea base y configuración local](baseline-setup.md).
- [Complejidad por función y predicados](reports/complexity.md).
- [Inventario estructurado](reports/complexity.json).
- [Salida de la regla de referencia de ESLint](reports/eslint-complexity.json).
- [CFG de errorHandler](reports/cfg/error-handler.md), [changeStatus](reports/cfg/change-status.md) e [isRealImage](reports/cfg/real-image.md).
- [Plan de caminos, fronteras y oráculos](../tests-functional/path-test-plan.md).
- [Método de CBO/LCOM y adaptación modular](structure-methodology.md).
- [Resultados de acoplamiento y cohesión](reports/coupling-cohesion.md), [diagnóstico](reports/structure-diagnosis.md) y [datos JSON](reports/coupling-cohesion.json).
- [Grafos de cohesión](reports/cohesion-graphs.md), [dependencias entre módulos](reports/module-dependencies.mmd) y [verificación del instrumento](reports/structure-verification.tap).
- [Deuda técnica: resultados](reports/technical-debt-summary.md), [revisión y prioridades](reports/technical-debt-review.md), [reportes de linter/duplicación](reports/debt/) y [auditorías de dependencias](reports/security/).

Desde la raíz del repositorio, con las dependencias del archivo de bloqueo instaladas:

Los comandos siguientes reconstruyen la **línea base**, no la versión optimizada. Ejecutarlos en un checkout separado del commit `504da54d14b8512309e222665f7189b7e6fba0c7` que conserve su historial Git, copiando allí esta carpeta de instrumentos (sin node_modules), e instalando las dependencias raíz y las de metrics-static con sus locks. No reemplazar los fuentes del árbol actual ni sobrescribir estos reportes al medir una versión distinta. `build-cfg.mjs` rechaza fuentes que difieran de la revisión registrada; un nuevo CFG exige revisar el modelo y sus líneas.

```powershell
node metrics-static/measure-complexity.mjs
node metrics-static/build-cfg.mjs
node --test metrics-static/structure-analysis.test.mjs
node metrics-static/measure-structure.mjs
node metrics-static/collect-debt.mjs
node --import tsx metrics-static/verify-debt-review.mjs
node metrics-static/collect-audit.mjs
node metrics-static/summarize-debt.mjs
```

Los scripts solo escriben reportes. No cambian código del producto, configuración del linter del equipo ni dependencias. Para los reportes ampliados instalar las herramientas aisladas desde metrics-static con `npm.cmd ci`; collect-audit requiere acceso al registro npm. No usar autofix/audit fix al reconstruir esta línea base.

## Selección para el análisis formal

Se midieron 155 funciones en los 38 archivos de `backend/src/`. Se incluyen callbacks y se excluyen pruebas, seeds, schemas compartidos, web y móvil.

| Función | V(G), política ESLint classic | Motivo |
|---|---:|---|
| `errorHandler` | 11 | Mayor complejidad medida; traducción de excepciones al contrato HTTP. |
| `reportService.changeStatus` | 9 | Segunda mayor complejidad; reglas de asignación, permisos y consistencia de estados. |
| `isRealImage` | 7 | Empata en tercer lugar con `reportService.assign`; se selecciona para incorporar validación de archivos y cortocircuitos booleanos. |

La selección no implica que las funciones tengan fallos. La complejidad orienta el esfuerzo de pruebas y revisión, y no constituye por sí sola un dictamen de calidad.

## Estado de cierre de la dimensión

1. Conservar resultados y restricciones: los caminos definidos ya se probaron en las funciones reales (188/188 pruebas), con [cobertura y alcance](../tests-functional/reports/unit-summary.md). Los grafos se trazaron y sus cálculos `E − N + 2P` coinciden con el conteo anterior. [Postman y smoke](../tests-functional/reports/api-summary.md) también tienen evidencia ejecutada.
2. Mantener las restricciones de factibilidad documentadas: `errorHandler` tiene V(G)=11 sintáctico y un conjunto factible de rango 10 en el dominio modelado. No inventar un caso undécimo independiente.
3. Acoplamiento y cohesión ya medidos: 47 módulos, una clase propia, proxies modulares con metodología y límites explícitos. LCOM1 de instancia es N/A en AppError (solo constructor y fábricas estáticas); no se presenta un 0 trivial como cohesión perfecta. Seis casos de verificación del instrumento aprobados; no se suman a las pruebas del producto.
4. Deuda técnica, duplicación y vulnerabilidades ya analizadas: ESLint existente sin hallazgos en 47 archivos; perfil ampliado con ocho avisos revisados; duplicación 0% a 50 tokens y 0.49% a 30 tokens. Backend producción tiene cinco entradas afectadas según npm (tres avisos directos), más Multer detectado por contraste manual con sus mantenedores. Se distinguen paquetes del producto, desarrollo y herramientas SQA. Los detalles y límites están en el informe; no equivalen a explotación confirmada.

El inventario automático usa `decisiones + 1`; los CFG manuales y el recorrido de sus modelos están en `reports/cfg/`. Ninguno sustituye la ejecución de los casos sobre el producto. La clasificación usa la política ampliada de ESLint (incluye operadores lógicos y accesos opcionales), declarada en el reporte para evitar mezclar resultados con convenciones distintas. El plan explicita que los grafos principales excluyen excepciones implícitas de las dependencias.
