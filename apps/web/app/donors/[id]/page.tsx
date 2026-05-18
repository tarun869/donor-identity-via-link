"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { RuleCard } from "../../../components/RuleCard";
import type { Donor, DonorRule } from "../../../lib/api";
import { api } from "../../../lib/api";

export default function DonorDetailPage() {
  const params = useParams();
  const id = params?.["id"] as string;
  const [donor, setDonor] = useState<Donor | null>(null);
  const [rules, setRules] = useState<DonorRule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    void (async () => {
      const [donorRes, rulesRes] = await Promise.all([
        api.donors.get(id),
        api.rules.list(id),
      ]);
      setDonor(donorRes.donor);
      setRules(rulesRes.rules);
      setLoading(false);
    })();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin w-6 h-6 border-2 border-stripe-purple border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!donor) {
    return (
      <div className="text-center py-24">
        <p className="text-gray-400">Donor not found.</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="card p-6 mb-8">
        <h1 className="text-2xl font-bold text-stripe-dark">{donor.name}</h1>
        <p className="text-gray-400 text-sm mt-1">{donor.email}</p>
        {donor.stripeCustomerId && (
          <p className="text-xs text-gray-400 mt-1 font-mono">
            Stripe: {donor.stripeCustomerId}
          </p>
        )}
      </div>

      <h2 className="font-semibold text-stripe-dark mb-4">
        Giving Rules ({rules.length})
      </h2>

      {rules.length === 0 ? (
        <div className="card p-8 text-center text-gray-400">
          No rules yet.{" "}
          <a href="/onboarding" className="text-stripe-purple hover:underline">
            Set one up
          </a>
        </div>
      ) : (
        <div className="space-y-4">
          {rules.map((rule) => (
            <div key={rule.id}>
              <RuleCard rule={rule} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
