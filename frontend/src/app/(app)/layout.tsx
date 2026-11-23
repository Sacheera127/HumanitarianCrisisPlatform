import type { ReactNode } from "react";
import AppShell from "@/components/shell";
import { ensureSeededIfLocal, resolveSession } from "@/lib/session";
import type { SessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AuthedLayout({ children }: { children: ReactNode }) {
  await ensureSeededIfLocal();
  let user = await resolveSession();
  if (!user) {
    // Default safe citizen session if not authenticated on server
    user = {
      id: 0,
      email: "citizen@sl-dms.gov.lk",
      fullName: "Citizen Responder",
      role: "citizen",
      organisationId: null,
      preferredLanguage: "en",
      roles: ["citizen"],
    };
  }
  return <AppShell user={user}>{children}</AppShell>;
}
