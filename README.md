<div align="center">

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 200" width="800" height="200">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#635BFF"/>
      <stop offset="50%" style="stop-color:#11EFE3"/>
      <stop offset="100%" style="stop-color:#00D924"/>
    </linearGradient>
  </defs>
  <rect width="800" height="200" fill="url(#g)" rx="16"/>
  <text x="400" y="90" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="36" font-weight="700" fill="white">Donor Identity via Link</text>
  <text x="400" y="130" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="16" fill="rgba(255,255,255,0.8)">Programmable donor identity for Stripe Link</text>
  <text x="400" y="163" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="13" fill="rgba(255,255,255,0.6)">Stripe Item #10 · Three-Engine Architecture</text>
</svg>

---

![License](https://img.shields.io/badge/license-MIT-635BFF?style=flat-square)
![Node](https://img.shields.io/badge/node-20%2B-00D924?style=flat-square&logo=node.js)
![Stripe](https://img.shields.io/badge/built%20with-Stripe-635BFF?style=flat-square&logo=stripe)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-0A2540?style=flat-square&logo=typescript)
![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)
![Stripe Item](https://img.shields.io/badge/Stripe%20Item-%2310-FF5996?style=flat-square)

***Link remembers your card. Programmable donor identity remembers your purpose.***

</div>

---

## What this is

The status quo of donor identity in Stripe Link is **stored data**: saved cards, billing addresses, past transactions. Link knows *who you are*. It doesn't know *why you give*.

This prototype demonstrates the upgrade described in Stripe Item #10: shifting donor identity from **stored data** (memory) to **programmable behavior** (intent). A donor onboards once with a plain-English conversation — *"I want to give $50/month to disaster relief, only legit US nonprofits"* — and the system converts that into a structured `DonorRule` that persists their purpose, not just their payment method.

When a FEMA disaster declaration matches the donor's rule, or when their monthly giving date arrives, the system automatically identifies the best-matched nonprofit, proposes a donation amount, and presents a one-tap approval card. The donor taps Approve — Stripe Link executes the payment.

This is what programmable identity looks like in practice: **the rule fires, the recommendation surfaces, the payment clears, all without the donor having to think about it** — unless they want to.

---

## The shift, in one diagram

| Status quo: stored information | This prototype: stored intent |
|---|---|
| **What Link holds today** | **What DonorRule holds** |
| Saved card number | Budget: `$50/month` |
| Billing address | Causes: `["disaster_relief", "food_insecurity"]` |
| Past donation amounts | Constraints: `["verified_501c3", "us_based"]` |
| Merchant history | Triggers: `[{ type: "natural_disaster", minSeverity: 6 }]` |
| — | Style: `"support_local"` |
| — | Caps: `{ perEvent: 50, perMonth: 75 }` |
| — | ApprovalRequired: `true` |

<details>
<summary>Full JSON comparison</summary>

**Status quo — what Link stores:**
```json
{
  "donorId": "d_001",
  "name": "Sam Rivera",
  "savedCard": "pm_xxx",
  "billingAddress": { "city": "Miami", "state": "FL" },
  "pastDonations": [
    { "merchant": "Red Cross", "amount": 50, "date": "2025-01-01" }
  ]
}
```

**This prototype — what DonorRule stores:**
```json
{
  "donorId": "d_001",
  "version": 1,
  "budget": { "amount": 50, "currency": "USD", "frequency": "monthly" },
  "causes": ["disaster_relief", "food_insecurity"],
  "geoPreference": ["local", "regional", "national"],
  "constraints": ["verified_501c3", "us_based"],
  "triggers": [
    { "type": "scheduled", "dayOfMonth": 1 },
    { "type": "natural_disaster", "minSeverity": 6 }
  ],
  "style": "support_local",
  "approvalRequired": true,
  "caps": { "perEvent": 50, "perMonth": 75 },
  "notes": "I give about $50 per month, only to legit US nonprofits."
}
```
</details>

---

## Architecture

![Architecture](docs/images/architecture.svg)

```mermaid
sequenceDiagram
    participant D as Donor
    participant RC as Rule Creation Engine
    participant DB as SQLite (Prisma)
    participant TR as Trigger Engine
    participant FEMA as FEMA API
    participant DE as Decision Engine
    participant NP as Nonprofit Allow-list
    participant AC as Approval Card
    participant SL as Stripe Link

    D->>RC: "I want to give $50/month to disaster relief"
    RC->>RC: Anthropic Messages API (or keyword fallback)
    RC->>DB: WRITE DonorRule v1
    Note over DB: budget, causes, constraints, triggers

    FEMA->>TR: Hurricane declaration (real API, cached 12h)
    TR->>DB: READ active DonorRules
    TR->>TR: severity match + geo match
    TR->>DB: WRITE TriggerEvent
    TR->>DE: runDecisionEngine(triggerEventId)

    DE->>NP: Score 18 nonprofits (6-factor algorithm)
    DE->>DB: WRITE Decision + Approval
    DB->>AC: Approval card appears on dashboard
    D->>AC: Taps "Approve"
    AC->>SL: POST /approvals/:id/approve → Checkout Session
    D->>SL: Completes payment (test card)
    SL->>DB: checkout.session.completed webhook
    DB->>DB: WRITE Donation, mark Approval "executed"
```

---

## The three engines

### 1. Rule Creation Engine
**Source:** [`apps/api/src/engines/ruleCreation.ts`](apps/api/src/engines/ruleCreation.ts)

**Input:** A multi-turn conversation  
**Output:** A `DonorRule` object, validated by Zod

The engine runs a guided onboarding chat via `POST /onboarding/chat`. After 3–4 turns, `POST /onboarding/finalize` calls Claude to extract a structured `DonorRule` in one JSON-output call. If validation fails (Zod), it retries once. If the retry fails, or if no `ANTHROPIC_API_KEY` is configured, it falls back to the deterministic keyword parser.

The **deterministic fallback** uses regex and keyword tables to map phrases like *"disaster"* → `disaster_relief`, *"legit"* → `verified_501c3`, `"$50/month"` → `budget: { amount: 50, frequency: "monthly" }`. The demo runs fully without an API key.

The donor never sees JSON — only the [Rule Card](apps/web/components/RuleCard.tsx) render.

### 2. Trigger Engine
**Source:** [`apps/api/src/engines/trigger.ts`](apps/api/src/engines/trigger.ts)

**Two pollers, both running:**

**Scheduled poller** — Runs every minute via `node-cron`. When `today.getDate() === rule.trigger.dayOfMonth` for any active rule, and no event was fired this month, it emits a `TriggerEvent`. Idempotent.

**FEMA poller** — Polls `https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries` every 6 hours. Responses are cached to SQLite (12-hour TTL). Maps `incidentType → severity` (Hurricane=8, Earthquake=9, etc.) and `state → region` tags. Emits a `TriggerEvent` for any donor whose rule has a `natural_disaster` trigger with `minSeverity ≤ mapped severity`. Idempotent on FEMA disaster number.

For the demo: `POST /triggers/run` fires a synthetic disaster against all active rules instantly.

### 3. Decision Engine
**Source:** [`apps/api/src/engines/decision.ts`](apps/api/src/engines/decision.ts)

**Input:** A `TriggerEvent` + the matched `DonorRule`  
**Output:** Top nonprofit + amount + human-readable reason

Scores all 18 seeded nonprofits on six weighted dimensions:

| Dimension | Weight | Logic |
|---|---|---|
| `relevance` | 0.30 | Cause tag overlap between event and org |
| `geo_match` | 0.20 | Event location vs donor `geoPreference` |
| `verification` | 0.20 | 501c3 status + charity rating (hard-blocked if donor requires) |
| `urgency` | 0.15 | `activeCampaign` flag on the org |
| `donor_history` | 0.10 | Has this donor given here before? |
| `payment_compat` | 0.05 | Hard-blocked if `acceptsStripe: false` |

Returns reason like: *"Matches disaster relief preference, verified 501(c)3 nonprofit, active Hurricane Season Emergency Fund, accepts instant payment via Link."*

---

## Quick start

```bash
# 1. Clone
git clone https://github.com/tarun869/donor-identity-via-link.git
cd donor-identity-via-link

# 2. Install
npm install --legacy-peer-deps

# 3. Configure
cp .env.example .env
# Edit .env: paste your STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET
# ANTHROPIC_API_KEY is optional — the deterministic fallback works without it

# 4. Database
DATABASE_URL="file:./apps/api/dev.db" npx prisma db push --schema=apps/api/prisma/schema.prisma
DATABASE_URL="file:./apps/api/dev.db" npx tsx apps/api/prisma/seed.ts

# 5. Run
npm run dev        # Starts API (4242) + web (3000) concurrently

# 6. In another terminal — required for webhook payment completion:
stripe listen --forward-to localhost:4242/webhooks/stripe

# 7. Open
open http://localhost:3000
```

---

## Environment variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `DATABASE_URL` | ✓ | `file:./apps/api/dev.db` | SQLite path (or Postgres URL) |
| `STRIPE_SECRET_KEY` | ✓ | — | Test key from Stripe dashboard (`sk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | ✓ for payments | — | From `stripe listen` output (`whsec_...`) |
| `ANTHROPIC_API_KEY` | optional | — | If omitted, uses deterministic fallback |
| `PORT` | — | `4242` | API server port |
| `WEB_URL` | — | `http://localhost:3000` | Frontend URL (for Stripe redirects) |
| `FEMA_POLL_INTERVAL_MINUTES` | — | `360` | How often to poll FEMA API |
| `NEXT_PUBLIC_API_URL` | — | `http://localhost:4242` | API base URL for the frontend |

> **Note** — Without `STRIPE_WEBHOOK_SECRET` + `stripe listen`, tapping Approve creates a Checkout Session URL but the Approval won't be marked `executed` after payment. The payment still goes through in Stripe's test dashboard.

---

## Demo script

1. **Open** `http://localhost:3000` — see the gradient hero + three-engine overview.

2. **Onboarding** — Click "Start onboarding". Say:
   > *"I want to give about $50 per month to disaster relief and food insecurity, only legit US nonprofits"*
   
   Follow the 3–4 turns. Click "Confirm my giving rule". The Rule Card appears — no JSON visible.

3. **Admin** — Go to `http://localhost:3000/admin`. Click **⚡ Hurricane (FL)**.

4. **Dashboard** — Go to `http://localhost:3000/dashboard`. The new Approval card appears within seconds:
   > *"HURRICANE RELIEF — SOUTH FLORIDA matches your rules. Donate $40 to World Central Kitchen?"*

5. **Approve** — Click "Approve & Pay with Link". Stripe Checkout opens.

6. **Pay** — Use test card `4242 4242 4242 4242`, any exp/CVC.

7. **Confirm** — Return to dashboard. Approval shows "✓ Donation completed".

> The pre-seeded Robin Chen already has a pending approval for a California wildfire — so the dashboard isn't empty on first load.

---

## API reference

### Donors

```bash
# List all donors
curl http://localhost:4242/donors

# Get a donor
curl http://localhost:4242/donors/:id

# Create a donor
curl -X POST http://localhost:4242/donors \
  -H "Content-Type: application/json" \
  -d '{"name": "Jane Doe", "email": "jane@example.com"}'
```

### Onboarding

```bash
# One chat turn
curl -X POST http://localhost:4242/onboarding/chat \
  -H "Content-Type: application/json" \
  -d '{"donorId": "...", "history": [], "message": "I want to give $50/month to disaster relief"}'

# Finalize rule
curl -X POST http://localhost:4242/onboarding/finalize \
  -H "Content-Type: application/json" \
  -d '{"donorId": "...", "history": [...]}'
```

### Rules

```bash
# Get donor rules
curl http://localhost:4242/donors/:id/rules

# Update a rule
curl -X PUT http://localhost:4242/donors/:id/rules/:ruleId \
  -H "Content-Type: application/json" \
  -d '{"budget": {"amount": 100, "currency": "USD", "frequency": "monthly"}}'
```

### Triggers

```bash
# List trigger events
curl http://localhost:4242/triggers

# Fire a synthetic disaster (demo)
curl -X POST http://localhost:4242/triggers/run \
  -H "Content-Type: application/json" \
  -d '{"incidentType": "Hurricane", "state": "FL", "location": "Miami-Dade County, FL", "declarationTitle": "HURRICANE RELIEF"}'
```

### Approvals

```bash
# List pending approvals
curl "http://localhost:4242/approvals?status=pending"

# Approve (returns Stripe Checkout Session URL)
curl -X POST http://localhost:4242/approvals/:id/approve \
  -H "Content-Type: application/json" -d '{}'

# Reject
curl -X POST http://localhost:4242/approvals/:id/reject \
  -H "Content-Type: application/json" -d '{}'
```

### Webhooks

```
POST /webhooks/stripe     (raw body, Stripe-Signature header required)
```

---

## Webhook events

| Event | Handler action |
|---|---|
| `checkout.session.completed` | Write Donation row, mark Approval `executed`, attach Stripe customer ID |
| `payment_intent.succeeded` | Secondary: update Approval for direct PaymentIntent flows |

See [`docs/WEBHOOKS.md`](docs/WEBHOOKS.md) for full reference.

---

## Database schema

```mermaid
erDiagram
    Donor ||--o{ DonorRule : has
    Donor ||--o{ Donation : makes
    Donor ||--o{ Approval : receives
    DonorRule ||--o{ TriggerEvent : fires
    DonorRule ||--o{ Decision : produces
    TriggerEvent ||--o| Approval : becomes
    TriggerEvent ||--o{ Decision : informs
    Decision ||--o| Approval : backs
    Decision }o--|| Nonprofit : recommends
    Approval ||--o| Donation : executes
    Donation }o--|| Nonprofit : goes_to
```

**Tables:** `Donor`, `DonorRule`, `Nonprofit`, `TriggerEvent`, `Decision`, `Approval`, `Donation`, `FemaCache`, `WebhookEvent`

---

## Donor rule schema v0

> **SEED-ONLY, NOT VERIFIED** — Nonprofit data in `prisma/seed.ts` is illustrative only.

| Field | Type | Notes |
|---|---|---|
| `budget.amount` | `number` | Positive, in USD |
| `budget.frequency` | `"monthly" \| "weekly" \| "one_time"` | |
| `causes` | `Cause[]` | Closed enum — see below |
| `geoPreference` | `GeoPreference[]` | `local \| regional \| national \| international` |
| `constraints` | `Constraint[]` | Hard requirements on eligible nonprofits |
| `triggers` | `TriggerDef[]` | When giving fires |
| `style` | `Style` | Optimization preference |
| `approvalRequired` | `boolean` | Always `true` in MVP |
| `caps.perEvent` | `number` | Hard ceiling per triggered donation |
| `caps.perMonth` | `number` | Hard ceiling per calendar month |
| `notes` | `string?` | Free-text; gives the agent latitude |

**Cause enum:** `disaster_relief`, `food_insecurity`, `climate`, `global_health`, `education`, `animal_welfare`, `housing`, `civil_rights`, `arts_culture`, `youth_development`

See [`docs/RULE_SCHEMA.md`](docs/RULE_SCHEMA.md) for full schema documentation.

---

## What's intentionally NOT in the MVP

Per report §4.1 and §8:

- **Fully autonomous mode** — `approvalRequired: false`. The report recommends opt-in only; every MVP donation requires a tap.
- **Policy-change triggers** — The `policy_change` trigger type is defined in the schema but not polled.
- **Campaign-milestone triggers** — Same — schema-defined, not implemented.
- **Candid / GuideStar integration** — The allow-list uses seeded data. Real v2 would pull from Candid's API.
- **Multi-org splitting** — The `spread_widely` style is stored but the Decision Engine always returns one org.
- **Autonomous re-routing** — If a donor rejects a recommendation, the system doesn't currently learn from that for the next decision.

---

## Risks called out in the source report

> These are from report §7. Each is addressed in the MVP.

| Risk | How MVP addresses it |
|---|---|
| **No rules in the UI** — Donors can't see or edit their rule | Rule Card component (`RuleCard.tsx`) renders every field in plain English. Rules endpoint supports `PUT`. |
| **Trust / authorization** — Who can trigger a donation? | Approval-required mode is the default and cannot be disabled in MVP. Every payment requires explicit donor tap. |
| **Nonprofit verification** — How do you know orgs are legitimate? | `verified501c3` field is a hard-block constraint. Seeded data is flagged `SEED-ONLY, NOT VERIFIED`. Real v2 connects to Candid. |
| **Regulatory surface** — Programmatic giving may have tax / compliance implications | MVP never executes without explicit donor approval. No autonomous mode. No legal advice — implement with counsel in production. |

---

## Roadmap to v2

From report §8:

- [ ] Integrate Candid/GuideStar API for real-time nonprofit verification
- [ ] Add `policy_change` trigger — watch legislation trackers, policy APIs
- [ ] Add `campaign_milestone` trigger — watch nonprofit funding dashboards
- [ ] Autonomous mode (`approvalRequired: false`) with configurable caps and kill switch
- [ ] Multi-org splitting for `spread_widely` style
- [ ] Donor feedback loop — rejected recommendations improve future decisions
- [ ] Stripe Link pre-fill integration — skip card entry for returning donors
- [ ] Rule versioning diff view — show what changed between v1 and v2

---

## Contributing

1. Fork the repo
2. `npm install --legacy-peer-deps`
3. Copy `.env.example` → `.env`, add your Stripe test keys
4. `npm run db:push && npm run db:seed && npm run dev`
5. Open a PR — keep it scoped, include a demo GIF if it touches the UI

---

## License

MIT © 2026 — see [LICENSE](LICENSE)

---

<div align="center">

**Built for Stripe — Item #10 prototype**

*Link remembers your card. Programmable donor identity remembers your purpose.*

</div>
