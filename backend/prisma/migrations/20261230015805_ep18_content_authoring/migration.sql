-- CreateEnum
CREATE TYPE "content_item_type" AS ENUM ('STAGE', 'TOPIC', 'LESSON', 'TAJWEED_RULE', 'DICTIONARY_ENTRY', 'DISCLAIMER', 'RECITER');

-- CreateEnum
CREATE TYPE "content_version_state" AS ENUM ('DRAFT', 'UNDER_REVIEW', 'APPROVED', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "audio_provenance_type" AS ENUM ('HUMAN_RECORDING');

-- CreateTable
CREATE TABLE "content_items" (
    "id" UUID NOT NULL,
    "type" "content_item_type" NOT NULL,
    "parent_id" UUID,
    "position" INTEGER NOT NULL DEFAULT 0,
    "published_version_id" UUID,
    "hidden_at" TIMESTAMPTZ(3),
    "hidden_by_id" UUID,
    "visibility_revision" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "content_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content_versions" (
    "id" UUID NOT NULL,
    "item_id" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "state" "content_version_state" NOT NULL DEFAULT 'DRAFT',
    "payload" JSONB NOT NULL,
    "content_hash" CHAR(64) NOT NULL,
    "author_id" UUID NOT NULL,
    "lock_version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "content_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quran_sources" (
    "id" UUID NOT NULL,
    "source_key" VARCHAR(160) NOT NULL,
    "name" VARCHAR(240) NOT NULL,
    "edition" VARCHAR(240) NOT NULL,
    "riwayah" VARCHAR(120) NOT NULL,
    "checksum" CHAR(64) NOT NULL,
    "approval_ref" VARCHAR(500) NOT NULL,
    "imported_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quran_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quran_verses" (
    "id" UUID NOT NULL,
    "source_id" UUID NOT NULL,
    "surah_no" SMALLINT NOT NULL,
    "surah_name_ar" VARCHAR(100) NOT NULL,
    "ayah_no" SMALLINT NOT NULL,
    "text" TEXT NOT NULL,
    "text_sha256" CHAR(64) NOT NULL,

    CONSTRAINT "quran_verses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reciters" (
    "id" UUID NOT NULL,
    "content_item_id" UUID NOT NULL,
    "name_ar" VARCHAR(200) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reciters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audio_assets" (
    "id" UUID NOT NULL,
    "reciter_id" UUID NOT NULL,
    "object_key" VARCHAR(500) NOT NULL,
    "sha256" CHAR(64) NOT NULL,
    "bytes" INTEGER NOT NULL,
    "duration_ms" INTEGER NOT NULL,
    "mime" VARCHAR(100) NOT NULL,
    "provenance_type" "audio_provenance_type" NOT NULL DEFAULT 'HUMAN_RECORDING',
    "source" VARCHAR(500) NOT NULL,
    "rights_ref" VARCHAR(500) NOT NULL,
    "downloadable" BOOLEAN NOT NULL DEFAULT false,
    "withdrawn_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audio_assets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "content_items_published_version_id_key" ON "content_items"("published_version_id");

-- CreateIndex
CREATE INDEX "content_items_type_parent_id_position_idx" ON "content_items"("type", "parent_id", "position");

-- CreateIndex
CREATE INDEX "content_items_hidden_at_visibility_revision_idx" ON "content_items"("hidden_at", "visibility_revision");

-- CreateIndex
CREATE INDEX "content_versions_item_id_state_number_idx" ON "content_versions"("item_id", "state", "number");

-- CreateIndex
CREATE INDEX "content_versions_author_id_created_at_idx" ON "content_versions"("author_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "content_versions_item_id_number_key" ON "content_versions"("item_id", "number");

-- CreateIndex
CREATE UNIQUE INDEX "quran_sources_source_key_key" ON "quran_sources"("source_key");

-- CreateIndex
CREATE UNIQUE INDEX "quran_sources_checksum_key" ON "quran_sources"("checksum");

-- CreateIndex
CREATE INDEX "quran_verses_surah_no_ayah_no_idx" ON "quran_verses"("surah_no", "ayah_no");

-- CreateIndex
CREATE UNIQUE INDEX "quran_verses_source_id_surah_no_ayah_no_key" ON "quran_verses"("source_id", "surah_no", "ayah_no");

-- CreateIndex
CREATE UNIQUE INDEX "reciters_content_item_id_key" ON "reciters"("content_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "audio_assets_object_key_key" ON "audio_assets"("object_key");

-- CreateIndex
CREATE INDEX "audio_assets_reciter_id_created_at_idx" ON "audio_assets"("reciter_id", "created_at");

-- AddForeignKey
ALTER TABLE "content_items" ADD CONSTRAINT "content_items_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "content_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_items" ADD CONSTRAINT "content_items_published_version_id_fkey" FOREIGN KEY ("published_version_id") REFERENCES "content_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_items" ADD CONSTRAINT "content_items_hidden_by_id_fkey" FOREIGN KEY ("hidden_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_versions" ADD CONSTRAINT "content_versions_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_versions" ADD CONSTRAINT "content_versions_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quran_verses" ADD CONSTRAINT "quran_verses_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "quran_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reciters" ADD CONSTRAINT "reciters_content_item_id_fkey" FOREIGN KEY ("content_item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audio_assets" ADD CONSTRAINT "audio_assets_reciter_id_fkey" FOREIGN KEY ("reciter_id") REFERENCES "reciters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
