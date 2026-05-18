# Stripe Webhook Reference

## Endpoint

```
POST /webhooks/stripe
```

Body: raw bytes (not parsed JSON). Fastify is configured to preserve the raw buffer for signature verification.

## Security

Every request is verified with:
```ts
stripe.webhooks.constructEvent(rawBody, sig, STRIPE_WEBHOOK_SECRET)
```

If signature verification fails, the handler returns `400`. It never processes unsigned events.

## Idempotency

Every event is stored in the `WebhookEvent` table keyed on `stripeEventId`. If the same `event.id` arrives twice, the second call returns `200 { received: true, duplicate: true }` without re-processing.

## Event handlers

| Event | What it does |
|---|---|
| `checkout.session.completed` | Reads `metadata.approvalId`, creates a `Donation` row, marks `Approval.status = "executed"`, stores `stripePaymentId`, sets `executedAt`. Also attaches `stripeCustomerId` to the `Donor` if `session.customer` is present. |
| `payment_intent.succeeded` | Secondary handler. Updates any non-executed Approval with the matching `approvalId` metadata. Handles direct PaymentIntent flows. |

## Local testing

```bash
# In a separate terminal:
stripe listen --forward-to localhost:4242/webhooks/stripe

# Trigger a test event manually:
stripe trigger checkout.session.completed
```

Without `stripe listen` running, tapping Approve on an ApprovalCard will create the Checkout Session but the approval will stay in `"approved"` status (not `"executed"`) until the webhook fires.

## Metadata attached to every Checkout Session

```json
{
  "donorId": "clxxx",
  "ruleId": "clyyy",
  "triggerEventId": "clzzz",
  "decisionId": "claaa",
  "approvalId": "clbbb",
  "nonprofitId": "clccc",
  "source": "donor-identity-via-link"
}
```
