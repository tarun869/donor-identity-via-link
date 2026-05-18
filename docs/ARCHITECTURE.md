# Architecture

## Overview

Donor Identity via Link is a monorepo with two apps:

| App | Tech | Port |
|-----|------|------|
| `apps/api` | Fastify · Prisma · SQLite · TypeScript | 4242 |
| `apps/web` | Next.js 14 App Router · Tailwind · TypeScript | 3000 |

## Three-Engine Architecture

```
User Chat → [Rule Creation Engine] → DonorRule (DB)
                                          ↓
FEMA API ─────→ [Trigger Engine] ────────┘
Scheduler ────→                 → TriggerEvent (DB)
                                          ↓
                    [Decision Engine] → Approval Card
                                          ↓
                              Stripe Checkout Session
                                          ↓
                              checkout.session.completed
                                          ↓
                              Donation row · mark executed
```

## Data Flow

1. **Onboarding** — Donor chats with the Rule Creation Engine. After 3–4 turns, `/onboarding/finalize` calls the LLM (or fallback) to produce a `DonorRule` JSON. The frontend renders it as a human-readable Rule Card.

2. **Triggers** — Two background pollers run continuously:
   - The scheduler checks once per minute if `today.getDate() === rule.trigger.dayOfMonth` for any active rule.
   - The FEMA poller hits the public API every 6 hours, maps `incidentType → severity`, and checks against donor rules.
   Both pollers write `TriggerEvent` rows and call the Decision Engine.

3. **Decisions** — The Decision Engine scores every eligible nonprofit on six dimensions, picks the top match, derives the donation amount from the rule's caps, and creates an `Approval` row with a human-readable headline.

4. **Approval** — The donor sees an `ApprovalCard` on their dashboard. Tapping Approve calls `/approvals/:id/approve`, which creates a Stripe Checkout Session and redirects the donor.

5. **Webhook** — Stripe sends `checkout.session.completed`. The handler verifies the signature, idempotently marks the Approval as `executed`, and writes a `Donation` row.

## See Also

- `ENGINES.md` — deep dive on the three engines
- `STRIPE_SETUP.md` — Stripe configuration guide
- `WEBHOOKS.md` — webhook event reference
