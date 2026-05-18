import type { TriggerEvent } from "../lib/api";

interface TriggerFeedProps {
  triggers: TriggerEvent[];
}

const SEVERITY_LABEL: Record<number, string> = {
  9: "Critical",
  8: "High",
  7: "High",
  6: "Moderate",
  5: "Moderate",
  4: "Low",
  3: "Low",
};

export function TriggerFeed({ triggers }: TriggerFeedProps) {
  if (triggers.length === 0) {
    return (
      <div className="card p-8 text-center text-gray-400 text-sm">
        No trigger events yet. Fire a synthetic disaster from the Admin panel.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {triggers.map((t) => (
        <div key={t.id} className="card p-4 flex items-center gap-4">
          <div
            className={`w-2 h-2 rounded-full flex-shrink-0 ${
              t.type === "natural_disaster" ? "bg-stripe-pink" : "bg-stripe-purple"
            }`}
          />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-stripe-dark truncate">
              {t.type === "natural_disaster"
                ? `Disaster: ${t.location ?? "Unknown location"}`
                : "Scheduled donation"}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">
              Severity {t.severity} ·{" "}
              {SEVERITY_LABEL[t.severity] ?? "Unknown"} ·{" "}
              {new Date(t.firedAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </p>
          </div>
          <div className="text-sm font-semibold text-stripe-dark flex-shrink-0">
            ${t.suggestedAmount.toFixed(0)}
          </div>
        </div>
      ))}
    </div>
  );
}
