# The Three Engines

## 1. Rule Creation Engine (`apps/api/src/engines/ruleCreation.ts`)

Implements §4.1 of the Stripe Item #10 feature report.

### LLM path (when `ANTHROPIC_API_KEY` is set)

```
POST /onboarding/chat
  body: { history: ChatMessage[], message: string }
  → { response, history, isComplete }

POST /onboarding/finalize
  body: { donorId, history: ChatMessage[] }
  → { rule: DonorRule, ruleId }
```

On finalize, the engine calls Claude with a strict JSON-extraction prompt. The response is validated against the `DonorRuleSchema` (Zod). If validation fails, it retries once. If the retry fails, it falls back to the deterministic parser.

### Deterministic fallback (no API key needed)

The fallback maps natural-language phrases to enum values:

| Input phrase | Output |
|---|---|
| `disaster`, `hurricane`, `earthquake`, `flood` | `causes: ["disaster_relief"]` |
| `food`, `hunger`, `meals` | `causes: ["food_insecurity"]` |
| `climate`, `environment` | `causes: ["climate"]` |
| `legit`, `verified`, `real`, `501c3` | `constraints: ["verified_501c3"]` |
| `local`, `my community` | `geoPreference: ["local"]` |
| `$50/month` | `budget: { amount: 50, frequency: "monthly" }` |

Dollar amounts extracted via `/\$?(\d+(?:\.\d+)?)\s*(?:\/|per)?\s*(month|mo|week|wk)?/`.

---

## 2. Trigger Engine (`apps/api/src/engines/trigger.ts`)

Implements §4.2 of the Stripe Item #10 feature report.

### Scheduled poller

- Runs every minute via `node-cron`.
- For each active `DonorRule` with a `{ type: "scheduled", dayOfMonth: N }` trigger: checks if `today === N`. If yes and no event fired this month, creates a `TriggerEvent`.
- Idempotent: checks for an existing event in the current month before firing.

### FEMA poller

- Polls `https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries` every `FEMA_POLL_INTERVAL_MINUTES` (default: 360).
- Responses are cached to SQLite with a 12-hour TTL (`FemaCache` table).
- Incident → severity mapping:

| FEMA incidentType | Severity |
|---|---|
| Earthquake | 9 |
| Hurricane / Typhoon | 8 |
| Wildfire | 7 |
| Tornado | 7 |
| Flood | 6 |
| Severe Storm | 6 |
| Winter Storm | 5 |
| Drought | 5 |
| Snow | 4 |

- State → region mapped to `local/regional/national` for `geoPreference` matching.
- Idempotent on FEMA `disasterNumber`.

### Manual trigger (demo)

`POST /triggers/run` fires a synthetic disaster against all active rules. Used by the Admin panel and `scripts/simulate-disaster.ts`.

---

## 3. Decision Engine (`apps/api/src/engines/decision.ts`)

Implements §4.3 of the Stripe Item #10 feature report.

### Scoring

Each nonprofit in the allow-list is scored on six dimensions:

| Dimension | Weight | How computed |
|---|---|---|
| `relevance` | 0.30 | Cause tag overlap between event tags and org causes |
| `geo_match` | 0.20 | Event location vs donor `geoPreference`; national orgs always match |
| `verification` | 0.20 | 501c3 status (required if donor constraint set) + charity rating |
| `urgency` | 0.15 | Whether org has an `activeCampaign` |
| `donor_history` | 0.10 | 1.0 if donor has donated to this org before; 0 otherwise |
| `payment_compat` | 0.05 | Hard-blocked if `acceptsStripe: false` |

Total score ∈ [0, 1]. Highest-scoring org wins.

### Amount derivation

`amount = min(triggerEvent.suggestedAmount, rule.caps.perEvent)`

`suggestedAmount` for disaster events = `severity × 5`, capped at `rule.caps.perEvent`.

### Reason text

The engine produces a 1-sentence human-readable reason:
> "Matches disaster relief preference, verified 501(c)3 nonprofit, active Hurricane Season Emergency Fund, accepts instant payment via Link."

This reason appears verbatim on the `ApprovalCard`.

### Output

Writes a `Decision` row and an `Approval` row. The Approval row contains the `headline` (the card title the donor sees) and the `reason` line.
