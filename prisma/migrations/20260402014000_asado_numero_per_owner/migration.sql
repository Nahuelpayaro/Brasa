-- DropIndex
DROP INDEX "asados_numero_key";

-- CreateIndex
CREATE UNIQUE INDEX "asados_owner_user_id_numero_key" ON "asados"("owner_user_id", "numero");

