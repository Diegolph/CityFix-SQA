# Resultados de caja blanca

Inicio: 2026-12-02T21:37:43.646Z.

**188/188 aprobadas; 0 fallidas; 0 pendientes.**

| Archivo | Pruebas | Estado |
|---|---:|---|
| tests-functional/unit/error-paths.test.ts | 42 | passed |
| tests-functional/unit/image-paths.test.ts | 23 | passed |
| tests-functional/unit/status-paths.test.ts | 123 | passed |

## Alcance de cobertura

| Función | Invocaciones | Sentencias en rango cubiertas/total | Contadores de rama V8 cubiertos/total |
|---|---:|---:|---:|
| errorHandler | 42 | 19/19 | 17/17 |
| changeStatus | 123 | 14/14 | 15/15 |
| isRealImage | 23 | 13/13 | 14/14 |

Totales de los **tres archivos completos**, incluidas funciones fuera de la selección: sentencias 50.96%, ramas V8 100%, funciones 25%. No son porcentajes de todo el backend ni se suman a los del arnés de integración previo.

## Trazabilidad

- errorHandler: V(G)=11; base estática seleccionada de rango 10; 10/10 entradas de esa base aprobadas en el SUT.
- reportService.changeStatus: V(G)=9; base estática seleccionada de rango 9; 9/9 entradas de esa base aprobadas en el SUT.
- isRealImage: V(G)=7; base estática seleccionada de rango 7; 7/7 entradas de esa base aprobadas en el SUT.

## Límites

- Los repositorios de changeStatus están simulados; no verifica transacciones ni concurrencia real.
- Los IDs del plan se vinculan a las entradas ejecutadas. Las secuencias de nodos se infieren del CFG; no se instrumentó una traza dinámica de cada predicado.
- 100% de contadores V8 no demuestra todos los caminos factibles ni MC/DC.
- Los casos de caracterización de firmas esperan el comportamiento actual; sus aprobaciones no acreditan validez de formato completo.

JUnit: `junit-unit.xml`; detalle: `unit-results.json`; correspondencia de IDs: `unit-summary.json`; cobertura HTML local: `coverage/index.html`.
