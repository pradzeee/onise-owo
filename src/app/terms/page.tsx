import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { APP_NAME, LEGAL_VERSIONS } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Terms of Service",
};

export default function TermsPage() {
  return (
    <div className="ambient-canvas flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
      <Header />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <article className="luxury-card space-y-7 p-6 sm:p-10">
          <div className="border-b border-[var(--border)] pb-5">
            <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
              LEGAL • VERSION {LEGAL_VERSIONS.terms_of_service}
            </p>
            <h1 className="font-serif-display mt-2 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
              {APP_NAME}{" "}
              <em className="italic font-medium text-[var(--accent)]">
                Terms of Service
              </em>
            </h1>
            <p className="mt-1.5 text-xs text-[var(--ink-muted)] sm:text-sm">
              Effective for users in the Federal Republic of Nigeria
            </p>
          </div>

          <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-muted)]">
            <h2 className="font-serif-display text-xl font-semibold text-[var(--ink)]">
              1. Eligibility (18+ Only)
            </h2>
            <p>
              You must be at least 18 years old and legally able to enter a
              binding contract in Nigeria to create an account on {APP_NAME}. By
              creating an account, you confirm that all information you provide
              is accurate.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-muted)]">
            <h2 className="font-serif-display text-xl font-semibold text-[var(--ink)]">
              2. Accounts &amp; Roles
            </h2>
            <p>
              Users may register as a Customer or an Artisan. Administrative
              access is never self-assigned. Artisans must complete identity
              verification (via our licensed Nigerian verification provider) and
              guarantor confirmation before they can go online and accept jobs.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-muted)]">
            <h2 className="font-serif-display text-xl font-semibold text-[var(--ink)]">
              3. Quotes, Payments &amp; Cancellations
            </h2>
            <p>
              All prices are quoted in Nigerian Naira (stored internally as
              whole kobo). Payments are processed securely through Paystack with
              a 15% platform commission. Cancellations made after an artisan is
              en route may incur a cancellation fee as displayed before
              confirmation.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-muted)]">
            <h2 className="font-serif-display text-xl font-semibold text-[var(--ink)]">
              4. Safety, Conduct &amp; Suspensions
            </h2>
            <p>
              Fraud, harassment, violence, or off-platform abuse of personal
              data is strictly prohibited. Urgent safety suspensions apply
              immediately and are reviewed by a human administrator within 2
              business days.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-muted)]">
            <h2 className="font-serif-display text-xl font-semibold text-[var(--ink)]">
              5. Governing Law
            </h2>
            <p>
              These Terms are governed by the laws of the Federal Republic of
              Nigeria.
            </p>
          </section>

          <div className="border-t border-[var(--border)] pt-5 text-xs text-[var(--ink-muted)]">
            See also our{" "}
            <Link
              href="/privacy"
              className="font-semibold text-[var(--brand)] underline underline-offset-2"
            >
              Privacy Policy
            </Link>{" "}
            or return to{" "}
            <Link
              href="/"
              className="font-semibold text-[var(--brand)] underline underline-offset-2"
            >
              Home
            </Link>
            .
          </div>
        </article>
      </main>
    </div>
  );
}
