-- Estados alineados con el plan: PENDING pasa a llamarse OPEN (conserva los datos) y se agrega ASSIGNED.
ALTER TYPE "ReportStatus" RENAME VALUE 'PENDING' TO 'OPEN';
ALTER TYPE "ReportStatus" ADD VALUE 'ASSIGNED' AFTER 'OPEN';

ALTER TABLE "Report" ALTER COLUMN "status" SET DEFAULT 'OPEN';
