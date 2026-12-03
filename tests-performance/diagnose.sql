-- Representative read-only plans derived from pg_stat_activity; not complete HTTP timings.
DO $$ BEGIN IF current_database()<>'cityfix_sqa_perf' THEN RAISE EXCEPTION 'Wrong DB'; END IF; END $$;
\timing on
SELECT version();
SELECT pg_size_pretty(pg_database_size(current_database())) AS database_size;
EXPLAIN (ANALYZE,BUFFERS,FORMAT TEXT)
SELECT count(*) FROM "Report" WHERE title ILIKE '%bache%' OR description ILIKE '%bache%';
EXPLAIN (ANALYZE,BUFFERS,FORMAT TEXT)
SELECT r.*,COALESCE(c.n,0) FROM "Report" r
LEFT JOIN (SELECT "reportId",count(*) n FROM "Comment" GROUP BY "reportId") c ON r.id=c."reportId"
WHERE r.title ILIKE '%bache%' OR r.description ILIKE '%bache%'
ORDER BY r."createdAt" DESC LIMIT 20;
EXPLAIN (ANALYZE,BUFFERS,FORMAT TEXT)
SELECT r.*,COALESCE(c.n,0) FROM "Report" r
LEFT JOIN (SELECT "reportId",count(*) n FROM "Comment" GROUP BY "reportId") c ON r.id=c."reportId"
WHERE latitude IS NOT NULL AND longitude IS NOT NULL
ORDER BY status ASC,"createdAt" DESC LIMIT 1000;
SELECT indexname,indexdef FROM pg_indexes WHERE tablename IN ('Report','Comment') ORDER BY tablename,indexname;
