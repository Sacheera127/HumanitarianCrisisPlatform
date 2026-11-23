"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { normalizeRole, type Role, type SessionUser } from "@/lib/auth";
import { api, fmtAgo, signOut } from "@/lib/api-client";
import { Badge } from "./ui";
import { getGoogleCitizenUser } from "@/lib/google-auth";

type NavItem = { href: string; label: string; icon: string; roles: string[] };
const STAFF = ["coordinator", "case_manager", "admin", "logistics_manager", "shelter_admin", "volunteer_coordinator", "partner_officer"];
const GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Operations Desk",
    items: [
      { href: "/dashboard", label: "Command Centre", icon: "🎯", roles: STAFF },
      { href: "/dashboard/coordinator", label: "Emergency Coordinator", icon: "⚡", roles: ["coordinator", "admin", "case_manager"] },
      { href: "/dashboard/ai", label: "AI Governance", icon: "🧠", roles: ["coordinator", "case_manager", "admin"] },
      { href: "/dashboard/map", label: "Weather & Radar Map", icon: "🗺️", roles: STAFF },
      { href: "/dashboard/analytics", label: "Analytics & Trends", icon: "📈", roles: STAFF },
    ],
  },
  {
    title: "Field & Resource Logistics",
    items: [
      { href: "/dashboard/resources", label: "Resources & Warehouses", icon: "📦", roles: ["logistics_manager", "coordinator", "admin", "partner_officer", "case_manager"] },
      { href: "/dashboard/shelters", label: "Approved Shelters", icon: "🏠", roles: ["shelter_admin", "coordinator", "admin", "case_manager"] },
      { href: "/dashboard/volunteers", label: "Volunteer Responders", icon: "🧑‍🚒", roles: ["volunteer_coordinator", "coordinator", "admin", "case_manager"] },
      { href: "/dashboard/donations", label: "Donation Tracking", icon: "💳", roles: ["coordinator", "admin", "logistics_manager", "partner_officer"] },
    ],
  },
  {
    title: "Portals & Public",
    items: [
      { href: "/portal", label: "Citizen Inquiry Desk", icon: "📋", roles: ["citizen", "coordinator", "admin"] },
      { href: "/weather", label: "Hydro-Meteorological Telemetry", icon: "🌊", roles: ["citizen", "coordinator", "admin", "logistics_manager", "shelter_admin", "volunteer", "donor", "case_manager", "volunteer_coordinator", "partner_officer"] },
      { href: "/volunteer", label: "Volunteer Hub & Tasks", icon: "🤝", roles: ["volunteer", "coordinator", "admin"] },
      { href: "/donor", label: "Donor Dashboard", icon: "💛", roles: ["donor", "coordinator", "admin"] },
    ],
  },
  {
    title: "Administration",
    items: [{ href: "/dashboard/admin", label: "System Administration", icon: "⚙️", roles: ["admin", "coordinator"] }],
  },
];

export const ROLE_LABEL: Record<string, string> = {
  citizen: "Citizen Responder",
  coordinator: "Emergency Coordinator",
  case_manager: "Case Manager",
  logistics_manager: "Logistics Manager",
  shelter_admin: "Shelter Administrator",
  volunteer_coordinator: "Volunteer Coordinator",
  volunteer: "Registered Volunteer",
  donor: "Verified Donor",
  partner_officer: "Partner Organisation Officer",
  admin: "System Administrator",
};

interface Notification {
  id: number;
  title: string;
  body: string;
  channel: string;
  read: boolean;
  createdAt: string;
  status: string;
  language: string;
}

const initials = (n: string) =>
  n
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export default function AppShell({ user, children }: { user: SessionUser; children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const [googlePicture, setGooglePicture] = useState<string | null>(null);
  const [googleRoleLabel, setGoogleRoleLabel] = useState<string | null>(null);
  const isCoordinatorUser =
    (user.email && (user.email.toLowerCase().includes("coordinator") || user.email.toLowerCase() === "coordinatorcrisisl@gmail.com")) ||
    (user.fullName && user.fullName.toLowerCase().includes("coordinator")) ||
    path.startsWith("/dashboard/coordinator");

  const [effectiveRole, setEffectiveRole] = useState<Role>(() => {
    if (typeof window !== "undefined") {
      const g = getGoogleCitizenUser();
      if (g) {
        const normEmail = (g.email || "").toLowerCase().trim();
        if (normEmail.includes("coordinator") || normEmail === "coordinatorcrisisl@gmail.com" || (g.fullName && g.fullName.toLowerCase().includes("coordinator"))) {
          return "coordinator";
        }
        if (g.role) return normalizeRole(g.role);
      }
    }
    if (isCoordinatorUser) return "coordinator";
    return normalizeRole(user.role);
  });

  // Load Google profile picture + role from localStorage on client
  useEffect(() => {
    const googleUser = getGoogleCitizenUser();
    if (googleUser?.picture) setGooglePicture(googleUser.picture);

    const isCoord =
      (googleUser?.email && (googleUser.email.toLowerCase().includes("coordinator") || googleUser.email.toLowerCase() === "coordinatorcrisisl@gmail.com")) ||
      (googleUser?.fullName && googleUser.fullName.toLowerCase().includes("coordinator")) ||
      (user.email && (user.email.toLowerCase().includes("coordinator") || user.email.toLowerCase() === "coordinatorcrisisl@gmail.com")) ||
      (user.fullName && user.fullName.toLowerCase().includes("coordinator")) ||
      path.startsWith("/dashboard/coordinator");

    if (isCoord) {
      setEffectiveRole("coordinator");
      setGoogleRoleLabel("Emergency Coordinator");
    } else if (googleUser?.role) {
      const norm = normalizeRole(googleUser.role);
      setEffectiveRole(norm);
      setGoogleRoleLabel(ROLE_LABEL[norm] ?? googleUser.role);
    }

    // Listen for auth changes (e.g. after Google sign-in or role switch)
    function handleAuthChange() {
      const updated = getGoogleCitizenUser();
      setGooglePicture(updated?.picture ?? null);
      const isCoordUpdate =
        (updated?.email && (updated.email.toLowerCase().includes("coordinator") || updated.email.toLowerCase() === "coordinatorcrisisl@gmail.com")) ||
        (updated?.fullName && updated.fullName.toLowerCase().includes("coordinator")) ||
        path.startsWith("/dashboard/coordinator");

      if (isCoordUpdate) {
        setEffectiveRole("coordinator");
        setGoogleRoleLabel("Emergency Coordinator");
      } else if (updated?.role) {
        const norm = normalizeRole(updated.role);
        setEffectiveRole(norm);
        setGoogleRoleLabel(ROLE_LABEL[norm] ?? updated.role);
      } else {
        setEffectiveRole(normalizeRole(user.role));
        setGoogleRoleLabel(null);
      }
    }
    window.addEventListener("sl-dms-auth-change", handleAuthChange);
    return () => window.removeEventListener("sl-dms-auth-change", handleAuthChange);
  }, [user.role, user.email, user.fullName, path]);

  const groups = GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((n) => n.roles.includes(effectiveRole)),
  })).filter((g) => g.items.length);

  useEffect(() => {
    let alive = true;
    const load = () =>
      api<Notification[]>("/api/notifications")
        .then((n) => alive && setNotifs(n))
        .catch(() => { });
    load();
    const t = setInterval(load, 15000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [path]);

  useEffect(() => {
    setOpen(false);
    setNotifOpen(false);
  }, [path]);

  const unread = notifs.filter((n) => !n.read && n.channel === "in_app").length;

  async function logout() {
    await signOut();
    router.push("/login");
    router.refresh();
  }

  async function toggleNotifs() {
    setNotifOpen((o) => !o);
    if (unread) {
      await api("/api/notifications/read", { method: "POST" });
      setNotifs((n) => n.map((x) => ({ ...x, read: true })));
    }
  }

  const current = groups
    .flatMap((g) => g.items)
    .find((n) => (n.href === "/dashboard" || n.href === "/portal" ? path === n.href : path.startsWith(n.href)));

  // Clean, white aesthetic matching the Citizen Dashboard design
  const Sidebar = (
    <div
      className="flex h-full flex-col bg-white border-r border-slate-200/90 text-slate-800 shadow-[1px_0_15px_rgba(0,0,0,0.03)]"
      suppressHydrationWarning
    >
      {/* ── Brand Logo Header (Matches Citizen Shell Theme & Official Logo) ── */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-200/80 bg-[#fbfcfd]" suppressHydrationWarning>
        <div className="relative h-12 w-12 shrink-0 rounded-2xl overflow-hidden border border-slate-200 shadow-xs bg-white flex items-center justify-center">
          <img
            src="/images/sl-dms-logo.jpg"
            alt="SL-DMS Sri Lanka Logo"
            className="h-11 w-11 object-contain"
          />
          <span className="absolute top-0.5 right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
        </div>
        <div className="min-w-0" suppressHydrationWarning>
          <p className="text-sm font-extrabold leading-tight text-slate-900 truncate">SL-DMS Sri Lanka</p>
          <p className="text-[11px] font-semibold text-[#005288] truncate">Disaster Management Portal</p>
        </div>
      </div>

      {/* ── PRIMARY "BACK TO HOME WEBSITE" BUTTON ── */}
      <div className="p-3.5 pb-1 space-y-1.5">
        <Link
          href="/"
          className="flex items-center justify-between rounded-xl border border-slate-200/90 bg-[#f8f9fa] hover:bg-blue-50/60 hover:border-blue-200 px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:text-[#005288] transition shadow-2xs group"
        >
          <span className="flex items-center gap-2">
            <span className="text-[#005288] font-black transition-transform group-hover:-translate-x-1">←</span>
            <span>Back to Home Website</span>
          </span>
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Public</span>
        </Link>
        <Link
          href="/portal"
          className="w-full flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 px-3.5 py-2 text-xs font-bold text-[#005288] transition shadow-2xs group cursor-pointer text-left"
        >
          <span className="flex items-center gap-2">
            <span>📋</span>
            <span>Citizen Emergency Desk</span>
          </span>
          <span className="text-[10px] uppercase tracking-wider text-[#005288] font-black group-hover:translate-x-0.5 transition-transform">
            →
          </span>
        </Link>
      </div>

      {/* ── Dashboard Navigation Links ── */}
      <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-2" aria-label="Main navigation">
        {groups.map((g) => (
          <div key={g.title}>
            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              {g.title}
            </p>
            <ul className="space-y-1">
              {g.items.map((n) => {
                const active = n.href === "/dashboard" || n.href === "/portal" ? path === n.href : path.startsWith(n.href);
                return (
                  <li key={n.href}>
                    <Link
                      href={n.href}
                      className={`group relative flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] transition ${active
                        ? "bg-blue-50 text-[#005288] font-bold border-l-4 border-[#005288] shadow-2xs"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-semibold"
                        }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`grid h-7 w-7 place-items-center rounded-lg text-sm transition ${active
                            ? "bg-blue-100/90 text-blue-700"
                            : "bg-slate-100 group-hover:bg-slate-200/80 text-slate-600"
                            }`}
                        >
                          {n.icon}
                        </span>
                        <span className="truncate">{n.label}</span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        {/* Emergency Hotlines Strip */}
        <div className="pt-2 border-t border-slate-100">
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
            Emergency Hotlines
          </p>
          <div className="space-y-1.5 px-1 text-xs">
            <a
              href="tel:119"
              className="flex items-center justify-between rounded-xl bg-rose-50 hover:bg-rose-100/80 border border-rose-200/80 px-3 py-2 text-rose-700 transition font-bold shadow-2xs"
            >
              <span className="flex items-center gap-1.5">
                <span>🚨</span>
                <span>Police 119</span>
              </span>
              <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded-md border border-rose-200 text-rose-800">
                Free
              </span>
            </a>
            <a
              href="tel:1990"
              className="flex items-center justify-between rounded-xl bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200/80 px-3 py-2 text-emerald-700 transition font-bold shadow-2xs"
            >
              <span className="flex items-center gap-1.5">
                <span>🚑</span>
                <span>Suwa Seriya</span>
              </span>
              <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded-md border border-emerald-200 text-emerald-800">
                1990
              </span>
            </a>
          </div>
        </div>
      </nav>

      {/* ── User Profile Card at Bottom (Clean Light Surface) ── */}
      <div className="m-3 rounded-2xl bg-[#f8f9fa] border border-slate-200/90 p-3 shadow-2xs">
        <div className="flex items-center gap-3">
          {googlePicture ? (
            <img
              src={googlePicture}
              alt={user.fullName}
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-full object-cover ring-2 ring-[#005288] shrink-0"
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
            />
          ) : (
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-slate-700 to-slate-900 text-xs font-bold text-white ring-2 ring-[#005288] shrink-0">
              {initials(user.fullName)}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-slate-900">{user.fullName}</p>
            <span className={`inline-block rounded-full px-2 py-0.5 text-[9px] font-bold truncate max-w-[140px] ${
              effectiveRole === "coordinator"
                ? "bg-blue-50 border border-blue-200 text-[#005288]"
                : effectiveRole === "admin"
                ? "bg-purple-50 border border-purple-200 text-purple-700"
                : "bg-emerald-50 border border-emerald-200 text-emerald-700"
            }`}>
              {googleRoleLabel || (ROLE_LABEL[user.role] ?? user.role)} ✓
            </span>
          </div>
        </div>
        <button
          onClick={logout}
          className="mt-2.5 w-full rounded-xl bg-white hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 border border-slate-200/90 px-3 py-1.5 text-xs font-bold text-slate-600 transition shadow-2xs cursor-pointer"
        >
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div
      className="min-h-screen w-full max-w-full bg-[#f8f9fa] md:grid md:grid-cols-[260px_minmax(0,1fr)] overflow-x-hidden font-sans antialiased text-[#172033]"
      suppressHydrationWarning
    >
      {/* ── Desktop Left Sidebar (Clean Light Divider) ── */}
      <aside className="hidden md:sticky md:top-0 md:block md:h-screen z-40">
        {Sidebar}
      </aside>

      {/* ── Mobile Drawer ── */}
      {open && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal>
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-72 shadow-2xl animate-fade-in z-50">
            {Sidebar}
          </div>
        </div>
      )}

      {/* ── Main Dashboard Workspace ── */}
      <div className="flex min-h-screen min-w-0 w-full max-w-full flex-col overflow-x-hidden">
        {/* Top Header Bar Matching Visiting Page Palette */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200/90 bg-white/95 backdrop-blur-md px-4 py-3 sm:px-6 shadow-[0_1px_10px_rgba(0,0,0,0.02)]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              className="rounded-xl p-2 text-slate-700 hover:bg-slate-100 border border-slate-200 md:hidden cursor-pointer"
              onClick={() => setOpen(true)}
              aria-label="Open sidebar navigation"
            >
              ☰
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <span>{current ? groups.find((g) => g.items.includes(current))?.title : "Operations"}</span>
                <span>/</span>
                <span className="text-[#005288]">Sri Lanka DMC</span>
              </div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2 truncate">
                <span>{current?.icon ?? "🎯"}</span>
                <span className="truncate">{current?.label ?? "Command Centre"}</span>
              </h2>
            </div>
          </div>

          {/* Right side header actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Quick Back to Home Button on Header */}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition group"
            >
              <span className="text-[#005288] transition-transform group-hover:-translate-x-0.5">←</span>
              <span className="hidden sm:inline">Back to Home</span>
              <span className="sm:hidden">Home</span>
            </Link>

            {/* Live Indicator */}
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 border border-emerald-200">
              <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-500">
                <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-75" />
              </span>
              <span>Live System</span>
            </span>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={toggleNotifs}
                className="relative rounded-xl border border-slate-200/90 bg-white p-2 text-slate-700 transition hover:bg-slate-50 shadow-2xs cursor-pointer"
                aria-label="Notifications"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.7 21a2 2 0 0 1-3.4 0" />
                </svg>
                {unread > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                    {unread}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-12 w-[24rem] max-w-[92vw] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl z-50 animate-fade-up">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm font-bold text-slate-900">Notifications</p>
                    <span className="text-[11px] font-semibold text-slate-400">{notifs.length} total</span>
                  </div>
                  <ul className="max-h-96 space-y-1.5 overflow-y-auto pr-1">
                    {notifs.length === 0 && (
                      <li className="py-6 text-center text-sm text-slate-500">No notifications yet.</li>
                    )}
                    {notifs.map((n) => (
                      <li key={n.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 transition hover:bg-slate-50">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[13px] font-semibold leading-snug text-slate-900">{n.title}</p>
                          <Badge tone={n.status === "sent" ? "green" : n.status === "failed" ? "red" : "amber"}>
                            {n.channel}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">{n.body}</p>
                        <p className="mt-1 text-[10px] uppercase tracking-wide text-slate-400">
                          {fmtAgo(n.createdAt)} · {n.language}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* User Avatar */}
            {googlePicture ? (
              <img
                src={googlePicture}
                alt={user.fullName}
                referrerPolicy="no-referrer"
                title={`${user.fullName} · ${googleRoleLabel || (ROLE_LABEL[user.role] ?? user.role)}`}
                className="h-8 w-8 rounded-full object-cover ring-2 ring-[#005288] shrink-0 cursor-pointer"
                onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
              />
            ) : (
              <span
                title={`${user.fullName} · ${googleRoleLabel || (ROLE_LABEL[user.role] ?? user.role)}`}
                className="grid h-8 w-8 place-items-center rounded-full bg-blue-100 text-xs font-bold text-[#005288] ring-2 ring-[#005288] shrink-0"
              >
                {initials(user.fullName)}
              </span>
            )}
          </div>
        </header>

        {/* Content Body with Zero Overflow */}
        <main className="flex-1 min-w-0 w-full max-w-full p-4 sm:p-6 lg:p-7 overflow-x-hidden">
          <div className="mx-auto w-full max-w-7xl min-w-0 animate-fade-in">{children}</div>
        </main>

        {/* Dashboard Footer Matching Visiting Page Palette */}
        <footer className="border-t border-slate-200/80 px-6 py-3.5 text-center text-xs text-slate-500 bg-white">
          Sri Lanka Disaster Management System · Unified Crisis Coordination & Emergency Operations Portal
        </footer>
      </div>
    </div>
  );
}
