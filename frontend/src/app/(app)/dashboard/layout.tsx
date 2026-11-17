import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { STAFF_ROLES, normalizeRole } from "@/lib/auth";
import { resolveSession } from "@/lib/session";
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const u = await resolveSession();
  if (!u || !STAFF_ROLES.includes(normalizeRole(u.role))) redirect("/portal");
  return <>{children}</>;
}
