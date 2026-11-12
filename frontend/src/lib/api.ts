import { tokenStore } from "@/lib/auth/token";
import type { AssistanceRequest, CreateAssistanceRequest } from "@/types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Typed fetch client with JWT Bearer authentication */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = tokenStore.get();
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) throw new ApiError(res.status, await res.text());
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

export const assistanceRequestsApi = {
  list: () => apiFetch<AssistanceRequest[]>("/api/assistancerequests"),
  create: (body: CreateAssistanceRequest) =>
    apiFetch<AssistanceRequest>("/api/assistancerequests", { method: "POST", body: JSON.stringify(body) }),
};
