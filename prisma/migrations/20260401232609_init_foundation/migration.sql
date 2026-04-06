-- CreateEnum
CREATE TYPE "InviteType" AS ENUM ('GROUP', 'PERSONAL');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "email_verified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" UUID NOT NULL,
    "account_id" TEXT NOT NULL,
    "provider_id" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "access_token" TEXT,
    "refresh_token" TEXT,
    "id_token" TEXT,
    "access_token_expires_at" TIMESTAMPTZ(6),
    "refresh_token_expires_at" TIMESTAMPTZ(6),
    "scope" TEXT,
    "password" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verifications" (
    "id" UUID NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "nombre" TEXT,
    "username" TEXT,
    "avatar_public_id" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asados" (
    "id" UUID NOT NULL,
    "numero" INTEGER NOT NULL,
    "fecha" DATE NOT NULL,
    "lugar" TEXT NOT NULL,
    "notas" TEXT,
    "monto_total" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "owner_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "asados_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asado_participants" (
    "id" UUID NOT NULL,
    "asado_id" UUID NOT NULL,
    "user_id" UUID,
    "nombre" TEXT NOT NULL,
    "normalized_name" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "asado_participants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asado_invites" (
    "id" UUID NOT NULL,
    "asado_id" UUID NOT NULL,
    "token" TEXT NOT NULL,
    "type" "InviteType" NOT NULL DEFAULT 'GROUP',
    "target_participant_id" UUID,
    "created_by_user_id" UUID,
    "max_uses" INTEGER,
    "used_count" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMPTZ(6),
    "last_used_at" TIMESTAMPTZ(6),
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "asado_invites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asado_photos" (
    "id" UUID NOT NULL,
    "asado_id" UUID NOT NULL,
    "uploaded_by_user_id" UUID,
    "uploaded_by_participant_id" UUID,
    "cloudinary_public_id" TEXT NOT NULL,
    "cloudinary_asset_id" TEXT,
    "secure_url" TEXT NOT NULL,
    "resource_type" TEXT NOT NULL DEFAULT 'image',
    "format" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "bytes" INTEGER,
    "original_filename" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "asado_photos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gastos" (
    "id" UUID NOT NULL,
    "asado_id" UUID NOT NULL,
    "owner_participant_id" UUID,
    "created_by_user_id" UUID,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "monto_total" DECIMAL(10,2) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "gastos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "divisiones" (
    "id" UUID NOT NULL,
    "asado_id" UUID,
    "created_by_user_id" UUID,
    "nombre" TEXT NOT NULL,
    "total" DECIMAL(10,2) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "divisiones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "division_participants" (
    "id" UUID NOT NULL,
    "division_id" UUID NOT NULL,
    "participant_id" UUID,
    "nombre" TEXT NOT NULL,
    "monto" DECIMAL(10,2) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "division_participants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contactos" (
    "id" UUID NOT NULL,
    "created_by_user_id" UUID,
    "nombre" TEXT NOT NULL,
    "alias" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "contactos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_key" ON "sessions"("token");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "accounts_user_id_idx" ON "accounts"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_provider_id_account_id_key" ON "accounts"("provider_id", "account_id");

-- CreateIndex
CREATE UNIQUE INDEX "verifications_value_key" ON "verifications"("value");

-- CreateIndex
CREATE INDEX "verifications_identifier_idx" ON "verifications"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "profiles_user_id_key" ON "profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "profiles_username_key" ON "profiles"("username");

-- CreateIndex
CREATE UNIQUE INDEX "asados_numero_key" ON "asados"("numero");

-- CreateIndex
CREATE INDEX "asados_fecha_idx" ON "asados"("fecha");

-- CreateIndex
CREATE INDEX "asados_owner_user_id_idx" ON "asados"("owner_user_id");

-- CreateIndex
CREATE INDEX "asado_participants_asado_id_idx" ON "asado_participants"("asado_id");

-- CreateIndex
CREATE INDEX "asado_participants_user_id_idx" ON "asado_participants"("user_id");

-- CreateIndex
CREATE INDEX "asado_participants_asado_id_normalized_name_idx" ON "asado_participants"("asado_id", "normalized_name");

-- CreateIndex
CREATE UNIQUE INDEX "asado_participants_asado_id_user_id_key" ON "asado_participants"("asado_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "asado_invites_token_key" ON "asado_invites"("token");

-- CreateIndex
CREATE INDEX "asado_invites_asado_id_idx" ON "asado_invites"("asado_id");

-- CreateIndex
CREATE INDEX "asado_invites_created_by_user_id_idx" ON "asado_invites"("created_by_user_id");

-- CreateIndex
CREATE INDEX "asado_invites_target_participant_id_idx" ON "asado_invites"("target_participant_id");

-- CreateIndex
CREATE UNIQUE INDEX "asado_photos_cloudinary_public_id_key" ON "asado_photos"("cloudinary_public_id");

-- CreateIndex
CREATE UNIQUE INDEX "asado_photos_cloudinary_asset_id_key" ON "asado_photos"("cloudinary_asset_id");

-- CreateIndex
CREATE INDEX "asado_photos_asado_id_sort_order_idx" ON "asado_photos"("asado_id", "sort_order");

-- CreateIndex
CREATE INDEX "asado_photos_uploaded_by_user_id_idx" ON "asado_photos"("uploaded_by_user_id");

-- CreateIndex
CREATE INDEX "asado_photos_uploaded_by_participant_id_idx" ON "asado_photos"("uploaded_by_participant_id");

-- CreateIndex
CREATE INDEX "gastos_asado_id_idx" ON "gastos"("asado_id");

-- CreateIndex
CREATE INDEX "gastos_owner_participant_id_idx" ON "gastos"("owner_participant_id");

-- CreateIndex
CREATE INDEX "gastos_created_by_user_id_idx" ON "gastos"("created_by_user_id");

-- CreateIndex
CREATE INDEX "divisiones_asado_id_idx" ON "divisiones"("asado_id");

-- CreateIndex
CREATE INDEX "divisiones_created_by_user_id_idx" ON "divisiones"("created_by_user_id");

-- CreateIndex
CREATE INDEX "division_participants_division_id_idx" ON "division_participants"("division_id");

-- CreateIndex
CREATE INDEX "division_participants_participant_id_idx" ON "division_participants"("participant_id");

-- CreateIndex
CREATE INDEX "contactos_nombre_idx" ON "contactos"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "contactos_created_by_user_id_nombre_key" ON "contactos"("created_by_user_id", "nombre");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asados" ADD CONSTRAINT "asados_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asado_participants" ADD CONSTRAINT "asado_participants_asado_id_fkey" FOREIGN KEY ("asado_id") REFERENCES "asados"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asado_participants" ADD CONSTRAINT "asado_participants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asado_invites" ADD CONSTRAINT "asado_invites_asado_id_fkey" FOREIGN KEY ("asado_id") REFERENCES "asados"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asado_invites" ADD CONSTRAINT "asado_invites_target_participant_id_fkey" FOREIGN KEY ("target_participant_id") REFERENCES "asado_participants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asado_invites" ADD CONSTRAINT "asado_invites_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asado_photos" ADD CONSTRAINT "asado_photos_asado_id_fkey" FOREIGN KEY ("asado_id") REFERENCES "asados"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asado_photos" ADD CONSTRAINT "asado_photos_uploaded_by_user_id_fkey" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asado_photos" ADD CONSTRAINT "asado_photos_uploaded_by_participant_id_fkey" FOREIGN KEY ("uploaded_by_participant_id") REFERENCES "asado_participants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gastos" ADD CONSTRAINT "gastos_asado_id_fkey" FOREIGN KEY ("asado_id") REFERENCES "asados"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gastos" ADD CONSTRAINT "gastos_owner_participant_id_fkey" FOREIGN KEY ("owner_participant_id") REFERENCES "asado_participants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gastos" ADD CONSTRAINT "gastos_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "divisiones" ADD CONSTRAINT "divisiones_asado_id_fkey" FOREIGN KEY ("asado_id") REFERENCES "asados"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "divisiones" ADD CONSTRAINT "divisiones_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "division_participants" ADD CONSTRAINT "division_participants_division_id_fkey" FOREIGN KEY ("division_id") REFERENCES "divisiones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "division_participants" ADD CONSTRAINT "division_participants_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "asado_participants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contactos" ADD CONSTRAINT "contactos_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
