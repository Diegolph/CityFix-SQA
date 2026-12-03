-- Only the dedicated laboratory database is allowed. No deletes or truncation.
DO $$ BEGIN
  IF current_database() <> 'cityfix_sqa_perf' THEN RAISE EXCEPTION 'Wrong database'; END IF;
END $$;
BEGIN;
INSERT INTO "User" (id,name,email,"passwordHash",role)
SELECT '30000000-0000-4000-8000-'||lpad(i::text,12,'0'), 'Ciudadano sintético '||i,
       'perf-'||i||'@example.invalid', 'LOGIN_DISABLED_SYNTHETIC', 'CITIZEN'::"Role"
FROM generate_series(1,1000) i ON CONFLICT DO NOTHING;
WITH categories AS (SELECT id,row_number() OVER(ORDER BY name) n FROM "Category")
INSERT INTO "Report" (id,title,description,status,"authorId","assigneeId","categoryId",latitude,longitude,"createdAt","updatedAt")
SELECT '10000000-0000-4000-8000-'||lpad(i::text,12,'0'),
       CASE WHEN i%5=0 THEN 'Bache en calle ' ELSE 'Incidente urbano ' END||i,
       repeat('Descripción sintética para auditoría de rendimiento. ',8)||i,
       (ARRAY['OPEN','ASSIGNED','IN_PROGRESS','RESOLVED','REJECTED'])[1+(i%5)]::"ReportStatus",
       '30000000-0000-4000-8000-'||lpad((1+(i%1000))::text,12,'0'),
       CASE WHEN i%5 IN (1,2) THEN (SELECT id FROM "User" WHERE email='operador@cityfix.local') ELSE NULL END,
       c.id, 17.0+(i%1000)*0.0001, -96.75+(i%900)*0.0001,
       TIMESTAMP '2026-01-01'+i*interval '5 minutes', TIMESTAMP '2026-01-01'+i*interval '5 minutes'
FROM generate_series(1,50000) i JOIN categories c ON c.n=1+(i%(SELECT count(*) FROM categories))
ON CONFLICT DO NOTHING;
INSERT INTO "Comment" (id,content,"reportId","authorId")
SELECT '50000000-0000-4000-8000-'||lpad(i::text,12,'0'), 'Comentario sintético '||i,
       '10000000-0000-4000-8000-'||lpad((1+(i%50000))::text,12,'0'),
       '30000000-0000-4000-8000-'||lpad((1+(i%1000))::text,12,'0')
FROM generate_series(1,150000) i ON CONFLICT DO NOTHING;
INSERT INTO "StatusHistory" (id,"reportId","changedBy","to")
SELECT '60000000-0000-4000-8000-'||lpad(i::text,12,'0'),id,"authorId",status
FROM "Report" r CROSS JOIN LATERAL (SELECT right(r.id,12)::int i) s
ON CONFLICT DO NOTHING;
COMMIT;
ANALYZE;
SELECT 'Report' entity,count(*) FROM "Report" UNION ALL SELECT 'Comment',count(*) FROM "Comment"
UNION ALL SELECT 'User',count(*) FROM "User" UNION ALL SELECT 'StatusHistory',count(*) FROM "StatusHistory";
