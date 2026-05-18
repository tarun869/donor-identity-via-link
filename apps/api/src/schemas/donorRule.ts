/**
 * DonorRule v0 schema — single source of truth.
 * Implements §3 of the Stripe Item #10 feature report:
 * "Programmable Donor Identity via Link".
 *
 * Zod is used so the same schema validates:
 *   - LLM output in the Rule Creation Engine
 *   - Inbound API request bodies
 *   - Deserialized DB rows
 */

import { z } from "zod";

// ── Closed enums — protect the system while notes gives the agent latitude ──

export const CauseEnum = z.enum([
  "disaster_relief",
  "food_insecurity",
  "climate",
  "global_health",
  "education",
  "animal_welfare",
  "housing",
  "civil_rights",
  "arts_culture",
  "youth_development",
]);

export const GeoPreferenceEnum = z.enum([
  "local",
  "regional",
  "national",
  "international",
]);

export const ConstraintEnum = z.enum([
  "verified_501c3",
  "high_charity_rating",
  "us_based",
  "transparent_financials",
  "low_overhead",
]);

export const FrequencyEnum = z.enum(["monthly", "weekly", "one_time"]);

export const StyleEnum = z.enum([
  "maximize_impact",
  "spread_widely",
  "follow_news",
  "support_local",
]);

// ── Trigger sub-schemas ──────────────────────────────────────────────────────

export const ScheduledTrigger = z.object({
  type: z.literal("scheduled"),
  dayOfMonth: z.number().int().min(1).max(28),
});

export const NaturalDisasterTrigger = z.object({
  type: z.literal("natural_disaster"),
  minSeverity: z.number().int().min(1).max(10),
  regions: z.array(z.string()).optional(),
});

// Schema-defined but NOT implemented in MVP per report §4.1
export const PolicyChangeTrigger = z.object({
  type: z.literal("policy_change"),
});

export const CampaignMilestoneTrigger = z.object({
  type: z.literal("campaign_milestone"),
});

export const TriggerUnion = z.discriminatedUnion("type", [
  ScheduledTrigger,
  NaturalDisasterTrigger,
  PolicyChangeTrigger,
  CampaignMilestoneTrigger,
]);

// ── Budget ───────────────────────────────────────────────────────────────────

export const BudgetSchema = z.object({
  amount: z.number().positive(),
  currency: z.literal("USD"),
  frequency: FrequencyEnum,
});

// ── Caps ─────────────────────────────────────────────────────────────────────

export const CapsSchema = z.object({
  perEvent: z.number().positive(),
  perMonth: z.number().positive(),
});

// ── Full DonorRule ───────────────────────────────────────────────────────────

export const DonorRuleSchema = z.object({
  id: z.string().optional(),
  donorId: z.string().optional(),
  version: z.number().int().positive().default(1),
  budget: BudgetSchema,
  causes: z.array(CauseEnum).min(1),
  geoPreference: z.array(GeoPreferenceEnum).min(1),
  constraints: z.array(ConstraintEnum),
  triggers: z.array(TriggerUnion).min(1),
  style: StyleEnum,
  approvalRequired: z.boolean().default(true),
  caps: CapsSchema,
  notes: z.string().optional(),
});

export type DonorRule = z.infer<typeof DonorRuleSchema>;
export type Cause = z.infer<typeof CauseEnum>;
export type GeoPreference = z.infer<typeof GeoPreferenceEnum>;
export type Constraint = z.infer<typeof ConstraintEnum>;
export type TriggerDef = z.infer<typeof TriggerUnion>;
export type Budget = z.infer<typeof BudgetSchema>;
export type Caps = z.infer<typeof CapsSchema>;

// ── Partial schema for updates ────────────────────────────────────────────────

export const DonorRuleUpdateSchema = DonorRuleSchema.partial().omit({
  id: true,
  donorId: true,
  version: true,
});
