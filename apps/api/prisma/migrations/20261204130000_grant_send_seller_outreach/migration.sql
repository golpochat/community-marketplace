-- Grant send_seller_outreach to ADMIN / SUPER_ADMIN (Seller Outreach page).
INSERT INTO "permissions" (
  "id",
  "code",
  "name",
  "description",
  "resource",
  "action",
  "is_system",
  "created_at",
  "updated_at"
)
VALUES (
  gen_random_uuid()::text,
  'send_seller_outreach',
  'Send Seller Outreach',
  'Allows send on seller outreach',
  'seller_outreach',
  'send',
  true,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
)
ON CONFLICT ("code") DO UPDATE SET
  "name" = EXCLUDED."name",
  "description" = EXCLUDED."description",
  "resource" = EXCLUDED."resource",
  "action" = EXCLUDED."action",
  "updated_at" = CURRENT_TIMESTAMP;

INSERT INTO "role_permissions" ("role_id", "permission_id", "created_at")
SELECT r."id", p."id", CURRENT_TIMESTAMP
FROM "roles" r
CROSS JOIN "permissions" p
WHERE r."code" IN ('ADMIN', 'SUPER_ADMIN')
  AND p."code" = 'send_seller_outreach'
ON CONFLICT ("role_id", "permission_id") DO NOTHING;
