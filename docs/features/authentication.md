# Authentication System

> **Feature:** OTP + JWT + Email Activation · **API:** [auth.md](../api/auth.md)

## Functional requirements

- **Email-first registration (default):** name + email → activation link → password; phone not required at signup
- **Phone OTP registration (kept, secondary):** `/auth/register?method=phone` or “Register with phone verification” — verify phone before activation email (on-screen codes while SMS pilot mode is on; live Sendmode SMS when the pilot flags are off)
- Email activation JWT after `register/complete` (user created on activation with **password** + `confirmPassword`)
- Selling / listing: **phone OTP deferred in pilot** — seller verification hides the Phone step and submit skips `phoneVerified` while OTP pilot mode is on (see [pilot-deferred.md](../runbooks/pilot-deferred.md))
- Default role **`MEMBER`** → redirect `/account` (`appTarget: web`)
- Email/password and OTP login for existing users
- Password forgot / reset / change endpoints
- Access token (15 min) + refresh token (7 days) with rotation
- RBAC-aware redirect (`redirectPath`, `appTarget`) on login — all targets are **`web`**
- Brute-force protection on OTP send/verify and login
- HTTP-only refresh cookie (`cm_refresh_token`) optional
- Admin / super-admin login still uses `apps/web` (`/admin/dashboard`, `/super-admin/dashboard`)
- Admin invitation accept flow (`/api/auth/admin-invite/*`)
- OTP pilot mode: `OTP_PILOT_MODE` (API) + `NEXT_PUBLIC_OTP_PILOT_MODE` (web banner) — **SMS only**. Phone OTP is wired to Sendmode (`SellNearby`); live SMS stays off while the pilot flags are true. Email-channel OTPs (e.g. email change) are sent via Brevo to the recipient inbox.

## Non-functional requirements

| Requirement | Target |
|-------------|--------|
| OTP expiry | 10 minutes |
| OTP send rate limit | 5 per recipient / 10 min |
| OTP verify attempts | 5 per code |
| Session storage | Hashed refresh tokens in PostgreSQL |
| Audit | Auth events logged via `AuthAuditService` |

## User flows

```mermaid
flowchart TD
  start[Register] --> emailFirst[Email-first default]
  start --> phonePath[Phone path method=phone]
  emailFirst --> A1[Name + email]
  A1 --> F[Activation email]
  phonePath --> A[Enter phone]
  A --> B{Phone already registered?}
  B -->|Yes| C[Sign in instead]
  B -->|No| D[OTP send + verify]
  D --> E[Enter name + email]
  E --> F
  F --> G[Click link]
  G --> H[Set password]
  H --> I[Account created]
  I --> sell{Want to sell?}
  sell -->|Yes| phoneGate[Phone OTP when SMS live / deferred in pilot]
```

## Edge cases

| Case | Behavior |
|------|----------|
| Expired OTP | 400 with retry message |
| Already registered phone | Block OTP on register; prompt sign in |
| Activation link reused | `already activated` response; sign in with password |
| Invalid refresh token | 401, clear cookie |
| Suspended user login | 403 |

## Acceptance criteria

- [ ] New user can register email-first and activate (password at activate → `MEMBER`); phone path still works via `?method=phone`
- [ ] Login returns correct redirect: MEMBER/SELLER/BUYER → `/account`; ADMIN → `/admin/dashboard`; SUPER_ADMIN → `/super-admin/dashboard`
- [ ] Refresh rotates token and invalidates old refresh hash
- [ ] Rate limits enforced on OTP endpoints
- [ ] Logout revokes session server-side

## Related

- [Security — Authentication](../security/authentication.md)
- [RBAC](./rbac.md)
