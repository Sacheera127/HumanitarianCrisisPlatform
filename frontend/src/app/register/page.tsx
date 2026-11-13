"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ApiError, authenticate } from "@/lib/api-client";
import { Alert, Button, Field, inputCls } from "@/components/ui";
import AuthPanel from "@/components/auth-panel";
import GoogleAuthButton from "@/components/google-auth-button";

export default function RegisterPage() {
  const router = useRouter();
  const [f, setF] = useState({ fullName: "", email: "", password: "", phone: "", role: "citizen", preferredLanguage: "en", householdSize: "1", address: "", skills: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }));

  function validate() {
    const e: Record<string, string> = {};
    if (f.fullName.trim().length < 2) e.fullName = "Enter your full name";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) e.email = "Enter a valid email";
    if (f.password.length < 8) e.password = "At least 8 characters";
    if (f.phone && !/^\+?[0-9 ]{7,20}$/.test(f.phone)) e.phone = "Use international format e.g. +94771234567";
    setErrors(e);
    return Object.keys(e).length === 0;
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true); setError(null);
    try {
      const u = await authenticate("/api/auth/register", { ...f, householdSize: Number(f.householdSize) });
      router.push(u.role === "citizen" ? "/portal/new" : u.role === "volunteer" ? "/volunteer" : "/donor");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      if (err instanceof ApiError && err.details && typeof err.details === "object") setErrors(err.details as Record<string, string>);
    } finally { setBusy(false); }
  }
  return (
    <AuthPanel title="Help reaches faster when it is coordinated." subtitle="Register to request assistance, volunteer your skills or support relief campaigns with full transparency.">
      <Link href="/" className="text-xs font-medium text-slate-500 hover:text-slate-800">← Public information</Link>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">Create an account</h1>
      <p className="mt-1 text-sm text-slate-500">Affected people, volunteers and donors can self-register. Staff accounts are created by administrators.</p>

      {/* ── 1-Click Google Registration for Citizens (Send Inquiries) ── */}
      <div className="mt-6 p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
        <div className="mb-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
            Public Citizen Access
          </span>
          <h3 className="mt-1.5 text-sm font-bold text-slate-900">
            Fast Registration to Send Inquiries
          </h3>
          <p className="text-xs text-slate-500">
            1-click Google access for citizens needing flood, medical, or shelter relief aid.
          </p>
        </div>
        <GoogleAuthButton label="Sign up with Google" redirectTo="/inquiries" />
      </div>

      {/* ── Divider ── */}
      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-200"></div>
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-slate-50 px-3 font-semibold text-slate-500">
            Or register manually
          </span>
        </div>
      </div>

      <form onSubmit={submit} className="card-surface p-6" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><p className="mb-1.5 text-[13px] font-medium text-slate-700">I am a…</p><div className="grid grid-cols-3 gap-2">{([["citizen","🙋","Need help"],["volunteer","🦺","Volunteer"],["donor","💛","Donor"]] as const).map(([v,i,l]) => <button type="button" key={v} onClick={() => set("role", v)} className={`rounded-xl border p-3 text-center text-xs font-medium transition ${f.role === v ? "border-rose-500 bg-rose-50 text-rose-700 shadow-sm" : "border-slate-200 hover:border-slate-300"}`}><span className="block text-lg">{i}</span>{l}</button>)}</div></div>
          <Field label="Preferred language"><select className={inputCls} value={f.preferredLanguage} onChange={(e) => set("preferredLanguage", e.target.value)}><option value="en">English</option><option value="si">සිංහල (Sinhala)</option><option value="ta">தமிழ் (Tamil)</option><option value="es">Español</option><option value="fr">Français</option><option value="ar">العربية</option></select></Field>
          <Field label="Full name" error={errors.fullName}><input className={inputCls} value={f.fullName} onChange={(e) => set("fullName", e.target.value)} /></Field>
          <Field label="Email" error={errors.email}><input className={inputCls} type="email" value={f.email} onChange={(e) => set("email", e.target.value)} /></Field>
          <Field label="Password" error={errors.password} hint="Minimum 8 characters"><input className={inputCls} type="password" value={f.password} onChange={(e) => set("password", e.target.value)} /></Field>
          <Field label="Mobile (for SMS alerts)" error={errors.phone}><input className={inputCls} value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+94771234567" /></Field>
          {f.role === "citizen" && (<><Field label="Household size"><input className={inputCls} type="number" min={1} value={f.householdSize} onChange={(e) => set("householdSize", e.target.value)} /></Field><Field label="Home address / area"><input className={inputCls} value={f.address} onChange={(e) => set("address", e.target.value)} /></Field></>)}
          {f.role === "volunteer" && <div className="sm:col-span-2"><Field label="Skills (comma separated)" hint="medical, driving, logistics, translation, search_rescue, counselling"><input className={inputCls} value={f.skills} onChange={(e) => set("skills", e.target.value)} /></Field></div>}
        </div>
        {error && <div className="mt-4"><Alert>{error}</Alert></div>}
        <Button type="submit" variant="brand" size="lg" className="mt-6 w-full" loading={busy}>Create account</Button>
        <p className="mt-4 text-center text-sm text-slate-600">Already registered? <Link href="/login" className="font-semibold text-rose-600 hover:text-rose-700">Sign in</Link></p>
      </form>
    </AuthPanel>
  );
}
