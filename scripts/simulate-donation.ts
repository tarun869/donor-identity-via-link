#!/usr/bin/env tsx
/**
 * Full end-to-end simulation:
 *   1. Onboard a new donor via deterministic rule extraction
 *   2. Fire a synthetic disaster trigger
 *   3. Wait for the Decision Engine to create an approval
 *   4. Approve the approval (creates a Stripe Checkout Session URL)
 *   5. Print the Checkout URL for manual payment
 *
 * Usage: npx tsx scripts/simulate-donation.ts
 */

const API_URL = process.env["API_URL"] ?? "http://localhost:4242";

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = (await res.json()) as unknown;
    throw new Error(`POST ${path} failed: ${JSON.stringify(err)}`);
  }
  return res.json() as Promise<T>;
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`);
  if (!res.ok) throw new Error(`GET ${path} failed: ${res.status}`);
  return res.json() as Promise<T>;
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("🎬 Starting full end-to-end simulation...\n");

  // Step 1: Create donor
  console.log("1️⃣  Creating donor...");
  const email = `sim-${Date.now()}@example.com`;
  const { donor } = await post<{ donor: { id: string; name: string } }>(
    "/donors",
    { name: "Sim User", email }
  );
  console.log(`   Donor: ${donor.name} (${donor.id})\n`);

  // Step 2: Onboarding conversation (deterministic — no LLM needed)
  console.log("2️⃣  Running onboarding chat...");
  let history: Array<{ role: string; content: string }> = [];

  for (const message of [
    "I want to give about $50 per month",
    "disaster relief and food insecurity",
    "only legit US nonprofits please",
    "yes local is fine, anywhere in the US",
  ]) {
    const result = await post<{
      response: string;
      history: typeof history;
      isComplete: boolean;
    }>("/onboarding/chat", { donorId: donor.id, history, message });
    history = result.history;
    console.log(`   You: ${message}`);
    console.log(`   Bot: ${result.response.substring(0, 100)}...`);
    if (result.isComplete) break;
  }

  // Step 3: Finalize rule
  console.log("\n3️⃣  Finalizing rule...");
  const { rule } = await post<{ rule: { causes: string[]; budget: { amount: number } } }>(
    "/onboarding/finalize",
    { donorId: donor.id, history }
  );
  console.log(`   Rule: $${rule.budget.amount}/month for ${rule.causes.join(", ")}\n`);

  // Step 4: Fire disaster trigger
  console.log("4️⃣  Firing Hurricane trigger...");
  const trigger = await post<{ triggerEventIds: string[] }>("/triggers/run", {
    incidentType: "Hurricane",
    state: "FL",
    location: "Miami-Dade County, FL",
    declarationTitle: "HURRICANE RELIEF — SOUTH FLORIDA",
  });
  console.log(`   Trigger IDs: ${trigger.triggerEventIds.join(", ")}\n`);

  // Step 5: Wait for decision engine
  console.log("5️⃣  Waiting for Decision Engine to create approval...");
  await sleep(2000);

  const { approvals } = await get<{ approvals: Array<{ id: string; headline: string; status: string }> }>(
    `/approvals?donorId=${donor.id}&status=pending`
  );

  if (approvals.length === 0) {
    console.log("   ⚠ No pending approval found yet. Decision Engine may still be running.");
    console.log(`   Check: ${API_URL}/approvals?donorId=${donor.id}`);
    return;
  }

  const approval = approvals[0]!;
  console.log(`   Approval: "${approval.headline}"\n`);

  // Step 6: Approve
  console.log("6️⃣  Approving donation...");
  const session = await post<{ sessionUrl?: string; sessionId: string }>(
    `/approvals/${approval.id}/approve`,
    {}
  );

  console.log("\n✅ Simulation complete!");
  if (session.sessionUrl) {
    console.log(`\n💳 Open this URL to complete payment:`);
    console.log(`   ${session.sessionUrl}`);
    console.log("\n   (Use Stripe test card: 4242 4242 4242 4242, any exp/CVC)");
  } else {
    console.log("   Session created. Check Stripe dashboard for the Checkout session.");
  }
}

main().catch((err) => {
  console.error("❌ Simulation failed:", err);
  process.exit(1);
});
