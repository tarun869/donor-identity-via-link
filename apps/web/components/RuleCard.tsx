import type { DonorRule } from "../lib/api";

interface RuleCardProps {
  rule: DonorRule;
}

const CAUSE_LABELS: Record<string, string> = {
  disaster_relief: "Disaster Relief",
  food_insecurity: "Food Insecurity",
  climate: "Climate",
  global_health: "Global Health",
  education: "Education",
  animal_welfare: "Animal Welfare",
  housing: "Housing",
  civil_rights: "Civil Rights",
  arts_culture: "Arts & Culture",
  youth_development: "Youth Development",
};

const CONSTRAINT_LABELS: Record<string, string> = {
  verified_501c3: "Verified 501(c)3",
  high_charity_rating: "High Charity Rating",
  us_based: "US-based",
  transparent_financials: "Transparent Financials",
  low_overhead: "Low Overhead",
};

const GEO_LABELS: Record<string, string> = {
  local: "Local",
  regional: "Regional",
  national: "National",
  international: "International",
};

const STYLE_LABELS: Record<string, string> = {
  maximize_impact: "Maximize Impact",
  spread_widely: "Spread Widely",
  follow_news: "Follow the News",
  support_local: "Support Local",
};

export function RuleCard({ rule }: RuleCardProps) {
  return (
    <div className="card p-6 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-semibold text-stripe-dark text-lg">Giving Rule</h3>
          <p className="text-gray-400 text-sm">v{rule.version} · Approval required</p>
        </div>
        <span className="pill bg-[#E8F5E9] text-green-700 border-green-200">
          ● Active
        </span>
      </div>

      {/* Budget */}
      <div>
        <p className="section-label">Budget</p>
        <p className="text-2xl font-bold text-stripe-dark">
          ${rule.budget.amount.toLocaleString()}
          <span className="text-base font-normal text-gray-400 ml-1">
            / {rule.budget.frequency.replace("_", " ")}
          </span>
        </p>
      </div>

      {/* Causes */}
      <div>
        <p className="section-label">Causes</p>
        <div className="flex flex-wrap gap-2">
          {rule.causes.map((c) => (
            <span key={c} className="pill">
              {CAUSE_LABELS[c] ?? c}
            </span>
          ))}
        </div>
      </div>

      {/* Geography */}
      <div>
        <p className="section-label">Geography</p>
        <div className="flex flex-wrap gap-2">
          {rule.geoPreference.map((g) => (
            <span key={g} className="pill">
              {GEO_LABELS[g] ?? g}
            </span>
          ))}
        </div>
      </div>

      {/* Constraints */}
      {rule.constraints.length > 0 && (
        <div>
          <p className="section-label">Requirements</p>
          <div className="flex flex-wrap gap-2">
            {rule.constraints.map((c) => (
              <span key={c} className="pill bg-blue-50 text-blue-700 border-blue-200">
                ✓ {CONSTRAINT_LABELS[c] ?? c}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Triggers */}
      <div>
        <p className="section-label">Triggers</p>
        <div className="space-y-1.5">
          {rule.triggers.map((t, i) => (
            <div key={i} className="flex items-center gap-2 text-sm text-gray-600">
              {t.type === "scheduled" && (
                <>
                  <span className="text-stripe-purple">📅</span>
                  <span>
                    Monthly on the{" "}
                    <strong>{t.dayOfMonth}{ordinal(t.dayOfMonth)}</strong>
                  </span>
                </>
              )}
              {t.type === "natural_disaster" && (
                <>
                  <span className="text-stripe-pink">⚡</span>
                  <span>
                    Disaster alerts — severity{" "}
                    <strong>{t.minSeverity}+</strong>
                    {t.regions && t.regions.length > 0
                      ? ` in ${t.regions.join(", ")}`
                      : " (any region)"}
                  </span>
                </>
              )}
              {t.type === "policy_change" && (
                <>
                  <span className="text-gray-400">📋</span>
                  <span className="text-gray-400">Policy change (v2)</span>
                </>
              )}
              {t.type === "campaign_milestone" && (
                <>
                  <span className="text-gray-400">🎯</span>
                  <span className="text-gray-400">Campaign milestone (v2)</span>
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Style + Caps */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="section-label">Style</p>
          <p className="text-sm font-medium text-stripe-dark">
            {STYLE_LABELS[rule.style] ?? rule.style}
          </p>
        </div>
        <div>
          <p className="section-label">Caps</p>
          <p className="text-sm font-medium text-stripe-dark">
            ${rule.caps.perEvent}/event · ${rule.caps.perMonth}/month
          </p>
        </div>
      </div>

      {/* Notes */}
      {rule.notes && (
        <div className="pt-2 border-t border-stripe-border">
          <p className="section-label">Notes</p>
          <p className="text-sm text-gray-500 italic">&ldquo;{rule.notes}&rdquo;</p>
        </div>
      )}
    </div>
  );
}

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return s[(v - 20) % 10] ?? s[v] ?? s[0] ?? "th";
}
