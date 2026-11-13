import Link from "next/link";
import Image from "next/image";
import { loadPublicData } from "@/lib/public-data";
import { resolveSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const FEATURES = [
  { icon: "🧠", title: "Explainable AI triage", text: "Classification, urgency scoring and duplicate detection with factor-level rationale and confidence." },
  { icon: "🛡️", title: "Human-in-the-loop", text: "Every recommendation is approved, modified or rejected by an authorised coordinator — and audited." },
  { icon: "📦", title: "Multi-constraint allocation", text: "Resources ranked by fit, ETA, coverage, expiry and scarcity; shortages surface alternatives." },
  { icon: "🌐", title: "Multilingual updates", text: "Email, SMS and in-app notifications in the citizen's language, deduplicated per event." },
];

export default async function HomePage() {
  const [me, data] = await Promise.all([resolveSession(), loadPublicData()]);
  const { alerts, shelters: openShelters, campaigns: camps, crises, stats } = data;
  const vol = { c: stats.volunteers };
  const sev: Record<string, { ring: string; chip: string; icon: string }> = { danger: { ring: "border-rose-200 bg-rose-50/80", chip: "bg-rose-600 text-white", icon: "🚨" }, warning: { ring: "border-amber-200 bg-amber-50/80", chip: "bg-amber-500 text-white", icon: "⚠️" }, info: { ring: "border-blue-200 bg-blue-50/80", chip: "bg-blue-600 text-white", icon: "ℹ️" } };
  const home = me ? (me.role === "citizen" ? "/portal" : me.role === "volunteer" ? "/volunteer" : me.role === "donor" ? "/donor" : "/dashboard") : null;
  const capacity = openShelters.reduce((a, s) => a + s.capacity, 0);
  const free = openShelters.reduce((a, s) => a + (s.capacity - s.occupancy), 0);

  return (
    <main className="min-h-screen">
      <header className="glass sticky top-0 z-30 border-b border-white/40">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-2.5"><span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-rose-500 to-rose-700 text-lg font-bold text-white shadow-md shadow-rose-500/30">+</span><div><p className="text-sm font-semibold leading-tight">Crisis Coordination Platform</p><p className="text-[11px] text-slate-500">Humanitarian aid, coordinated</p></div></div>
          <nav className="flex items-center gap-2 text-sm">
            {home ? <Link href={home} className="rounded-lg bg-slate-900 px-4 py-2 font-medium text-white shadow-sm hover:bg-slate-800">Open my dashboard →</Link> : (<><Link href="/login" className="rounded-lg px-4 py-2 font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-white">Sign in</Link><Link href="/register" className="rounded-lg bg-gradient-to-b from-rose-500 to-rose-600 px-4 py-2 font-medium text-white shadow-md shadow-rose-500/30 hover:from-rose-400">Request assistance</Link></>)}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-slate-950 text-white">
        <Image src="/images/hero.jpg" alt="" fill priority className="object-cover opacity-50" sizes="100vw" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/80 to-slate-950/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-6 pb-20 pt-16 lg:grid-cols-[1.2fr_1fr] lg:pb-28 lg:pt-24">
          <div className="stagger">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium ring-1 ring-white/20 backdrop-blur"><span className="relative h-1.5 w-1.5 rounded-full bg-emerald-400"><span className="absolute inset-0 animate-pulse-dot rounded-full bg-emerald-400" /></span>{crises.length} active crisis event{crises.length === 1 ? "" : "s"} · multi-organisation response</span>
            <h1 className="mt-5 max-w-2xl text-4xl font-semibold leading-[1.08] tracking-tight md:text-6xl">Coordinated emergency assistance with <span className="bg-gradient-to-r from-rose-300 to-amber-200 bg-clip-text text-transparent">accountable AI</span></h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 md:text-lg">Submit and track assistance requests, find verified shelters and receive multilingual updates. Coordinators prioritise with explainable recommendations that always require human approval.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="rounded-xl bg-gradient-to-b from-rose-500 to-rose-600 px-6 py-3 text-sm font-semibold shadow-lg shadow-rose-900/40 transition hover:from-rose-400 hover:shadow-xl">I need help →</Link>
              <Link href="/login" className="rounded-xl bg-white/10 px-6 py-3 text-sm font-semibold ring-1 ring-white/25 backdrop-blur transition hover:bg-white/15">Staff & partner sign in</Link>
            </div>
            <dl className="mt-12 grid max-w-lg grid-cols-3 gap-4">
              {[["Open requests", stats.open], ["People assisted", stats.served.toLocaleString()], ["Shelter places free", `${free}/${capacity}`]].map(([k, v]) => <div key={String(k)} className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10 backdrop-blur"><dt className="text-[11px] uppercase tracking-wider text-slate-400">{k}</dt><dd className="mt-1 text-2xl font-semibold tabular-nums">{v}</dd></div>)}
            </dl>
          </div>
          <div className="space-y-3 self-end stagger">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Active crisis events</p>
            {crises.map((c) => (
              <div key={c.id} className="rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/15 backdrop-blur-md transition hover:bg-white/10">
                <div className="flex items-center justify-between gap-2"><p className="font-semibold">{c.name}</p><span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-rose-200 ring-1 ring-rose-400/30">Severity {c.severity}/5</span></div>
                <p className="mt-1 text-sm text-slate-300">{c.region}, {c.country} · {c.type}</p>
                <div className="mt-3 flex gap-1">{Array.from({ length: 5 }).map((_, i) => <span key={i} className={`h-1 flex-1 rounded-full ${i < c.severity ? "bg-gradient-to-r from-rose-400 to-amber-300" : "bg-white/15"}`} />)}</div>
              </div>
            ))}
            <div className="rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/15 backdrop-blur-md"><p className="text-sm font-medium">{vol.c} registered volunteers · {openShelters.length} approved shelters</p><p className="mt-1 text-xs text-slate-400">Updated in real time from the coordination system.</p></div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto -mt-10 max-w-7xl px-6">
        <div className="grid gap-4 md:grid-cols-4 stagger">{FEATURES.map((f) => <div key={f.title} className="card-surface p-5 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]"><span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 text-lg">{f.icon}</span><h3 className="mt-3 font-semibold">{f.title}</h3><p className="mt-1 text-sm leading-relaxed text-slate-600">{f.text}</p></div>)}</div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-6 py-14 lg:grid-cols-3">
        <div className="space-y-10 lg:col-span-2">
          <div>
            <div className="flex items-end justify-between"><div><p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-rose-600">Verified</p><h2 className="text-2xl font-semibold tracking-tight">Public alerts</h2></div></div>
            <div className="mt-4 space-y-3">
              {alerts.map((a) => { const s = sev[a.severity]; return (
                <div key={a.id} className={`flex gap-4 rounded-2xl border p-4 shadow-sm ${s.ring}`}>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-lg shadow-sm">{s.icon}</span>
                  <div><div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-slate-900">{a.title}</p><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${s.chip}`}>{a.severity}</span></div><p className="mt-1 text-sm leading-relaxed text-slate-700">{a.body}</p></div>
                </div>
              ); })}
            </div>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-rose-600">Approved</p>
            <h2 className="text-2xl font-semibold tracking-tight">Shelters & service centres</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {openShelters.map((s) => { const f = s.capacity - s.occupancy; const pct = Math.round((s.occupancy / s.capacity) * 100); return (
                <div key={s.id} className="card-surface p-4 transition hover:shadow-[var(--shadow-lift)]">
                  <div className="flex items-start justify-between gap-2"><p className="font-semibold">{s.name}</p><span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${f > 0 ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-rose-50 text-rose-700 ring-rose-200"}`}>{f > 0 ? `${f} free` : "Full"}</span></div>
                  <p className="mt-0.5 text-sm text-slate-600">{s.address}</p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${pct >= 100 ? "bg-rose-500" : pct > 85 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${Math.min(100, pct)}%` }} /></div>
                  <p className="mt-2 text-xs text-slate-500">{s.wheelchairAccessible ? "♿ Accessible · " : ""}{s.hasMedical ? "🏥 Medical post · " : ""}{s.facilities}</p>
                </div>
              ); })}
            </div>
          </div>
        </div>
        <aside className="space-y-5">
          <div className="card-surface p-5">
            <h3 className="font-semibold">Safety guidance</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-700">
              {["Move to higher ground if water is rising; never walk or drive through floodwater.", "Boil or treat drinking water during boil-water advisories.", "Carry ID and medication; register at the shelter desk on arrival.", "If anyone is in immediate danger, submit a rescue request and mark it urgent."].map((t) => <li key={t} className="flex gap-2.5"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />{t}</li>)}
            </ul>
          </div>
          <div className="card-surface p-5">
            <h3 className="font-semibold">Donation transparency</h3>
            {camps.map((c) => (
              <div key={c.id} className="mt-4">
                <div className="flex justify-between text-sm"><span className="font-medium">{c.name}</span><span className="tabular-nums text-slate-500">{Math.round((c.raisedAmount / c.goalAmount) * 100)}%</span></div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400" style={{ width: `${Math.min(100, (c.raisedAmount / c.goalAmount) * 100)}%` }} /></div>
                <p className="mt-1.5 text-xs text-slate-500">Raised ${c.raisedAmount.toLocaleString()} · Spent ${c.spentAmount.toLocaleString()} · Goal ${c.goalAmount.toLocaleString()}</p>
              </div>
            ))}
            <Link href="/register" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-rose-600 hover:text-rose-700">Become a donor →</Link>
          </div>
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 p-4 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">Demo credentials</p>
            <p className="mt-1">Password for all accounts: <code className="rounded bg-white px-1.5 py-0.5 font-mono ring-1 ring-slate-200">Password123!</code></p>
            <p className="mt-2 leading-relaxed">coordinator@ · casemanager@ · logistics@ · shelter@ · volunteers@ · admin@ · citizen@ · vol1@ · donor@ · partner@ <span className="text-slate-400">(crisis.org)</span></p>
          </div>
        </aside>
      </section>
      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">Crisis Coordination Platform · AI recommendations are advisory; critical decisions require authorised human approval and are audited.</footer>
    </main>
  );
}
