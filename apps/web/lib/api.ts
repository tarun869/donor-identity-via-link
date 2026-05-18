/**
 * Typed fetch client for the Donor Identity API.
 * All requests go to NEXT_PUBLIC_API_URL (default: http://localhost:4242).
 */

const BASE_URL =
  process.env["NEXT_PUBLIC_API_URL"] ?? "http://localhost:4242";

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!res.ok) {
    const error = (await res.json().catch(() => ({
      error: { code: "UNKNOWN", message: res.statusText },
    }))) as { error: { code: string; message: string } };
    throw new ApiError(error.error.code, error.error.message, res.status);
  }

  return res.json() as Promise<T>;
}

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// ── Typed API methods ──────────────────────────────────────────────────────────

export interface Donor {
  id: string;
  name: string;
  email: string;
  stripeCustomerId?: string;
  createdAt: string;
}

export interface DonorRule {
  id: string;
  donorId: string;
  version: number;
  budget: { amount: number; currency: string; frequency: string };
  causes: string[];
  geoPreference: string[];
  constraints: string[];
  triggers: Array<
    | { type: "scheduled"; dayOfMonth: number }
    | { type: "natural_disaster"; minSeverity: number; regions?: string[] }
    | { type: "policy_change" }
    | { type: "campaign_milestone" }
  >;
  style: string;
  approvalRequired: boolean;
  caps: { perEvent: number; perMonth: number };
  notes?: string;
  active: boolean;
}

export interface Nonprofit {
  id: string;
  name: string;
  ein: string;
  causes: string[];
  state: string;
  description: string;
  verified501c3: boolean;
  charityRating: number;
  activeCampaign: boolean;
  activeCampaignLabel?: string;
  website?: string;
}

export interface TriggerEvent {
  id: string;
  donorRuleId: string;
  type: string;
  severity: number;
  location?: string;
  causeTags: string[];
  suggestedAmount: number;
  firedAt: string;
  rawPayload?: Record<string, unknown>;
}

export interface Decision {
  id: string;
  triggerEventId: string;
  nonprofitId: string;
  nonprofit: Nonprofit;
  score: number;
  amount: number;
  reason: string;
  scoreBreakdown: {
    relevance: number;
    geoMatch: number;
    verification: number;
    urgency: number;
    donorHistory: number;
    paymentCompat: number;
    total: number;
  };
}

export interface Approval {
  id: string;
  donorId: string;
  status: "pending" | "approved" | "rejected" | "executed";
  amount: number;
  reason: string;
  headline: string;
  stripeSessionUrl?: string;
  createdAt: string;
  donor: { id: string; name: string; email: string };
  decision: Decision;
  triggerEvent: TriggerEvent;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

// Donors
export const api = {
  donors: {
    list: () => request<{ donors: Donor[] }>("/donors"),
    get: (id: string) => request<{ donor: Donor }>(`/donors/${id}`),
    create: (data: { name: string; email: string }) =>
      request<{ donor: Donor }>("/donors", {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },

  rules: {
    list: (donorId: string) =>
      request<{ rules: DonorRule[] }>(`/donors/${donorId}/rules`),
    get: (donorId: string, ruleId: string) =>
      request<{ rule: DonorRule }>(`/donors/${donorId}/rules/${ruleId}`),
  },

  onboarding: {
    chat: (params: {
      donorId?: string;
      history: ChatMessage[];
      message: string;
    }) =>
      request<{ response: string; history: ChatMessage[]; isComplete: boolean }>(
        "/onboarding/chat",
        { method: "POST", body: JSON.stringify(params) }
      ),
    finalize: (params: { donorId: string; history: ChatMessage[] }) =>
      request<{ rule: DonorRule; ruleId: string }>("/onboarding/finalize", {
        method: "POST",
        body: JSON.stringify(params),
      }),
  },

  triggers: {
    list: (params?: { donorRuleId?: string; limit?: number }) => {
      const qs = params
        ? `?${new URLSearchParams(
            Object.fromEntries(
              Object.entries(params).filter(([, v]) => v !== undefined)
            ) as Record<string, string>
          )}`
        : "";
      return request<{ triggers: TriggerEvent[] }>(`/triggers${qs}`);
    },
    run: (params?: {
      donorRuleId?: string;
      incidentType?: string;
      state?: string;
      location?: string;
      declarationTitle?: string;
    }) =>
      request<{ message: string; triggerEventIds: string[] }>("/triggers/run", {
        method: "POST",
        body: JSON.stringify(params ?? {}),
      }),
  },

  approvals: {
    list: (params?: { donorId?: string; status?: string; limit?: number }) => {
      const qs = params
        ? `?${new URLSearchParams(
            Object.fromEntries(
              Object.entries(params)
                .filter(([, v]) => v !== undefined)
                .map(([k, v]) => [k, String(v)])
            )
          )}`
        : "";
      return request<{ approvals: Approval[] }>(`/approvals${qs}`);
    },
    get: (id: string) => request<{ approval: Approval }>(`/approvals/${id}`),
    approve: (id: string) =>
      request<{ approvalId: string; sessionId: string; sessionUrl: string }>(
        `/approvals/${id}/approve`,
        { method: "POST", body: JSON.stringify({}) }
      ),
    reject: (id: string) =>
      request<{ approval: Approval }>(`/approvals/${id}/reject`, {
        method: "POST",
        body: JSON.stringify({}),
      }),
  },
};
