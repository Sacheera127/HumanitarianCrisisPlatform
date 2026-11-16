"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  GoogleCitizenUser,
  loadGoogleGsi,
  authenticateGoogleUser,
  getDashboardForUserRoles,
} from "@/lib/google-auth";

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
  label = "Sign in with Google",
  redirectTo,
  stayOnPage = false,
  onSuccess,
  className = "",
}: GoogleAuthButtonProps) {
  const router = useRouter();
  const googleBtnContainerRef = useRef<HTMLDivElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    loadGoogleGsi()
      .then(() => {
        if (!mounted) return;
        // @ts-expect-error window.google provided by GSI SDK
        if (window.google?.accounts?.id && googleBtnContainerRef.current) {
          try {
            // @ts-expect-error window.google provided by GSI SDK
            window.google.accounts.id.initialize({
              client_id: DEFAULT_GOOGLE_CLIENT_ID,
              callback: async (response: { credential?: string }) => {
                if (response?.credential) {
                  await handleCredentialResponse(response.credential);
                }
              },
            });
          } catch {}
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  /** Decode JWT credential from Google Identity Services One Tap / button */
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
    setBusy(true);
    setError(null);
    try {
      const authResult = await authenticateGoogleUser(email, fullName, picture);
      if (onSuccess) onSuccess(authResult.user);

      // If stayOnPage is requested (e.g. on /inquiries page), unlock the form in-place without redirecting
      if (stayOnPage) {
        setBusy(false);
        return;
      }

      // Automatic immediate redirection to assigned dashboard (Rule 1: from /login)
      const dest = redirectTo || authResult.targetUrl || getDashboardForUserRoles(authResult.user.roles, email);
      window.location.href = dest;
    } catch (err) {
      setError((err as Error).message || "Failed to authenticate with backend server.");
      setBusy(false);
    }
  }

  /** Real Google OAuth popup using Google Identity Services (GIS) token client */
  async function launchRealGoogleOAuth() {
    setBusy(true);
    setError(null);

    try {
      await loadGoogleGsi();

      // @ts-expect-error window.google provided by GSI SDK
      if (!window.google?.accounts?.oauth2) {
        throw new Error("Google Identity Services script is loading. Please try again in a moment.");
      }

      // @ts-expect-error window.google provided by GSI SDK
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: DEFAULT_GOOGLE_CLIENT_ID,
        scope: "openid profile email",
        callback: async (tokenResponse: { access_token?: string; error?: string }) => {
          if (tokenResponse?.error) {
            setError(`Google OAuth prompt closed or restricted: ${tokenResponse.error}.`);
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
              setBusy(false);
            }
          }
        },
      });

      tokenClient.requestAccessToken();
    } catch (err) {
      setError((err as Error).message || "Google Cloud popup blocked or not configured for this origin.");
      setBusy(false);
    }
  }

  return (
    <div className="w-full">
      <div ref={googleBtnContainerRef} className="hidden" />

      {/* ── Main Google Sign-In Button ── */}
      <button
        type="button"
        onClick={launchRealGoogleOAuth}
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
        <span>{busy ? "Authenticating with Google & Redirecting…" : label}</span>
      </button>

      {/* Error alert if any */}
      {error && (
        <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold animate-fade-in">
          {error}
        </div>
      )}
    </div>
  );
}
