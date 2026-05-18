"use client";

import { useState } from "react";
import { Button } from "./Button";
import { ConfidenceBadge } from "./ConfidenceBadge";
import type { Approval } from "../lib/api";
import { api } from "../lib/api";

interface ApprovalCardProps {
  approval: Approval;
  onStatusChange?: (id: string, status: string) => void;
}

export function ApprovalCard({ approval, onStatusChange }: ApprovalCardProps) {
  const [loading, setLoading] = useState<"approve" | "reject" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isDisaster = approval.triggerEvent.type === "natural_disaster";
  const borderColor = isDisaster ? "border-stripe-pink" : "border-stripe-purple";

  async function handleApprove() {
    setLoading("approve");
    setError(null);
    try {
      const result = await api.approvals.approve(approval.id);
      if (result.sessionUrl) {
        window.location.href = result.sessionUrl;
      }
      onStatusChange?.(approval.id, "approved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to approve");
      setLoading(null);
    }
  }

  async function handleReject() {
    setLoading("reject");
    setError(null);
    try {
      await api.approvals.reject(approval.id);
      onStatusChange?.(approval.id, "rejected");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reject");
      setLoading(null);
    }
  }

  const isPending = approval.status === "pending";

  return (
    <div className={`card border-l-4 ${borderColor} p-6`}>
      {/* Trigger badge */}
      <div className="flex items-center gap-2 mb-3">
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${
            isDisaster
              ? "bg-red-50 text-red-700 border border-red-200"
              : "bg-purple-50 text-stripe-purple border border-purple-200"
          }`}
        >
          {isDisaster ? "⚡ Disaster Alert" : "📅 Scheduled"}
          {approval.triggerEvent.location && ` · ${approval.triggerEvent.location}`}
        </span>

        <span className="text-xs text-gray-400">
          {new Date(approval.createdAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      </div>

      {/* Headline */}
      <h3 className="text-stripe-dark font-semibold text-lg mb-2 leading-snug">
        {approval.headline}
      </h3>

      {/* Reason */}
      <p className="text-gray-500 text-sm mb-4 leading-relaxed">
        {approval.reason}
      </p>

      {/* Nonprofit info */}
      <div className="bg-stripe-light rounded-lg p-3 mb-4 flex items-center justify-between">
        <div>
          <p className="font-medium text-stripe-dark text-sm">
            {approval.decision.nonprofit.name}
          </p>
          <p className="text-xs text-gray-400">
            EIN {approval.decision.nonprofit.ein} ·{" "}
            {approval.decision.nonprofit.state}
            {approval.decision.nonprofit.verified501c3 && " · ✓ 501(c)3"}
          </p>
        </div>
        <ConfidenceBadge score={approval.decision.score} />
      </div>

      {/* Amount */}
      <div className="flex items-center justify-between mb-4">
        <span className="text-gray-500 text-sm">Donation amount</span>
        <span className="text-2xl font-bold text-stripe-dark">
          ${approval.amount.toFixed(0)}
        </span>
      </div>

      {/* Actions */}
      {isPending ? (
        <div className="flex gap-3">
          <Button
            variant="green"
            onClick={handleApprove}
            loading={loading === "approve"}
            disabled={loading !== null}
            className="flex-1"
          >
            Approve & Pay with Link
          </Button>
          <Button
            variant="ghost"
            onClick={handleReject}
            loading={loading === "reject"}
            disabled={loading !== null}
          >
            Reject
          </Button>
        </div>
      ) : (
        <div
          className={`rounded-lg px-4 py-2 text-sm font-medium text-center ${
            approval.status === "executed"
              ? "bg-green-50 text-green-700"
              : approval.status === "approved"
              ? "bg-blue-50 text-blue-700"
              : "bg-gray-50 text-gray-500"
          }`}
        >
          {approval.status === "executed" && "✓ Donation completed"}
          {approval.status === "approved" && "→ Payment in progress"}
          {approval.status === "rejected" && "✗ Declined"}
        </div>
      )}

      {error && (
        <p className="mt-2 text-xs text-red-500">{error}</p>
      )}
    </div>
  );
}
