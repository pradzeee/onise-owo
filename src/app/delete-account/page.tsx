import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { AccountDeletionFlow } from "@/components/AccountDeletionFlow";

export const metadata: Metadata = {
  title: "Delete Account",
};

/**
 * Public account deletion page — works WITHOUT login and confirms with an SMS OTP.
 */
export default function PublicDeleteAccountPage() {
  return (
    <div className="ambient-canvas flex min-h-dvh flex-col">
      <Header />

      <main className="mx-auto w-full max-w-2xl flex-1 space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        <div className="luxury-card p-5 sm:p-7">
          <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--danger)]">
            01 — NDPA 2023 RIGHT TO ERASURE • NO LOGIN REQUIRED
          </p>
          <h1 className="font-serif-display mt-2 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
            Delete your Oníṣẹ́ ọwọ́ account
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
            You can request permanent account deletion right here without signing in.
            We&apos;ll verify your identity with a one-time SMS code sent to your
            registered Nigerian mobile number.
          </p>
        </div>

        <AccountDeletionFlow mode="public" />

        <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-[var(--ink-muted)]">
          <div className="flex flex-wrap gap-4">
            <Link
              href="/privacy"
              className="underline underline-offset-4 transition hover:text-[var(--ink)]"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="underline underline-offset-4 transition hover:text-[var(--ink)]"
            >
              Terms of Service
            </Link>
          </div>
          <Link
            href="/login"
            className="font-semibold text-[var(--brand)] underline underline-offset-4 transition hover:opacity-80"
          >
            Sign in instead
          </Link>
        </div>
      </main>
    </div>
  );
}
