# Auditoría de deuda técnica, duplicación y vulnerabilidades

Versión de producto: `504da54d14b8512309e222665f7189b7e6fba0c7`. Fecha de consulta: 2 de diciembre de 2026. [Resultados cuantitativos](technical-debt-summary.md), [JSON consolidado](technical-debt-summary.json).

## 1. Alcance y herramientas

Código: 38 módulos de backend/src y 9 de shared/src. Se excluyeron web, móvil, seeds, pruebas, dependencias y código generado de este análisis de código fuente.

- ESLint 9.39.5 y typescript-eslint 8.74.0, usando la configuración del equipo como línea base.
- SonarJS 4.2.3 local, con 296 reglas recomendadas y TypeScript habilitado para información de tipos; límites adicionales: complejidad 10, longitud 80 líneas por función (sin vacías/comentarios), profundidad 3 y parámetros 4.
- jscpd 5.4.3, modo mild, TypeScript: umbral principal de 50 tokens y 5 líneas, más sensibilidad de 30 tokens y 3 líneas.
- npm audit en cinco alcances; árbol real de producción backend/shared para contrastar las dependencias reportadas. Las fuentes de advisories se consultaron además de leer el resultado automático.

SonarJS por ESLint no equivale a ejecutar todo SonarCloud ni demuestra haber superado un quality gate alojado. Los reportes guardan versiones, parámetros, alcance y fecha. La configuración del equipo y el lock del producto no se alteraron.

## 2. Avisos de reglas: revisión individual

ESLint existente: **47 archivos, cero errores/advertencias**. Perfil ampliado: **8 avisos en 5 archivos**, con 7 de nivel error y 1 warning. Los niveles son de configuración del linter, no de severidad de seguridad. No son ocho fallos del producto.

| ID de revisión | Fuente y línea | Regla | Dictamen | Evidencia y acción |
|---|---|---|---|---|
| CORS-01 | backend/src/app.ts:13 | sonarjs/cors | Hotspot por revisar, no bypass demostrado | `cors()` acepta orígenes amplios. La API usa Bearer explícito y no se configuraron cookies con credentials. Evaluar allowlist según clientes; no afirmar que esto permite leer datos sin token. |
| FP-01 | backend/src/middlewares/authenticate.ts:17 | sonarjs/null-dereference | Falso positivo para el flujo analizado | El guard anterior devuelve 401 si header está ausente o no comienza con Bearer. REV-HEADER prueba ausencia, Basic, token inválido y token válido. |
| FP-02 | backend/src/middlewares/authenticate.ts:29 | sonarjs/argument-type | No se reproduce un tipo incorrecto en el contrato | `roles` es Role[] y req.user.role también es Role. REV-ROLE verifica sin usuario, rol denegado y ADMIN; los contratos HTTP también ejercitan permisos. No introducir casts para silenciarlo. |
| DEBT-01 | backend/src/middlewares/error.ts:15 | complexity | Observación de mantenibilidad confirmada | V(G)=11 supera el límite elegido de 10. Se conservan CFG, pruebas y restricción de factibilidad. Prioridad baja; separar categorías si facilita lectura, no fragmentar solo para bajar el número. |
| DEBT-02 | backend/src/repositories/report.repo.ts:42 | sonarjs/no-nested-conditional | Observación de legibilidad confirmada | El ternario de asignación mezcla OPEN↔ASSIGNED. Reemplazar por decisiones explícitas puede facilitar mantenimiento; preservar transacciones e historiales mediante regresiones. |
| INT-01 | shared/src/report.ts:8 | sonarjs/function-return-type | Heterogeneidad intencional del preprocesador Zod | `coerceCoord` conserva undefined/null o convierte texto a número para validación posterior. Cambiarlo a un solo tipo rompería semántica de coordenadas opcionales/nullable. |
| FP-03 | shared/src/report.ts:12 | sonarjs/null-dereference | Falso positivo para el flujo analizado | `v.trim()` está dentro de `typeof v === 'string'`, después de tratar null/undefined. REV-COORD confirma entradas vacías, null, undefined, número y texto numérico. |
| FP-04 | shared/src/report.ts:49 | sonarjs/different-types-comparison | Aviso descartado tras comprobar el caso límite | `.some(x => x !== undefined)` evita actualizaciones vacías. REV-UPDATE verifica `{}`, `{title:undefined}`, título válido y borrado de coordenadas; los resultados son distintos y previstos. |

Resultado interpretado: **dos observaciones de mantenibilidad, un hotspot CORS y cinco avisos contextualizados/descartados**. Las [17 comprobaciones de revisión](debt/manual-review-checks.json) aprobaron; son verificaciones específicas del dictamen, no se suman al total de 188 pruebas unitarias del portafolio. Los avisos originales se conservan, sin supresiones globales.

## 3. Duplicación: resultado y sensibilidad

| Alcance | Umbral | Clones | Líneas duplicadas reportadas | Fuentes elegibles / líneas del detector | Duplicación |
|---|---|---:|---:|---|---:|
| Backend | 50 tokens, 5 líneas | 0 | 0 | 37 / 993 | 0% |
| Backend + shared | 50 tokens, 5 líneas | 0 | 0 | 44 / 1201 | 0% |
| Backend + shared, sensibilidad | 30 tokens, 3 líneas | 1 | 6 | 46 / 1222 | 0.49% |

El cero del umbral principal significa que no se detectaron clones de ese tamaño con esos parámetros; no demuestra ausencia absoluta de repetición. La elegibilidad de archivos/bloques cambia con el umbral, por lo que los denominadores también cambian. No sustituirlos por 47 para calcular otro porcentaje.

**DUP-01:** la sensibilidad localiza 38 tokens en auth.service.ts, en torno a líneas 45–50 y 53–60: emisión de tokens y construcción de la respuesta, con límites de bloque que incluyen partes del método siguiente. El núcleo repetido es pequeño y la emisión ya está centralizada en `issueTokens`. Prioridad baja; revisar manualmente el fragmento antes de crear otra abstracción. No se ha demostrado deuda extensa por duplicación.

Evidencia principal: `debt/jscpd-backend-shared/jscpd-report.json` y `.html`; sensibilidad: `debt/jscpd-sensitivity/`. El detector v5 informa nombres relativos a los directorios de entrada: `services/auth.service.ts` corresponde aquí a `backend/src/services/auth.service.ts`.

## 4. Dependencias: cifras por alcance

| Alcance de npm audit | Entradas de paquetes afectadas | Críticas | Altas | Moderadas |
|---|---:|---:|---:|---:|
| Backend/shared producción | 5 | 0 | 5 | 0 |
| Monorepo producción (backend/shared/web) | 7 | 0 | 6 | 1 |
| Monorepo con desarrollo | 18 | 4 | 7 | 7 |
| Newman aislado en tests-functional | 19 | 1 | 12 | 6 |
| SonarJS/jscpd aislados en metrics-static | 0 | 0 | 0 | 0 |

Los alcances se solapan y **no deben sumarse**. Son entradas de paquetes, no explotación confirmada ni número de CVE independientes. Mobile no se auditó. Estos resultados sustituyen cifras históricas de CI para esta fecha de consulta; el registro de avisos puede cambiar aunque el lock no cambie.

### DEP-01 — Backend/shared producción

Se confirmó la presencia mediante `npm ls --all --omit=dev` filtrado a ambos workspaces:

- `prisma@6.19.3 → @prisma/config@6.19.3 → deepmerge-ts@7.1.5` y `effect@3.21.0`.
- `zod@3.25.76`, compartido por backend y shared.

Las cinco entradas de npm corresponden a **tres avisos directos**; Prisma y su configuración propagan las alertas transitivas. No contarlas como cinco vulnerabilidades independientes.

| Dependencia y aviso | Condición del aviso | Relación con CityFix y prioridad |
|---|---|---|
| [Zod — GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) | Consumo de memoria al validar colecciones grandes; versión instalada incluida en rango afectado, corrección indicada desde 4.6.6. | CityFix usa Zod en entrada HTTP, pero no se encontraron schemas z.array en el alcance y express.json limita a 100 KB. La condición específica no se demostró alcanzable. Planificar actualización compatible; no afirmar un DoS probado. |
| [deepmerge-ts — GHSA-ggr8-5vv4-36mx](https://github.com/advisories/GHSA-ggr8-5vv4-36mx) | Recursión con grafos de objetos cíclicos; versión instalada anterior a 8.0.0. | Llega por configuración Prisma; no hay uso directo en handlers. JSON ordinario no crea referencias cíclicas. Revisar cadena de configuración/despliegue y actualizar; explotación remota no demostrada. |
| [Effect — GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw) | Regex de Schema.TemplateLiteral bajo condiciones de plantilla/entrada adversa; corrección indicada en 3.22.1. | Dependencia transitiva de configuración Prisma, sin uso directo de esa API en las fuentes. Actualizar cadena con regresiones; no extrapolar el aviso a todas las consultas Prisma. |

Prisma está declarado en dependencies y el Dockerfile ejecuta migraciones al iniciar: la cadena de CLI/configuración sí pertenece a la imagen propuesta, aunque no equivalga a una ruta HTTP vulnerable. `fixAvailable:true` no garantiza por sí solo una actualización segura. Zod propone salto mayor: comprobar compatibilidad y repetir unitarias/Postman antes de aceptar cambios.

### DEP-02 — Multer: hallazgo manual fuera del conteo automático

El lock fija **multer@1.4.5-lts.2**, usado por `uploadImage` en POST /api/reports. Esta corrida de npm audit **no lo incluyó** en sus resultados; se conserva esa discrepancia y no se modifica el reporte crudo.

Los mantenedores publican un [aviso sobre multipart malformado para la rama 1.x](https://github.com/expressjs/multer/security/advisories/GHSA-4pg4-qvpc-4q3h) y otro sobre [nombres de campos multipart en versiones anteriores a 2.3.0](https://github.com/expressjs/multer/security/advisories/GHSA-wc9g-mqfw-jrwm). La versión instalada está dentro de la familia afectada. Estos avisos describen fallos de disponibilidad del parser; no se ejecutó una prueba destructiva contra la aplicación.

En CityFix el middleware de autenticación y el rol CITIZEN se evalúan antes del parser: la exposición del despliegue depende de ese acceso, aunque el aviso genérico describa ataques sin autenticación. **Prioridad alta de actualización**, con regresiones multipart, límites, limpieza de archivos y permisos. No basta con instalar exactamente el primer parche histórico: seleccionar una versión mantenida que atienda los avisos actuales. La advertencia de obsolescencia observada al instalar respalda la necesidad de revisión, pero no es por sí misma una prueba de CVE.

Este hallazgo se informa aparte: no se dice que npm encontró seis paquetes ni se atribuye una causa no comprobada a la omisión.

### DEV-01 — Herramientas del monorepo

Los cuatro paquetes con severidad crítica aparecen en el alcance que incluye desarrollo: Vitest, su cobertura, Tinypool y cross-spawn (algunos por propagación). No aparecen como críticos en el filtro backend producción.

El [aviso de Vitest UI](https://github.com/advisories/GHSA-5xrq-8626-4rwp) requiere el servidor UI en escucha; las ejecuciones registradas usaron `vitest run`, no UI pública. El aviso de [cross-spawn en Windows](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) depende de argumentos no confiables enviados a comandos batch. No se confirmó ese flujo en las fuentes del backend. Son actualizaciones relevantes para la cadena de desarrollo, no evidencia de RCE en la API.

### TOOL-01 — Dependencias de Newman

La herramienta incorporada para auditoría tiene su propio lock y 19 entradas afectadas, incluida una crítica en Handlebars. Se registra como deuda **del arnés**, no como deuda introducida en la imagen de CityFix. Se usó con una colección local controlada y datos de prueba.

Algunas propuestas automáticas sugieren bajar Newman de 6.2.3 a 4.6.1. Esa propuesta no se acepta sin revisión: puede cambiar compatibilidad y no demuestra resolver todas las condiciones. Mantener el aislamiento, revisar actualizaciones de la cadena y no ejecutar colecciones/templates no confiables. La auditoría de las herramientas está sujeta a la misma limitación de alcanzabilidad que la del producto.

## 5. Orden de atención propuesto

1. Preparar actualización de Multer y regresiones de archivos; conservar los reportes previos para comparar.
2. Corregir AUTH-01 (bytes UTF-8 de contraseñas) e IMG-01 (validación de firmas insuficiente), hallazgos funcionales ya confirmados por HTTP.
3. Evaluar actualizaciones compatibles de Zod y Prisma/CLI; revisar los avisos específicos antes de elevarlos a incidentes remotos.
4. Actualizar cadena de pruebas/desarrollo y revisar la dependencia de Newman; no publicar herramientas de auditoría como runtime del backend.
5. Aplicar mejoras pequeñas de claridad (ternario, transformación toUserDto, inicialización ENV-01) con evidencia antes/después. Evaluar la política CORS según clientes reales.

No se ejecutaron `--fix`, `npm audit fix`, actualizaciones del producto ni pruebas de agotamiento. Los resultados son una línea base; cerrar un aviso requiere cambio revisado y reejecución, no solo modificar el README.

## 6. Reproducción

Desde metrics-static, instalar las herramientas con `npm.cmd ci`. Luego, desde la raíz:

```powershell
node metrics-static/collect-debt.mjs
node --import tsx metrics-static/verify-debt-review.mjs
node metrics-static/collect-audit.mjs
node metrics-static/summarize-debt.mjs
```

`collect-audit` consulta el registro npm y preserva los JSON por alcance. La salida 1 de npm audit indica avisos, no un fallo de instalación; el recolector falla por errores de consulta/formato. Los parámetros exactos de jscpd/SonarJS están en `debt/debt-manifest.json`. Los enlaces externos se consultaron en la fecha indicada: la reproducción posterior puede arrojar nuevos avisos sin cambios de código.
