# Resultados Postman y smoke — CityFix

Fecha UTC: 2026-12-02T23:32:28.903Z; Node v24.22.3; Newman 6.2.3.

API: http://127.0.0.1:3100/api. BD aislada: `cityfix_sqa_contracts_1796254330913`. Commit: `504da54d14b8512309e222665f7189b7e6fba0c7`.

Estado de fuentes: Optimized working tree based on productCommit. [Hashes y ejecución](contract-lab.json).

## Resultados

| Comprobación | Resultado |
|---|---|
| Smoke positivo | 6/6; 369 ms |
| Requests de Postman | 91/92 sin aserciones fallidas (98.91%) |
| Aserciones Postman | 390/393 (99.24%); 3 fallidas |
| Errores de transporte | 0 |
| Operaciones HTTP declaradas visitadas | 28/28 |
| Rate limit aislado | 401 → 401 → 401 → 429; correcto |
| Smoke con servidor ausente | falla con salida 1, como se esperaba |

## Incumplimientos de contrato

### API-089 SEC-UNICODE: contraseña distinta después del byte 72

HTTP observado: 200.

- HTTP 401: expected response to have status code 401 but got 200
- Esquema de error: expected data to satisfy schema but found following errors:  data should NOT have additional properties, data should NOT have additional properties, data should NOT have additional properties, data should have required property 'error'
- Código UNAUTHORIZED: expected { user: { …(5) }, …(2) } to have nested property 'error.code'

Las tres aserciones fallidas del caso Unicode representan **un hallazgo**, no tres defectos distintos. Ver [registro de hallazgos](../../../tests-functional/findings.md).

## Trazabilidad por operación

| Método | Ruta | Casos |
|---|---|---|
| GET | /health | API-001 |
| POST | /auth/register | API-007, API-008, API-009, API-010, API-011, API-087 |
| POST | /auth/login | API-005, API-006, API-012, API-013, API-072, API-088, API-089 |
| POST | /auth/refresh | API-077, API-078, API-079, API-080, API-092 |
| POST | /auth/logout | API-090, API-091 |
| GET | /auth/me | API-004, API-014, API-015 |
| GET | /categories | API-020 |
| POST | /categories | API-016, API-017, API-018, API-019 |
| PUT | /categories/:id | API-021, API-022 |
| DELETE | /categories/:id | API-042, API-084, API-085 |
| GET | /users | API-068, API-069 |
| PATCH | /users/:id/role | API-070, API-071, API-074 |
| GET | /stats/reports-by-status | API-065, API-066 |
| GET | /stats/reports-by-category | API-067 |
| GET | /geo/municipalities | API-002 |
| GET | /reports | API-003, API-032, API-033, API-034 |
| GET | /reports/map | API-035 |
| POST | /reports | API-023, API-024, API-025, API-026, API-027, API-028, API-029, API-030, API-031 |
| GET | /reports/:id | API-036, API-037, API-038, API-061, API-075, API-083 |
| PUT | /reports/:id | API-039, API-040, API-041, API-051 |
| PATCH | /reports/:id/status | API-043, API-044, API-045, API-046, API-050, API-052, API-053 |
| PATCH | /reports/:id/assignee | API-047, API-048, API-049, API-073 |
| DELETE | /reports/:id | API-081, API-082 |
| GET | /reports/:id/history | API-054, API-055 |
| GET | /reports/:id/assignments | API-056, API-057, API-076 |
| GET | /reports/:id/comments | API-060 |
| POST | /reports/:id/comments | API-058, API-059 |
| DELETE | /comments/:id | API-062, API-063, API-064 |

## Límites

- Cobertura de rutas significa al menos un caso HTTP por operación declarada, no todas las combinaciones ni todos los contratos posibles.
- La prueba se ejecutó con límites elevados en el servidor principal; el 429 se comprobó aparte con AUTH_RATE_LIMIT_MAX=3.
- La colección contiene pruebas de autenticación, pero no sustituye una auditoría de seguridad exhaustiva.
- El código de salida 1 de Newman se conserva por los incumplimientos; el smoke negativo falla deliberadamente para comprobar detección de indisponibilidad.

La demo en :3000 no se modificó en esta ejecución. Los servidores temporales se detienen al finalizar y la BD aislada se conserva para revisión. Los reportes publicados omiten tokens y credenciales de sesión. Los valores de contraseñas de la colección son fixtures de prueba conocidos.
