"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authenticate } from "@/lib/api-client";
import { saveGoogleCitizenUser, type GoogleCitizenUser } from "@/lib/google-auth";
import { Alert, Button, Field, inputCls } from "@/components/ui";
import AuthPanel from "@/components/auth-panel";
import GoogleAuthButton from "@/components/google-auth-button";

const DEMO: [string, string, string][] = [
  ["coordinator@crisis.org", "Emergency Coordinator", "🎯"],
  ["casemanager@crisis.org", "Case Manager", "🗂️"],
  ["logistics@crisis.org", "Logistics Manager", "📦"],
  ["shelter@crisis.org", "Shelter Admin", "🏠"],
  ["volunteers@crisis.org", "Volunteer Coordinator", "🧑‍🚒"],
  ["partner@crisis.org", "Partner Officer", "🤝"],
  ["admin@crisis.org", "System Admin", "⚙️"],
  ["citizen@crisis.org", "Affected Person", "🙋"],
  ["vol1@crisis.org", "Volunteer", "🦺"],
  ["donor@crisis.org", "Donor", "💛"],
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [showDemo, setShowDemo] = useState(true);

  async function submit(e?: React.FormEvent, creds?: { email: string; password: string }) {
    e?.preventDefault();
    const c = creds ?? { email, password };
    if (!c.email || !c.password) {
      setError("Email and password are required");
      return;
    }
    setBusy(c.email);
    setError(null);
    try {
      const u = await authenticate("/api/auth/login", c);
      if (u.role === "citizen") {
        const citizenProfile: GoogleCitizenUser = {
          id: String((u as { id?: number | string }).id ?? 43),
          fullName: (u as { fullName?: string }).fullName || "Sunil Wickrama",
          email: (u as { email?: string }).email || c.email,
          picture: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces",
          role: "citizen",
          authMethod: "google",
          loggedInAt: new Date().toISOString(),
        };
        saveGoogleCitizenUser(citizenProfile);
      }
      router.push(
        u.role === "citizen"
          ? "/portal"
          : u.role === "volunteer"
          ? "/volunteer"
          : u.role === "donor"
          ? "/donor"
          : u.role === "volunteer_coordinator"
          ? "/dashboard/volunteers"
          : "/dashboard"
      );
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(null);
    }
  }

  return (
    <AuthPanel
      title="Welcome back to the command centre."
      subtitle="Sign in to review requests, approve AI recommendations and coordinate relief across partner organisations."
    >
      <Link href="/" className="text-xs font-medium text-slate-500 hover:text-slate-800">
        ← Public information
      </Link>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-1 text-sm text-slate-500">Secure session with role-based access control.</p>

      {/* ── Public Citizen / User Google Sign-In ── */}
      <div className="mt-6 p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
        <div className="mb-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
            Public Citizen Access
          </span>
          <h3 className="mt-1.5 text-sm font-bold text-slate-900">
            Affected Citizen Emergency Dashboard
          </h3>
          <p className="text-xs text-slate-500">
            Sign in to track emergency inquiries, request rescue, find nearby relief shelters and view responder maps.
          </p>
        </div>
        <GoogleAuthButton label="Continue with Google" redirectTo="/portal" />
      </div>

      {/* ── Divider between Citizen Google Sign-In and Staff Login ── */}
      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-200"></div>
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-slate-50 px-3 font-semibold text-slate-500">
            Or staff & citizen sign in with password
          </span>
        </div>
      </div>

      <form onSubmit={submit} className="card-surface space-y-4 p-6">
        <Field label="Email">
          <input
            className={inputCls}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@organisation.org"
            required
          />
        </Field>
        <Field label="Password">
          <input
            className={inputCls}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />
        </Field>
        {error && <Alert>{error}</Alert>}
        <Button
          type="submit"
          variant="brand"
          size="lg"
          className="w-full"
          loading={busy === email && !!email}
        >
          Sign in
        </Button>
        <p className="text-center text-sm text-slate-600">
          No account?{" "}
          <Link href="/register" className="font-semibold text-rose-600 hover:text-rose-700">
            Register
          </Link>
        </p>
      </form>

      <div className="mt-6">
        <button
          type="button"
          onClick={() => setShowDemo((s) => !s)}
          className="flex w-full items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500"
        >
          <span>
            Demo accounts · password{" "}
            <code className="rounded bg-slate-100 px-1 font-mono normal-case tracking-normal">
              Password123!
            </code>
          </span>
          <span>{showDemo ? "−" : "+"}</span>
        </button>
        {showDemo && (
          <ul className="mt-3 grid grid-cols-2 gap-2 stagger">
            {DEMO.map(([em, role, icon]) => (
              <li key={em}>
                <button
                  type="button"
                  onClick={() => submit(undefined, { email: em, password: "Password123!" })}
                  disabled={!!busy}
                  className="group flex w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left transition hover:-translate-y-px hover:border-rose-300 hover:shadow-md disabled:opacity-60 cursor-pointer"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-sm group-hover:bg-rose-50">
                    {busy === em ? (
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-rose-500 border-t-transparent" />
                    ) : (
                      icon
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-medium">{role}</span>
                    <span className="block truncate text-[11px] text-slate-500">{em}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AuthPanel>
  );
}
