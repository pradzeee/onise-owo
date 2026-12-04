import type { Metadata } from "next";
import { Check, Clock, MapPin, PhoneCall, ShieldAlert, ShieldCheck, Wrench } from "lucide-react";
import { Header } from "@/components/Header";
import { hashJobShareToken } from "@/lib/jobs";
import {
  createSupabaseAdminClient,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/admin";
import { formatLagosDateTime } from "@/lib/time";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live Job Safety Share",
};

export default async function TrackSharedJobPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  if (!isSupabaseAdminConfigured() || !token || token.length < 16) {
    return (
      <div className="ambient-canvas flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
        <Header />
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
          <div className="luxury-card p-7 text-center">
            <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
              01 — SAFETY SHARE
            </p>
            <ShieldAlert className="mx-auto mt-3 h-9 w-9 text-[var(--danger)]" aria-hidden="true" />
            <h1 className="font-serif-display mt-3 text-2xl font-semibold text-[var(--ink)]">
              Invalid tracking link
            </h1>
            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              This safety share link is invalid or has expired.
            </p>
          </div>
        </main>
      </div>
    );
  }

  const admin = createSupabaseAdminClient();
  const tokenHash = hashJobShareToken(token);

  const { data: share } = await admin
    .from("job_shares")
    .select("job_id, expires_at")
    .eq("share_token_hash", tokenHash)
    .maybeSingle();

  if (!share || new Date(share.expires_at).getTime() < Date.now()) {
    return (
      <div className="ambient-canvas flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
        <Header />
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
          <div className="luxury-card p-7 text-center">
            <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
              01 — SAFETY SHARE
            </p>
            <Clock className="mx-auto mt-3 h-9 w-9 text-[var(--accent)]" aria-hidden="true" />
            <h1 className="font-serif-display mt-3 text-2xl font-semibold text-[var(--ink)]">
              Share link expired
            </h1>
            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              Safety tracking links expire automatically after 24 hours.
            </p>
          </div>
        </main>
      </div>
    );
  }

  const { data: job } = await admin
    .from("jobs")
    .select(
      "trade, approx_area_label, status, artisan_id, accepted_at, en_route_at, arrived_at, started_at, completed_at, updated_at",
    )
    .eq("id", share.job_id)
    .maybeSingle();

  let artisanName = "Pending assignment";
  if (job?.artisan_id) {
    const { data: art } = await admin
      .from("artisan_profiles")
      .select("full_name")
      .eq("user_id", job.artisan_id)
      .maybeSingle();
    if (art?.full_name) artisanName = art.full_name;
  }

  const milestones = [
    { label: "Accepted", at: job?.accepted_at },
    { label: "En Route", at: job?.en_route_at },
    { label: "Arrived", at: job?.arrived_at },
    { label: "In Progress", at: job?.started_at },
    { label: "Completed", at: job?.completed_at },
  ];

  return (
    <div className="ambient-canvas flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
      <Header />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-10">
        <section className="luxury-card space-y-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] text-[var(--brand)]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="font-mono-tech text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--brand)]">
                01 — LIVE SAFETY SHARE
              </p>
            </div>
            <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-[var(--brand)]/30 bg-[var(--brand-soft)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--brand)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand)]" />
              Live Telemetry
            </span>
          </div>

          <div>
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
              CURRENT JOB STATUS
            </p>
            <h1 className="font-serif-display mt-1 text-3xl font-semibold capitalize tracking-tight text-[var(--ink)] sm:text-4xl">
              {job?.status?.replace(/_/g, " ") ?? "Unknown"}
            </h1>
          </div>

          {/* Milestone Strip */}
          <ol className="grid grid-cols-5 gap-1.5" aria-label="Job progress milestones">
            {milestones.map((m) => {
              const reached = Boolean(m.at);
              return (
                <li
                  key={m.label}
                  className={`flex flex-col items-center rounded-xl border px-1.5 py-2.5 text-center transition ${
                    reached
                      ? "border-[var(--brand)]/35 bg-[var(--brand-soft)] text-[var(--brand)]"
                      : "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--ink-muted)]"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full ${
                      reached
                        ? "bg-[var(--brand)] text-[var(--brand-fg)]"
                        : "border border-[var(--border)] bg-[var(--surface)]"
                    }`}
                  >
                    {reached ? <Check className="h-3 w-3" aria-hidden="true" /> : null}
                  </span>
                  <span className="mt-1.5 text-[10px] font-semibold leading-tight">
                    {m.label}
                  </span>
                </li>
              );
            })}
          </ol>

          <dl className="grid gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 text-xs sm:grid-cols-2">
            <div className="rounded-lg border border-[var(--border)]/60 bg-[var(--surface)] p-3">
              <dt className="font-mono-tech flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                <Wrench className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
                Trade
              </dt>
              <dd className="mt-1 text-sm font-semibold capitalize text-[var(--ink)]">
                {job?.trade?.replace(/_/g, " ") ?? "—"}
              </dd>
            </div>
            <div className="rounded-lg border border-[var(--border)]/60 bg-[var(--surface)] p-3">
              <dt className="font-mono-tech flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                <ShieldCheck className="h-3 w-3 text-[var(--brand)]" aria-hidden="true" />
                Verified Artisan
              </dt>
              <dd className="mt-1 text-sm font-semibold text-[var(--ink)]">
                {artisanName}
              </dd>
            </div>
            <div className="rounded-lg border border-[var(--border)]/60 bg-[var(--surface)] p-3">
              <dt className="font-mono-tech flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                <MapPin className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
                General Area
              </dt>
              <dd className="mt-1 text-sm font-semibold text-[var(--ink)]">
                {job?.approx_area_label ?? "—"}
              </dd>
            </div>
            <div className="rounded-lg border border-[var(--border)]/60 bg-[var(--surface)] p-3">
              <dt className="font-mono-tech flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                <Clock className="h-3 w-3 text-[var(--ink-muted)]" aria-hidden="true" />
                Last Updated (Lagos)
              </dt>
              <dd className="font-mono-tech mt-1 text-xs font-medium text-[var(--ink)]">
                {formatLagosDateTime(job?.updated_at)}
              </dd>
            </div>
          </dl>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-4 py-3 text-xs text-[var(--ink)]">
            <span className="leading-relaxed text-[var(--ink-muted)]">
              If you believe your contact is in danger, call Nigeria Emergency{" "}
              <strong className="text-[var(--danger)]">112</strong> immediately.
            </span>
            <a
              href="tel:112"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--danger)] px-3 py-1.5 text-xs font-semibold text-[var(--danger-fg)] transition hover:opacity-90"
            >
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
              Call 112
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
