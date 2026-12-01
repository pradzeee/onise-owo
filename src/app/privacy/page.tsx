import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { APP_NAME, LEGAL_VERSIONS } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  return (
    <div className="ambient-canvas flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
      <Header />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <article className="luxury-card space-y-7 p-6 sm:p-10">
          <div className="border-b border-[var(--border)] pb-5">
            <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--brand)]">
              NDPA 2023 ALIGNED • VERSION {LEGAL_VERSIONS.privacy_policy}
            </p>
            <h1 className="font-serif-display mt-2 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
              {APP_NAME}{" "}
              <em className="italic font-medium text-[var(--accent)]">
                Privacy Policy
              </em>
            </h1>
            <p className="mt-1.5 text-xs text-[var(--ink-muted)] sm:text-sm">
              Nigeria Data Protection Act (NDPA) compliant data handling summary
            </p>
          </div>

          <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-muted)]">
            <h2 className="font-serif-display text-xl font-semibold text-[var(--ink)]">
              1. Data We Collect
            </h2>
            <p>
              We collect only the minimum personal data needed to operate{" "}
              {APP_NAME}: your phone number for OTP login, your selected role,
              consent records (type, version, and UTC timestamp), and—when you
              choose to use them—rounded location (~100 metres, with no location
              history) and notification preferences.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-muted)]">
            <h2 className="font-serif-display text-xl font-semibold text-[var(--ink)]">
              2. Separate &amp; Withdrawable Consents
            </h2>
            <p>
              Location access, push notifications, and (for artisans) biometric
              face matching each require their own separate consent. You can
              grant or withdraw any of these optional consents at any time from
              your dashboard.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-muted)]">
            <h2 className="font-serif-display text-xl font-semibold text-[var(--ink)]">
              3. Identity Verification (No NIN Storage)
            </h2>
            <p>
              For artisan verification, your NIN and live selfie are sent
              directly to our licensed verification provider after explicit
              consent. We never store your NIN number or bank account
              details—only the provider reference, verification result, Paystack
              recipient code, and keyed cryptographic hashes to prevent
              duplicate accounts.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-muted)]">
            <h2 className="font-serif-display text-xl font-semibold text-[var(--ink)]">
              4. Security, Logging &amp; Retention
            </h2>
            <p>
              We never log phone numbers, NINs, home addresses, or chat
              messages. Every database table enforces strict row-level security
              so other users cannot read or alter your personal records. When
              you delete your account, personal data is erased within 30 days;
              payment accounting records are retained for 6 years with your name
              replaced by an anonymous ID as required by law.
            </p>
          </section>

          <div className="flex flex-wrap items-center gap-4 border-t border-[var(--border)] pt-5 text-xs text-[var(--ink-muted)]">
            <Link
              href="/settings"
              className="font-semibold text-[var(--brand)] underline underline-offset-2"
            >
              Settings (Download my data)
            </Link>
            <Link
              href="/delete-account"
              className="font-semibold text-[var(--danger)] underline underline-offset-2"
            >
              Delete my account (no login needed)
            </Link>
            <Link
              href="/terms"
              className="font-semibold text-[var(--brand)] underline underline-offset-2"
            >
              Terms of Service
            </Link>
            <Link
              href="/"
              className="font-semibold text-[var(--brand)] underline underline-offset-2"
            >
              Home
            </Link>
          </div>
        </article>
      </main>
    </div>
  );
}
