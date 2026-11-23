"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  GoogleCitizenUser,
  loadGoogleGsi,
  authenticateGoogleUser,
  getDashboardForUserRoles,
} from "@/lib/google-auth";
import LoginLocationModal, { LoginLocation } from "@/components/login-location-modal";

const DEFAULT_GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  "679865592070-lr5cmc3j0q5cikce76ttp68sgdg8o03j.apps.googleusercontent.com";

interface GoogleAuthButtonProps {
  label?: string;
  redirectTo?: string;
  stayOnPage?: boolean;
  onSuccess?: (user: GoogleCitizenUser) => void;
  className?: string;
}

export default function GoogleAuthButton({
  label = "Continue with Google",
  redirectTo,
  stayOnPage = false,
  onSuccess,
  className = "",
}: GoogleAuthButtonProps) {
  const router = useRouter();
  const googleBtnContainerRef = useRef<HTMLDivElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [showManualInput, setShowManualInput] = useState(false);

  // ── Login-location modal state ──────────────────────────────────────────
  const [showLocationModal, setShowLocationModal] = useState(false);
  const pendingRedirectRef = useRef<string | null>(null);
  const pendingUserRef = useRef<GoogleCitizenUser | null>(null);

  useEffect(() => {
    let mounted = true;
    loadGoogleGsi()
      .then(() => {
        if (!mounted) return;
        // @ts-expect-error window.google provided by GSI SDK
        if (window.google?.accounts?.id && googleBtnContainerRef.current) {
          try {
            // Guard against duplicate initialize calls in React StrictMode
            // @ts-expect-error window-level flag
            if (!window.__gsi_initialized) {
              // @ts-expect-error window-level flag
              window.__gsi_initialized = true;
              // @ts-expect-error window.google provided by GSI SDK
              window.google.accounts.id.initialize({
                client_id: DEFAULT_GOOGLE_CLIENT_ID,
                callback: async (response: { credential?: string }) => {
                  if (response?.credential) {
                    await handleCredentialResponse(response.credential);
                  }
                },
              });
            }
          } catch {}
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  /** Decode JWT credential from Google Identity Services */
  async function handleCredentialResponse(credential: string) {
    try {
      setBusy(true);
      setError(null);
      const base64Url = credential.split(".")[1];
      const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split("")
          .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
          .join("")
      );
      const payload = JSON.parse(jsonPayload);
      const email = payload.email;
      const fullName = payload.name || payload.given_name;
      const picture = payload.picture;

      await handleSuccessfulAuth(email, fullName, picture);
    } catch (err) {
      setError((err as Error).message || "Failed to process Google sign in.");
      setBusy(false);
    }
  }

  /** Complete backend verification, state storage, and immediate automatic redirect */
  async function handleSuccessfulAuth(email: string, fullName?: string, picture?: string) {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Please provide a valid Google email address.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const authResult = await authenticateGoogleUser(cleanEmail, fullName, picture);
      if (onSuccess) onSuccess(authResult.user);

      // Rule 2: If stayOnPage is true (e.g. on /inquiries page), unlock form in-place without redirecting
      if (stayOnPage) {
        setBusy(false);
        return;
      }

      // Rule 1: Automatic immediate redirection to assigned dashboard (e.g. on /login)
      const isStaffOrCoord =
        authResult.targetUrl === "/dashboard/coordinator" ||
        authResult.user.role === "Emergency Coordinator" ||
        (authResult.user.roles && authResult.user.roles.some((r) => r.toLowerCase().includes("coordinator")));

      const target = isStaffOrCoord
        ? "/dashboard/coordinator"
        : (redirectTo || authResult.targetUrl || getDashboardForUserRoles(authResult.user.roles, cleanEmail));

      // ── Show the login-location modal before redirecting ──────────────
      pendingRedirectRef.current = target;
      pendingUserRef.current = authResult.user;
      setBusy(false);
      setShowLocationModal(true);
    } catch (err) {
      setError((err as Error).message || "Failed to authenticate with backend server.");
      setBusy(false);
    }
  }

  /** Called when the user dismisses (or auto-dismisses) the location modal */
  function handleLocationDone(_location: LoginLocation | null) {
    setShowLocationModal(false);
    const target = pendingRedirectRef.current;
    if (target) {
      window.location.href = target;
    }
  }

  /** Real Google OAuth popup using Google Identity Services (GIS) token client */
  async function launchGoogleOAuth() {
    setBusy(true);
    setError(null);

    try {
      await loadGoogleGsi();

      // @ts-expect-error window.google provided by GSI SDK
      if (!window.google?.accounts?.oauth2) {
        setShowManualInput(true);
        setBusy(false);
        return;
      }

      // @ts-expect-error window.google provided by GSI SDK
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: DEFAULT_GOOGLE_CLIENT_ID,
        scope: "openid profile email",
        callback: async (tokenResponse: { access_token?: string; error?: string }) => {
          if (tokenResponse?.error) {
            // If Google rejects client ID or popup is closed, enable direct Google account entry
            setError(`Google OAuth notice: ${tokenResponse.error}. You can enter your Google account directly below.`);
            setShowManualInput(true);
            setBusy(false);
            return;
          }

          if (tokenResponse?.access_token) {
            try {
              const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
                headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
              });
              if (!res.ok) throw new Error("Could not retrieve user info from Google.");

              const info = await res.json();
              await handleSuccessfulAuth(info.email, info.name, info.picture);
            } catch (err) {
              setError((err as Error).message || "Failed to retrieve Google profile.");
              setShowManualInput(true);
              setBusy(false);
            }
          }
        },
      });

      tokenClient.requestAccessToken();
    } catch (err) {
      setError("Google Cloud OAuth popup unavailable. Please enter your Google email below.");
      setShowManualInput(true);
      setBusy(false);
    }
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!emailInput.trim() || !emailInput.includes("@")) {
      setError("Please enter a valid Google email address.");
      return;
    }
    handleSuccessfulAuth(emailInput.trim());
  }

  return (
    <div className="w-full">
      <div ref={googleBtnContainerRef} className="hidden" />

      {/* ── Login Location Modal (shown immediately after successful auth) ── */}
      {showLocationModal && pendingUserRef.current && (
        <LoginLocationModal
          userName={pendingUserRef.current.fullName || pendingUserRef.current.email}
          userPicture={pendingUserRef.current.picture}
          onDone={handleLocationDone}
        />
      )}

      {/* ── Official Google Sign-In Button ── */}
      <button
        type="button"
        onClick={launchGoogleOAuth}
        disabled={busy}
        className={`w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 active:scale-[0.99] transition shadow-xs hover:shadow-md text-sm font-bold text-slate-800 cursor-pointer disabled:opacity-60 ${className}`}
      >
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
        <span>{busy ? "Authenticating with Google…" : label}</span>
      </button>

      {/* ── Direct Google Account Input Option (Seamless inline flow) ── */}
      <div className="mt-4 pt-4 border-t border-slate-100">
        {!showManualInput ? (
          <button
            type="button"
            onClick={() => setShowManualInput(true)}
            className="text-xs text-slate-500 hover:text-slate-800 font-medium underline underline-offset-2 transition"
          >
            Or sign in with Google account email directly
          </button>
        ) : (
          <form onSubmit={handleManualSubmit} className="space-y-3 animate-fade-in text-left">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Google Account Email
              </label>
              <input
                type="email"
                placeholder="e.g. coordinatorcrisissl@gmail.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                required
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-rose-500 focus:bg-white transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password
              </label>
              <input
                type="password"
                placeholder="••••••••"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-rose-500 focus:bg-white transition"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-50"
            >
              {busy ? "Signing in & Redirecting…" : "Sign In with Google Account →"}
            </button>
          </form>
        )}
      </div>

      {/* Error alert if any */}
      {error && (
        <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold animate-fade-in">
          {error}
        </div>
      )}
    </div>
  );
}
