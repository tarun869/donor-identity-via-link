"use client";

import { useEffect, useState } from "react";
import { StatCard } from "../../components/StatCard";
import { RuleCard } from "../../components/RuleCard";
import { ApprovalCard } from "../../components/ApprovalCard";
import { TriggerFeed } from "../../components/TriggerFeed";
import type { Donor, DonorRule, Approval, TriggerEvent } from "../../lib/api";
import { api } from "../../lib/api";

// Default to Robin (first seeded donor) for demo
const DEFAULT_DONOR_NAME = "Robin Chen";

export default function DashboardPage() {
  const [donors, setDonors] = useState<Donor[]>([]);
  const [selectedDonor, setSelectedDonor] = useState<Donor | null>(null);
  const [rule, setRule] = useState<DonorRule | null>(null);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [triggers, setTriggers] = useState<TriggerEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const { donors: allDonors } = await api.donors.list();
      setDonors(allDonors);

      const donor =
        allDonors.find((d) => d.name === DEFAULT_DONOR_NAME) ?? allDonors[0];
      if (!donor) return;

      setSelectedDonor(donor);
      await loadDonorData(donor.id);
    } catch {
      setError("Cannot connect to API. Make sure the backend is running on port 4242.");
    } finally {
      setLoading(false);
    }
  }

  async function loadDonorData(donorId: string) {
    const [rulesRes, approvalsRes, triggersRes] = await Promise.all([
      api.rules.list(donorId),
      api.approvals.list({ donorId }),
      api.triggers.list({ limit: 10 }),
    ]);

    setRule(rulesRes.rules[0] ?? null);
    setApprovals(approvalsRes.approvals);
    setTriggers(triggersRes.triggers);
  }

  async function switchDonor(donorId: string) {
    const donor = donors.find((d) => d.id === donorId);
    if (!donor) return;
    setSelectedDonor(donor);
    await loadDonorData(donorId);
  }

  function handleApprovalStatusChange(id: string, status: string) {
    setApprovals((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: status as Approval["status"] } : a))
    );
  }

  const pendingApprovals = approvals.filter((a) => a.status === "pending");
  const executedDonations = approvals.filter((a) => a.status === "executed");
  const totalDonated = executedDonations.reduce((sum, a) => sum + a.amount, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-2 border-stripe-purple border-t-transparent rounded-full mx-auto mb-3" />
          <p className="text-gray-400 text-sm">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <div className="text-4xl mb-4">⚠️</div>
        <h2 className="text-xl font-semibold text-stripe-dark mb-2">API not reachable</h2>
        <p className="text-gray-500 text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-stripe-dark">
            {selectedDonor?.name ?? "Donor"}&apos;s Dashboard
          </h1>
          <p className="text-gray-400 text-sm mt-0.5">
            Programmable giving — approval-required mode
          </p>
        </div>

        {donors.length > 1 && (
          <select
            value={selectedDonor?.id ?? ""}
            onChange={(e) => void switchDonor(e.target.value)}
            className="border border-stripe-border rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-stripe-purple"
          >
            {donors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Total donated"
          value={`$${totalDonated.toFixed(0)}`}
          sub="all time"
          accent="green"
        />
        <StatCard
          label="Pending approvals"
          value={pendingApprovals.length}
          sub="awaiting your tap"
          accent="pink"
        />
        <StatCard
          label="Triggers fired"
          value={triggers.length}
          sub="last 10 shown"
          accent="purple"
        />
        <StatCard
          label="Rule version"
          value={rule ? `v${rule.version}` : "—"}
          sub={rule ? `${rule.causes.length} causes` : "No rule yet"}
          accent="cyan"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Left: Rule card */}
        <div className="lg:col-span-1">
          <h2 className="font-semibold text-stripe-dark mb-4">Your Giving Rule</h2>
          {rule ? (
            <RuleCard rule={rule} />
          ) : (
            <div className="card p-8 text-center text-gray-400">
              <p className="mb-3">No rule yet.</p>
              <a href="/onboarding" className="btn-primary text-sm">
                Set up my rule
              </a>
            </div>
          )}
        </div>

        {/* Right: Approvals + triggers */}
        <div className="lg:col-span-2 space-y-8">
          {/* Pending approvals */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-stripe-dark">
                Pending Approvals
                {pendingApprovals.length > 0 && (
                  <span className="ml-2 inline-flex items-center justify-center w-5 h-5 rounded-full bg-stripe-pink text-white text-xs font-bold">
                    {pendingApprovals.length}
                  </span>
                )}
              </h2>
              <a href="/approvals" className="text-sm text-stripe-purple hover:underline">
                View all
              </a>
            </div>

            {pendingApprovals.length === 0 ? (
              <div className="card p-8 text-center text-gray-400 text-sm">
                No pending approvals. Fire a trigger from the Admin panel to see one.
              </div>
            ) : (
              <div className="space-y-4">
                {pendingApprovals.map((a) => (
                  <ApprovalCard
                    key={a.id}
                    approval={a}
                    onStatusChange={handleApprovalStatusChange}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Trigger feed */}
          <div>
            <h2 className="font-semibold text-stripe-dark mb-4">Recent Triggers</h2>
            <TriggerFeed triggers={triggers} />
          </div>
        </div>
      </div>
    </div>
  );
}
