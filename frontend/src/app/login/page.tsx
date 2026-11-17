"use client";

import Link from "next/link";
import AuthPanel from "@/components/auth-panel";
import GoogleAuthButton from "@/components/google-auth-button";

export default function LoginPage() {
  return (
    <AuthPanel
      title="Welcome back to the command centre."
      subtitle="Sign in securely with your Google Account. You will be automatically redirected to your designated dashboard."
    >
      <Link href="/" className="text-xs font-medium text-slate-500 hover:text-slate-800">
        ← Public information
      </Link>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">Sign in</h1>
      <p className="mt-1 text-sm text-slate-500">
        Role-Based Access Control via Official Google Authentication.
      </p>

      {/* ── Official Google Authentication Card ── */}
      <div className="mt-6 p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm">
        <div className="mb-5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full">
            Official Access
          </span>
          <h3 className="mt-2 text-base font-bold text-slate-900">
            Sign In with Google
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed mt-1">
            Sign in using your authorized organization Google account. New unlisted Google accounts are automatically provisioned as <strong>Affected Person</strong> and routed to a clean Citizen Dashboard.
          </p>
        </div>

        {/* Google Authentication Component: automatic immediate redirect upon sign in */}
        <GoogleAuthButton label="Continue with Google" />
      </div>
    </AuthPanel>
  );
}
