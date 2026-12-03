DO $$ BEGIN IF current_database()<>'cityfix_sqa_perf' THEN RAISE EXCEPTION 'Wrong DB'; END IF; END $$;
SELECT 'Report' entity,count(*) FROM "Report" UNION ALL SELECT 'Comment',count(*) FROM "Comment"
UNION ALL SELECT 'User',count(*) FROM "User" UNION ALL SELECT 'StatusHistory',count(*) FROM "StatusHistory";
EXPLAIN (ANALYZE,BUFFERS,FORMAT TEXT)
SELECT count(*) FROM "Report" WHERE title ILIKE '%bache%' OR description ILIKE '%bache%';
EXPLAIN (ANALYZE,BUFFERS,FORMAT TEXT)
SELECT r.* FROM "Report" r WHERE title ILIKE '%bache%' OR description ILIKE '%bache%'
ORDER BY "createdAt" DESC LIMIT 20;
-- Parameter values of the comment query are the IDs of the previously fetched page.
-- The subquery below reproduces that ID set for standalone EXPLAIN; it is not a literal Prisma trace.
EXPLAIN (ANALYZE,BUFFERS,FORMAT TEXT)
SELECT "reportId",count(*) FROM "Comment" WHERE "reportId" IN
(SELECT id FROM "Report" WHERE title ILIKE '%bache%' OR description ILIKE '%bache%' ORDER BY "createdAt" DESC LIMIT 20)
GROUP BY "reportId";
EXPLAIN (ANALYZE,BUFFERS,FORMAT TEXT)
SELECT r.* FROM "Report" r WHERE latitude IS NOT NULL AND longitude IS NOT NULL
ORDER BY status,"createdAt" DESC LIMIT 1000;
EXPLAIN (ANALYZE,BUFFERS,FORMAT TEXT)
SELECT "reportId",count(*) FROM "Comment" WHERE "reportId" IN
(SELECT id FROM "Report" WHERE latitude IS NOT NULL AND longitude IS NOT NULL ORDER BY status,"createdAt" DESC LIMIT 1000)
GROUP BY "reportId";
SELECT indexrelname,pg_size_pretty(pg_relation_size(indexrelid)) AS size
FROM pg_stat_user_indexes WHERE indexrelname IN ('Report_title_trgm_idx','Report_description_trgm_idx','Report_status_createdAt_idx');
