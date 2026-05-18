/**
 * Decision Engine — §4.3 of the Stripe Item #10 feature report.
 *
 * Ranks the nonprofit allow-list against a triggered event using six weighted
 * scoring dimensions, then creates an Approval card for the donor.
 *
 * Scoring weights (must sum to 1.0):
 *   relevance         0.30 — cause tag overlap with event
 *   geo_match         0.20 — event location vs donor geoPreference
 *   verification      0.20 — 501c3 status + charity rating
 *   urgency           0.15 — event recency + active campaign
 *   donor_history     0.10 — has donor given here before?
 *   payment_compat    0.05 — Stripe acceptance (hard-block if false)
 */

import { db } from "../lib/db.js";
import type { ScoreBreakdown } from "../schemas/decision.js";

const WEIGHTS = {
  relevance: 0.30,
  geoMatch: 0.20,
  verification: 0.20,
  urgency: 0.15,
  donorHistory: 0.10,
  paymentCompat: 0.05,
} as const;

interface ScoredNonprofit {
  nonprofitId: string;
  name: string;
  score: number;
  breakdown: ScoreBreakdown;
}

export async function runDecisionEngine(
  triggerEventId: string
): Promise<string | null> {
  const triggerEvent = await db.triggerEvent.findUnique({
    where: { id: triggerEventId },
    include: { donorRule: { include: { donor: true } } },
  });

  if (!triggerEvent) {
    console.warn(`[Decision] TriggerEvent ${triggerEventId} not found`);
    return null;
  }

  const { donorRule } = triggerEvent;
  const constraints = JSON.parse(donorRule.constraints) as string[];
  const geoPreference = JSON.parse(donorRule.geoPreference) as string[];
  const eventCauseTags = JSON.parse(
    typeof triggerEvent.causeTags === "string"
      ? triggerEvent.causeTags
      : JSON.stringify(triggerEvent.causeTags)
  ) as string[];

  // Fetch all Stripe-accepting nonprofits
  const nonprofits = await db.nonprofit.findMany({
    where: { acceptsStripe: true },
  });

  // Get donor's previous donation history
  const donationHistory = await db.donation.findMany({
    where: { donorId: donorRule.donorId },
    select: { nonprofitId: true },
  });
  const previousNonprofitIds = new Set(donationHistory.map((d) => d.nonprofitId));

  const scored: ScoredNonprofit[] = [];

  for (const org of nonprofits) {
    // Hard block: must accept Stripe
    if (!org.acceptsStripe) continue;

    // Hard block: if donor requires verified_501c3, org must be verified
    if (constraints.includes("verified_501c3") && !org.verified501c3) continue;

    const orgCauses = JSON.parse(org.causes) as string[];

    // 1. Relevance — cause tag overlap
    const causeOverlap = eventCauseTags.filter((c) =>
      orgCauses.includes(c)
    ).length;
    const relevance = Math.min(causeOverlap / Math.max(eventCauseTags.length, 1), 1);

    // 2. Geo match — broad match for MVP (national orgs always match)
    let geoMatch = 0.5; // default partial match
    if (geoPreference.includes("national") || geoPreference.includes("international")) {
      geoMatch = 1.0;
    } else if (
      geoPreference.includes("local") &&
      triggerEvent.location?.toLowerCase().includes(org.state.toLowerCase())
    ) {
      geoMatch = 1.0;
    }

    // 3. Verification — 501c3 status + charity rating
    const ratingScore = (org.charityRating ?? 3) / 4;
    const verificationScore = org.verified501c3
      ? 0.5 + ratingScore * 0.5
      : ratingScore * 0.3;

    // Apply constraint bonuses
    let verification = verificationScore;
    if (constraints.includes("high_charity_rating") && org.charityRating === 4) {
      verification = Math.min(verification + 0.2, 1.0);
    }
    if (constraints.includes("low_overhead") && org.charityRating >= 3) {
      verification = Math.min(verification + 0.1, 1.0);
    }

    // 4. Urgency — event recency (all events are "now") + active campaign
    const urgency = org.activeCampaign ? 1.0 : 0.6;

    // 5. Donor history — bonus for orgs donor has given to before
    const donorHistory = previousNonprofitIds.has(org.id) ? 1.0 : 0.0;

    // 6. Payment compatibility (already hard-blocked above)
    const paymentCompat = org.acceptsStripe ? 1.0 : 0.0;

    const total =
      relevance * WEIGHTS.relevance +
      geoMatch * WEIGHTS.geoMatch +
      verification * WEIGHTS.verification +
      urgency * WEIGHTS.urgency +
      donorHistory * WEIGHTS.donorHistory +
      paymentCompat * WEIGHTS.paymentCompat;

    const breakdown: ScoreBreakdown = {
      relevance,
      geoMatch,
      verification,
      urgency,
      donorHistory,
      paymentCompat,
      total,
    };

    scored.push({ nonprofitId: org.id, name: org.name, score: total, breakdown });
  }

  if (scored.length === 0) {
    console.warn(`[Decision] No eligible nonprofits for trigger ${triggerEventId}`);
    return null;
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored[0]!;

  // Determine donation amount
  const caps = JSON.parse(donorRule.caps) as { perEvent: number; perMonth: number };
  const amount = Math.min(triggerEvent.suggestedAmount, caps.perEvent);

  // Build human-readable reason line (matches the report's example pattern)
  const topOrg = await db.nonprofit.findUnique({ where: { id: top.nonprofitId } });
  const reasons: string[] = [];
  if (top.breakdown.relevance >= 0.5) {
    const primaryCause = eventCauseTags[0]?.replace(/_/g, " ") ?? "relief";
    reasons.push(`Matches your ${primaryCause} preference`);
  }
  if (topOrg?.verified501c3) reasons.push("verified 501(c)3 nonprofit");
  if (topOrg?.activeCampaign && topOrg.activeCampaignLabel) {
    reasons.push(`active ${topOrg.activeCampaignLabel}`);
  }
  if (topOrg?.acceptsStripe) reasons.push("accepts instant payment via Link");
  if (top.breakdown.donorHistory > 0) reasons.push("you've supported them before");

  const reason = reasons.length
    ? reasons.join(", ") + "."
    : "Best match for your giving preferences.";

  const decision = await db.decision.create({
    data: {
      triggerEventId,
      donorRuleId: donorRule.id,
      nonprofitId: top.nonprofitId,
      score: top.score,
      amount,
      reason,
      scoreBreakdown: JSON.stringify(top.breakdown),
    },
  });

  // Produce the headline for the Approval card
  const incidentLabel = triggerEvent.type === "natural_disaster"
    ? extractDisasterLabel(triggerEvent.rawPayload)
    : "Monthly giving";
  const headline = `${incidentLabel} matches your rules. Donate $${amount.toFixed(0)} to ${topOrg?.name ?? "top match"}?`;

  await db.approval.create({
    data: {
      donorId: donorRule.donorId,
      triggerEventId,
      decisionId: decision.id,
      status: "pending",
      amount,
      reason,
      headline,
    },
  });

  console.log(
    `[Decision] Created approval for donor ${donorRule.donorId}: "${headline}"`
  );
  return decision.id;
}

function extractDisasterLabel(rawPayload: string | null): string {
  if (!rawPayload) return "Disaster relief";
  try {
    const parsed = JSON.parse(rawPayload) as {
      declarationTitle?: string;
      incidentType?: string;
    };
    return parsed.declarationTitle ?? parsed.incidentType ?? "Disaster relief";
  } catch {
    return "Disaster relief";
  }
}
