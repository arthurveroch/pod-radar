BEGIN;
-- DropForeignKey
ALTER TABLE "Order" DROP CONSTRAINT "Order_shopId_fkey";

-- DropForeignKey
ALTER TABLE "Incident" DROP CONSTRAINT "Incident_orderId_fkey";

-- DropForeignKey
ALTER TABLE "Claim" DROP CONSTRAINT "Claim_orderId_fkey";

-- DropForeignKey
ALTER TABLE "Claim" DROP CONSTRAINT "Claim_incidentId_fkey";

-- AlterTable
ALTER TABLE "Workspace" ADD COLUMN     "betaAcceptedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Integration" ADD COLUMN     "failureCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "leaseToken" TEXT,
ADD COLUMN     "nextSyncAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Shop" ADD COLUMN     "available" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "RateLimit" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "lastRequest" BIGINT NOT NULL,

    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RateBucket" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RateBucket_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "CheckoutAttempt" (
    "workspaceId" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "sessionId" TEXT,
    "url" TEXT,

    CONSTRAINT "CheckoutAttempt_pkey" PRIMARY KEY ("workspaceId")
);

-- CreateIndex
CREATE UNIQUE INDEX "RateLimit_key_key" ON "RateLimit"("key");

-- CreateIndex
CREATE INDEX "RateBucket_expiresAt_idx" ON "RateBucket"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "CheckoutAttempt_attemptId_key" ON "CheckoutAttempt"("attemptId");

-- CreateIndex
CREATE UNIQUE INDEX "Shop_id_workspaceId_key" ON "Shop"("id", "workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "Order_id_workspaceId_key" ON "Order"("id", "workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "Incident_id_workspaceId_orderId_key" ON "Incident"("id", "workspaceId", "orderId");

-- CreateIndex
CREATE UNIQUE INDEX "Claim_orderId_workspaceId_key" ON "Claim"("orderId", "workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "Claim_incidentId_workspaceId_orderId_key" ON "Claim"("incidentId", "workspaceId", "orderId");

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_shopId_workspaceId_fkey" FOREIGN KEY ("shopId", "workspaceId") REFERENCES "Shop"("id", "workspaceId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Incident" ADD CONSTRAINT "Incident_orderId_workspaceId_fkey" FOREIGN KEY ("orderId", "workspaceId") REFERENCES "Order"("id", "workspaceId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Claim" ADD CONSTRAINT "Claim_orderId_workspaceId_fkey" FOREIGN KEY ("orderId", "workspaceId") REFERENCES "Order"("id", "workspaceId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Claim" ADD CONSTRAINT "Claim_incidentId_workspaceId_orderId_fkey" FOREIGN KEY ("incidentId", "workspaceId", "orderId") REFERENCES "Incident"("id", "workspaceId", "orderId") ON DELETE CASCADE ON UPDATE CASCADE;


-- Restrict tenant-facing queries by transaction-local context. The separate
-- migration/control-plane owner bypasses these policies; tenant role must not.
ALTER TABLE "Workspace" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_workspace ON "Workspace" USING (id = nullif(current_setting('pod.workspace_id', true), '')) WITH CHECK (id = nullif(current_setting('pod.workspace_id', true), ''));
DO $$
DECLARE table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['Integration','Shop','Order','Incident','Claim','AuditLog','Notification'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('CREATE POLICY tenant_scope ON %I USING ("workspaceId" = nullif(current_setting(''pod.workspace_id'', true), '''')) WITH CHECK ("workspaceId" = nullif(current_setting(''pod.workspace_id'', true), ''''))', table_name);
  END LOOP;
END $$;
ALTER TABLE "Observation" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_observation ON "Observation"
  USING (EXISTS (SELECT 1 FROM "Order" o WHERE o.id = "orderId" AND o."workspaceId" = nullif(current_setting('pod.workspace_id', true), '')))
  WITH CHECK (EXISTS (SELECT 1 FROM "Order" o WHERE o.id = "orderId" AND o."workspaceId" = nullif(current_setting('pod.workspace_id', true), '')));

-- Financial invariant even if a future route forgets service validation.
ALTER TABLE "Claim" ADD CONSTRAINT claim_amounts_valid CHECK (
  ("requestedMinor" IS NULL OR "requestedMinor" >= 0)
  AND ("approvedMinor" IS NULL OR ("requestedMinor" IS NOT NULL AND "approvedMinor" >= 0 AND "approvedMinor" <= "requestedMinor"))
  AND ("confirmedMinor" IS NULL OR ("approvedMinor" IS NOT NULL AND "confirmedMinor" >= 0 AND "confirmedMinor" <= "approvedMinor"))
  AND (("requestedMinor" IS NULL AND "approvedMinor" IS NULL AND "confirmedMinor" IS NULL) OR "currency" IS NOT NULL)
);
ALTER TABLE "Order" ADD COLUMN "importedAt" TIMESTAMP(3);
UPDATE "Order" SET "importedAt" = "observedAt";
ALTER TABLE "Order" ALTER COLUMN "importedAt" SET NOT NULL, ALTER COLUMN "importedAt" SET DEFAULT CURRENT_TIMESTAMP;
CREATE INDEX "Order_workspaceId_importedAt_idx" ON "Order" ("workspaceId","importedAt");

COMMIT;
