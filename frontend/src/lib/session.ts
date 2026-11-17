import { cookies } from "next/headers";
import { API_BASE, TOKEN_KEY } from "./config";
import { normalizeRole, type SessionUser } from "./auth";

/** Server-side session check: forwards the bearer token to the API's /api/auth/me. */
export async function resolveSession(): Promise<SessionUser | null> {
  const token = (await cookies()).get(TOKEN_KEY)?.value;
  if (!token) return null;
  try {
    const res = await fetch(`${API_BASE}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()).data as SessionUser;
    if (data && data.role) {
      data.role = normalizeRole(data.role);
    }
    return data;
  } catch {
    return null;
  }
}
export async function ensureSeededIfLocal() { /* the ASP.NET backend seeds its own database */ }
