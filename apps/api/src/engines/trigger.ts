/**
 * Trigger Engine — §4.2 of the Stripe Item #10 feature report.
 *
 * Watches for events that match a donor's rules and emits TriggerEvents.
 * MVP supports two trigger sources:
 *   1. Scheduled (monthly recurring date)
 *   2. FEMA disaster declarations (real public API, cached 12h)
 *
 * Events are persisted to the DB and passed to the Decision Engine.
 */

import cron from "node-cron";
import { db } from "../lib/db.js";
import { fetchRecentDeclarations, mapIncidentType, mapStateToRegions } from "../lib/fema.js";
import { runDecisionEngine } from "./decision.js";
import { env } from "../env.js";

// Internal event bus — lightweight, in-process
type TriggerListener = (triggerEventId: string) => void;
const listeners: TriggerListener[] = [];

export function onTrigger(cb: TriggerListener) {
  listeners.push(cb);
}

function emit(triggerEventId: string) {
  for (const cb of listeners) {
    cb(triggerEventId);
  }
}

// ── Scheduled poller ──────────────────────────────────────────────────────────

export function startScheduledPoller() {
  // Check every minute in dev; use day-of-month comparison
  cron.schedule("* * * * *", async () => {
    const today = new Date().getDate();
    try {
      await checkScheduledTriggers(today);
    } catch (err) {
      console.error("[ScheduledPoller] Error:", err);
    }
  });
  console.log("[ScheduledPoller] Started — checking every minute");
}

async function checkScheduledTriggers(dayOfMonth: number) {
  const rules = await db.donorRule.findMany({ where: { active: true } });

  for (const rule of rules) {
    const triggers = JSON.parse(rule.triggers) as Array<{
      type: string;
      dayOfMonth?: number;
    }>;

    const scheduledTrigger = triggers.find(
      (t) => t.type === "scheduled" && t.dayOfMonth === dayOfMonth
    );
    if (!scheduledTrigger) continue;

    // Idempotent: don't emit twice in the same month
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const existing = await db.triggerEvent.findFirst({
      where: {
        donorRuleId: rule.id,
        type: "scheduled",
        firedAt: { gte: monthStart },
      },
    });
    if (existing) continue;

    const budget = JSON.parse(rule.budget) as { amount: number };
    const event = await db.triggerEvent.create({
      data: {
        donorRuleId: rule.id,
        type: "scheduled",
        severity: 5,
        causeTags: rule.causes,
        suggestedAmount: budget.amount,
        rawPayload: JSON.stringify({ dayOfMonth }),
      },
    });

    console.log(`[ScheduledPoller] Fired trigger for rule ${rule.id}`);
    void runDecisionEngine(event.id).then(() => emit(event.id));
  }
}

// ── FEMA poller ───────────────────────────────────────────────────────────────

export function startFemaPoller() {
  const intervalMs = env.FEMA_POLL_INTERVAL_MINUTES * 60 * 1000;
  const run = async () => {
    try {
      await checkFemaDeclarations();
    } catch (err) {
      console.error("[FemaPoller] Error:", err);
    }
  };

  void run(); // Run immediately on startup
  setInterval(run, intervalMs);
  console.log(
    `[FemaPoller] Started — polling every ${env.FEMA_POLL_INTERVAL_MINUTES} minutes`
  );
}

async function checkFemaDeclarations() {
  const declarations = await fetchRecentDeclarations(50);
  const rules = await db.donorRule.findMany({ where: { active: true } });

  for (const decl of declarations) {
    const { severity, causes } = mapIncidentType(decl.incidentType);
    const regions = mapStateToRegions(decl.state);

    for (const rule of rules) {
      const triggers = JSON.parse(rule.triggers) as Array<{
        type: string;
        minSeverity?: number;
        regions?: string[];
      }>;

      const disasterTrigger = triggers.find((t) => t.type === "natural_disaster");
      if (!disasterTrigger) continue;
      if (severity < (disasterTrigger.minSeverity ?? 1)) continue;

      // Region filter
      if (disasterTrigger.regions && disasterTrigger.regions.length > 0) {
        const overlap = disasterTrigger.regions.some((r) => regions.includes(r));
        if (!overlap) continue;
      }

      // Idempotent on FEMA disaster number
      const existing = await db.triggerEvent.findFirst({
        where: {
          donorRuleId: rule.id,
          rawPayload: { contains: String(decl.disasterNumber) },
        },
      });
      if (existing) continue;

      const caps = JSON.parse(rule.caps) as { perEvent: number };
      const suggestedAmount = Math.min(caps.perEvent, severity * 5);

      const event = await db.triggerEvent.create({
        data: {
          donorRuleId: rule.id,
          type: "natural_disaster",
          severity,
          location: `${decl.designatedArea}, ${decl.state}`,
          causeTags: JSON.stringify(causes),
          suggestedAmount,
          rawPayload: JSON.stringify(decl),
        },
      });

      console.log(
        `[FemaPoller] Fired disaster trigger: ${decl.declarationTitle} → rule ${rule.id}`
      );
      void runDecisionEngine(event.id).then(() => emit(event.id));
    }
  }
}

// ── Manual / synthetic trigger (for demo) ────────────────────────────────────

export async function fireSyntheticDisaster(params: {
  donorRuleId?: string;
  incidentType: string;
  state: string;
  location: string;
  declarationTitle: string;
}): Promise<{ triggerEventIds: string[] }> {
  const { severity, causes } = mapIncidentType(params.incidentType);
  const regions = mapStateToRegions(params.state);

  const whereClause = params.donorRuleId
    ? [await db.donorRule.findUniqueOrThrow({ where: { id: params.donorRuleId } })]
    : await db.donorRule.findMany({ where: { active: true } });

  const eventIds: string[] = [];

  for (const rule of whereClause) {
    const caps = JSON.parse(rule.caps) as { perEvent: number };
    const suggestedAmount = Math.min(caps.perEvent, severity * 5);

    const event = await db.triggerEvent.create({
      data: {
        donorRuleId: rule.id,
        type: "natural_disaster",
        severity,
        location: params.location,
        causeTags: JSON.stringify(causes),
        suggestedAmount,
        rawPayload: JSON.stringify({
          synthetic: true,
          incidentType: params.incidentType,
          state: params.state,
          regions,
          declarationTitle: params.declarationTitle,
        }),
      },
    });

    eventIds.push(event.id);
    void runDecisionEngine(event.id).then(() => emit(event.id));
  }

  return { triggerEventIds: eventIds };
}

export function startAllPollers() {
  startScheduledPoller();
  startFemaPoller();
}
