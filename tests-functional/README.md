# Pruebas funcionales SQA

## Evidencia

- [Matriz ISO 25010](../docs/sqa/matriz-iso25010.md) y [dictamen final](../docs/sqa/dictamen-final.md).
- [Regresión posterior a la optimización](../tests-performance/reports/regression/api-summary.md); la evidencia bajo reports conserva la línea base.
- [Plan de caminos y fronteras](path-test-plan.md).
- [Resultados de caja blanca](reports/unit-summary.md).
- [Hallazgos confirmados y observaciones](findings.md).
- [Reporte JUnit](reports/junit-unit.xml) y [resultados JSON](reports/unit-results.json).
- [Sonda HTTP de firmas de imagen](reports/image-signature-http.json).
- [Resultados Postman y smoke](reports/api-summary.md), [reporte HTML](reports/newman-report.html) y [JUnit API](reports/junit-api.xml).

## Laboratorio de contratos y smoke

Requisitos: PostgreSQL de `docker-compose.dev.yml` operativo, Node y dependencias raíz ya instaladas. En `tests-functional/`, instalar las herramientas aisladas con `npm.cmd ci`. Newman queda fijado en el archivo de bloqueo propio; no cambia dependencias del producto.

Desde la raíz:

Para conservar la evidencia original al repetir los contratos sobre el código actual, indicar una carpeta de salida nueva (PowerShell):

```powershell
$env:SQA_REPORT_DIR = Join-Path (Get-Location) ('tests-functional/.runtime/reports-' + [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())
```

Los dos comandos siguientes respetan esa variable. Al terminar, `Remove-Item Env:SQA_REPORT_DIR` la quita de la terminal. Si no se define, el arnés sobrescribe reports. Las salidas nuevas dentro de .runtime son locales e ignoradas por Git; seleccionar los reportes sanitizados si se incorporan a otra entrega.

```powershell
node tests-functional/run-contract-lab.mjs
# Ejecutar también si el comando anterior devuelve 1 por un contrato incumplido:
node tests-functional/summarize-api.mjs
```

El laboratorio crea una BD nueva `cityfix_sqa_contracts_<timestamp>`, aplica migraciones y siembra ADMIN/OPERATOR. Inicia la API real en :3100; ejecuta smoke y Newman; comprueba 429 en otra instancia en :3101; y verifica el fallo de smoke sin servidor en :3102. Necesita esos puertos libres. Detiene los servidores temporales al finalizar y conserva la BD de pruebas y los resultados para inspección. No vacía ni modifica la demo en :3000. En Windows usa Docker Desktop con contexto `desktop-linux`; se puede indicar otra ruta al ejecutable con `DOCKER_BIN`.

**Resultado de línea base:** smoke 6/6; Postman 390/393 aserciones; 3 fallos por el único caso AUTH-01. La salida 1 de Newman/laboratorio es intencionalmente visible: no equivale a un problema de instalación. El smoke negativo devuelve 1 por diseño y el laboratorio comprueba esa expectativa.

`AUTH_RATE_LIMIT_MAX=1000` y `API_RATE_LIMIT_MAX=2000` se usan solo en la instancia de contratos; el límite de autenticación se verifica por separado con 3. `NODE_ENV=development` conserva la ejecución real del limitador y el costo bcrypt de desarrollo. No se presentan estos números como resultados de rendimiento.

### Importar en Postman

Importar `postman/cityfix-api.postman_collection.json` y `postman/cityfix-local.postman_environment.json`. Ejecutar la colección completa en orden contra una instancia local de pruebas preparada en :3100. Configurar como directorio de trabajo `tests-functional` para las imágenes de `postman/fixtures/`, o seleccionar manualmente los dos archivos. No usar cuentas/datos de producción.

Las credenciales exportadas son únicamente las fixtures conocidas del seed. Los tokens e IDs se encadenan en memoria mediante variables de colección. El laboratorio inyecta un JWT realmente expirado y firmado con su secreto temporal: el entorno exportado solo contiene un marcador para esa variable, así que en ejecución manual hay que proporcionar un token expirado válido para distinguir expiración de firma inválida.

Para ejecutar Newman o smoke por separado con un servidor ya activo:

```powershell
# Desde tests-functional/; SQA_BASE_URL puede cambiarse a otro puerto local.
npm.cmd run test:smoke
npm.cmd run test:api
```

La generación se reproduce con `node tests-functional/postman/build-collection.mjs` desde la raíz. Reportes JSON/JUnit/HTML publicados están redactados para excluir tokens de sesión; el runner no exporta el entorno con tokens ni el JSON crudo de Newman.

## Reproducir caja blanca

Desde la raíz, con las dependencias fijadas instaladas y Prisma Client generado:

```powershell
npx.cmd --no-install vitest run --config tests-functional/vitest.config.ts --coverage
node tests-functional/summarize-unit.mjs
npx.cmd --no-install tsc --project tests-functional/tsconfig.json
```

Estas pruebas ejecutan funciones reales con repositorios simulados. No requieren PostgreSQL ni modifican la BD. Las pruebas de imágenes crean archivos temporales propios y los eliminan al terminar. La configuración está separada de `backend/vitest.config.ts`; no reemplaza el arnés de integración existente.

El resumen conserva el alcance de cobertura: la suite dirigida no cubre otras funciones de los tres archivos ni el backend completo. V8 no sustituye la justificación de caminos factibles.

## Repetir la sonda de imágenes

Solo con la API local en :3000 y la demo ya cargada:

```powershell
node tests-functional/probes/image-signature.mjs
```

La sonda inicia sesión con una cuenta demo, crea hasta tres reportes de prueba, descarga sus archivos y elimina únicamente los reportes que ella creó. Cierra la sesión y guarda evidencia sin tokens. No ejecutarla contra producción. Los resultados son observaciones de contrato, no equivalen a una colección Postman ni a una prueba de carga.
