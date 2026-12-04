import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock, ShieldCheck, Sparkles } from "lucide-react";
import { Header } from "@/components/Header";
import { LoginForm } from "@/components/LoginForm";
import { APP_NAME } from "@/lib/constants";
import { isFirebaseServerConfigured } from "@/lib/firebase/server";
import {
  createSupabaseServerClient,
  isRealSupabaseConfigured,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Log in",
};

export default async function LoginPage() {
  const configured = isSupabaseServerConfigured();
  const firebaseConfigured = isFirebaseServerConfigured();
  const supabaseConfigured = isRealSupabaseConfigured();

  if (configured) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      redirect(profile?.role ? "/dashboard" : "/onboarding");
    }
  }

  return (
    <div className="ambient-canvas flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
      <Header />

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-8 sm:py-12">
        <div className="mb-6 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)]/85 px-3.5 py-1 backdrop-blur-md">
            <Sparkles
              className="h-3.5 w-3.5 text-[var(--accent)]"
              aria-hidden="true"
            />
            <span className="font-mono-tech text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--ink-muted)]">
              01 — SECURE ACCESS
            </span>
          </div>
          <h1 className="font-serif-display mt-3.5 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
            Welcome back to{" "}
            <em className="italic font-medium text-[var(--accent)]">
              {APP_NAME}
            </em>
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[var(--ink-muted)] sm:text-sm">
            Access verified Nigerian artisans or manage incoming job requests.
          </p>
        </div>

        <LoginForm
          firebaseConfigured={firebaseConfigured}
          supabaseConfigured={supabaseConfigured}
        />

        {/* Trust Badges Footer */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-[11px] font-medium text-[var(--ink-muted)]">
          <span className="flex items-center gap-1.5">
            <ShieldCheck
              className="h-3.5 w-3.5 text-[var(--brand)]"
              aria-hidden="true"
            />
            Identity Verified
          </span>
          <span aria-hidden="true">•</span>
          <span className="flex items-center gap-1.5">
            <Lock
              className="h-3.5 w-3.5 text-[var(--brand)]"
              aria-hidden="true"
            />
            Paystack Escrow
          </span>
          <span aria-hidden="true">•</span>
          <span className="font-mono-tech text-[10px] uppercase tracking-[0.12em]">
            NDPA 2023
          </span>
        </div>

        <p className="mt-4 text-center text-[11px] leading-relaxed text-[var(--ink-muted)]">
          By signing in, you agree to our{" "}
          <Link
            href="/terms"
            className="text-[var(--ink)] underline underline-offset-2 transition hover:text-[var(--brand)]"
          >
            Terms
          </Link>{" "}
          and{" "}
          <Link
            href="/privacy"
            className="text-[var(--ink)] underline underline-offset-2 transition hover:text-[var(--brand)]"
          >
            Privacy Policy
          </Link>
          .
        </p>
      </main>
    </div>
  );
}
