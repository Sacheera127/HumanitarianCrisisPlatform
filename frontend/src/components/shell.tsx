"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { normalizeRole, type SessionUser } from "@/lib/auth";
import { api, fmtAgo, signOut } from "@/lib/api-client";
import { Badge } from "./ui";

type NavItem = { href: string; label: string; icon: string; roles: string[] };
const STAFF = ["coordinator", "case_manager", "admin", "logistics_manager", "shelter_admin", "volunteer_coordinator", "partner_officer"];
const GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Citizen",
    items: [
      { href: "/portal", label: "My Requests", icon: "📋", roles: ["citizen"] },
      { href: "/portal/new", label: "Request Assistance", icon: "🆘", roles: ["citizen"] },
      { href: "/portal/info", label: "Alerts & Shelters", icon: "📢", roles: ["citizen", "volunteer", "donor"] },
      { href: "/volunteer", label: "Volunteer Hub", icon: "🤝", roles: ["volunteer"] },
      { href: "/donor", label: "Donor Dashboard", icon: "💛", roles: ["donor"] },
    ],
  },
  {
    title: "Operations",
    items: [
      { href: "/dashboard", label: "Command Centre", icon: "🎯", roles: STAFF },
      { href: "/dashboard/ai", label: "AI Governance", icon: "🧠", roles: ["coordinator", "case_manager", "admin"] },
      { href: "/dashboard/map", label: "Operational Map", icon: "🗺️", roles: STAFF },
      { href: "/dashboard/analytics", label: "Analytics", icon: "📈", roles: STAFF },
    ],
  },
  {
    title: "Field management",
    items: [
      { href: "/dashboard/resources", label: "Resources & Logistics", icon: "📦", roles: ["logistics_manager", "coordinator", "admin", "partner_officer", "case_manager"] },
      { href: "/dashboard/shelters", label: "Shelters", icon: "🏠", roles: ["shelter_admin", "coordinator", "admin", "case_manager"] },
      { href: "/dashboard/volunteers", label: "Volunteers", icon: "🧑‍🚒", roles: ["volunteer_coordinator", "coordinator", "admin", "case_manager"] },
      { href: "/dashboard/donations", label: "Donations", icon: "💳", roles: ["coordinator", "admin", "logistics_manager", "partner_officer"] },
    ],
  },
  {
    title: "System",
    items: [{ href: "/dashboard/admin", label: "Administration", icon: "⚙️", roles: ["admin", "coordinator"] }],
  },
];

export const ROLE_LABEL: Record<string, string> = {
  citizen: "Affected Person", coordinator: "Emergency Coordinator", case_manager: "Case Manager", logistics_manager: "Logistics Manager", shelter_admin: "Shelter Administrator", volunteer_coordinator: "Volunteer Coordinator", volunteer: "Volunteer", donor: "Donor", partner_officer: "Partner Organisation Officer", admin: "System Administrator",
};

interface Notification { id: number; title: string; body: string; channel: string; read: boolean; createdAt: string; status: string; language: string }

const initials = (n: string) => n.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

export default function AppShell({ user, children }: { user: SessionUser; children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const userRole = normalizeRole(user.role);
  const groups = GROUPS.map((g) => ({ ...g, items: g.items.filter((n) => n.roles.includes(userRole)) })).filter((g) => g.items.length);

  useEffect(() => {
    let alive = true;
    const load = () => api<Notification[]>("/api/notifications").then((n) => alive && setNotifs(n)).catch(() => {});
    load();
    const t = setInterval(load, 15000);
    return () => { alive = false; clearInterval(t); };
  }, [path]);
  useEffect(() => { setOpen(false); setNotifOpen(false); }, [path]);

  const unread = notifs.filter((n) => !n.read && n.channel === "in_app").length;
  async function logout() {
    await signOut();
    router.push("/login");
    router.refresh();
  }
  async function toggleNotifs() {
    setNotifOpen((o) => !o);
    if (unread) { await api("/api/notifications/read", { method: "POST" }); setNotifs((n) => n.map((x) => ({ ...x, read: true }))); }
  }
  const current = groups.flatMap((g) => g.items).find((n) => (n.href === "/dashboard" || n.href === "/portal" ? path === n.href : path.startsWith(n.href)));

  const Sidebar = (
    <div className="flex h-full flex-col bg-[radial-gradient(800px_300px_at_0%_0%,rgba(225,29,72,0.25),transparent_60%),linear-gradient(180deg,#0b1220_0%,#0f172a_100%)] text-slate-200">
      <div className="flex items-center gap-3 px-5 pb-4 pt-5">
        <span className="relative grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-rose-500 to-rose-700 text-xl font-bold text-white shadow-lg shadow-rose-900/40">+<span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0f172a]" /></span>
        <div>
          <p className="text-sm font-semibold leading-tight text-white">Crisis Coordination</p>
          <p className="text-[11px] text-slate-400">Humanitarian Aid Platform</p>
        </div>
      </div>
      <div className="px-3 pb-2">
        <Link
          href="/"
          className="flex items-center justify-between rounded-xl bg-white/5 hover:bg-white/10 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white transition ring-1 ring-white/10 group"
        >
          <span className="flex items-center gap-2">
            <span className="text-[#ff8c42] transition-transform group-hover:-translate-x-1">←</span>
            <span>Back to Home Website</span>
          </span>
          <span className="text-[10px] text-slate-400 font-medium">Public</span>
        </Link>
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4" aria-label="Main navigation">
        {groups.map((g) => (
          <div key={g.title}>
            <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">{g.title}</p>
            <ul className="space-y-0.5">
              {g.items.map((n) => {
                const active = n.href === "/dashboard" || n.href === "/portal" ? path === n.href : path.startsWith(n.href);
                return (
                  <li key={n.href}>
                    <Link href={n.href} className={`group relative flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] transition ${active ? "bg-white/10 font-semibold text-white shadow-inner" : "text-slate-300 hover:bg-white/5 hover:text-white"}`}>
                      {active && <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-rose-400 to-rose-600" />}
                      <span className={`grid h-7 w-7 place-items-center rounded-lg text-sm ${active ? "bg-white/10" : "bg-white/5 group-hover:bg-white/10"}`}>{n.icon}</span>
                      {n.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <a href="/api/docs" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] text-slate-400 hover:bg-white/5 hover:text-white"><span className="grid h-7 w-7 place-items-center rounded-lg bg-white/5 text-sm">📘</span>API Docs (OpenAPI) ↗</a>
      </nav>
      <div className="m-3 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-slate-600 to-slate-800 text-xs font-bold text-white ring-2 ring-white/10">{initials(user.fullName)}</span>
          <div className="min-w-0"><p className="truncate text-sm font-medium text-white">{user.fullName}</p><p className="truncate text-[11px] text-slate-400">{ROLE_LABEL[user.role]}</p></div>
        </div>
        <button onClick={logout} className="mt-3 w-full rounded-lg bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 ring-1 ring-white/10 transition hover:bg-white/10">Sign out</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen md:grid md:grid-cols-[264px_1fr]">
      <aside className="hidden md:sticky md:top-0 md:block md:h-screen">{Sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal>
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 shadow-2xl animate-fade-in">{Sidebar}</div>
        </div>
      )}
      <div className="flex min-h-screen flex-col">
        <header className="glass sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200/70 px-4 py-2.5 md:px-6">
          <div className="flex items-center gap-3">
            <button className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden" onClick={() => setOpen(true)} aria-label="Open navigation">☰</button>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">{current ? groups.find((g) => g.items.includes(current))?.title : "Platform"}</p>
              <p className="text-sm font-semibold text-slate-900">{current?.label ?? "Crisis Coordination"}</p>
            </div>
          </div>
          <div className="relative flex items-center gap-2">
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition mr-1"
            >
              <span>← Back to Home</span>
            </Link>
            <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200 sm:inline-flex"><span className="relative h-1.5 w-1.5 rounded-full bg-emerald-500"><span className="absolute inset-0 animate-pulse-dot rounded-full bg-emerald-500" /></span>Live</span>
            <button onClick={toggleNotifs} className="relative rounded-xl p-2 text-slate-700 transition hover:bg-slate-100" aria-label="Notifications">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>
              {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">{unread}</span>}
            </button>
            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-slate-700 to-slate-900 text-[11px] font-bold text-white md:hidden">{initials(user.fullName)}</span>
            {notifOpen && (
              <div className="absolute right-0 top-12 w-[24rem] max-w-[92vw] rounded-2xl border border-slate-200 bg-white p-3 shadow-[var(--shadow-lift)] animate-fade-up">
                <div className="mb-2 flex items-center justify-between"><p className="text-sm font-semibold">Notifications</p><span className="text-[11px] text-slate-400">{notifs.length} total</span></div>
                <ul className="max-h-96 space-y-1.5 overflow-y-auto pr-1">
                  {notifs.length === 0 && <li className="py-6 text-center text-sm text-slate-500">No notifications yet.</li>}
                  {notifs.map((n) => (
                    <li key={n.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 transition hover:bg-slate-50">
                      <div className="flex items-start justify-between gap-2"><p className="text-[13px] font-medium leading-snug text-slate-900">{n.title}</p><Badge tone={n.status === "sent" ? "green" : n.status === "failed" ? "red" : "amber"}>{n.channel}</Badge></div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{n.body}</p>
                      <p className="mt-1 text-[10px] uppercase tracking-wide text-slate-400">{fmtAgo(n.createdAt)} · {n.language}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </header>
        <main className="flex-1 px-4 py-5 md:px-8 md:py-7"><div className="mx-auto max-w-[1400px] animate-fade-in">{children}</div></main>
        <footer className="px-6 py-3 text-center text-[11px] text-slate-400">AI recommendations are advisory · every critical decision requires authorised human approval and is audited.</footer>
      </div>
    </div>
  );
}
