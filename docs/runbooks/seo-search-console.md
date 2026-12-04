# Search Console & Bing setup (SellNearby.ie)

> Founder / ops checklist to close the SEO measurement gap.  
> Engineering hooks already exist in `apps/web`. Technical SEO (robots, sitemap, meta) is live — this runbook turns on **verification and reporting**.

**Related:** [seo-operations.md](../product/seo-operations.md) · [seo-audit.md](../product/seo-audit.md)

---

## Prerequisites

- Access to the Google account that will own Search Console for `sellnearby.ie`
- SSH / deploy access to set web env on the VPS (Compose)
- Live site: `https://sellnearby.ie` and `https://sellnearby.ie/sitemap.xml` both 200

---

## 1. Google Search Console (GSC)

1. Open [Google Search Console](https://search.google.com/search-console) → **Add property**.
2. Prefer **Domain** property `sellnearby.ie` (covers www and apex) *or* **URL prefix** `https://sellnearby.ie`.
3. Choose **HTML tag** verification.
4. Copy the content token only (the `content="…"` value from the meta tag Google shows).
5. On the VPS Compose env for **web**, set:

   ```bash
   NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=<token-from-gsc>
   ```

6. Rebuild / redeploy **web** so the root layout emits `metadata.verification.google`  
   (see `apps/web/src/app/layout.tsx`).
7. Confirm in page source on `https://sellnearby.ie` that  
   `<meta name="google-site-verification" content="…">` is present.
8. Click **Verify** in GSC.
9. **Sitemaps** → add `https://sellnearby.ie/sitemap.xml` → Submit.
10. **URL inspection** → Request indexing for at least:

    | URL |
    |-----|
    | `https://sellnearby.ie/` |
    | `https://sellnearby.ie/listings/dublin` |
    | `https://sellnearby.ie/categories/furniture` |
    | One live listing URL from the sitemap |
    | One guide, e.g. `/guides/best-places-to-sell-locally-ireland` |

11. Wait 24–72h, then check **Performance** (queries / impressions) and **Pages** (indexed count).

---

## 2. Bing Webmaster Tools

1. Open [Bing Webmaster Tools](https://www.bing.com/webmasters).
2. **Import from Google Search Console** (fastest) *or* add `https://sellnearby.ie` manually.
3. Submit the same sitemap: `https://sellnearby.ie/sitemap.xml`.

---

## 3. Optional — GA4 (when ready)

Hooks are already wired (`NEXT_PUBLIC_GA_MEASUREMENT_ID`). Do **not** invent an ID.

1. Create a GA4 property for SellNearby.
2. On the VPS, edit Compose env and set the measurement ID:

   ```bash
   cd /opt/sellnearby/infra/docker
   nano .env.prod
   # NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXX
   ```

3. Pull the compose/Dockerfile wiring (if not already on the host), then rebuild **web** so the ID is baked in:

   ```bash
   cd /opt/sellnearby
   git pull
   cd infra/docker
   docker compose -f docker-compose.prod.yml --env-file .env.prod build web
   docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --force-recreate web
   ```

4. Consent banner gates gtag until the visitor accepts analytics cookies. Check GA4 → Reports → Realtime.

---

## 4. After verification — mark docs

Update the open tracker in [seo-operations.md](../product/seo-operations.md):

| Item | New status when done |
|------|----------------------|
| Verify GSC property + submit sitemap | Done (date) |
| Bing Webmaster Tools + sitemap | Done (date) |
| Set GA4 … | Done only after env is live |

---

## 5. Structured data — Merchant listings (after deploy)

GSC may email **non-critical** Merchant listings issues (`shippingDetails`, `hasMerchantReturnPolicy`). Listing Offer JSON-LD now includes both. Product snippets “missing `aggregateRating` / `review`” are **deferred** (do not invent reviews) — see [seo-operations.md](../product/seo-operations.md) and [pilot-deferred.md](./pilot-deferred.md).

1. Deploy web with the updated Product JSON-LD.
2. [Rich Results Test](https://search.google.com/test/rich-results) → paste one live listing URL → confirm Product / Merchant listing has shipping + return policy (no critical errors).
3. GSC → **Merchant listings** (or email “Fix …” link) → **Validate fix** for shipping/return issues.
4. Leave Product snippets review warnings until real product reviews exist.

---

## Smoke checks

```bash
curl -sI https://sellnearby.ie/robots.txt | head -5
curl -s https://sellnearby.ie/sitemap.xml | head -40
curl -s https://sellnearby.ie | grep -i google-site-verification
```

Expect: robots + sitemap 200; verification meta present after env deploy.
