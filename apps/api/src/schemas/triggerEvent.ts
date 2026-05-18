/**
 * TriggerEvent schema — emitted by the Trigger Engine (§4.2).
 * Each event represents a moment when a donor's rule conditions were met.
 */

import { z } from "zod";

export const TriggerEventSchema = z.object({
  id: z.string(),
  donorRuleId: z.string(),
  type: z.enum(["scheduled", "natural_disaster"]),
  severity: z.number().int().min(1).max(10),
  location: z.string().optional(),
  causeTags: z.array(z.string()),
  suggestedAmount: z.number().positive(),
  rawPayload: z.record(z.unknown()).optional(),
  firedAt: z.date().optional(),
});

export type TriggerEvent = z.infer<typeof TriggerEventSchema>;

export const CreateTriggerEventSchema = TriggerEventSchema.omit({
  id: true,
  firedAt: true,
});
