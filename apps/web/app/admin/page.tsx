"use client";

import { useState } from "react";
import { Button } from "../../components/Button";
import { api } from "../../lib/api";

const PRESETS = [
  {
    label: "Hurricane (FL)",
    incidentType: "Hurricane",
    state: "FL",
    location: "Miami-Dade County, FL",
    declarationTitle: "HURRICANE RELIEF — SOUTH FLORIDA",
  },
  {
    label: "Earthquake (CA)",
    incidentType: "Earthquake",
    state: "CA",
    location: "Los Angeles County, CA",
    declarationTitle: "EARTHQUAKE — SOUTHERN CALIFORNIA",
  },
  {
    label: "Wildfire (CA)",
    incidentType: "Wildfire",
    state: "CA",
    location: "San Diego County, CA",
    declarationTitle: "WILDFIRE DISASTER — SAN DIEGO",
  },
  {
    label: "Severe Storm (TX)",
    incidentType: "Severe Storm",
    state: "TX",
    location: "Harris County, TX",
    declarationTitle: "SEVERE STORM — HOUSTON METRO",
  },
];

export default function AdminPage() {
  const [result, setResult] = useState<{
    message: string;
    triggerEventIds: string[];
  } | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function fireTrigger(preset: (typeof PRESETS)[0]) {
    setLoading(preset.label);
    setResult(null);
    setError(null);

    try {
      const res = await api.triggers.run(preset);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fire trigger");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 bg-yellow-50 text-yellow-700 border border-yellow-200 px-3 py-1.5 rounded-full text-xs font-medium mb-4">
          ⚠ Demo-only panel
        </div>
        <h1 className="text-2xl font-bold text-stripe-dark">Admin Panel</h1>
        <p className="text-gray-400 text-sm mt-1">
          Fire synthetic disaster events for all active donor rules. Approvals will appear
          on the dashboard immediately.
        </p>
      </div>

      {/* Synthetic trigger buttons */}
      <div className="card p-6 mb-6">
        <h2 className="font-semibold text-stripe-dark mb-4">
          Fire a Synthetic Disaster Trigger
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {PRESETS.map((preset) => (
            <Button
              key={preset.label}
              variant="outline"
              onClick={() => void fireTrigger(preset)}
              loading={loading === preset.label}
              disabled={loading !== null}
            >
              ⚡ {preset.label}
            </Button>
          ))}
        </div>

        {result && (
          <div className="mt-4 bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="text-green-700 font-medium text-sm">{result.message}</p>
            <p className="text-green-600 text-xs mt-1">
              {result.triggerEventIds.length} trigger event(s) fired →{" "}
              <a href="/approvals" className="underline">
                View approvals
              </a>
            </p>
          </div>
        )}

        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}
      </div>

      {/* Links */}
      <div className="card p-6">
        <h2 className="font-semibold text-stripe-dark mb-4">Quick Links</h2>
        <div className="space-y-2 text-sm">
          <a
            href="http://localhost:4242/health"
            target="_blank"
            rel="noopener noreferrer"
            className="block text-stripe-purple hover:underline"
          >
            API Health Check →
          </a>
          <a
            href="http://localhost:4242/donors"
            target="_blank"
            rel="noopener noreferrer"
            className="block text-stripe-purple hover:underline"
          >
            GET /donors →
          </a>
          <a
            href="http://localhost:4242/approvals"
            target="_blank"
            rel="noopener noreferrer"
            className="block text-stripe-purple hover:underline"
          >
            GET /approvals →
          </a>
          <a
            href="http://localhost:4242/triggers"
            target="_blank"
            rel="noopener noreferrer"
            className="block text-stripe-purple hover:underline"
          >
            GET /triggers →
          </a>
        </div>
      </div>

      <div className="mt-6 text-xs text-gray-400 text-center">
        Stripe webhook listener:{" "}
        <code className="bg-stripe-light px-2 py-0.5 rounded font-mono">
          stripe listen --forward-to localhost:4242/webhooks/stripe
        </code>
      </div>
    </div>
  );
}
