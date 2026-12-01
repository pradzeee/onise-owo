import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { ArtisanOnboardingForm } from "@/components/ArtisanOnboardingForm";
import { Header } from "@/components/Header";
import {
  TRADES,
  type ArtisanProfileRecord,
  type ArtisanTrade,
  type ArtisanVerificationRecord,
  type GuarantorVerificationRecord,
} from "@/lib/constants";
import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import { formatLagosDateTime } from "@/lib/time";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Artisan Verification",
};

export default async function ArtisanOnboardingPage() {
  if (!isSupabaseServerConfigured()) {
    redirect("/login");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, display_name, verification_status, account_status")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.role) {
    redirect("/onboarding");
  }

  if (profile.role !== "artisan") {
    redirect("/dashboard");
  }

  const [{ data: artisanData }, { data: verifData }, { data: guarantorData }] =
    await Promise.all([
      supabase
        .from("artisan_profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("artisan_verifications")
        .select(
          "id, user_id, provider_name, provider_reference, provider_status, liveness_passed, face_match_passed, checked_at, created_at, updated_at",
        )
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("guarantor_verifications")
        .select(
          "id, artisan_id, guarantor_name, status, confirmed_at, sms_sent_at, created_at, updated_at",
        )
        .eq("artisan_id", user.id)
        .maybeSingle(),
    ]);

  const artisan = artisanData as ArtisanProfileRecord | null;
  const verification = verifData as ArtisanVerificationRecord | null;
  const guarantor = guarantorData as GuarantorVerificationRecord | null;

  const canSubmitForm =
    !artisan ||
    artisan.verification_status === "unverified" ||
    artisan.verification_status === "rejected" ||
    verification?.provider_status === "failed";

  const metaTrade = (user.user_metadata as { trade?: string } | undefined)
    ?.trade;
  const defaultTrade = TRADES.some(
    (t) => t.id === (artisan?.trade ?? metaTrade),
  )
    ? ((artisan?.trade ?? metaTrade) as ArtisanTrade)
    : "plumber";
  const defaultName =
    artisan?.full_name ??
    profile.display_name ??
    (user.user_metadata as { display_name?: string } | undefined)
      ?.display_name ??
    "";

  const statusTone =
    artisan?.verification_status === "approved"
      ? "border-[var(--brand)]/30 bg-[var(--brand-soft)] text-[var(--brand)]"
      : artisan?.verification_status === "rejected" ||
          artisan?.verification_status === "suspended"
        ? "border-[var(--danger)]/35 bg-[var(--danger)]/10 text-[var(--danger)]"
        : "border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--accent)]";

  return (
    <div className="ambient-canvas flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
      <Header isAuthenticated roleLabel="artisan" />

      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-muted)] transition hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to dashboard
          </Link>
        </div>

        <section className="luxury-card p-6 sm:p-8">
          <p className="font-mono-tech text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
            01 — VERIFICATION
          </p>
          <div className="mt-3 flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] text-[var(--brand)]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-serif-display text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
                Artisan <span className="italic text-[var(--brand)]">Verification</span>
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                Complete your craft profile, NIN biometric face match &amp; liveness check,
                Paystack payout setup, and guarantor confirmation. Only approved artisans
                can go Online.
              </p>
            </div>
          </div>
        </section>

        {/* Live verification progress summary if submitted */}
        {artisan ? (
          <section className="luxury-card space-y-4 p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--ink-muted)]">
                  DOSSIER STATUS
                </p>
                <h2 className="font-serif-display mt-0.5 text-2xl font-semibold text-[var(--ink)]">
                  Current Verification Progress
                </h2>
              </div>
              <span
                className={`font-mono-tech rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] ${statusTone}`}
              >
                {artisan.verification_status}
              </span>
            </div>

            {artisan.rejection_reason ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-[var(--danger)]/35 bg-[var(--danger)]/10 p-4 text-xs text-[var(--danger)]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Admin review note</p>
                  <p className="mt-0.5 leading-relaxed opacity-90">
                    {artisan.rejection_reason}
                  </p>
                </div>
              </div>
            ) : null}

            <div className="grid gap-3 text-xs sm:grid-cols-3">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
                <div className="flex items-center gap-2 font-semibold text-[var(--ink)]">
                  {verification?.provider_status === "passed" ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[var(--brand)]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Clock
                      className="h-4 w-4 shrink-0 text-[var(--accent)]"
                      aria-hidden="true"
                    />
                  )}
                  NIN + Face Match
                </div>
                <p className="font-mono-tech mt-1.5 text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
                  {verification?.provider_status ?? "Not checked"}
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
                <div className="flex items-center gap-2 font-semibold text-[var(--ink)]">
                  {guarantor?.status === "confirmed" ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[var(--brand)]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Clock
                      className="h-4 w-4 shrink-0 text-[var(--accent)]"
                      aria-hidden="true"
                    />
                  )}
                  Guarantor
                </div>
                <p className="mt-1.5 capitalize text-[var(--ink-muted)]">
                  {guarantor
                    ? `${guarantor.guarantor_name} — ${guarantor.status}`
                    : "Pending"}
                </p>
                {guarantor?.confirmed_at ? (
                  <p className="font-mono-tech mt-1 text-[10px] text-[var(--ink-muted)]">
                    {formatLagosDateTime(guarantor.confirmed_at)}
                  </p>
                ) : null}
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
                <div className="flex items-center gap-2 font-semibold text-[var(--ink)]">
                  {artisan.payout_recipient_code ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[var(--brand)]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Clock
                      className="h-4 w-4 shrink-0 text-[var(--accent)]"
                      aria-hidden="true"
                    />
                  )}
                  Payout Setup
                </div>
                <p className="font-mono-tech mt-1.5 truncate text-[11px] text-[var(--ink-muted)]">
                  {artisan.payout_recipient_code ?? "Pending"}
                </p>
              </div>
            </div>
          </section>
        ) : null}

        {canSubmitForm ? (
          <ArtisanOnboardingForm
            initialFullName={defaultName}
            initialTrade={defaultTrade}
            initialBio={artisan?.bio ?? ""}
            initialWorkArea={artisan?.work_area ?? ""}
          />
        ) : null}
      </main>
    </div>
  );
}
