-- Allow email-first registration without a verified phone at signup.
ALTER TABLE "pending_registrations" ALTER COLUMN "phone" DROP NOT NULL;
