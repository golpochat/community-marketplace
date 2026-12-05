# Dublin Furniture Onboarding Plan (Pilot Companion)

Companion to `docs/runbooks/dublin-seller-onboarding-plan.md`, focused on one wedge: Dublin furniture.

## Objective

- Convert local furniture sellers to first card-close behavior on SellNearby.
- Keep volume low and quality high: **3-5 serious sellers per week**.

## Why Furniture First

- Large-ticket items benefit from card + receipt trust.
- Sellers already use fragmented channels (DoneDeal/Facebook), so a safer checkout angle is practical.
- Concierge support (photos, listing polish, connect setup) creates immediate value.

## Ideal Seller Profile (Furniture)

Prioritize leads that match at least 4 of 6:

1. Sells furniture repeatedly (not one-off clearout)
2. Has direct contact channel (email + phone/WhatsApp or responsive DM)
3. Can list at least 1 item this week
4. Open to buyer trust pitch (card, receipt, safer process)
5. Based in reachable Dublin zones
6. Already posts on DoneDeal/Facebook Marketplace/Instagram

## Source Mix (Weekly)

Use manual sourcing only; record source in Leads.

- `maps`: local furniture shops, reuse/second-hand stores
- `walk`: high-footfall areas with independent furniture stock
- `donedeal`: frequent furniture posters
- `facebook`: local buy/sell groups where sellers list often
- `instagram`: shops/accounts actively posting inventory
- `referral`: introductions from existing sellers/buyers

Target split each week:

- 40% Maps + walk
- 35% DoneDeal/Facebook
- 25% Instagram/referrals

## Lead Capture Standard

For every lead in Admin -> Seller Outreach -> Leads, fill:

- business name
- contact name
- email
- area (for routing/follow-up)
- source
- notes: inventory type, price band, responsiveness, concern
- next follow-up date

## 5-Day Execution Rhythm

## Monday - Build the week list

- Capture 12-15 furniture leads
- Score each lead (A/B/C)
- Keep top 8 for outreach

### Tuesday - First outreach

- Send first message to top 8
- Update statuses:
  - `new` -> `contacted` after successful send
- Set follow-up dates on all non-replies

### Wednesday - Follow-up + screen

- Follow up non-responders once
- Move responders to `replied`
- Move weak/no-fit leads to `nurture` or `lost` with reason

### Thursday - Concierge onboarding

- For best responders:
  - complete verification
  - complete Connect
  - publish first furniture listing
- Update status: `onboarding` -> `listed`

### Friday - Conversion push + review

- Push card-close nudge to listed sellers with active buyer chats
- Mark `won` only when first card close is achieved
- Review dashboard sale-close mix and log blockers

## Practical Outreach Scripts (Furniture)

## Script A - Cold email (local furniture seller)

Subject:

`Quick Dublin furniture pilot - card checkout + receipt`

Body:

`Hi {{firstName}},`

`I run local onboarding for SellNearby in Dublin. We help furniture sellers list quickly and offer optional card checkout so buyers can pay safely and get a receipt.`

`I can help you set up verification, payouts, and your first listing this week.`

`Would you be open to trying one listing first?`

`Thanks,`

`SellNearby Team`

## Script B - Follow-up (48h)

`Hi {{firstName}} - quick follow-up in case this got buried.`

`If useful, we can do a lightweight setup this week: one furniture listing, card checkout enabled, and direct support from us.`

`Happy to start with a single item so it stays simple.`

## Script C - Buyer-close nudge for seller to paste

`If you want a receipt and a 48-hour review window if something is wrong, use Pay on SellNearby. Cash collection is still fine if you prefer.`

## Objection Handling (Short)

- "I already use DoneDeal/Facebook."
  - Response: Keep using them. Add your SellNearby URL as the card-pay option.

- "Fees are too high."
  - Response: First successful card sale is free; after that standard/verified fee applies.

- "I only do cash."
  - Response: Cash is still supported; card helps close cautious buyers who want receipt protection.

## Lead Scoring (A/B/C)

- **A**: active inventory + responsive + can list this week + open to card
- **B**: good fit but slower timing or unclear commitment
- **C**: low fit, low responsiveness, one-off seller

Rule:

- Spend most time on A
- Follow up B once per week
- Defer/drop C quickly

## Weekly Tracker (Furniture)

## Week of: __________

- [ ] 12-15 leads captured
- [ ] Top 8 contacted
- [ ] Follow-ups completed
- [ ] 3-5 sellers moved to onboarding
- [ ] 2-3 listings published
- [ ] 1+ card close

### Metrics

| Metric | Target | Actual | Notes |
|---|---:|---:|---|
| Leads captured | 12-15 |  |  |
| A-leads | 5-7 |  |  |
| First contacts sent | 8 |  |  |
| Reply rate | 30%+ |  |  |
| Onboarding started | 3-5 |  |  |
| Listings live | 2-3 |  |  |
| Card closes | 1+ |  |  |

### Learnings

- Best source this week:
- Top objection:
- What to change next week:

## Leads Status Playbook (Exact Rules)

Use these rules so all admins/staff classify leads the same way.

### `new`

Set when:

- Lead is captured but no outreach sent yet.

Exit rule:

- Move to `contacted` after first successful outreach send.

### `contacted`

Set when:

- First outreach email/message has been sent.
- This is auto-applied on successful send when status was `new`.

Exit rules:

- Move to `replied` when lead responds.
- Move to `lost` after 2 attempts with no response over 7 days.
- Move to `nurture` if they are interested but timing is later.

### `replied`

Set when:

- Lead responds with meaningful intent (questions, availability, next step).

Exit rules:

- Move to `onboarding` when verification/connect/listing steps begin.
- Move to `nurture` if intent exists but no near-term action window.
- Move to `lost` if they decline explicitly.

### `onboarding`

Set when:

- You are actively helping with verification, Connect, or listing setup.

Exit rules:

- Move to `listed` when first listing is live.
- Move to `nurture` if paused but not closed.
- Move to `lost` if they abandon and stop engaging.

### `listed`

Set when:

- First listing is published and visible.

Exit rules:

- Move to `won` when first card close happens.
- Keep at `listed` while waiting for conversion.
- Move to `nurture` if listing stays inactive and seller is not pushing.

### `won`

Set when:

- First successful card close is confirmed.

Exit rule:

- Usually terminal for onboarding KPI; keep as `won`.

### `nurture`

Set when:

- Good fit, but timing/focus is not this week.
- Use notes to record the re-engagement trigger (date/event).

Exit rules:

- Move back to `contacted` or `replied` once active conversation resumes.
- Move to `lost` if permanently not a fit.

### `lost`

Set when:

- Not a fit, explicit decline, no response after repeated attempts, or invalid lead.

Exit rule:

- Do not reopen unless clear new signal appears.

## Follow-Up SLA (Keep It Realistic)

- First follow-up: within 48 hours of first outreach
- Second follow-up: 3-5 days later
- Then decide: `nurture` or `lost` (avoid infinite chasing)

## Notes Hygiene (Required)

Whenever status changes, add one short note:

- what happened,
- what blocker/interest signal you saw,
- exact next action + date.

## Stop Doing List

- Do not blast broad/national outreach.
- Do not onboard sellers outside wedge just to inflate lead count.
- Do not over-support C-tier leads while A-tier waits.
- Do not skip follow-up dates in Leads.

## Change Log

- 2026-12-04: Initial furniture-focused companion plan created.

