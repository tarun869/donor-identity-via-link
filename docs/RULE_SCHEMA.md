# DonorRule Schema v0

> **SEED-ONLY, NOT VERIFIED** — Nonprofit data in `prisma/seed.ts` is illustrative only.
> EINs, ratings, and descriptions are fictional for demo purposes.
> Do not rely on them for real giving decisions.

The `DonorRule` is the central data structure of the entire system. It holds not just past donations (the status quo) but a **rule profile**: budget, frequency, causes, constraints, triggers, style, approval mode.

The Zod schema in `apps/api/src/schemas/donorRule.ts` is the single source of truth. All inbound API data and LLM output is validated against it.

---

## Schema Table

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Auto-generated CUID |
| `donorId` | `string` | FK to `Donor` |
| `version` | `number` | Incremented on each update |
| `budget.amount` | `number` | Monthly/weekly giving amount in USD |
| `budget.currency` | `"USD"` | Locked to USD in v0 |
| `budget.frequency` | `"monthly" \| "weekly" \| "one_time"` | Giving cadence |
| `causes` | `Cause[]` | Closed enum — see below |
| `geoPreference` | `GeoPreference[]` | `local \| regional \| national \| international` |
| `constraints` | `Constraint[]` | Hard requirements for eligible nonprofits |
| `triggers` | `TriggerDef[]` | When giving fires |
| `style` | `Style` | Optimization preference |
| `approvalRequired` | `boolean` | Default `true`; autonomous mode is v2 |
| `caps.perEvent` | `number` | Hard ceiling per triggered donation |
| `caps.perMonth` | `number` | Hard ceiling across all donations in a month |
| `notes` | `string?` | Free-text field; gives the agent latitude |

---

## Closed Enums

### `Cause` (NTEE-inspired)

```
disaster_relief | food_insecurity | climate | global_health
education | animal_welfare | housing | civil_rights
arts_culture | youth_development
```

**Why closed?** Closed enums protect the system — the Decision Engine can match nonprofit cause tags against rule cause tags without ambiguity. The `notes` field gives donors a place for nuance that doesn't fit the enum. This is the exact tradeoff described in §8 of the source report: *"use closed enums for the things the engine must act on; use free text for everything else."*

### `Constraint`

```
verified_501c3 | high_charity_rating | us_based | transparent_financials | low_overhead
```

If `verified_501c3` is set, the Decision Engine hard-blocks any nonprofit without `verified501c3: true`.

### `GeoPreference`

```
local | regional | national | international
```

### `Style`

```
maximize_impact | spread_widely | follow_news | support_local
```

Not yet used by the MVP Decision Engine (which always maximizes score), but reserved for v2 multi-org splitting.

---

## Trigger Types

| Type | Fields | Status |
|---|---|---|
| `scheduled` | `dayOfMonth: 1–28` | ✅ Implemented |
| `natural_disaster` | `minSeverity: 1–10, regions?: string[]` | ✅ Implemented |
| `policy_change` | — | Schema only (§4.1 "not in MVP") |
| `campaign_milestone` | — | Schema only (§4.1 "not in MVP") |

---

## The `notes` Field

The `notes` field is a free-text string that the donor can fill in during onboarding. Per §8 of the source report, it gives the intent agent latitude to handle cases that don't fit the closed enums:

> *"I prefer organizations that publish annual independent audits."*
> *"Skip anything that emails me too much."*

In v2, the agent would parse `notes` at decision time to apply additional soft filters. In v0, it is stored and displayed on the Rule Card but not evaluated by the Decision Engine.
