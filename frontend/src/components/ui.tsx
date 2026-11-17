"use client";
import type { ReactNode } from "react";

/* ---------------------------------------------------------------- Card */
export function Card({ title, children, actions, className = "", subtitle, accent }: { title?: ReactNode; subtitle?: ReactNode; children: ReactNode; actions?: ReactNode; className?: string; accent?: "red" | "blue" | "green" | "amber" | "purple" }) {
  const bar = accent ? { red: "from-rose-500 to-orange-400", blue: "from-blue-500 to-cyan-400", green: "from-emerald-500 to-teal-400", amber: "from-amber-500 to-yellow-400", purple: "from-violet-500 to-fuchsia-400" }[accent] : null;
  return (
    <section className={`card-surface relative overflow-hidden p-5 transition-shadow hover:shadow-[var(--shadow-lift)] ${className}`}>
      {bar && <span className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${bar}`} />}
      {(title || actions) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

/* --------------------------------------------------------------- Badge */
const tones: Record<string, { cls: string; dot: string }> = {
  slate: { cls: "bg-slate-100 text-slate-700 ring-slate-200/70", dot: "bg-slate-400" },
  blue: { cls: "bg-blue-50 text-blue-700 ring-blue-200/70", dot: "bg-blue-500" },
  green: { cls: "bg-emerald-50 text-emerald-700 ring-emerald-200/70", dot: "bg-emerald-500" },
  amber: { cls: "bg-amber-50 text-amber-800 ring-amber-200/70", dot: "bg-amber-500" },
  red: { cls: "bg-rose-50 text-rose-700 ring-rose-200/70", dot: "bg-rose-500" },
  purple: { cls: "bg-violet-50 text-violet-700 ring-violet-200/70", dot: "bg-violet-500" },
};
export function Badge({ children, tone = "slate", dot = false, pulse = false }: { children: ReactNode; tone?: keyof typeof tones | string; dot?: boolean; pulse?: boolean }) {
  const t = tones[tone] ?? tones.slate;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ring-1 ring-inset ${t.cls}`}>
      {dot && <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${t.dot}`}>{pulse && <span className={`absolute inset-0 rounded-full ${t.dot} animate-pulse-dot`} />}</span>}
      {children}
    </span>
  );
}

export const statusTone = (s: string) =>
  ({ submitted: "slate", under_review: "blue", verified: "purple", assigned: "amber", in_progress: "amber", fulfilled: "green", closed: "green", rejected: "red", merged: "slate", open: "blue", full: "red", active: "green", pending: "amber", approved: "green", modified: "blue", deferred: "slate", sent: "green", failed: "red", done: "green", dead: "red", allocated: "amber", dispatched: "blue", delivered: "green", cancelled: "red", offered: "amber", accepted: "blue", completed: "green", available: "green", busy: "amber", unavailable: "slate", info: "blue", warning: "amber", danger: "red", monitoring: "amber", processing: "blue" })[s] ?? "slate";

export const priorityTone = (p: number | null | undefined) => (p == null ? "slate" : p >= 75 ? "red" : p >= 55 ? "amber" : p >= 35 ? "blue" : "slate");
export const priorityLabel = (p: number | null | undefined) => (p == null ? "unscored" : p >= 75 ? "critical" : p >= 55 ? "high" : p >= 35 ? "medium" : "low");

/* -------------------------------------------------------------- Button */
export function Button({ children, variant = "primary", size = "md", className = "", loading = false, ...rest }: { children: ReactNode; variant?: "primary" | "secondary" | "danger" | "ghost" | "success" | "brand"; size?: "sm" | "md" | "lg"; loading?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const v = {
    primary: "bg-slate-900 text-white shadow-sm hover:bg-slate-800 hover:shadow-md active:translate-y-px",
    brand: "bg-gradient-to-b from-rose-500 to-rose-600 text-white shadow-sm shadow-rose-500/30 hover:from-rose-400 hover:to-rose-600 hover:shadow-md active:translate-y-px",
    secondary: "bg-white text-slate-800 ring-1 ring-inset ring-slate-300 shadow-sm hover:bg-slate-50 hover:ring-slate-400",
    danger: "bg-rose-600 text-white shadow-sm hover:bg-rose-500 active:translate-y-px",
    success: "bg-emerald-600 text-white shadow-sm hover:bg-emerald-500 active:translate-y-px",
    ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
  }[variant];
  const s = { sm: "h-7 px-2.5 text-xs", md: "h-9 px-3.5 text-sm", lg: "h-11 px-5 text-sm" }[size];
  return (
    <button className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none ${v} ${s} ${className}`} disabled={loading || rest.disabled} {...rest}>
      {loading && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
}

/* --------------------------------------------------------------- Forms */
export function Field({ label, children, hint, error }: { label: string; children: ReactNode; hint?: string; error?: string }) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block text-[13px] font-medium text-slate-700">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      {error && <span className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600">⚠ {error}</span>}
    </label>
  );
}
export const inputCls = "w-full rounded-lg border border-slate-300/90 bg-white px-3 py-2 text-sm text-slate-900 shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] transition placeholder:text-slate-400 hover:border-slate-400 focus:border-rose-500 focus:outline-none focus:ring-4 focus:ring-rose-500/10";

/* ---------------------------------------------------------------- Stat */
export function Stat({ label, value, sub, tone = "slate", icon }: { label: string; value: ReactNode; sub?: ReactNode; tone?: string; icon?: ReactNode }) {
  const t = { red: ["from-rose-500 to-orange-400", "text-rose-600 bg-rose-50"], amber: ["from-amber-500 to-yellow-400", "text-amber-700 bg-amber-50"], green: ["from-emerald-500 to-teal-400", "text-emerald-600 bg-emerald-50"], blue: ["from-blue-500 to-cyan-400", "text-blue-600 bg-blue-50"], purple: ["from-violet-500 to-fuchsia-400", "text-violet-600 bg-violet-50"], slate: ["from-slate-400 to-slate-300", "text-slate-600 bg-slate-100"] }[tone] ?? ["from-slate-400 to-slate-300", "text-slate-600 bg-slate-100"];
  return (
    <div className="card-surface group relative overflow-hidden p-4 transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
      <span className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${t[0]}`} />
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">{label}</p>
        {icon && <span className={`grid h-7 w-7 place-items-center rounded-lg text-sm ${t[1]}`}>{icon}</span>}
      </div>
      <p className="mt-2 text-[1.65rem] font-semibold leading-none tracking-tight text-slate-900 tabular-nums">{value}</p>
      {sub && <p className="mt-1.5 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

/* --------------------------------------------------------------- Alert */
export function Alert({ tone = "red", children }: { tone?: "red" | "green" | "amber" | "blue"; children: ReactNode }) {
  const c = { red: "border-rose-200 bg-rose-50 text-rose-800", green: "border-emerald-200 bg-emerald-50 text-emerald-800", amber: "border-amber-200 bg-amber-50 text-amber-900", blue: "border-blue-200 bg-blue-50 text-blue-800" }[tone];
  const icon = { red: "✕", green: "✓", amber: "!", blue: "i" }[tone];
  return (
    <div className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm shadow-sm animate-fade-in ${c}`} role="alert">
      <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-current/15 text-[10px] font-bold">{icon}</span>
      <span>{children}</span>
    </div>
  );
}

export function Empty({ children, icon = "◌" }: { children: ReactNode; icon?: string }) {
  return (
    <div className="grid place-items-center rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-10 text-center">
      <span className="mb-2 grid h-10 w-10 place-items-center rounded-full bg-white text-lg text-slate-400 shadow-sm ring-1 ring-slate-200">{icon}</span>
      <div className="text-sm text-slate-500">{children}</div>
    </div>
  );
}

export function Skeleton({ rows = 4 }: { rows?: number }) {
  return <div className="space-y-2">{Array.from({ length: rows }).map((_, i) => <div key={i} className="skeleton h-9 rounded-lg" style={{ width: `${100 - (i % 3) * 8}%` }} />)}</div>;
}

/* --------------------------------------------------------------- Table */
export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="-mx-1 overflow-x-auto rounded-xl ring-1 ring-slate-200/80">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur">
          <tr className="text-[11px] uppercase tracking-[0.06em] text-slate-500">
            {head.map((h, i) => <th key={`${h}${i}`} className="px-3 py-2.5 font-semibold first:rounded-tl-xl last:rounded-tr-xl">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white [&>tr:hover]:bg-slate-50/70 [&>tr>td]:px-3 [&>tr>td]:py-2.5 [&>tr>td]:align-middle">{children}</tbody>
      </table>
    </div>
  );
}

/* ---------------------------------------------------------- Confidence */
export function Confidence({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const tone = pct >= 80 ? "from-emerald-500 to-teal-400" : pct >= 60 ? "from-amber-500 to-yellow-400" : "from-rose-500 to-orange-400";
  return (
    <span className="inline-flex items-center gap-2 text-[11px] font-medium text-slate-600" title={`Model confidence ${pct}%`}>
      <span className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200/80"><span className={`block h-full rounded-full bg-gradient-to-r ${tone}`} style={{ width: `${pct}%` }} /></span>
      <span className="tabular-nums">{pct}%</span>
    </span>
  );
}

export function Factors({ factors }: { factors?: { name: string; weight: number; contribution: number; note?: string }[] }) {
  if (!factors?.length) return null;
  const max = Math.max(...factors.map((f) => f.weight), 1);
  return (
    <ul className="mt-3 space-y-1.5 rounded-lg bg-slate-50/80 p-2.5 ring-1 ring-slate-200/60">
      {factors.map((f) => (
        <li key={f.name} className="grid grid-cols-[1fr_auto] items-center gap-3 text-[11px] text-slate-600">
          <span className="flex items-center gap-2"><span className="w-44 truncate font-medium text-slate-700">{f.name}</span><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200/80"><span className="block h-full rounded-full bg-gradient-to-r from-slate-700 to-slate-500" style={{ width: `${(f.contribution / max) * 100}%` }} /></span></span>
          <span className="tabular-nums font-semibold text-slate-800">+{f.contribution}{f.note ? <span className="ml-1 font-normal text-slate-400">({f.note})</span> : null}</span>
        </li>
      ))}
    </ul>
  );
}

/* ---------------------------------------------------------- PageHeader */
export function PageHeader({ title, sub, actions, eyebrow }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 animate-fade-up">
      <div>
        {eyebrow && <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-rose-600">{eyebrow}</p>}
        <h1 className="page-title">{title}</h1>
        {sub && <p className="page-sub max-w-2xl">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
