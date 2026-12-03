# Resumen cuantitativo de deuda técnica

Fecha UTC: 2026-12-02T22:46:41.768Z. Hash del lock del producto: `6e07016cbacbaba584d59711c252326efa433168974d876596c6f394c5c21bb5`. [Interpretación y prioridades](technical-debt-review.md).

## Código

| Configuración | Archivos | Errores de regla | Advertencias | Errores fatales de análisis |
|---|---:|---:|---:|---:|
| ESLint existente | 47 | 0 | 0 | 0 |
| ESLint + SonarJS y límites declarados | 47 | 7 | 1 | 0 |

Las severidades 1/2 son configuraciones del linter: no representan severidad de vulnerabilidades. Revisión manual: dos observaciones de mantenibilidad, un hotspot CORS y cinco avisos descartados/contextualizados.

| Archivo | Línea | Regla | Mensaje |
|---|---:|---|---|
| backend/src/app.ts | 13 | sonarjs/cors | Make sure that enabling CORS is safe here. |
| backend/src/middlewares/authenticate.ts | 17 | sonarjs/null-dereference | TypeError can be thrown as "header" might be null or undefined here. |
| backend/src/middlewares/authenticate.ts | 29 | sonarjs/argument-type | Verify that argument is of correct type: expected 'T' instead of 'string'. |
| backend/src/middlewares/error.ts | 15 | complexity | Arrow function has a complexity of 11. Maximum allowed is 10. |
| backend/src/repositories/report.repo.ts | 42 | sonarjs/no-nested-conditional | Extract this nested ternary operation into an independent statement. |
| shared/src/report.ts | 8 | sonarjs/function-return-type | Refactor this function to always return the same type. |
| shared/src/report.ts | 12 | sonarjs/null-dereference | TypeError can be thrown as "v" might be null or undefined here. |
| shared/src/report.ts | 49 | sonarjs/different-types-comparison | Remove this "!==" check; it will always be true. Did you mean to use "!="? |

## Duplicación

| Alcance | Tokens/líneas mínimos | Fuentes elegibles | Líneas del detector | Clones | Líneas duplicadas | Porcentaje |
|---|---|---:|---:|---:|---:|---:|
| backend-only | 50 / 5 | 37 | 993 | 0 | 0 | 0% |
| backend-shared | 50 / 5 | 44 | 1201 | 0 | 0 | 0% |
| sensitivity | 30 / 3 | 46 | 1222 | 1 | 6 | 0.49% |

El detector excluye bloques/fuentes no elegibles según parámetros; sus denominadores no son los 47 archivos del inventario ESLint. Sensibilidad no es una segunda versión del producto ni una mejora antes/después.

## Dependencias por alcance

| Alcance | Total de entradas afectadas | Críticas | Altas | Moderadas | Bajas |
|---|---:|---:|---:|---:|---:|
| monorepo-all | 18 | 4 | 7 | 7 | 0 |
| monorepo-prod | 7 | 0 | 6 | 1 | 0 |
| backend-prod | 5 | 0 | 5 | 0 | 0 |
| functional-tools | 19 | 1 | 12 | 6 | 0 |
| static-tools | 0 | 0 | 0 | 0 | 0 |

Backend producción: 5 entradas de paquetes, 3 URLs de avisos directos distintos; prisma y @prisma/config propagan las alertas de sus dependencias. El árbol npm confirma los paquetes en backend/shared. La metadata general de cantidad de dependencias puede conservar totales del lock del monorepo pese al filtro: no se usa para afirmar cuántos paquetes de runtime tiene el backend.

| Paquete | Versión instalada | Severidad del registro | Procedencia |
|---|---|---|---|
| @prisma/config | 6.19.3 | high | deepmerge-ts, effect |
| deepmerge-ts | 7.1.5 | high | [DeepmergeTS has stack exhaustion when merging recursive object graphs](https://github.com/advisories/GHSA-ggr8-5vv4-36mx) |
| effect | 3.21.0 | high | [Effect: ReDoS in Schema.TemplateLiteral compiled regex](https://github.com/advisories/GHSA-7589-6fvf-x4pw) |
| prisma | 6.19.3 | high | @prisma/config |
| zod | 3.25.76 | high | [Zod can exhaust memory while validating oversized constrained collections](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) |

## Alcance y evidencia

- Código fuente: backend/src y shared/src; sin web, mobile, pruebas ni seeds.
- Dependencias: monorepo backend/shared/web y filtro backend/shared; mobile no auditado. Herramientas SQA evaluadas aparte.
- Se ejecutó SonarJS local mediante ESLint; no un escaneo alojado de SonarCloud ni un quality gate de ese servicio.
- Reportes crudos: `debt/` y `security/`; no se aplicaron autofix, audit fix ni cambios al lock del producto.
