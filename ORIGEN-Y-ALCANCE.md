# Origen y separación de la entrega académica

Este repositorio pertenece a la entrega de Calidad de Software de Diego (Diegolph). El sistema auditado CityFix fue desarrollado en equipo en **Programación Web**. Su repositorio de origen es [YeisenK/CityFix](https://github.com/YeisenK/CityFix); este portafolio no atribuye al auditor la autoría exclusiva del producto.

Se conserva el historial de Git, las atribuciones y la licencia existente en mobile. No se asigna una licencia nueva al trabajo de terceros. La línea base auditada es `504da54d14b8512309e222665f7189b7e6fba0c7`; la auditoría y mejora inicial se publicaron en `bde3d65e131f257a2a04f00de8345b1aac7a15d9`. El ajuste posterior `61ab02a` del README del grupo fue incorporado antes de preparar esta entrega independiente.

El repositorio académico conserva el SUT, instrumentos, evidencia, matriz ISO 25010, dictamen y reporte revisable. No incorpora archivos .env, .runtime, node_modules, bases de datos ni cargas de usuarios. Las credenciales que aparecen en instrucciones son fixtures locales del proyecto.

El flujo original de CI del grupo se conserva como referencia en [referencia-ci/ci-original.yml](referencia-ci/ci-original.yml), fuera de .github/workflows. Este repositorio ejecuta sólo verificaciones documentales/de evidencia; no publica imágenes ni despliega CityFix automáticamente. Las ejecuciones históricas de CI del producto no se confunden con este flujo académico.

La integración con el grupo se decide por separado. Conviene proponer allí cambios de producto y regresiones en PRs acotados: consultas, migración de índices, pruebas e instrucciones operativas acordadas. El portafolio, sus notas académicas y el reporte pueden permanecer aquí. Crear este repositorio no fusiona ni cierra el PR #1 que ya existía en el grupo; su resolución debe acordarse con el equipo.

El documento Word en entrega es un borrador para revisión y conserva campos de portada para sustitución manual. Los resultados y las calificaciones son específicos de la auditoría; no certifican conformidad ISO ni preparación productiva.
