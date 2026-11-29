-- Persist delivery selection and charge breakdown on listing checkout payments.
ALTER TABLE "payments"
  ADD COLUMN IF NOT EXISTS "item_amount" DECIMAL(12, 2),
  ADD COLUMN IF NOT EXISTS "delivery_amount" DECIMAL(12, 2),
  ADD COLUMN IF NOT EXISTS "delivery_option_id" TEXT,
  ADD COLUMN IF NOT EXISTS "delivery_label" VARCHAR(120);

-- Backfill: treat historical amounts as item-only (no delivery charged).
UPDATE "payments"
SET
  "item_amount" = "amount",
  "delivery_amount" = 0
WHERE "item_amount" IS NULL;
