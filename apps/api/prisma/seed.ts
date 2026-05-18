/**
 * Seed data for the Donor Identity via Link demo.
 *
 * SEED-ONLY, NOT VERIFIED — Nonprofit data is illustrative.
 * EINs and ratings are fictional; do not rely on them for real giving decisions.
 *
 * Includes:
 *  - 2 donors (Robin and Sam from the report)
 *  - 18 nonprofits from the curated allow-list
 *  - 3 historical donations per donor
 *  - 1 pending Approval card for Robin
 */

import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const NONPROFITS = [
  {
    name: "Direct Relief",
    ein: "95-1831116",
    nteeCode: "E32",
    causes: ["disaster_relief", "global_health"],
    state: "CA",
    description: "Provides medical resources to disaster survivors and people in poverty worldwide.",
    verified501c3: true,
    charityRating: 4,
    acceptsStripe: true,
    activeCampaign: true,
    activeCampaignLabel: "Hurricane Season Emergency Fund",
    website: "https://www.directrelief.org",
  },
  {
    name: "World Central Kitchen",
    ein: "27-3521132",
    nteeCode: "K30",
    causes: ["disaster_relief", "food_insecurity"],
    state: "DC",
    description: "Deploys chefs and volunteers to cook and distribute meals after disasters.",
    verified501c3: true,
    charityRating: 4,
    acceptsStripe: true,
    activeCampaign: true,
    activeCampaignLabel: "Active Disaster Response",
    website: "https://wck.org",
  },
  {
    name: "Feeding America",
    ein: "36-3673599",
    nteeCode: "K31",
    causes: ["food_insecurity"],
    state: "IL",
    description: "Nation's largest hunger-relief organization; network of 200+ food banks.",
    verified501c3: true,
    charityRating: 4,
    acceptsStripe: true,
    activeCampaign: false,
    website: "https://www.feedingamerica.org",
  },
  {
    name: "Charity: Water",
    ein: "22-3936753",
    nteeCode: "B20",
    causes: ["global_health", "climate"],
    state: "NY",
    description: "Brings clean and safe drinking water to people in developing countries.",
    verified501c3: true,
    charityRating: 4,
    acceptsStripe: true,
    activeCampaign: true,
    activeCampaignLabel: "2026 Water Projects",
    website: "https://www.charitywater.org",
  },
  {
    name: "GiveDirectly",
    ein: "27-1661997",
    nteeCode: "P60",
    causes: ["global_health", "food_insecurity", "housing"],
    state: "NY",
    description: "Sends cash directly to people living in poverty with no strings attached.",
    verified501c3: true,
    charityRating: 4,
    acceptsStripe: true,
    activeCampaign: false,
    website: "https://www.givedirectly.org",
  },
  {
    name: "Habitat for Humanity",
    ein: "91-1914868",
    nteeCode: "L20",
    causes: ["housing", "disaster_relief"],
    state: "GA",
    description: "Builds and improves affordable homes for families in need.",
    verified501c3: true,
    charityRating: 3,
    acceptsStripe: true,
    activeCampaign: false,
    website: "https://www.habitat.org",
  },
  {
    name: "The Nature Conservancy",
    ein: "53-0242652",
    nteeCode: "C32",
    causes: ["climate"],
    state: "VA",
    description: "Conserves the lands and waters on which all life depends.",
    verified501c3: true,
    charityRating: 4,
    acceptsStripe: true,
    activeCampaign: false,
    website: "https://www.nature.org",
  },
  {
    name: "Sierra Club Foundation",
    ein: "94-6069890",
    nteeCode: "C30",
    causes: ["climate"],
    state: "CA",
    description: "Supports environmental advocacy and conservation programs.",
    verified501c3: true,
    charityRating: 3,
    acceptsStripe: true,
    activeCampaign: false,
    website: "https://www.sierraclubfoundation.org",
  },
  {
    name: "Doctors Without Borders USA",
    ein: "13-3433452",
    nteeCode: "Q30",
    causes: ["global_health", "disaster_relief"],
    state: "NY",
    description: "Provides emergency medical care in conflict zones and disaster areas worldwide.",
    verified501c3: true,
    charityRating: 4,
    acceptsStripe: true,
    activeCampaign: true,
    activeCampaignLabel: "Emergency Medical Response",
    website: "https://www.doctorswithoutborders.org",
  },
  {
    name: "UNICEF USA",
    ein: "13-1760110",
    nteeCode: "Q30",
    causes: ["global_health", "education", "food_insecurity"],
    state: "NY",
    description: "Works in 190 countries to protect children's rights and save children's lives.",
    verified501c3: true,
    charityRating: 4,
    acceptsStripe: true,
    activeCampaign: false,
    website: "https://www.unicefusa.org",
  },
  {
    name: "American Civil Liberties Union Foundation",
    ein: "13-6213516",
    nteeCode: "R60",
    causes: ["civil_rights"],
    state: "NY",
    description: "Defends and preserves individual rights and liberties guaranteed by the Constitution.",
    verified501c3: true,
    charityRating: 3,
    acceptsStripe: true,
    activeCampaign: false,
    website: "https://www.aclu.org",
  },
  {
    name: "Boys & Girls Clubs of America",
    ein: "13-5562976",
    nteeCode: "O23",
    causes: ["youth_development", "education"],
    state: "GA",
    description: "Provides safe places for young people to learn and grow.",
    verified501c3: true,
    charityRating: 3,
    acceptsStripe: true,
    activeCampaign: false,
    website: "https://www.bgca.org",
  },
  {
    name: "Humane Society of the United States",
    ein: "53-0225390",
    nteeCode: "D20",
    causes: ["animal_welfare"],
    state: "DC",
    description: "Works to prevent cruelty and promote the human-animal bond.",
    verified501c3: true,
    charityRating: 2,
    acceptsStripe: true,
    activeCampaign: false,
    website: "https://www.humanesociety.org",
  },
  {
    name: "Smithsonian Institution",
    ein: "53-0206027",
    nteeCode: "A51",
    causes: ["arts_culture", "education"],
    state: "DC",
    description: "World's largest museum, education, and research complex.",
    verified501c3: true,
    charityRating: 4,
    acceptsStripe: true,
    activeCampaign: false,
    website: "https://www.si.edu",
  },
  {
    name: "International Rescue Committee",
    ein: "13-5660870",
    nteeCode: "Q30",
    causes: ["disaster_relief", "global_health", "education"],
    state: "NY",
    description: "Responds to humanitarian crises worldwide, helping people survive and recover.",
    verified501c3: true,
    charityRating: 4,
    acceptsStripe: true,
    activeCampaign: true,
    activeCampaignLabel: "Global Emergency Response",
    website: "https://www.rescue.org",
  },
  {
    name: "American Red Cross",
    ein: "53-0196605",
    nteeCode: "E86",
    causes: ["disaster_relief"],
    state: "DC",
    description: "Prevents and alleviates human suffering in disasters through relief and preparedness.",
    verified501c3: true,
    charityRating: 3,
    acceptsStripe: true,
    activeCampaign: true,
    activeCampaignLabel: "Disaster Relief Fund",
    website: "https://www.redcross.org",
  },
  {
    name: "Khan Academy",
    ein: "26-1544963",
    nteeCode: "B92",
    causes: ["education"],
    state: "CA",
    description: "Provides free, world-class education for anyone, anywhere.",
    verified501c3: true,
    charityRating: 4,
    acceptsStripe: true,
    activeCampaign: false,
    website: "https://www.khanacademy.org",
  },
  {
    name: "National Housing Trust Fund",
    ein: "52-1838387",
    nteeCode: "L20",
    causes: ["housing", "civil_rights"],
    state: "DC",
    description: "Preserves and creates affordable housing for low-income households.",
    verified501c3: true,
    charityRating: 3,
    acceptsStripe: true,
    activeCampaign: false,
    website: "https://nlihc.org/national-housing-trust-fund",
  },
];

async function main() {
  console.log("🌱 Seeding database...");

  // Clear existing seed data
  await db.donation.deleteMany();
  await db.approval.deleteMany();
  await db.decision.deleteMany();
  await db.triggerEvent.deleteMany();
  await db.donorRule.deleteMany();
  await db.donor.deleteMany();
  await db.nonprofit.deleteMany();

  // ── Nonprofits ───────────────────────────────────────────────────────────────
  console.log("  Seeding nonprofits...");
  const nonprofitRecords = await Promise.all(
    NONPROFITS.map((org) =>
      db.nonprofit.create({
        data: {
          ...org,
          causes: JSON.stringify(org.causes),
        },
      })
    )
  );

  const nonprofitByName = Object.fromEntries(
    nonprofitRecords.map((n) => [n.name, n])
  );

  // ── Donors ───────────────────────────────────────────────────────────────────
  console.log("  Seeding donors...");

  // Robin — the report's example donor ($200/mo, climate + global health)
  const robin = await db.donor.create({
    data: { name: "Robin Chen", email: "robin@example.com" },
  });

  const robinRule = await db.donorRule.create({
    data: {
      donorId: robin.id,
      version: 1,
      budget: JSON.stringify({ amount: 200, currency: "USD", frequency: "monthly" }),
      causes: JSON.stringify(["climate", "global_health"]),
      geoPreference: JSON.stringify(["national", "international"]),
      constraints: JSON.stringify(["verified_501c3", "high_charity_rating"]),
      triggers: JSON.stringify([
        { type: "scheduled", dayOfMonth: 15 },
        { type: "natural_disaster", minSeverity: 7 },
      ]),
      style: "maximize_impact",
      approvalRequired: true,
      caps: JSON.stringify({ perEvent: 200, perMonth: 300 }),
      notes: "Prefer organizations with published financial audits.",
      active: true,
    },
  });

  // Sam — disaster + food insecurity, local focus
  const sam = await db.donor.create({
    data: { name: "Sam Rivera", email: "sam@example.com" },
  });

  const samRule = await db.donorRule.create({
    data: {
      donorId: sam.id,
      version: 1,
      budget: JSON.stringify({ amount: 50, currency: "USD", frequency: "monthly" }),
      causes: JSON.stringify(["disaster_relief", "food_insecurity"]),
      geoPreference: JSON.stringify(["local", "regional", "national"]),
      constraints: JSON.stringify(["verified_501c3", "us_based"]),
      triggers: JSON.stringify([
        { type: "scheduled", dayOfMonth: 1 },
        { type: "natural_disaster", minSeverity: 5 },
      ]),
      style: "support_local",
      approvalRequired: true,
      caps: JSON.stringify({ perEvent: 50, perMonth: 75 }),
      notes: "I give about $50 per month, only to legit US nonprofits.",
      active: true,
    },
  });

  // ── Historical donations ──────────────────────────────────────────────────────
  console.log("  Seeding historical donations...");

  const directRelief = nonprofitByName["Direct Relief"]!;
  const charityWater = nonprofitByName["Charity: Water"]!;
  const natureConservancy = nonprofitByName["The Nature Conservancy"]!;
  const worldCentralKitchen = nonprofitByName["World Central Kitchen"]!;
  const feedingAmerica = nonprofitByName["Feeding America"]!;
  const redCross = nonprofitByName["American Red Cross"]!;

  // Robin's past donations
  for (const [nonprofitId, amount] of [
    [charityWater.id, 200],
    [natureConservancy.id, 200],
    [directRelief.id, 200],
  ] as [string, number][]) {
    const fakeApproval = await db.approval.create({
      data: {
        donorId: robin.id,
        triggerEventId: await createFakeTriggerEvent(robinRule.id),
        decisionId: await createFakeDecision(
          nonprofitId,
          robinRule.id,
          amount
        ),
        status: "executed",
        amount,
        reason: "Historical donation — seeded for demo",
        headline: "Past donation",
        executedAt: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000),
      },
    });

    await db.donation.create({
      data: {
        donorId: robin.id,
        nonprofitId,
        approvalId: fakeApproval.id,
        amount,
        currency: "usd",
      },
    });
  }

  // Sam's past donations
  for (const [nonprofitId, amount] of [
    [worldCentralKitchen.id, 50],
    [feedingAmerica.id, 50],
    [redCross.id, 50],
  ] as [string, number][]) {
    const fakeApproval = await db.approval.create({
      data: {
        donorId: sam.id,
        triggerEventId: await createFakeTriggerEvent(samRule.id),
        decisionId: await createFakeDecision(
          nonprofitId,
          samRule.id,
          amount
        ),
        status: "executed",
        amount,
        reason: "Historical donation — seeded for demo",
        headline: "Past donation",
        executedAt: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000),
      },
    });

    await db.donation.create({
      data: {
        donorId: robin.id,
        nonprofitId,
        approvalId: fakeApproval.id,
        amount,
        currency: "usd",
      },
    });
  }

  // ── Pending approval for Robin ─────────────────────────────────────────────
  console.log("  Creating pending approval for Robin...");

  const pendingTriggerEventId = await createFakeTriggerEvent(robinRule.id, {
    type: "natural_disaster",
    severity: 8,
    location: "Los Angeles County, CA",
    causeTags: ["disaster_relief", "climate"],
    suggestedAmount: 150,
    rawPayload: {
      synthetic: true,
      incidentType: "Wildfire",
      declarationTitle: "CALIFORNIA WILDFIRE DISASTER",
    },
  });

  const pendingDecisionId = await createFakeDecision(
    directRelief.id,
    robinRule.id,
    150
  );

  await db.approval.create({
    data: {
      donorId: robin.id,
      triggerEventId: pendingTriggerEventId,
      decisionId: pendingDecisionId,
      status: "pending",
      amount: 150,
      reason:
        "Matches disaster relief and climate preference, verified 501(c)3 nonprofit, active Hurricane Season Emergency Fund, accepts instant payment via Link.",
      headline:
        "California wildfire matches your rules. Donate $150 to Direct Relief?",
    },
  });

  console.log("✅ Seed complete!");
  console.log(`   Robin (${robin.id}): climate + global health, $200/mo`);
  console.log(`   Sam (${sam.id}): disaster + food, $50/mo`);
  console.log(`   ${nonprofitRecords.length} nonprofits seeded`);
  console.log(`   1 pending approval waiting for Robin`);
}

// ── Helpers ───────────────────────────────────────────────────────────────────

async function createFakeTriggerEvent(
  donorRuleId: string,
  overrides?: {
    type?: string;
    severity?: number;
    location?: string;
    causeTags?: string[];
    suggestedAmount?: number;
    rawPayload?: Record<string, unknown>;
  }
): Promise<string> {
  const event = await db.triggerEvent.create({
    data: {
      donorRuleId,
      type: overrides?.type ?? "scheduled",
      severity: overrides?.severity ?? 5,
      location: overrides?.location ?? null,
      causeTags: JSON.stringify(overrides?.causeTags ?? ["disaster_relief"]),
      suggestedAmount: overrides?.suggestedAmount ?? 50,
      rawPayload: overrides?.rawPayload
        ? JSON.stringify(overrides.rawPayload)
        : null,
      firedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
    },
  });
  return event.id;
}

async function createFakeDecision(
  nonprofitId: string,
  donorRuleId: string,
  amount: number,
  triggerEventId?: string
): Promise<string> {
  const trigId =
    triggerEventId ?? (await createFakeTriggerEvent(donorRuleId));

  const decision = await db.decision.create({
    data: {
      triggerEventId: trigId,
      donorRuleId,
      nonprofitId,
      score: 0.85,
      amount,
      reason: "Historical match — seeded for demo",
      scoreBreakdown: JSON.stringify({
        relevance: 0.9,
        geoMatch: 1.0,
        verification: 0.95,
        urgency: 0.8,
        donorHistory: 0.0,
        paymentCompat: 1.0,
        total: 0.85,
      }),
    },
  });
  return decision.id;
}

main()
  .catch((err) => {
    console.error("❌ Seed failed:", err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
