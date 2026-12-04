import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Briefcase, PlusCircle } from "lucide-react";
import { Header } from "@/components/Header";
import type { JobRecord, JobRequestRecord } from "@/lib/constants";
import { processDueJobDispatchRounds } from "@/lib/dispatch";
import { formatKoboAsNaira } from "@/lib/money";
import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import { formatLagosDateTime } from "@/lib/time";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Jobs & Requests",
};

function getStatusBadgeClasses(status: string): string {
  if (["confirmed", "completed", "paid"].includes(status)) {
    return "border-[var(--brand)]/30 bg-[var(--brand-soft)] text-[var(--brand)]";
  }
  if (["cancelled", "expired", "disputed", "refunded"].includes(status)) {
    return "border-red-500/30 bg-red-500/10 text-[var(--danger)]";
  }
  return "border-[var(--accent)]/30 bg-[var(--accent-soft)] text-[var(--accent)]";
}

export default async function JobsListPage() {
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
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.role) {
    redirect("/onboarding");
  }

  await processDueJobDispatchRounds().catch(() => {});

  const [{ data: jobsData }, { data: requestsData }] = await Promise.all([
    supabase
      .from("jobs")
      .select(
        "id, customer_id, artisan_id, trade, description, approx_area_label, dispatch_mode, dispatch_round, status, accepted_amount_kobo, created_at, updated_at",
      )
      .order("created_at", { ascending: false })
      .limit(30),
    profile.role === "artisan"
      ? supabase
          .from("job_requests")
          .select("id, job_id, artisan_id, round_number, status, sent_at, expires_at")
          .eq("artisan_id", user.id)
          .order("sent_at", { ascending: false })
          .limit(20)
      : Promise.resolve({ data: [] }),
  ]);

  const jobs = (jobsData ?? []) as JobRecord[];
  const requests = (requestsData ?? []) as JobRequestRecord[];
  const pendingRequests = requests.filter((r) => r.status === "sent");

  return (
    <div className="ambient-canvas flex min-h-dvh flex-col">
      <Header isAuthenticated roleLabel={profile.role} />

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <section className="luxury-card p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-muted)] transition hover:border-[var(--brand)]/40 hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to dashboard
            </Link>
            <span className="font-mono-tech text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
              02 — JOB LEDGER
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] text-[var(--brand)]">
                <Briefcase className="h-5 w-5" />
              </span>
              <div>
                <h1 className="font-serif-display text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
                  Jobs &amp; Requests
                </h1>
                <p className="mt-1 text-xs text-[var(--ink-muted)] sm:text-sm">
                  Track active dispatches, agreed quotes, and escrow completions.
                </p>
              </div>
            </div>

            {profile.role === "customer" ? (
              <Link
                href="/jobs/new"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-xs font-bold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)] active:scale-[0.98]"
              >
                <PlusCircle className="h-4 w-4" />
                New job request
              </Link>
            ) : null}
          </div>
        </section>

        {/* Incoming pending requests for artisans */}
        {profile.role === "artisan" && pendingRequests.length > 0 ? (
          <section className="space-y-3 rounded-2xl border border-[var(--brand)]/40 bg-[var(--brand-soft)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[var(--brand)]">
                Incoming Requests ({pendingRequests.length}) — First to accept wins!
              </h2>
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--brand)]">
                LIVE DISPATCH
              </span>
            </div>
            <div className="space-y-2.5">
              {pendingRequests.map((req) => (
                <Link
                  key={req.id}
                  href={`/jobs/${req.job_id}`}
                  className="luxury-card flex items-center justify-between gap-3 p-4 text-xs transition hover:border-[var(--brand)]"
                >
                  <div>
                    <p className="font-bold text-[var(--ink)]">
                      Round {req.round_number} request • Open to accept
                    </p>
                    <p className="font-mono-tech mt-1 text-[11px] text-[var(--ink-muted)]">
                      Sent {formatLagosDateTime(req.sent_at)}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--brand)] px-3 py-1.5 font-bold text-[var(--brand-fg)]">
                    Review
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* Jobs list */}
        <section className="space-y-3">
          {jobs.length === 0 ? (
            <div className="luxury-card p-8 text-center text-sm text-[var(--ink-muted)]">
              No jobs yet.{" "}
              {profile.role === "customer" ? (
                <Link
                  href="/jobs/new"
                  className="font-bold text-[var(--brand)] underline underline-offset-4"
                >
                  Create your first job request
                </Link>
              ) : (
                "Go Online on your dashboard to receive nearby job requests."
              )}
            </div>
          ) : (
            jobs.map((job) => (
              <Link
                key={job.id}
                href={`/jobs/${job.id}`}
                className="luxury-card block p-4 transition hover:border-[var(--brand)]/50 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-full border border-[var(--brand)]/25 bg-[var(--brand-soft)] px-3 py-0.5 text-xs font-bold capitalize text-[var(--brand)]">
                    {job.trade.replace("_", " ")}
                  </span>
                  <span
                    className={`font-mono-tech inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] ${getStatusBadgeClasses(job.status)}`}
                  >
                    {job.status.replace("_", " ")}
                  </span>
                </div>

                <p className="mt-3 line-clamp-2 text-sm font-medium leading-relaxed text-[var(--ink)]">
                  {job.description}
                </p>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-[var(--ink-muted)]">
                    <span className="font-medium text-[var(--ink)]">
                      {job.approx_area_label}
                    </span>
                    <span aria-hidden="true">•</span>
                    <span className="font-mono-tech text-[11px]">
                      {formatLagosDateTime(job.created_at)}
                    </span>
                  </div>

                  {job.accepted_amount_kobo ? (
                    <span className="font-mono-tech rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-bold text-[var(--ink)]">
                      {formatKoboAsNaira(job.accepted_amount_kobo)}
                    </span>
                  ) : null}
                </div>
              </Link>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
