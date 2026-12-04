-- CreateEnum
CREATE TYPE "OutreachEmailSendStatus" AS ENUM ('queued', 'sent', 'failed');

-- CreateTable
CREATE TABLE "outreach_email_templates" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "subject" VARCHAR(200) NOT NULL,
    "body_html" TEXT NOT NULL,
    "body_text" TEXT NOT NULL,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "created_by_user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "outreach_email_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outreach_email_sends" (
    "id" TEXT NOT NULL,
    "template_id" TEXT,
    "to_email" VARCHAR(320) NOT NULL,
    "to_first_name" VARCHAR(120),
    "to_business_name" VARCHAR(200),
    "subject" VARCHAR(200) NOT NULL,
    "body_html" TEXT NOT NULL,
    "status" "OutreachEmailSendStatus" NOT NULL DEFAULT 'queued',
    "provider_message_id" VARCHAR(200),
    "error" TEXT,
    "sent_by_user_id" TEXT NOT NULL,
    "batch_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "outreach_email_sends_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "outreach_email_templates_is_system_name_idx" ON "outreach_email_templates"("is_system", "name");

-- CreateIndex
CREATE INDEX "outreach_email_templates_updated_at_idx" ON "outreach_email_templates"("updated_at" DESC);

-- CreateIndex
CREATE INDEX "outreach_email_sends_created_at_idx" ON "outreach_email_sends"("created_at" DESC);

-- CreateIndex
CREATE INDEX "outreach_email_sends_to_email_idx" ON "outreach_email_sends"("to_email");

-- CreateIndex
CREATE INDEX "outreach_email_sends_batch_id_idx" ON "outreach_email_sends"("batch_id");

-- CreateIndex
CREATE INDEX "outreach_email_sends_sent_by_user_id_created_at_idx" ON "outreach_email_sends"("sent_by_user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "outreach_email_sends_status_idx" ON "outreach_email_sends"("status");

-- AddForeignKey
ALTER TABLE "outreach_email_templates" ADD CONSTRAINT "outreach_email_templates_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outreach_email_sends" ADD CONSTRAINT "outreach_email_sends_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "outreach_email_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outreach_email_sends" ADD CONSTRAINT "outreach_email_sends_sent_by_user_id_fkey" FOREIGN KEY ("sent_by_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
