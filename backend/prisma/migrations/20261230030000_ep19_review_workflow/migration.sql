-- CreateEnum
CREATE TYPE "review_decision" AS ENUM ('SUBMITTED', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "review_records" (
    "id" UUID NOT NULL,
    "version_id" UUID NOT NULL,
    "actor_id" UUID NOT NULL,
    "decision" "review_decision" NOT NULL,
    "comment" TEXT,
    "content_hash" CHAR(64) NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "review_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "review_records_version_id_at_idx" ON "review_records"("version_id", "at");

-- CreateIndex
CREATE INDEX "review_records_actor_id_at_idx" ON "review_records"("actor_id", "at");

-- Review records keep their version and actor identifiers without foreign keys,
-- so append-only history is preserved when other rows are removed.
-- Review records are append only.
CREATE FUNCTION "reject_review_record_mutation"() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'review_records is append only' USING ERRCODE = '55000';
END;
$$;

CREATE TRIGGER "review_records_append_only"
BEFORE UPDATE OR DELETE ON "review_records"
FOR EACH ROW EXECUTE FUNCTION "reject_review_record_mutation"();

CREATE TRIGGER "review_records_no_truncate"
BEFORE TRUNCATE ON "review_records"
FOR EACH STATEMENT EXECUTE FUNCTION "reject_review_record_mutation"();

REVOKE UPDATE, DELETE, TRUNCATE ON TABLE "review_records" FROM PUBLIC;

-- The payload and content hash of submitted, approved or published versions are immutable.
CREATE FUNCTION "reject_frozen_content_version_mutation"() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD."state" IN ('UNDER_REVIEW', 'APPROVED', 'PUBLISHED')
    AND (NEW."payload" IS DISTINCT FROM OLD."payload" OR NEW."content_hash" IS DISTINCT FROM OLD."content_hash") THEN
    RAISE EXCEPTION 'content version payload is immutable in state %', OLD."state" USING ERRCODE = '55000';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "content_versions_frozen_payload"
BEFORE UPDATE ON "content_versions"
FOR EACH ROW EXECUTE FUNCTION "reject_frozen_content_version_mutation"();
