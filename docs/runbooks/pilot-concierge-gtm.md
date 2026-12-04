# Concierge GTM — Dublin wedge (internal)

How to get the **first card sales** without building more SKUs. Distilled and Facebook already own national inventory. SellNearby wins one job in one place: **verified seller, Connect payout, card receipt**.

**Related:** [path-a-bep-checklist.md](./path-a-bep-checklist.md) · [pilot-kickoff.md](./pilot-kickoff.md) · [pilot-feedback.md](./pilot-feedback.md) · [dispute-refund-playbook.md](./dispute-refund-playbook.md) · [launch-checklist.md](../product/launch-checklist.md)

**Do this after** [Path A](./path-a-bep-checklist.md) pipes work on prod (Stripe live, email, R2). Walking sellers through Connect against test keys trains the wrong habit.

---

## Ops cash BEP (weekly target)

| Metric | Target |
|--------|--------|
| Lean burn | ≤ ~€100/mo |
| Card GMV | ~€550–€1,100/mo (~€800–€1,500 comfortable) |
| Fee @ ~9% | ≥ burn |
| Stable BEP | Fee ≥ burn for **3 consecutive months** → pocket = €0 for ops |

**Math check:** 4 × €200 card sales ≈ €800 GMV ≈ ~€70 fee → covers ~€70 burn.

Do **not** redefine BEP as living wage or €95k/year.

---

## Wedge (pick one and do not widen)

Default for the Ireland pilot: **Dublin household goods** — furniture, baby/kids kit, or small electronics. Pick **one** of those three. Do not add motors, property, or “everything in Ireland.”

| In | Out until 5 card sales |
|----|------------------------|
| Sellers you can WhatsApp / meet | National Facebook ads |
| Listings you help photograph | Boost / featured / AI credit packs as a pitch |
| Card checkout as the safer path | Cutting 10% / 8% for everyone |
| Multi-home: DoneDeal/Facebook **plus** the SellNearby URL | Banning cash collection |

Year-1 target in the competitive report is still **€3k–€15k**, mostly from **card take-rate**. Chat/cash close is **€0 fee**.

---

## Weekly loop (3–5 sellers, not 50)

Every week, personally take **3–5 serious sellers** through this path. Target **10–30 active listings** in the wedge before you hunt buyers.

### 1. Verify

- Seller: `/account/verification`
- You: admin verification queue — approve when ID is real
- Tell them: verification unlocks the **verified seller service fee** (live % from settings, default 8% vs 10%). It is not “no fees.”

### 2. Connect

- Seller: **Earnings** (`/account/earnings#connect`) → Stripe Connect onboarding
- Required to **receive card**, not to list
- Product nags Connect on listings **€50+** and in chat when payouts are incomplete. Help those first; skip €20 clutter.
- Exit for each seller: Earnings shows **Card checkout is available on your listings**.

### 3. First listing

- Create on `/account/listings/create` (fee disclosure + Connect banner when €50+)
- You: approve if the queue requires it
- Copy the **canonical listing URL**. Ask them to add it on their DoneDeal / Facebook ad: “Pay by card on SellNearby for a receipt.”

### 4. First card sale

- Buyer pays listed price; seller fee comes out of payout
- Chat shows **Pay on SellNearby** for buyers when Connect is ready; sellers see a Connect prompt when it is not
- After price agreement, paste the buyer nudge below
- If they close in cash anyway: **Mark as sold** with cash or off-platform (dialog requires an explicit choice). That feeds the Friday KPI.

Do **not** pitch boosts, featured, display ads, or AI packs until search in that wedge has competing listings.

### 5. First card sale is free (product default)

Every seller’s **first successful card payment** charges **0%** seller service fee. After that, verified 8% / default 10% (or their admin override) applies. Pitch it as onboarding, not “SellNearby is free forever.”

- Eligible until they have a payment in `succeeded` / `refunded` / `disputed`
- Shown on Earnings and the listing fee notice
- Do **not** also stack a permanent 0% mental model in WhatsApp copy

### 5b. SKU coupons (optional, not commission)

Admin → Monetization → Coupons can issue codes for **paid products** (boost / featured / AI / etc.). Coupons **do not** change the seller service fee. Prefer concierge hand-holding over burning coupons until the wedge has density; do not pitch boosts early.

### 6. Concierge fee override (ops only)

If a serious pilot seller still stalls after the free first sale and will complete Connect at a lower ongoing rate:

1. Admin → Monetization → seller fee override (3–15%)
2. Cap at **5–10** sellers
3. Do **not** change the global 10%/8% defaults

---

## Weekly log (copy into notes)

| Week of | Sellers helped | Connect-ready | Active wedge listings | Card closes | Card GMV (€) | Est. fee (~9%) | Burn (€) | Fee ≥ burn? |
|---------|----------------|---------------|-----------------------|-------------|--------------|----------------|----------|-------------|
|         |                |               |                       |             |              |                |          |             |

---

## Friday numbers (15 minutes)

Admin dashboard → **Sale close mix (7 days)**:

| If you see | Do |
|------------|----|
| **≥1 card** close | Keep the same wedge. Help the next 3 sellers. |
| Solds exist but **leak rate ≥ 50%** | Nudge harder in chat; do not cut the fee. Check Connect drop-off. |
| **Unmeasured sold** &gt; 0 | Remind sellers to Mark as sold with a channel |
| **Zero solds** | Shrink the niche or the geography. Fix listing quality. Do not buy ads. |
| Fee this month ≥ burn | Count toward stable BEP (need 3 months) |

Month-3 gate: **fewer than 5 card sales** → shrink again. **Do not** launch a protection SKU or a 5% sitewide fee until you have checkout-objection *data*.

---

## Outreach (copy you can paste)

### Admin → Seller Outreach (email + leads)

Use **Admin → Seller Outreach** (or Super Admin → Seller Outreach) for cold/local business invites:

- **Leads** tab: capture Dublin businesses from Maps / walk / Facebook / DoneDeal (manual — no scraping). Fields: business, contact, email, area, source, notes, status, next follow-up
- Pipeline: `new` → `contacted` → `replied` → `onboarding` → `listed` → `won` (also `nurture` / `lost`). First successful send from Compose auto-sets at least `contacted` and links the send to the lead
- Email from a lead opens Compose prefilled; advance status yourself after reply / Connect / first listing
- Import CSV on Leads: `email,contactName,businessName,area,source` (upsert by email, max 100)
- Compose / Templates / History still work for one-off or bulk sends (bulk max **50** CSV rows: `email,firstName,businessName`)
- **From** = transactional `noreply@…` via Brevo; **Reply-To** = platform support email (`support@sellnearby.ie`) — replies land in Outlook, not the app
- Prefer **WhatsApp** for warm leads you can meet; use email for colder/local business contacts you obtained legitimately
- Do not blast nationally; keep the Dublin wedge and the weekly 3–5 seller loop

**Seller invite (WhatsApp):**

> I’m running a small Dublin pilot on SellNearby — free to list, optional card checkout so buyers get a receipt. I’ll help you verify, set up payouts, and get the first listing live. Cash collection still works in chat. Your first successful card sale has no seller service fee; after that the verified rate is lower than the standard rate. Interested in listing [item type] this week?

**Buyer nudge after they agree a price in chat:**

> If you want a receipt and a 48-hour review if something’s wrong, use Pay on SellNearby. Cash/collection is fine too — that’s at your own risk.

**Do not say:** no commission, buyer protection (as insurance), we hold the money.

---

## Your calendar (this week vs later)

| When | You | Not you / not code |
|------|-----|-------------------|
| **This week** | Finish [Path A BEP checklist](./path-a-bep-checklist.md): Stripe live, SendGrid, R2, €1–€5 smoke | New SKUs |
| **Then** | This concierge loop + [feedback form](./pilot-feedback.md) | National launch |
| **Before open Ireland** | Solicitor sign-off of `/terms` and `/privacy` | Pretending drafts are signed |
| **After ~20–30 card sales** | Consider a thin purchase promise / fee experiment | Building it now |

Infra and secrets stay on [pilot-vps-day-by-day.md](./pilot-vps-day-by-day.md) and [ovh-vps-deploy.md](./ovh-vps-deploy.md). This runbook does not replace them.
