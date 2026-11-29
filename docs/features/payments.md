# Payments Module

> **Feature:** Stripe Connect marketplace payments · **API:** [payments.md](../api/payments.md)

## Functional requirements

- Stripe Connect onboarding for sellers
- Payment intents / Checkout with platform fee on item amount only
- Delivery option selection at checkout; charge item + delivery; persist breakdown on the payment
- Receipt email and PDF with Item / Delivery / Total
- Webhook handling (`payment_intent.succeeded`, disputes)
- Refunds with admin approval workflow (`refund_payment` or `manage_payments`)
- Disputes and evidence submission
- Ledger and earnings views for sellers
- Fraud checks (daily limits per user)

## Non-functional requirements

- Webhook signature verification
- Idempotent webhook processing
- PCI: card data never touches API (Stripe.js)

## User flows

See [Sequence Diagrams — Stripe](../architecture/sequence-diagrams.md#4-stripe-connect-payment).

## Edge cases

| Case | Behavior |
|------|----------|
| Webhook replay | Idempotent by event ID |
| Refund exceeds balance | Rejected with clear error |
| Unconnected seller | Payment blocked |
| Listing has multiple delivery options | Buyer must pick one before card pay |
| Listing has one delivery option | Auto-selected at checkout |
| Historical payments (pre-breakdown) | Treated as item-only; delivery amount 0 |

## Acceptance criteria

- [ ] Buyer completes payment via Stripe client secret
- [ ] Seller receives notification on success
- [ ] Admin can approve pending refunds

## Related

- [Admin — Payments](../admin/payments.md)
