"use client";

import { useEffect, useState } from "react";
import { ApprovalCard } from "../../components/ApprovalCard";
import type { Approval } from "../../lib/api";
import { api } from "../../lib/api";

export default function ApprovalsPage() {
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "pending" | "executed" | "rejected">("all");

  useEffect(() => {
    void loadApprovals();
  }, []);

  async function loadApprovals() {
    setLoading(true);
    try {
      const res = await api.approvals.list({ limit: 50 });
      setApprovals(res.approvals);
    } finally {
      setLoading(false);
    }
  }

  function handleStatusChange(id: string, status: string) {
    setApprovals((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: status as Approval["status"] } : a))
    );
  }

  const filtered =
    filter === "all" ? approvals : approvals.filter((a) => a.status === filter);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-stripe-dark">Approvals</h1>
        <p className="text-gray-400 text-sm mt-1">
          Every triggered donation appears here for your review before any payment is made.
        </p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6 border-b border-stripe-border pb-4">
        {(["all", "pending", "executed", "rejected"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors capitalize ${
              filter === f
                ? "bg-stripe-purple text-white"
                : "text-gray-500 hover:text-stripe-dark"
            }`}
          >
            {f}
            <span className="ml-1.5 text-xs opacity-70">
              ({f === "all" ? approvals.length : approvals.filter((a) => a.status === f).length})
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-16">
          <div className="animate-spin w-6 h-6 border-2 border-stripe-purple border-t-transparent rounded-full mx-auto" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center text-gray-400">
          <p className="text-lg mb-2">No {filter === "all" ? "" : filter} approvals yet</p>
          <p className="text-sm">
            Fire a synthetic trigger from the{" "}
            <a href="/admin" className="text-stripe-purple hover:underline">
              Admin panel
            </a>{" "}
            to see one appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((a) => (
            <ApprovalCard key={a.id} approval={a} onStatusChange={handleStatusChange} />
          ))}
        </div>
      )}
    </div>
  );
}
