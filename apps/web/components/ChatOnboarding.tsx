"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "./Button";
import { RuleCard } from "./RuleCard";
import type { ChatMessage, DonorRule } from "../lib/api";
import { api } from "../lib/api";

const DEMO_DONOR_ID = "demo-donor";

export function ChatOnboarding() {
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [rule, setRule] = useState<DonorRule | null>(null);
  const [donorId] = useState(() => `donor-${Date.now()}`);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Kick off conversation on mount
  useEffect(() => {
    void startConversation();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history]);

  async function startConversation() {
    setLoading(true);
    try {
      // Create donor first
      await api.donors.create({ name: "New Donor", email: `${donorId}@example.com` });

      const result = await api.onboarding.chat({
        history: [],
        message: "Hello, I'd like to set up my giving preferences.",
      });
      setHistory(result.history);
      setIsComplete(result.isComplete);
    } catch {
      setError("Failed to start conversation. Make sure the API is running.");
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  async function sendMessage() {
    if (!input.trim() || loading) return;

    const message = input.trim();
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const result = await api.onboarding.chat({ history, message });
      setHistory(result.history);
      setIsComplete(result.isComplete);
    } catch {
      setError("Failed to send message.");
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  async function finalize() {
    setFinalizing(true);
    setError(null);
    try {
      const result = await api.onboarding.finalize({ donorId, history });
      setRule(result.rule);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create rule.");
    } finally {
      setFinalizing(false);
    }
  }

  if (rule) {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <div className="text-4xl mb-3">✅</div>
          <h2 className="text-2xl font-bold text-stripe-dark">Your giving rule is set!</h2>
          <p className="text-gray-500 mt-1">
            Here&apos;s what we captured. You can edit it any time from your dashboard.
          </p>
        </div>
        <RuleCard rule={rule} />
        <div className="flex gap-3 justify-center">
          <a href="/dashboard" className="btn-primary">
            Go to Dashboard
          </a>
          <button
            onClick={() => {
              setRule(null);
              setHistory([]);
              setIsComplete(false);
              void startConversation();
            }}
            className="btn-ghost"
          >
            Start over
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Chat messages */}
      <div className="bg-stripe-light rounded-xl p-4 min-h-80 max-h-96 overflow-y-auto space-y-3">
        {history.length === 0 && (
          <div className="flex items-center justify-center h-40">
            <div className="text-center text-gray-400">
              <div className="animate-spin w-6 h-6 border-2 border-stripe-purple border-t-transparent rounded-full mx-auto mb-2" />
              <p className="text-sm">Starting conversation...</p>
            </div>
          </div>
        )}

        {history.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-stripe-purple text-white rounded-br-sm"
                  : "bg-white text-stripe-dark shadow-sm border border-stripe-border rounded-bl-sm"
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {loading && history.length > 0 && (
          <div className="flex justify-start">
            <div className="bg-white border border-stripe-border rounded-2xl rounded-bl-sm px-4 py-2.5">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
                    style={{ animationDelay: `${i * 150}ms` }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      {!isComplete ? (
        <div className="flex gap-2">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void sendMessage()}
            placeholder="Type your message..."
            disabled={loading}
            className="flex-1 border border-stripe-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-stripe-purple bg-white disabled:opacity-50"
          />
          <Button
            onClick={() => void sendMessage()}
            loading={loading}
            disabled={!input.trim()}
          >
            Send
          </Button>
        </div>
      ) : (
        <div className="text-center space-y-3">
          <p className="text-sm text-gray-500">
            I have enough information to create your giving rule.
          </p>
          <Button
            variant="green"
            size="lg"
            onClick={() => void finalize()}
            loading={finalizing}
          >
            Confirm my giving rule
          </Button>
        </div>
      )}

      {error && <p className="text-xs text-red-500 text-center">{error}</p>}
    </div>
  );
}
