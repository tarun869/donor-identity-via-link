/**
 * Decision schema — output of the Decision Engine (§4.3).
 * Represents the recommendation made for a triggered donation.
 */

import { z } from "zod";

export const ScoreBreakdownSchema = z.object({
  relevance: z.number().min(0).max(1),
  geoMatch: z.number().min(0).max(1),
  verification: z.number().min(0).max(1),
  urgency: z.number().min(0).max(1),
  donorHistory: z.number().min(0).max(1),
  paymentCompat: z.number().min(0).max(1),
  total: z.number().min(0).max(1),
});

export const DecisionSchema = z.object({
  id: z.string(),
  triggerEventId: z.string(),
  donorRuleId: z.string(),
  nonprofitId: z.string(),
  score: z.number().min(0).max(1),
  amount: z.number().positive(),
  reason: z.string(),
  scoreBreakdown: ScoreBreakdownSchema,
  createdAt: z.date().optional(),
});

export type Decision = z.infer<typeof DecisionSchema>;
export type ScoreBreakdown = z.infer<typeof ScoreBreakdownSchema>;
