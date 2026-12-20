# Pilot deferred work

> Living list of features and ops tasks **postponed for the closed pilot**.  
> Add a row when we deliberately defer something. Move it to **Done** (or delete) when shipped.  
> Keep rows short. Link to the unlock condition, not a full design doc.

**Last updated:** 2026-12-20 (Sendmode wired; SMS still in pilot until handset test)

## How to use

| Column | Meaning |
|--------|---------|
| Item | What is deferred |
| Why | Why we are not doing it now |
| Unlock when | Concrete condition to resume |
| Owner note | Where it lives / what to flip |

---

## Active deferrals

| Item | Why | Unlock when | Owner note |
|------|-----|-------------|------------|
| **Real SMS (Sendmode)** | Phone OTP is wired to Sendmode; live send is still off until a real handset test | Handset SMS OK, then flip pilot flags | Set `OTP_PILOT_MODE=false` + `NEXT_PUBLIC_OTP_PILOT_MODE=false`; rebuild web. Email OTPs already send via Brevo. |
| **ComReg SIDO + SellNearby Sender ID** | Registry approval is in place for `SellNearby`; live SMS still waits on the handset test | Handset test complete | Sender ID `SellNearby` is the Sendmode default |
| **Twilio SMS / UK From** | Abandoned for IE alpha KYC / ComReg path | Prefer Sendmode after SIDO | Do not re-enable Twilio UK From for IE |
| **Seller verification Phone OTP step** | No live SMS; fake “code sent” UX | Same as real SMS | Hidden while `OTP_PILOT_MODE` / `NEXT_PUBLIC_OTP_PILOT_MODE`; submit skips `phoneVerified` in pilot |
| **Phone-first registration (default)** | Email-first is the pilot default | Optional forever; SMS live for secondary path | Phone path kept at `/auth/register?method=phone` |
| **Listing OG image for non-`active` listings** | OG route 404s unless `active` | Decide if draft/share needs OG | `/api/og/listing/[id]` |
| **Vision image classification (haram Phase E)** | Cost / provider; filename heuristics live | Budget + provider chosen | [haram-enforcement-roadmap.md](../product/haram-enforcement-roadmap.md) |
| **AI Marketing Hub video templates + demand forecast** | Demand not proven | Usage data after pilot tools | [ai-marketing-hub.md](../product/ai-marketing-hub.md) |
| **Reviews / ratings per storefront** | `SellerReview` is still seller-scoped | Product decision + schema move to `storeId` | [storefront-model.md](../product/storefront-model.md) |
| **Product-level `review` / `aggregateRating` for GSC Product snippets** | Reviews today are seller-scoped; Google wants product reviews visible on the page. Inventing ratings violates guidelines. Missing-field warnings are non-critical while `offers` exist. | Real product (or listing) reviews exist, are shown on the listing page, and can be nested under Product JSON-LD | Keep seller `aggregateRating` only when review count is positive. Do not fake `review`. Tracked in [seo-operations.md](../product/seo-operations.md) |
| **Per-store analytics split** | Seller analytics remain account-level | Dedicated metrics work | Same as above |
| **Sidebar “Storefronts” plural always** | Prefer dynamic singular/plural by count | Polish pass | Nav copy only |
| **Storefront short links + share analytics** | Share uses canonical `/store/{slug}`; `ShortLink` / `ListingShare` are listing-only | Need store target on short-link schema + track | Share UI already ships |
| **Private vs dealer live listing shelves** | Pilot keeps verified = unlimited for everyone | Real dealer volume + Shop Shelf / Keep Live pricing | Private unlimited free; dealer 8–10 free live then paid. See [storefront-model.md](../product/storefront-model.md) §4 |
| **Irish reg → vehicle autofill (Cartell / MotorCheck)** | Manual vehicle form + private reg identity is enough for pilot; paid Irish lookup APIs add cost/ops before listing friction is proven | Dublin car sellers abandon or mistype make/model often enough to justify a quote; Cartell (first) or MotorCheck trial agreed | Prefill make/model/year/fuel/engine/colour/body (+ optional NCT due) as editable suggestions only. Reg stays private. Do not gate publish on history/finance/valuation. Contact Cartell first; MotorCheck parallel quote; One Auto only if direct Cartell REST is painful. Roadmap: [roadmap.md](../product/roadmap.md) Later |

---

## Env / flags that encode deferrals

| Flag | Pilot value | Meaning |
|------|-------------|---------|
| `OTP_PILOT_MODE` | `true` | API: **SMS only** — log phone OTP, no SMS; verification submit allows unverified phone. Email-channel OTPs always attempt Brevo delivery. |
| `NEXT_PUBLIC_OTP_PILOT_MODE` | `true` | Web: SMS pilot banner; hide verification Phone step (build-time). Email-change UI does not use this banner. |

When the handset test passes, flip both to `false` and rebuild **web** (and restart **api**). Production Compose must include `SENDMODE_API_KEY` and `SENDMODE_SENDER_ID`.

---

## Resume checklist (SMS)

1. ~~Confirm tax/CRO docs; complete ComReg SIDO as Partnership/Sole Trader if no CRO.~~ Done — Sender ID `SellNearby` approved.
2. ~~Register Sender ID **SellNearby** in the registry.~~ Done.
3. ~~Sendmode sender name + API key.~~ Done locally; production key still goes in VPS `.env.prod`.
4. ~~Implement Sendmode in `OtpService`.~~ Done. Keep pilot mode on until the handset test.
5. Smoke: register phone path + seller verification Phone step on a real handset.
6. After a successful test, set both OTP pilot flags to `false`, rebuild web, and mark SMS / verification Phone rows done.

---

## Related docs

- [authentication.md](../features/authentication.md) — email-first + pilot OTP
- [storefront-model.md](../product/storefront-model.md) — account vs storefront; multi-store UX
- [pilot-vps-day-by-day.md](./pilot-vps-day-by-day.md) — OTP pilot on VPS
- [pilot-testing.md](./pilot-testing.md) — OTP test expectations
- [abbreviations.md](../abbreviations.md) — ComReg, SIDO, SMS
