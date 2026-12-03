# Diagnóstico de mantenibilidad: acoplamiento y cohesión

Versión: `504da54d14b8512309e222665f7189b7e6fba0c7`. [Método](../structure-methodology.md), [datos completos](coupling-cohesion.json), [tablas y referencias](coupling-cohesion.md), [grafos de cohesión](cohesion-graphs.md).

## Lectura conjunta de las métricas

| Unidad | Ca | Ce | CBO proxy runtime | Cohesión local / con imports | Interpretación |
|---|---:|---:|---:|---|---|
| shared/src/index.ts | 7 | 8 | 15 | N/A | Punto público de reexportación; con tipos, proxy=24. Es un barrel, no una God Class. |
| lib/AppError.ts | 9 | 0 | 9 | N/A modular; LCOM1 de clase N/A | Contrato de errores centralizado. Cambios incompatibles afectarían a nueve consumidores directos. |
| lib/prisma.ts | 9 | 0 | 9 | N/A | Singleton de persistencia compartido; vigilar su interfaz y las excepciones a la capa de repositorios. |
| services/auth.service.ts | 3 | 6 | 9 | 3 / 1 | La limpieza, el logout y el resto quedan conectados solo al incluir recursos importados compartidos. |
| services/report.service.ts | 1 | 7 | 8 | 1 / 1 | 14 operaciones ligadas por helpers locales. Cohesión estructural presente; no prueba responsabilidad única. |
| controllers/report.controller.ts | 1 | 4 | 5 | 13 / 2 | Adaptadores HTTP independientes; al considerar servicios importados aparecen dos grupos: reportes y comentarios. |
| repositories/report.repo.ts | 2 | 1 | 3 | 4 / 1 | reportInclude conecta varias consultas; compartir Prisma conecta las diez operaciones. No demuestra cuatro defectos. |

Todas las cifras Ca/Ce de esta tabla corresponden al grafo de módulos internos declarados en ejecución. No se mezclan con el CBO clásico de clases ni con paquetes externos.

## STR-01 — Acoplamiento evitable de usuarios con autenticación

**Evidencia:** `services/user.service.ts` importa `toUserDto` desde `auth.service.ts`. Este último también contiene hash de contraseñas, emisión y rotación de tokens, logout y limpieza. La utilidad de transformación queda expuesta desde un módulo con otras seis dependencias internas de ejecución.

**Interpretación:** un consumidor de representación de usuarios depende de un módulo más amplio de autenticación. Es una oportunidad de separación de responsabilidades; no se comprobó un fallo funcional ni un costo de rendimiento por solicitud.

**Propuesta:** extraer `toUserDto` a un mapper de usuario sin dependencias de autenticación y reutilizarlo. Verificar equivalencia de DTO y comparar el grafo antes/después si se aplica. Prioridad baja/media; no corregido en la línea base.

## STR-02 — Componentes de autenticación y mantenimiento

**Evidencia:** ocho operaciones; tres componentes locales: (1) transformación, login, registro, refresh, identidad y emisión; (2) logout; (3) limpieza de tokens. Con imports compartidos se fusionan en uno. `server.ts` importa el servicio para ejecutar limpieza periódica.

**Interpretación:** el módulo combina funciones de sesión con una tarea operativa. Esto merece revisar dónde ubicar el job y su dependencia, pero tener logout separado en el grafo local no demuestra que sea ajeno al dominio de autenticación.

**Propuesta:** evaluar una unidad de mantenimiento de tokens y el mapper de usuario. No dividir mecánicamente en tres archivos solo para reducir el indicador. Clasificación: observación arquitectónica, no defecto confirmado.

## STR-03 — Controlador de reportes con dos familias

**Evidencia:** trece handlers locales; diez usan `reportService` y tres usan `commentService`. La cohesión local es 13 porque los adaptadores no se llaman ni comparten datos locales, algo habitual en controladores REST. Con dependencias importadas la métrica distingue dos componentes.

**Propuesta:** separar los handlers de comentarios en su controlador si facilita mantenimiento del equipo. Mantener rutas y contratos; no atribuir trece responsabilidades distintas solo al número del proxy.

## Centralidad que no se clasifica como defecto

`AppError.ts`, `prisma.ts` y `shared/src/index.ts` son puntos comunes esperables en esta arquitectura. Centralizar no es por sí solo una mala práctica. La evidencia orienta a mantener contratos estables, pruebas y cambios revisados; no justifica duplicar errores o instancias de Prisma para bajar Ca.

`report.service.ts` tiene un único componente local por helpers como `getOrThrow` y `toReportDto`. Su tamaño y siete dependencias requieren leer sus responsabilidades y complejidad, pero no se ha demostrado una God Class: no es una clase y el proxy 1 tampoco prueba cohesión perfecta.

## Ciclos y dictamen parcial

No se encontraron ciclos de más de un módulo en el grafo runtime declarado del alcance. Se excluyen dependencias dinámicas y de terceros; no es un dictamen de toda la aplicación.

La separación rutas → controladores → servicios → repositorios es observable. El principal candidato a mejora pequeña es la dependencia del mapper de usuario respecto al servicio de autenticación. Las métricas de clases aportan poca discriminación porque solo hay una clase propia, `AppError`, sin métodos de instancia comparables. La adaptación modular está explicitada para evaluar mantenibilidad sin fabricar clases ni una calificación de cohesión perfecta.

## Verificaciones

- 47 fuentes analizadas y hashes registrados.
- Seis pruebas del instrumento aprobadas; evidencia en `structure-verification.tap`.
- No se modificaron backend, shared ni dependencias del producto.
- Aún falta integrar el análisis de duplicación, reglas de codificación y vulnerabilidades. Estas métricas estructurales no sustituyen esa auditoría.
