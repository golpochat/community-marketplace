-- CreateEnum
CREATE TYPE "SellerLeadStatus" AS ENUM ('new', 'contacted', 'replied', 'onboarding', 'listed', 'won', 'nurture', 'lost');

-- CreateEnum
CREATE TYPE "SellerLeadSource" AS ENUM ('maps', 'walk', 'facebook', 'donedeal', 'instagram', 'referral', 'other');

-- CreateTable
CREATE TABLE "seller_leads" (
    "id" TEXT NOT NULL,
    "email" VARCHAR(320) NOT NULL,
    "contact_name" VARCHAR(120),
    "business_name" VARCHAR(200) NOT NULL,
    "area" VARCHAR(120),
    "source" "SellerLeadSource" NOT NULL DEFAULT 'other',
    "notes" TEXT,
    "status" "SellerLeadStatus" NOT NULL DEFAULT 'new',
    "next_follow_up_at" TIMESTAMP(3),
    "last_contacted_at" TIMESTAMP(3),
    "created_by_user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "seller_leads_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "seller_leads_email_key" ON "seller_leads"("email");

-- CreateIndex
CREATE INDEX "seller_leads_status_updated_at_idx" ON "seller_leads"("status", "updated_at" DESC);

-- CreateIndex
CREATE INDEX "seller_leads_area_idx" ON "seller_leads"("area");

-- CreateIndex
CREATE INDEX "seller_leads_next_follow_up_at_idx" ON "seller_leads"("next_follow_up_at");

-- CreateIndex
CREATE INDEX "seller_leads_last_contacted_at_idx" ON "seller_leads"("last_contacted_at" DESC);

-- AddForeignKey
ALTER TABLE "seller_leads" ADD CONSTRAINT "seller_leads_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE "outreach_email_sends" ADD COLUMN "lead_id" TEXT;

-- CreateIndex
CREATE INDEX "outreach_email_sends_lead_id_idx" ON "outreach_email_sends"("lead_id");

-- AddForeignKey
ALTER TABLE "outreach_email_sends" ADD CONSTRAINT "outreach_email_sends_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "seller_leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;
