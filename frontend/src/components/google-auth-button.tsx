"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  GoogleCitizenUser,
  saveGoogleCitizenUser,
  loadGoogleGsi,
} from "@/lib/google-auth";

const DEFAULT_GOOGLE_CLIENT_ID = "679865592070-lr5cmc3j0q5cikce76ttp68sgdg8o03j.apps.googleusercontent.com";

interface GoogleAuthButtonProps {
  label?: string;
  redirectTo?: string;
  onSuccess?: (user: GoogleCitizenUser) => void;
  className?: string;
}

export default function GoogleAuthButton({
  label = "Sign in with Google (Citizen Dashboard)",
  redirectTo = "/portal",
  onSuccess,
  className = "",
}: GoogleAuthButtonProps) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [googleEmail, setGoogleEmail] = useState("");
  const [googleName, setGoogleName] = useState("");
  const [clientIdInput, setClientIdInput] = useState(DEFAULT_GOOGLE_CLIENT_ID);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Suggested realistic Sri Lankan citizen Google profiles for fast local testing
  const SUGGESTED_ACCOUNTS = [
    {
      name: "Madhawa Aravinda",
      email: "madhawa.citizen@gmail.com",
      picture: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=160&h=160&q=80",
    },
    {
      name: "Chamath Fernando",
      email: "chamath.inquiry@gmail.com",
      picture: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=160&h=160&q=80",
    },
    {
      name: "Sacheera Dilshan",
      email: "sacheera.citizen@gmail.com",
      picture: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&h=160&q=80",
    },
  ];

  useEffect(() => {
    // Preload Google Identity Services SDK
    loadGoogleGsi().catch(() => {});
    if (typeof window !== "undefined") {
      const savedCid = window.localStorage.getItem("sl_dms_google_client_id") || DEFAULT_GOOGLE_CLIENT_ID;
      if (savedCid) setClientIdInput(savedCid);
    }
  }, []);

  /** Real Google OAuth popup using Google Identity Services (GIS) token client */
  async function launchRealGoogleOAuth() {
    setBusy(true);
    setError(null);

    const activeClientId =
      process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
      DEFAULT_GOOGLE_CLIENT_ID ||
      clientIdInput.trim() ||
      (typeof window !== "undefined" ? window.localStorage.getItem("sl_dms_google_client_id") : null);

    if (!activeClientId) {
      setError("Please paste your Google Client ID below to launch the official Google popup, or use 1-click citizen sign in.");
      setBusy(false);
      return;
    }

    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem("sl_dms_google_client_id", activeClientId);
      }

      await loadGoogleGsi();

      // @ts-expect-error window.google provided by GSI SDK
      if (!window.google?.accounts?.oauth2) {
        throw new Error("Google Identity Services script is loading. Please try again in 2 seconds.");
      }

      // @ts-expect-error window.google provided by GSI SDK
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: activeClientId,
        scope: "openid profile email",
        callback: async (tokenResponse: { access_token?: string; error?: string }) => {
          if (tokenResponse?.error) {
            setError(`Google OAuth error: ${tokenResponse.error}. If testing origins, ensure http://localhost:3000 is authorized in Google Cloud Console.`);
            setBusy(false);
            setModalOpen(true);
            return;
          }

          if (tokenResponse?.access_token) {
            try {
              // Fetch real user profile from Google UserInfo API
              const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
                headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
              });
              if (!res.ok) throw new Error("Could not retrieve user info from Google.");

              const info = await res.json();
              const citizenUser: GoogleCitizenUser = {
                id: info.sub || `google_${Date.now()}`,
                fullName: info.name || `${info.given_name || ""} ${info.family_name || ""}`.trim() || info.email.split("@")[0],
                givenName: info.given_name,
                familyName: info.family_name,
                email: info.email,
                picture: info.picture || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=160&h=160&q=80",
                role: "citizen",
                authMethod: "google",
                loggedInAt: new Date().toISOString(),
              };

              saveGoogleCitizenUser(citizenUser);
              setModalOpen(false);
              if (onSuccess) onSuccess(citizenUser);
              const target = redirectTo || "/portal";
              router.push(target);
              router.refresh();
            } catch {
              setError("Failed to fetch Google profile details. Please try again or use 1-click citizen access.");
              setModalOpen(true);
            } finally {
              setBusy(false);
            }
          }
        },
      });

      tokenClient.requestAccessToken();
    } catch (err) {
      setError((err as Error).message || "Failed to initialize Google OAuth.");
      setBusy(false);
      setModalOpen(true);
    }
  }

  /** Direct button click: launches real Google OAuth popup first */
  async function handleButtonClick() {
    try {
      await launchRealGoogleOAuth();
    } catch {
      setModalOpen(true);
    }
  }

  /** Complete sign in for citizen user */
  function completeCitizenSignIn(name: string, email: string, pictureUrl?: string) {
    if (!email || !email.includes("@")) {
      setError("Please enter a valid Google email address.");
      return;
    }

    setBusy(true);
    setError(null);

    const user: GoogleCitizenUser = {
      id: `usr_${btoa(email).slice(0, 12)}`,
      fullName: name || email.split("@")[0],
      email: email,
      picture: pictureUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=160&h=160&q=80",
      role: "citizen",
      authMethod: "google",
      loggedInAt: new Date().toISOString(),
    };

    saveGoogleCitizenUser(user);
    setBusy(false);
    setModalOpen(false);

    if (onSuccess) onSuccess(user);
    const target = redirectTo || "/portal";
    router.push(target);
    router.refresh();
  }

  return (
    <>
      {/* ── Main Google Auth Trigger Button (Directly launches Real Google OAuth Popup) ── */}
      <button
        type="button"
        onClick={handleButtonClick}
        disabled={busy}
        className={`w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 transition shadow-xs hover:shadow-sm text-sm font-semibold text-slate-700 cursor-pointer disabled:opacity-60 ${className}`}
      >
        {/* Official Google G Logo SVG */}
        <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
          />
        </svg>
        <span>{busy ? "Connecting with Google…" : label}</span>
      </button>

      {/* ── Subtitle Notice & Modal Trigger Option ── */}
      <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 font-medium px-1">
        <span>🔒 Public citizen access only (Inquiries & tracking)</span>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="text-[#ff8c42] hover:underline font-semibold cursor-pointer"
        >
          Options
        </button>
      </div>

      {/* ── Interactive Google Account Picker / OAuth Modal ── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-fade-in">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-full bg-slate-100 grid place-items-center">
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Sign in with Google</h3>
                  <p className="text-[11px] text-slate-500">Public Citizen Access · Emergency Inquiries Only</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-xl font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
                {error}
              </div>
            )}

            {/* Option A: Real Google OAuth Popup Launch */}
            <div className="mt-4 p-4 rounded-xl bg-orange-50/50 border border-[#ff8c42]/30">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-800">🌐 Real Google Account Chooser</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#ff8c42] bg-white px-2 py-0.5 rounded-full border border-[#ff8c42]/40">
                  Google Cloud
                </span>
              </div>
              <p className="text-xs text-slate-600 mb-3">
                Sign in with your Google account. Your name and profile picture will appear in the top-right corner.
              </p>

              <button
                type="button"
                onClick={launchRealGoogleOAuth}
                disabled={busy}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold text-white shadow-xs hover:opacity-95 transition cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: "#ff8c42" }}
              >
                {busy ? "Connecting with Google…" : "🚀 Launch Google Account Chooser"}
              </button>
            </div>

            {/* Divider */}
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-[11px] uppercase font-bold text-slate-400">
                <span className="bg-white px-2">Or 1-Click Fast Citizen Sign-In</span>
              </div>
            </div>

            {/* Option B: 1-Click Instant Citizen Accounts */}
            <div className="space-y-2">
              {SUGGESTED_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => completeCitizenSignIn(acc.name, acc.email, acc.picture)}
                  disabled={busy}
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100 hover:border-slate-300 transition text-left cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={acc.picture}
                      alt={acc.name}
                      className="h-9 w-9 rounded-full object-cover ring-2 ring-emerald-500/40"
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-900 group-hover:text-[#ff8c42] transition">
                        {acc.name}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono">{acc.email}</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-slate-400 group-hover:text-[#ff8c42]">
                    Select →
                  </span>
                </button>
              ))}
            </div>

            {/* Option C: Custom Google Account */}
            <div className="mt-4 pt-4 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-700 mb-2">Or enter your own Google account details:</p>
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Your Full Name (e.g. Ruwan Silva)"
                  value={googleName}
                  onChange={(e) => setGoogleName(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#ff8c42]"
                />
                <input
                  type="email"
                  placeholder="Your Google Email (e.g. ruwan.silva@gmail.com)"
                  value={googleEmail}
                  onChange={(e) => setGoogleEmail(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#ff8c42]"
                />
                <button
                  type="button"
                  onClick={() => completeCitizenSignIn(googleName, googleEmail)}
                  disabled={busy || !googleEmail.includes("@")}
                  className="w-full py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 transition cursor-pointer disabled:opacity-40"
                >
                  Continue with This Account
                </button>
              </div>
            </div>

            {/* Footer Notice */}
            <div className="mt-4 pt-3 border-t border-slate-100 text-center">
              <p className="text-[10px] text-slate-400">
                🔒 Verification role: <span className="text-slate-600 font-semibold">citizen</span>. Has zero management or backend admin privileges.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
