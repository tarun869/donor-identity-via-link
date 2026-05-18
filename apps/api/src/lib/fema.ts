/**
 * FEMA Disaster Declarations API client.
 * Public API, no auth required.
 * Responses are cached to SQLite with a 12-hour TTL.
 *
 * API docs: https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries
 */

import { db } from "./db.js";

const FEMA_BASE =
  "https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries";
const CACHE_TTL_HOURS = 12;

export interface FemaDeclaration {
  disasterNumber: number;
  declarationDate: string;
  disasterName: string;
  incidentType: string;
  declarationType: string;
  state: string;
  designatedArea: string;
  declarationTitle: string;
  id: string;
}

// Maps FEMA incidentType to severity 1–10 and cause tags
const INCIDENT_SEVERITY: Record<string, { severity: number; causes: string[] }> = {
  Hurricane: { severity: 8, causes: ["disaster_relief"] },
  Typhoon: { severity: 8, causes: ["disaster_relief"] },
  Earthquake: { severity: 9, causes: ["disaster_relief"] },
  Tsunami: { severity: 9, causes: ["disaster_relief"] },
  Tornado: { severity: 7, causes: ["disaster_relief"] },
  Flood: { severity: 6, causes: ["disaster_relief"] },
  "Severe Storm": { severity: 6, causes: ["disaster_relief"] },
  "Severe Storms": { severity: 6, causes: ["disaster_relief"] },
  Wildfire: { severity: 7, causes: ["disaster_relief", "climate"] },
  "Winter Storm": { severity: 5, causes: ["disaster_relief"] },
  Drought: { severity: 5, causes: ["disaster_relief", "climate", "food_insecurity"] },
  "Snow": { severity: 4, causes: ["disaster_relief"] },
  Mudslide: { severity: 6, causes: ["disaster_relief"] },
  Landslide: { severity: 6, causes: ["disaster_relief"] },
  "Chemical": { severity: 7, causes: ["disaster_relief"] },
  "Toxic Substances": { severity: 6, causes: ["disaster_relief"] },
  "Human Cause": { severity: 5, causes: ["disaster_relief"] },
  Other: { severity: 4, causes: ["disaster_relief"] },
};

// US state → region bucket used by DonorRule geoPreference
const STATE_REGIONS: Record<string, string[]> = {
  AL: ["southeast", "national"], FL: ["southeast", "national"],
  GA: ["southeast", "national"], MS: ["southeast", "national"],
  LA: ["southeast", "national"], SC: ["southeast", "national"],
  NC: ["southeast", "national"], TN: ["southeast", "national"],
  CA: ["west", "national"], OR: ["west", "national"],
  WA: ["west", "national"], NV: ["west", "national"],
  AZ: ["southwest", "national"], NM: ["southwest", "national"],
  TX: ["south", "national"], OK: ["south", "national"],
  NY: ["northeast", "national"], NJ: ["northeast", "national"],
  PA: ["northeast", "national"], CT: ["northeast", "national"],
  MA: ["northeast", "national"],
  IL: ["midwest", "national"], OH: ["midwest", "national"],
  MI: ["midwest", "national"], IN: ["midwest", "national"],
  MN: ["midwest", "national"], WI: ["midwest", "national"],
};

export function mapIncidentType(incidentType: string): {
  severity: number;
  causes: string[];
} {
  const match = Object.entries(INCIDENT_SEVERITY).find(([key]) =>
    incidentType.toLowerCase().includes(key.toLowerCase())
  );
  return match?.[1] ?? { severity: 4, causes: ["disaster_relief"] };
}

export function mapStateToRegions(state: string): string[] {
  return STATE_REGIONS[state] ?? ["national"];
}

export async function fetchRecentDeclarations(
  top = 50
): Promise<FemaDeclaration[]> {
  const cacheKey = `fema_declarations_${top}`;

  const cached = await db.femaCache.findUnique({ where: { cacheKey } });
  if (cached && new Date() < cached.expiresAt) {
    return JSON.parse(cached.data) as FemaDeclaration[];
  }

  const url = `${FEMA_BASE}?$orderby=declarationDate desc&$top=${top}&$format=json`;

  let data: FemaDeclaration[];
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`FEMA API error: ${response.status}`);
    const json = (await response.json()) as {
      DisasterDeclarationsSummaries: FemaDeclaration[];
    };
    data = json.DisasterDeclarationsSummaries;
  } catch (err) {
    console.warn("FEMA API fetch failed, using empty list:", err);
    return [];
  }

  const expiresAt = new Date(Date.now() + CACHE_TTL_HOURS * 60 * 60 * 1000);
  await db.femaCache.upsert({
    where: { cacheKey },
    create: { cacheKey, data: JSON.stringify(data), expiresAt },
    update: { data: JSON.stringify(data), fetchedAt: new Date(), expiresAt },
  });

  return data;
}
