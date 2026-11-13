import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import AppShell from "@/components/shell";
import { ensureSeededIfLocal, resolveSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AuthedLayout({ children }: { children: ReactNode }) {
  await ensureSeededIfLocal();
  const user = await resolveSession();
  if (!user) redirect("/login");
  return <AppShell user={user}>{children}</AppShell>;
}
