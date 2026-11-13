import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

/** Split auth layout: brand/visual panel + form card. */
export default function AuthPanel({ children, title, subtitle }: { children: ReactNode; title: string; subtitle: string }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-slate-950 text-white lg:block">
        <Image src="/images/hero.jpg" alt="" fill priority className="object-cover opacity-60" sizes="50vw" />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950/90 via-slate-950/50 to-rose-950/40" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Link href="/" className="flex items-center gap-2.5"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-rose-500 to-rose-700 text-xl font-bold shadow-lg shadow-rose-900/40">+</span><span className="font-semibold">Crisis Coordination Platform</span></Link>
          <div className="max-w-md stagger">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-rose-300">Multi-organisation operations</p>
            <h2 className="mt-3 text-4xl font-semibold leading-tight tracking-tight">{title}</h2>
            <p className="mt-4 text-slate-300">{subtitle}</p>
            <ul className="mt-8 space-y-3 text-sm text-slate-200">
              {["Explainable AI triage with human approval", "Idempotent multilingual notifications", "Transactional shelter & resource allocation", "Complete audit trail of every decision"].map((t) => <li key={t} className="flex items-center gap-3"><span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-500/20 text-xs text-emerald-300 ring-1 ring-emerald-400/40">✓</span>{t}</li>)}
            </ul>
          </div>
          <p className="text-xs text-slate-400">© 2026 Humanitarian Crisis Management Prototype</p>
        </div>
      </section>
      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md animate-fade-up">{children}</div>
      </section>
    </main>
  );
}
