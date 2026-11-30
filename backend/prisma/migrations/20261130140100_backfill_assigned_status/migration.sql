-- Va aparte: un valor de enum recién agregado no se puede usar en la misma transacción.
-- Los reportes abiertos que ya tenían responsable pasan a ASSIGNED, con su entrada de historial
-- atribuida a quien hizo la última asignación (o al autor si no hay registro).
INSERT INTO "StatusHistory" ("id", "reportId", "changedBy", "from", "to")
SELECT gen_random_uuid()::text,
       r."id",
       COALESCE(
         (SELECT a."changedById" FROM "AssignmentHistory" a
           WHERE a."reportId" = r."id" ORDER BY a."createdAt" DESC LIMIT 1),
         r."authorId"),
       'OPEN',
       'ASSIGNED'
  FROM "Report" r
 WHERE r."status" = 'OPEN' AND r."assigneeId" IS NOT NULL;

UPDATE "Report" SET "status" = 'ASSIGNED' WHERE "status" = 'OPEN' AND "assigneeId" IS NOT NULL;
