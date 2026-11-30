-- AlterTable
ALTER TABLE "Report" ADD COLUMN     "clientId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Report_authorId_clientId_key" ON "Report"("authorId", "clientId");
