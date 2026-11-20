-- AlterTable
ALTER TABLE "asado_participants" ADD COLUMN     "guest_claim_id" UUID,
ADD COLUMN     "guest_claimed_at" TIMESTAMPTZ(6);

-- CreateTable
CREATE TABLE "rate_limits" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "last_request" BIGINT NOT NULL,

    CONSTRAINT "rate_limits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "rate_limits_key_key" ON "rate_limits"("key");

