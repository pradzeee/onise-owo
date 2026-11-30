"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signInWithPopup, signOut } from "firebase/auth";
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  User,
  Wrench,
} from "lucide-react";
import { TRADES } from "@/lib/constants";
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

interface SignupFormProps {
  firebaseConfigured?: boolean;
  supabaseConfigured?: boolean;
}

export function SignupForm({
  firebaseConfigured = false,
  supabaseConfigured = false,
}: SignupFormProps) {
  const router = useRouter();
  const [role, setRole] = useState<"customer" | "artisan">("customer");
  const [trade, setTrade] = useState<string>("plumber");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canUseFirebase = firebaseConfigured && isFirebaseClientConfigured();
  const canUseSupabase = supabaseConfigured && isSupabaseConfigured();

  async function completeFirebaseSignup(
    idToken: string,
    resolvedDisplayName: string,
  ) {
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idToken,
        mode: "signup",
        role,
        trade: role === "artisan" ? trade : undefined,
        displayName: resolvedDisplayName,
        acceptedTerms: true,
      }),
    });

    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      nextPath?: string;
    };

    if (!res.ok || !data.ok) {
      // Prevent half-signed-in state if duplicate role signup was rejected
      await signOut(getFirebaseAuth()).catch(() => {});
      throw new Error(
        data.error ?? "Registration failed. Please check your details.",
      );
    }

    router.push(data.nextPath ?? "/dashboard");
    router.refresh();
  }

  async function handleGoogleSignUp() {
    if (googleLoading) return;
    setError(null);

    if (!acceptedTerms) {
      setError(
        "Please confirm you are 18 or older and accept our Terms of Service and Privacy Policy before continuing with Google.",
      );
      return;
    }

    if (canUseFirebase) {
      setGoogleLoading(true);
      try {
        const auth = getFirebaseAuth();
        const provider = getGoogleAuthProvider();
        const credential = await signInWithPopup(auth, provider);
        const idToken = await credential.user.getIdToken();
        const resolvedName =
          credential.user.displayName?.trim() ||
          credential.user.email?.split("@")[0] ||
          "Onise User";
        await completeFirebaseSignup(idToken, resolvedName);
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
        <Link
          href="/login"
          className="flex items-center justify-center rounded-lg py-2.5 text-gray-500 transition hover:text-gray-900"
        >
          Log In
        </Link>
        <div className="flex items-center justify-center rounded-lg bg-white py-2.5 text-[#0B6E4F] shadow-xs">
          Sign Up
        </div>
      </div>

      {/* 2. Role & Category Selection */}
      <div className="space-y-4">
        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-gray-700">
            1. Select Your Account Type
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole("customer")}
              className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition ${
                role === "customer"
                  ? "border-[#0B6E4F] bg-[#EBF7F2] text-[#08523B] ring-2 ring-[#0B6E4F]/20"
                  : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50"
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <User className="h-5 w-5 text-[#0B6E4F]" />
                {role === "customer" && (
                  <CheckCircle2 className="h-4 w-4 text-[#0B6E4F]" />
                )}
              </div>
              <span className="mt-2 text-sm font-bold">Customer</span>
              <span className="mt-0.5 text-[11px] leading-tight text-gray-500">
                Hire trusted artisans for quick jobs
              </span>
            </button>

            <button
              type="button"
              onClick={() => setRole("artisan")}
              className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition ${
                role === "artisan"
                  ? "border-[#0B6E4F] bg-[#EBF7F2] text-[#08523B] ring-2 ring-[#0B6E4F]/20"
                  : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50"
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <Wrench className="h-5 w-5 text-[#0B6E4F]" />
                {role === "artisan" && (
                  <CheckCircle2 className="h-4 w-4 text-[#0B6E4F]" />
                )}
              </div>
              <span className="mt-2 text-sm font-bold">Artisan</span>
              <span className="mt-0.5 text-[11px] leading-tight text-gray-500">
                Offer trade skills &amp; receive requests
              </span>
            </button>
          </div>
        </div>

        {/* Trade Category Selection for Artisans */}
        {role === "artisan" && (
          <div className="rounded-xl border border-emerald-200 bg-[#EBF7F2]/60 p-3.5">
            <label
              htmlFor="trade"
              className="mb-1.5 block text-xs font-bold text-[#08523B]"
            >
              What is your primary trade?
            </label>
            <div className="relative">
              <Briefcase
                className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#0B6E4F]"
                aria-hidden="true"
              />
              <select
                id="trade"
                name="trade"
                value={trade}
                onChange={(e) => setTrade(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-gray-300 bg-white pl-10 pr-4 text-sm font-semibold text-gray-900 focus:border-[#0B6E4F] focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/20"
              >
                {TRADES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label} ({t.description})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Mandatory 18+ & Legal Acceptance before Google OAuth */}
        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs leading-relaxed text-gray-700">
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(e) => setAcceptedTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-gray-300 text-[#0B6E4F] focus:ring-[#0B6E4F]"
          />
          <span>
            I confirm I am 18 years or older and accept the{" "}
            <Link
              href="/terms"
              target="_blank"
              className="font-semibold text-[#0B6E4F] underline"
            >
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              target="_blank"
              className="font-semibold text-[#0B6E4F] underline"
            >
              Privacy Policy
            </Link>
            .
          </span>
        </label>
      </div>

      {/* 3. Official Google OAuth Button */}
      <button
        type="button"
        disabled={googleLoading}
        onClick={handleGoogleSignUp}
        className="mt-5 flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-800 shadow-xs transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/20 disabled:cursor-not-allowed disabled:opacity-60"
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

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <p className="font-medium">{error}</p>
        </div>
      )}

      <p className="mt-5 text-center text-xs text-gray-500">
        Already registered?{" "}
        <Link href="/login" className="font-bold text-[#0B6E4F] hover:underline">
          Log in to your account
        </Link>
      </p>
    </div>
  );
}
