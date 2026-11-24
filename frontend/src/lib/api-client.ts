"use client";
import { useCallback, useEffect, useState } from "react";
import { API_BASE, API_MODE, TOKEN_KEY } from "./config";

export const getToken = () => (typeof window === "undefined" ? null : window.localStorage.getItem(TOKEN_KEY));
export function saveToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token);
    document.cookie = `${TOKEN_KEY}=${token}; path=/; max-age=${60 * 60 * 12}; SameSite=Lax`;
  } else {
    window.localStorage.removeItem(TOKEN_KEY);
    document.cookie = `${TOKEN_KEY}=; path=/; max-age=0`;
  }
}

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function api<T = unknown>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const token = API_MODE ? getToken() : null;
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...rest,
      headers: { ...(json !== undefined ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(rest.headers ?? {}) },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch (err) {
    if ((err as Error)?.message?.includes("Failed to fetch") || (err as Error)?.name === "TypeError") {
      throw new Error(`Cannot connect to backend API server at ${API_BASE}. Please ensure your backend is running ('dotnet run').`);
    }
    throw err;
  }
  const body = await res.json().catch(() => ({}));
  if (res.status === 401 && API_MODE && typeof window !== "undefined" && !path.startsWith("/api/auth/")) {
    const isCitizenOrPublic =
      window.location.pathname.startsWith("/portal") ||
      window.location.pathname === "/" ||
      window.location.pathname.startsWith("/inquiries") ||
      window.location.pathname.startsWith("/campaigns") ||
      window.location.pathname.startsWith("/news") ||
      window.location.pathname.startsWith("/contacts") ||
      window.location.pathname.startsWith("/agencies") ||
      Boolean(window.localStorage.getItem("sl_dms_google_user"));

    if (!isCitizenOrPublic) {
      saveToken(null);
      window.location.href = "/login";
    }
  }
  if (!res.ok) throw new ApiError(body.error ?? `Request failed (${res.status})`, res.status, body.details);
  return body.data as T;
}

export function useApi<T>(path: string | null, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    try {
      setData(await api<T>(path));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [path]);
  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload, ...deps]);
  return { data, error, loading, reload, setData };
}

export const fmtDate = (d: string | Date | null | undefined) => (d ? new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—");
export const fmtAgo = (d: string | Date | null | undefined) => {
  if (!d) return "—";
  const ms = Date.now() - new Date(d).getTime();
  const m = Math.round(ms / 60000);
  if (Math.abs(m) < 60) return m >= 0 ? `${m}m ago` : `in ${-m}m`;
  const h = Math.round(m / 60);
  if (Math.abs(h) < 48) return h >= 0 ? `${h}h ago` : `in ${-h}h`;
  const dd = Math.round(h / 24);
  return dd >= 0 ? `${dd}d ago` : `in ${-dd}d`;
};
export const money = (n: number | null | undefined, cur = "USD") => new Intl.NumberFormat(undefined, { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(n ?? 0);

/** Login/register response differs between backends: ASP.NET returns { user, token }, Next returns the session. */
export async function authenticate(path: "/api/auth/login" | "/api/auth/register", payload: unknown) {
  const d = await api<{ user?: { role: string }; token?: string; role?: string }>(path, { method: "POST", json: payload });
  if (d.token) saveToken(d.token);
  return (d.user ?? d) as { role: string };
}
export async function signOut() {
  try { await api("/api/auth/logout", { method: "POST" }); } catch {}
  saveToken(null);
}
