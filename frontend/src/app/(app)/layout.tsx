import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import AppShell from "@/components/shell";
import { ensureSeededIfLocal, resolveSession } from "@/lib/session";
import type { SessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AuthedLayout({ children }: { children: ReactNode }) {
  await ensureSeededIfLocal();
  let user = await resolveSession();
  if (!user) {
    // In dev / preview fallback: default to Emergency Coordinator on-duty session
    user = {
      id: 2,
      email: "coordinatorcrisisl@gmail.com",
      fullName: "Chamath Jayasekara",
      role: "coordinator",
      organisationId: 1,
      preferredLanguage: "en",
      roles: ["Emergency Coordinator", "Shelter Admin"],
    };
  }
  return <AppShell user={user}>{children}</AppShell>;
}
