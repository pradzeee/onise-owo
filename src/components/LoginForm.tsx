"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signInWithPopup } from "firebase/auth";
import { AlertCircle, ShieldCheck } from "lucide-react";
import {
  getFirebaseAuth,
  getGoogleAuthProvider,
  isFirebaseClientConfigured,
  mapFirebaseAuthError,
} from "@/lib/firebase/client";
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";

interface LoginFormProps {
  firebaseConfigured?: boolean;
  supabaseConfigured?: boolean;
}

export function LoginForm({
  firebaseConfigured = false,
  supabaseConfigured = false,
}: LoginFormProps) {
  const router = useRouter();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canUseFirebase = firebaseConfigured && isFirebaseClientConfigured();
  const canUseSupabase = supabaseConfigured && isSupabaseConfigured();

  async function establishFirebaseSession(idToken: string) {
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken, mode: "login" }),
    });

    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      nextPath?: string;
    };

    if (!res.ok || !data.ok) {
      throw new Error(data.error ?? "Unable to establish session.");
    }

    router.push(data.nextPath ?? "/dashboard");
    router.refresh();
  }

  async function handleGoogleSignIn() {
    if (googleLoading) return;
    setError(null);

    if (canUseFirebase) {
      setGoogleLoading(true);
      try {
        const auth = getFirebaseAuth();
        const provider = getGoogleAuthProvider();
        const credential = await signInWithPopup(auth, provider);
        const idToken = await credential.user.getIdToken();
        await establishFirebaseSession(idToken);
      } catch (err) {
        setError(mapFirebaseAuthError(err));
        setGoogleLoading(false);
      }
      return;
    }

    if (canUseSupabase) {
      setGoogleLoading(true);
      try {
        const supabase = createSupabaseBrowserClient();
        const origin = window.location.origin;
        const { error: oauthError } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: `${origin}/auth/callback`,
          },
        });

        if (oauthError) {
          setError(oauthError.message);
          setGoogleLoading(false);
        }
      } catch {
        setError("Google sign-in was interrupted. Please try again.");
        setGoogleLoading(false);
      }
      return;
    }

    setError("Google sign-in is not configured on this environment yet.");
  }

  return (
    <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-lg shadow-gray-200/40 sm:p-7">
      {/* 1. Log In / Sign Up Segmented Switcher */}
      <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1 text-xs font-bold uppercase tracking-wider">
        <div className="flex items-center justify-center rounded-lg bg-white py-2.5 text-[#0B6E4F] shadow-xs">
          Log In
        </div>
        <Link
          href="/signup"
          className="flex items-center justify-center rounded-lg py-2.5 text-gray-500 transition hover:text-gray-900"
        >
          Sign Up
        </Link>
      </div>

      {/* 2. Google-Only Sign-In */}
      <div className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-[#EBF7F2]/70 p-3.5 text-xs leading-relaxed text-[#08523B]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0B6E4F]" />
          <p>
            Sign in with your verified Google account. No passwords needed — new
            accounts will complete quick role selection right after Google sign-in.
          </p>
        </div>

        <button
          type="button"
          disabled={googleLoading}
          onClick={handleGoogleSignIn}
          className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-800 shadow-xs transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/20 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
          {googleLoading ? "Connecting to Google..." : "Continue with Google"}
        </button>

        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <p className="font-medium">{error}</p>
          </div>
        ) : null}

        <p className="pt-2 text-center text-xs text-gray-500">
          Don&apos;t have an account yet?{" "}
          <Link href="/signup" className="font-bold text-[#0B6E4F] hover:underline">
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
}
