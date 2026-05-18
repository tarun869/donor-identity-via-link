#!/usr/bin/env tsx
/**
 * Injects a fake FEMA disaster event for demo purposes.
 * Usage: npx tsx scripts/simulate-disaster.ts [--type Hurricane] [--state FL]
 */

const API_URL = process.env["API_URL"] ?? "http://localhost:4242";

const args = process.argv.slice(2);
const getArg = (flag: string, def: string) => {
  const i = args.indexOf(flag);
  return i !== -1 && args[i + 1] ? (args[i + 1] as string) : def;
};

const incidentType = getArg("--type", "Hurricane");
const state = getArg("--state", "FL");
const location = getArg("--location", "Miami-Dade County, FL");
const title = getArg("--title", `${incidentType.toUpperCase()} RELIEF`);

async function main() {
  console.log(`🌊 Firing synthetic ${incidentType} trigger (${state})...`);

  const res = await fetch(`${API_URL}/triggers/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      incidentType,
      state,
      location,
      declarationTitle: title,
    }),
  });

  if (!res.ok) {
    const err = (await res.json()) as unknown;
    console.error("❌ Failed:", JSON.stringify(err, null, 2));
    process.exit(1);
  }

  const result = (await res.json()) as {
    message: string;
    triggerEventIds: string[];
  };
  console.log(`✅ ${result.message}`);
  console.log(`   Trigger IDs: ${result.triggerEventIds.join(", ")}`);
  console.log(`\n   → Open http://localhost:3000/approvals to see the approval cards`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
