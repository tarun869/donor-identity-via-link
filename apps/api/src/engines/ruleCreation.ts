/**
 * Rule Creation Engine — §4.1 of the Stripe Item #10 feature report.
 *
 * Converts natural-language donor intent into a structured DonorRule object.
 * Two paths:
 *   1. LLM path: Anthropic Messages API with JSON-output prompt + Zod validation
 *   2. Deterministic fallback: regex + keyword mapping (runs when no API key present
 *      or when LLM output fails validation after one retry)
 *
 * The donor never sees JSON — they see the Rule Card rendered by the frontend.
 */

import { anthropic } from "../lib/anthropic.js";
import {
  DonorRuleSchema,
  type DonorRule,
  type Cause,
  type GeoPreference,
  type Constraint,
} from "../schemas/donorRule.js";

const SYSTEM_PROMPT = `You are onboarding a donor for a programmable giving platform.
In 60–90 seconds of conversation, learn their budget, causes, constraints, and trigger preferences.
Never show JSON to the donor. Confirm your understanding in plain English.
Ask one focused question per turn. After 3-4 turns you will have enough information to proceed.
Keep responses warm, brief, and conversational.`;

const EXTRACT_PROMPT = `Based on the conversation above, extract the donor's giving preferences and output ONLY valid JSON matching this exact schema. No explanation, no markdown, just JSON:

{
  "budget": { "amount": number, "currency": "USD", "frequency": "monthly"|"weekly"|"one_time" },
  "causes": array of: "disaster_relief"|"food_insecurity"|"climate"|"global_health"|"education"|"animal_welfare"|"housing"|"civil_rights"|"arts_culture"|"youth_development",
  "geoPreference": array of: "local"|"regional"|"national"|"international",
  "constraints": array of: "verified_501c3"|"high_charity_rating"|"us_based"|"transparent_financials"|"low_overhead",
  "triggers": array of trigger objects — { "type": "scheduled", "dayOfMonth": 1-28 } or { "type": "natural_disaster", "minSeverity": 1-10 },
  "style": "maximize_impact"|"spread_widely"|"follow_news"|"support_local",
  "approvalRequired": true,
  "caps": { "perEvent": number, "perMonth": number },
  "notes": string or null
}

Rules: approvalRequired must be true. caps.perEvent should be <= budget.amount. caps.perMonth should be <= budget.amount * 1.5. If frequency is monthly, default triggers to [{"type":"scheduled","dayOfMonth":1}] plus any disaster triggers mentioned. Always include at least one trigger.`;

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

// ── LLM path ─────────────────────────────────────────────────────────────────

export async function chatTurn(
  history: ChatMessage[],
  userMessage: string
): Promise<string> {
  const messages: ChatMessage[] = [...history, { role: "user", content: userMessage }];

  if (!anthropic) {
    return generateDeterministicResponse(messages);
  }

  const response = await anthropic.messages.create({
    model: "claude-opus-4-7",
    max_tokens: 300,
    system: SYSTEM_PROMPT,
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
  });

  const block = response.content[0];
  return block?.type === "text" ? block.text : "Could you tell me more about your giving goals?";
}

export async function finalizeRule(
  history: ChatMessage[],
  donorId: string
): Promise<DonorRule> {
  if (anthropic) {
    try {
      const rule = await extractWithLLM(history, donorId);
      return rule;
    } catch (err) {
      console.warn("LLM rule extraction failed, retrying once:", err);
      try {
        const rule = await extractWithLLM(history, donorId);
        return rule;
      } catch {
        console.warn("LLM retry failed, using deterministic fallback");
      }
    }
  }

  return extractDeterministically(history, donorId);
}

async function extractWithLLM(
  history: ChatMessage[],
  donorId: string
): Promise<DonorRule> {
  if (!anthropic) throw new Error("No Anthropic client");

  const response = await anthropic.messages.create({
    model: "claude-opus-4-7",
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [
      ...history.map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: EXTRACT_PROMPT },
    ],
  });

  const block = response.content[0];
  if (!block || block.type !== "text") throw new Error("No text in LLM response");

  const raw = JSON.parse(block.text) as unknown;
  const parsed = DonorRuleSchema.parse({ ...(raw as Record<string, unknown>), donorId, version: 1 });
  return parsed;
}

// ── Deterministic fallback ────────────────────────────────────────────────────

const CAUSE_KEYWORDS: Array<{ patterns: string[]; cause: Cause }> = [
  { patterns: ["disaster", "hurricane", "earthquake", "flood", "tornado", "relief", "fema"], cause: "disaster_relief" },
  { patterns: ["food", "hunger", "meals", "feeding", "starvation", "nutrition"], cause: "food_insecurity" },
  { patterns: ["climate", "environment", "green", "carbon", "sustainability"], cause: "climate" },
  { patterns: ["global health", "health", "medical", "disease", "pandemic"], cause: "global_health" },
  { patterns: ["education", "school", "learning", "literacy", "students"], cause: "education" },
  { patterns: ["animal", "wildlife", "pets", "shelter"], cause: "animal_welfare" },
  { patterns: ["housing", "homeless", "shelter", "affordable housing"], cause: "housing" },
  { patterns: ["civil rights", "equity", "justice", "aclu", "voting"], cause: "civil_rights" },
  { patterns: ["arts", "culture", "museum", "music", "theater"], cause: "arts_culture" },
  { patterns: ["youth", "children", "kids", "after-school", "mentoring"], cause: "youth_development" },
];

const CONSTRAINT_KEYWORDS: Array<{ patterns: string[]; constraint: Constraint }> = [
  { patterns: ["legit", "verified", "real", "501c3", "official", "registered", "valid"], constraint: "verified_501c3" },
  { patterns: ["high rated", "top rated", "charity navigator", "guidestar", "well-rated"], constraint: "high_charity_rating" },
  { patterns: ["us-based", "us based", "american", "domestic", "united states"], constraint: "us_based" },
  { patterns: ["transparent", "financial", "report", "accountability"], constraint: "transparent_financials" },
  { patterns: ["low overhead", "efficient", "most of the money", "administrative"], constraint: "low_overhead" },
];

const GEO_KEYWORDS: Array<{ patterns: string[]; geo: GeoPreference }> = [
  { patterns: ["local", "my area", "my community", "nearby", "city"], geo: "local" },
  { patterns: ["regional", "region", "state", "county"], geo: "regional" },
  { patterns: ["national", "across the country", "us-wide"], geo: "national" },
  { patterns: ["international", "global", "worldwide", "overseas", "abroad"], geo: "international" },
];

function extractText(history: ChatMessage[]): string {
  return history.map((m) => m.content).join(" ").toLowerCase();
}

export function extractDeterministically(
  history: ChatMessage[],
  donorId: string
): DonorRule {
  const text = extractText(history);

  // Budget extraction
  const amountMatch = text.match(/\$?(\d+(?:\.\d+)?)\s*(?:\/|per)?\s*(month|mo|week|wk)?/);
  const amount = amountMatch ? parseFloat(amountMatch[1] ?? "50") : 50;
  const freqRaw = amountMatch?.[2];
  const frequency =
    freqRaw === "week" || freqRaw === "wk" ? "weekly" : "monthly";

  // Causes
  const causes: Cause[] = [];
  for (const { patterns, cause } of CAUSE_KEYWORDS) {
    if (patterns.some((p) => text.includes(p))) {
      if (!causes.includes(cause)) causes.push(cause);
    }
  }
  if (causes.length === 0) causes.push("disaster_relief");

  // Geo preference
  const geoPreference: GeoPreference[] = [];
  for (const { patterns, geo } of GEO_KEYWORDS) {
    if (patterns.some((p) => text.includes(p))) {
      if (!geoPreference.includes(geo)) geoPreference.push(geo);
    }
  }
  if (geoPreference.length === 0) geoPreference.push("national");

  // Constraints
  const constraints: Constraint[] = [];
  for (const { patterns, constraint } of CONSTRAINT_KEYWORDS) {
    if (patterns.some((p) => text.includes(p))) {
      if (!constraints.includes(constraint)) constraints.push(constraint);
    }
  }

  // Triggers
  const triggers: DonorRule["triggers"] = [{ type: "scheduled", dayOfMonth: 1 }];
  if (
    causes.includes("disaster_relief") ||
    text.includes("disaster") ||
    text.includes("emergency")
  ) {
    triggers.push({ type: "natural_disaster", minSeverity: 6 });
  }

  // Style
  let style: DonorRule["style"] = "maximize_impact";
  if (text.includes("local") || text.includes("community")) style = "support_local";
  else if (text.includes("news") || text.includes("current events")) style = "follow_news";
  else if (text.includes("spread") || text.includes("multiple")) style = "spread_widely";

  return DonorRuleSchema.parse({
    donorId,
    version: 1,
    budget: { amount, currency: "USD", frequency },
    causes,
    geoPreference,
    constraints: constraints.length ? constraints : ["verified_501c3"],
    triggers,
    style,
    approvalRequired: true,
    caps: { perEvent: amount, perMonth: amount * 1.5 },
    notes: "Extracted via keyword parser (no LLM key provided)",
  });
}

// ── Deterministic chat responses for no-API-key demo ─────────────────────────

function generateDeterministicResponse(messages: ChatMessage[]): string {
  const count = messages.filter((m) => m.role === "assistant").length;
  const userText = messages[messages.length - 1]?.content?.toLowerCase() ?? "";

  if (count === 0) {
    return "Welcome! I'm here to set up your giving preferences. What causes are you most passionate about? (For example: disaster relief, food insecurity, climate, education, or global health)";
  }
  if (count === 1) {
    return `That's wonderful! And roughly how much would you like to give, and how often? (For example: "$50 per month")`;
  }
  if (count === 2) {
    const hasLocal = userText.includes("local");
    const geo = hasLocal ? "locally in your area" : "across the US or globally";
    return `Got it! Would you like to focus ${geo}? And do you have any requirements for the nonprofits you support — like being a verified 501(c)3 or having a high charity rating?`;
  }
  return "Perfect, I have everything I need. Let me put together your giving rule — you'll see a summary to confirm before anything is saved.";
}
