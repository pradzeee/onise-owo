"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  KeyRound,
  MapPin,
  PhoneCall,
  RefreshCw,
  Share2,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import type {
  DisputeRecord,
  JobRecord,
  JobRequestRecord,
  PaymentRecord,
  QuoteRecord,
  ReviewRecord,
} from "@/lib/constants";
import { formatKoboAsNaira } from "@/lib/money";
import { formatLagosDateTime } from "@/lib/time";
import { JobChatPanel } from "./JobChatPanel";
import { JobPaymentPanel } from "./JobPaymentPanel";
import { JobRatingPanel } from "./JobRatingPanel";

interface JobPayload {
  viewerRole: "customer" | "artisan" | "invited_artisan";
  job: JobRecord;
  exactAddress: { exact_address: string; exact_lat: number; exact_lng: number } | null;
  requests: JobRequestRecord[];
  quotes: QuoteRecord[];
  payment: PaymentRecord | null;
  dispute: DisputeRecord | null;
  reviews: ReviewRecord[];
  photoUrls: string[];
  customerStartCode: string | null;
  artisanSummary: { full_name: string; trade: string; work_area: string } | null;
}

const STATUS_LABELS: Record<string, string> = {
  requested: "Finding verified artisan",
  accepted: "Accepted — awaiting quote",
  quoted: "Quote sent — awaiting customer",
  quote_accepted: "Quote accepted — ready to go",
  paid: "Paid",
  en_route: "Artisan en route",
  arrived: "Artisan arrived — enter start code",
  in_progress: "Work in progress",
  completed: "Completed",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  expired: "Expired (no artisan accepted)",
  disputed: "Disputed",
  refunded: "Refunded",
};

const LIFECYCLE_STEPS = [
  { key: "requested", label: "Dispatch" },
  { key: "accepted", label: "Accepted" },
  { key: "quoted", label: "Quoted" },
  { key: "arrival", label: "Arrival" },
  { key: "in_progress", label: "Active" },
  { key: "completed", label: "Escrow" },
  { key: "confirmed", label: "Confirmed" },
] as const;

function getStepperIndex(status: string): number {
  switch (status) {
    case "requested":
      return 0;
    case "accepted":
      return 1;
    case "quoted":
    case "quote_accepted":
      return 2;
    case "en_route":
    case "arrived":
      return 3;
    case "in_progress":
      return 4;
    case "completed":
    case "paid":
      return 5;
    case "confirmed":
      return 6;
    default:
      return -1;
  }
}

export function JobDetailClient({ jobId }: { jobId: string }) {
  const [data, setData] = useState<JobPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Quote inputs (artisan)
  const [quoteNaira, setQuoteNaira] = useState("");
  const [quoteNotes, setQuoteNotes] = useState("");

  // Start code input (artisan on arrival)
  const [startCodeInput, setStartCodeInput] = useState("");

  // Cancel confirmation state
  const [showCancelBox, setShowCancelBox] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  // Share & SOS modals
  const [shareResult, setShareResult] = useState<{
    shareUrl: string;
    smsSentTo: string | null;
  } | null>(null);
  const [sosModal, setSosModal] = useState<{
    emergencyNumber: string;
    trustedContactPhone: string | null;
    trustedContactName: string | null;
    alertedTrustedContact: boolean;
  } | null>(null);

  const [secondsToRoundEnd, setSecondsToRoundEnd] = useState<number | null>(null);

  const loadJob = useCallback(async () => {
    try {
      const res = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as JobPayload & { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(json.error ?? "Could not load job.");
        return;
      }
      setData(json);
    } catch {
      setError("Network error loading job.");
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    loadJob();
  }, [loadJob]);

  // Countdown & auto-refresh when job is in 'requested' wave dispatch
  useEffect(() => {
    if (!data || data.job.status !== "requested" || !data.job.round_expires_at) {
      setSecondsToRoundEnd(null);
      return;
    }

    const updateCountdown = () => {
      const diff = Math.ceil(
        (new Date(data.job.round_expires_at!).getTime() - Date.now()) / 1000,
      );
      setSecondsToRoundEnd(Math.max(0, diff));
      if (diff <= 0) {
        loadJob();
      }
    };

    updateCountdown();
    const t = setInterval(updateCountdown, 2000);
    return () => clearInterval(t);
  }, [data, loadJob]);

  async function runAction(
    label: string,
    url: string,
    body?: Record<string, unknown>,
    onSuccess?: (json: Record<string, unknown>) => void,
  ) {
    if (busy) return;
    setBusy(label);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body ?? {}),
      });
      const json = (await res.json()) as Record<string, unknown>;
      if (!res.ok) {
        setError(String(json.error ?? "Action failed."));
        return;
      }
      onSuccess?.(json);
      await loadJob();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  if (loading) {
    return (
      <div className="luxury-card p-8 text-center font-mono-tech text-xs uppercase tracking-[0.16em] text-[var(--ink-muted)]">
        Loading job details...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center text-sm font-medium text-[var(--danger)]">
        {error ?? "Job not found."}
      </div>
    );
  }

  const {
    viewerRole,
    job,
    exactAddress,
    requests,
    quotes,
    payment,
    dispute,
    reviews,
    photoUrls,
    customerStartCode,
    artisanSummary,
  } = data;

  const myRequest = requests[0];
  const pendingQuote = quotes.find((q) => q.status === "pending");
  const isActiveJob = ![
    "completed",
    "confirmed",
    "cancelled",
    "expired",
    "refunded",
  ].includes(job.status);

  const canCancel =
    (viewerRole === "customer" || viewerRole === "artisan") &&
    [
      "requested",
      "accepted",
      "quoted",
      "quote_accepted",
      "en_route",
      "arrived",
    ].includes(job.status);

  const estimatedCustomerCancelFeeKobo =
    viewerRole === "customer" &&
    (job.status === "en_route" || job.status === "arrived")
      ? Math.min(Math.max(Math.floor((job.accepted_amount_kobo ?? 0) / 10), 100_000), 500_000)
      : 0;

  const stepperIndex = getStepperIndex(job.status);

  return (
    <div className="space-y-5">
      {/* Header status card + Progress Stepper */}
      <section className="luxury-card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center rounded-full border border-[var(--brand)]/25 bg-[var(--brand-soft)] px-3 py-0.5 text-xs font-bold capitalize text-[var(--brand)]">
              {job.trade.replace("_", " ")}
            </span>
            <h1 className="font-serif-display mt-2.5 text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
              {STATUS_LABELS[job.status] ?? job.status}
            </h1>
            <p className="font-mono-tech mt-1.5 text-[11px] text-[var(--ink-muted)]">
              Created {formatLagosDateTime(job.created_at)} • Area: {job.approx_area_label}
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadJob()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-elevated)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        {/* Progress Stepper */}
        {stepperIndex >= 0 ? (
          <div className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-4 sm:px-4">
            <div className="grid grid-cols-7 gap-1">
              {LIFECYCLE_STEPS.map((step, idx) => {
                const isDone = idx < stepperIndex || (idx === 6 && stepperIndex === 6);
                const isCurrent = idx === stepperIndex && stepperIndex < 6;
                return (
                  <div key={step.key} className="relative flex flex-col items-center">
                    {idx < LIFECYCLE_STEPS.length - 1 ? (
                      <span
                        aria-hidden="true"
                        className={`absolute top-3 left-1/2 h-0.5 w-full ${
                          idx < stepperIndex ? "bg-[var(--brand)]" : "bg-[var(--border)]"
                        }`}
                      />
                    ) : null}
                    <span
                      className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-bold transition ${
                        isDone
                          ? "border-[var(--brand)] bg-[var(--brand)] text-[var(--brand-fg)]"
                          : isCurrent
                            ? "border-[var(--brand)] bg-[var(--surface)] text-[var(--brand)] ring-4 ring-[var(--brand-soft)]"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)]"
                      }`}
                    >
                      {isDone ? <Check className="h-3 w-3" /> : idx + 1}
                    </span>
                    <span
                      className={`font-mono-tech mt-1.5 text-center text-[11px] font-medium uppercase tracking-[0.06em] ${
                        isDone || isCurrent
                          ? "text-[var(--ink)]"
                          : "text-[var(--ink-muted)]"
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        <p className="mt-4 text-sm leading-relaxed text-[var(--ink)]">{job.description}</p>

        {/* Wave dispatch status */}
        {job.status === "requested" ? (
          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-3.5 text-xs text-[var(--ink)]">
            <Clock className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            <span>
              {job.dispatch_mode === "nearest_3"
                ? `Nearest-3 dispatch: Round ${job.dispatch_round} of 3`
                : "Direct artisan request"}{" "}
              {secondsToRoundEnd !== null ? (
                <span className="font-mono-tech font-semibold text-[var(--accent)]">
                  • {secondsToRoundEnd}s remaining in this round
                </span>
              ) : (
                ""
              )}
            </span>
          </div>
        ) : null}

        {job.status === "expired" ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-[var(--danger)]">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              No artisan accepted after {job.dispatch_round} round(s), so this request
              expired. Please create a new request or try another area.
            </p>
          </div>
        ) : null}

        {job.status === "cancelled" ? (
          <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 text-xs text-[var(--ink-muted)]">
            <strong className="text-[var(--ink)]">Job cancelled</strong> at{" "}
            <span className="font-mono-tech">{formatLagosDateTime(job.cancelled_at)}</span>.
            {job.cancel_fee_kobo > 0 ? (
              <span className="ml-1 font-semibold text-[var(--danger)]">
                Cancellation fee applied:{" "}
                <span className="font-mono-tech">
                  {formatKoboAsNaira(job.cancel_fee_kobo)}
                </span>
                .
              </span>
            ) : (
              <span className="ml-1">No cancellation fee.</span>
            )}
          </div>
        ) : null}

        {/* Job Photos */}
        {photoUrls.length > 0 ? (
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {photoUrls.map((url, idx) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={idx}
                src={url}
                alt={`Job photo ${idx + 1}`}
                className="h-24 w-full rounded-xl border border-[var(--border)] object-cover sm:h-32"
              />
            ))}
          </div>
        ) : null}
      </section>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-medium text-[var(--danger)]"
        >
          {error}
        </div>
      ) : null}

      {notice ? (
        <div className="rounded-xl border border-[var(--brand)]/30 bg-[var(--brand-soft)] px-4 py-3 text-sm font-medium text-[var(--brand)]">
          {notice}
        </div>
      ) : null}

      {/* Invited Artisan Accept/Decline Card */}
      {viewerRole === "invited_artisan" ? (
        <section className="luxury-card border-2 border-[var(--brand)] p-5 sm:p-6">
          <span className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--brand)]">
            INCOMING DISPATCH
          </span>
          <h2 className="font-serif-display mt-1 text-xl font-semibold text-[var(--ink)]">
            Incoming Job Request
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
            General area: <strong className="text-[var(--ink)]">{job.approx_area_label}</strong>.
            The exact street address is revealed immediately after you accept. First artisan
            to accept wins!
          </p>

          {myRequest?.status === "taken" ? (
            <div className="mt-3 rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-3 text-sm font-semibold text-[var(--accent)]">
              This job has already been taken by another artisan.
            </div>
          ) : myRequest?.status === "declined" || myRequest?.status === "expired" ? (
            <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3 text-sm capitalize text-[var(--ink-muted)]">
              Request status: <strong className="text-[var(--ink)]">{myRequest.status}</strong>.
            </div>
          ) : job.status === "requested" ? (
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                disabled={busy !== null}
                onClick={() =>
                  runAction("accept", `/api/jobs/${job.id}/accept`, {}, (json) => {
                    if (json.won) {
                      setNotice("You won the job! Exact address is now unlocked below.");
                    } else {
                      setNotice("Another artisan accepted this job first — marked as taken.");
                    }
                  })
                }
                className="flex min-h-12 flex-1 items-center justify-center rounded-xl bg-[var(--brand)] px-4 py-3 text-sm font-bold text-[var(--brand-fg)] transition hover:bg-[var(--brand-dark)] disabled:opacity-50"
              >
                {busy === "accept" ? "Accepting..." : "Accept Job Now"}
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() =>
                  runAction("decline", `/api/jobs/${job.id}/decline`, {}, () => {
                    setNotice("Request declined.");
                  })
                }
                className="min-h-12 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3 text-sm font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-elevated)] disabled:opacity-50"
              >
                Decline
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Exact Address (ONLY visible to customer OR accepted artisan!) */}
      {exactAddress ? (
        <section className="rounded-2xl border border-[var(--brand)]/30 bg-[var(--brand-soft)] p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]" />
            <div className="text-xs">
              <p className="font-bold text-[var(--brand)]">
                Exact Job Address{" "}
                {viewerRole === "customer" && !job.artisan_id
                  ? "(Hidden from artisans until accepted)"
                  : "(Unlocked after acceptance)"}
              </p>
              <p className="mt-1 text-sm font-semibold text-[var(--ink)]">
                {exactAddress.exact_address}
              </p>
              {artisanSummary ? (
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  Assigned verified artisan:{" "}
                  <strong className="text-[var(--ink)]">{artisanSummary.full_name}</strong> (
                  {artisanSummary.work_area})
                </p>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {/* 4-Digit Start Code: Customer sees code; Artisan enters on arrival */}
      {viewerRole === "customer" && customerStartCode && isActiveJob ? (
        <section className="luxury-card border-2 border-[var(--brand)]/60 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--brand)]">
                4-DIGIT START CODE
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                Share this verification code with your artisan{" "}
                <strong className="text-[var(--ink)]">only when they arrive</strong> so they
                can start the job.
              </p>
            </div>
            <div className="font-mono-tech rounded-2xl border border-[var(--brand)]/30 bg-[var(--brand-soft)] px-5 py-3 text-2xl font-extrabold tracking-[0.28em] text-[var(--brand)]">
              {customerStartCode}
            </div>
          </div>
        </section>
      ) : null}

      {viewerRole === "artisan" && job.status === "arrived" ? (
        <section className="luxury-card border-2 border-[var(--brand)]/60 p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-[var(--ink)]">
            <KeyRound className="h-4 w-4 text-[var(--brand)]" />
            Enter Customer&apos;s 4-Digit Start Code
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Ask the customer for the 4-digit code shown on their screen to start work.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAction(
                "start",
                `/api/jobs/${job.id}/start`,
                { code: startCodeInput },
                () => {
                  setStartCodeInput("");
                  setNotice("Start code verified! Job is now in progress.");
                },
              );
            }}
            className="mt-3.5 flex gap-2.5"
          >
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              required
              value={startCodeInput}
              onChange={(e) =>
                setStartCodeInput(e.target.value.replace(/\D/g, "").slice(0, 4))
              }
              placeholder="1234"
              className="luxury-input font-mono-tech min-h-12 w-36 text-center text-xl font-bold tracking-[0.3em]"
            />
            <button
              type="submit"
              disabled={busy !== null || startCodeInput.length !== 4}
              className="min-h-12 flex-1 rounded-xl bg-[var(--brand)] px-4 text-sm font-bold text-[var(--brand-fg)] transition hover:bg-[var(--brand-dark)] disabled:opacity-50"
            >
              {busy === "start" ? "Checking..." : "Verify & Start Job"}
            </button>
          </form>
        </section>
      ) : null}

      {/* Quotes Section */}
      {(viewerRole === "customer" || viewerRole === "artisan") && job.artisan_id ? (
        <section className="luxury-card space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono-tech block text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
                QUOTE LEDGER
              </span>
              <h2 className="font-serif-display mt-0.5 text-xl font-semibold text-[var(--ink)]">
                Quotes (Nigerian Naira)
              </h2>
            </div>
            {job.accepted_amount_kobo ? (
              <span className="font-mono-tech rounded-full border border-[var(--brand)]/25 bg-[var(--brand-soft)] px-3.5 py-1 text-xs font-bold text-[var(--brand)]">
                Agreed: {formatKoboAsNaira(job.accepted_amount_kobo)}
              </span>
            ) : null}
          </div>

          {/* Customer accepts/declines pending quote */}
          {viewerRole === "customer" && pendingQuote ? (
            <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-4 sm:p-5">
              <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
                Pending quote from artisan
              </p>
              <p className="font-mono-tech mt-1.5 text-2xl font-extrabold text-[var(--ink)]">
                {formatKoboAsNaira(pendingQuote.amount_kobo)}
              </p>
              {pendingQuote.notes ? (
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                  {pendingQuote.notes}
                </p>
              ) : null}
              <div className="mt-4 flex gap-2.5">
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() =>
                    runAction(
                      "accept-quote",
                      `/api/quotes/${pendingQuote.id}/respond`,
                      { accept: true },
                      () => setNotice("Quote accepted! Your artisan can now head over."),
                    )
                  }
                  className="min-h-11 flex-1 rounded-xl bg-[var(--brand)] px-4 text-xs font-bold text-[var(--brand-fg)] transition hover:bg-[var(--brand-dark)] disabled:opacity-50"
                >
                  Accept Quote
                </button>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() =>
                    runAction(
                      "decline-quote",
                      `/api/quotes/${pendingQuote.id}/respond`,
                      { accept: false },
                      () => setNotice("Quote declined. The artisan can send a revised quote."),
                    )
                  }
                  className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-elevated)] disabled:opacity-50"
                >
                  Decline
                </button>
              </div>
            </div>
          ) : null}

          {/* Artisan sends or updates quote (changed price needs a new quote!) */}
          {viewerRole === "artisan" &&
          ["accepted", "quoted", "quote_accepted"].includes(job.status) ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(
                  "quote",
                  `/api/jobs/${job.id}/quotes`,
                  {
                    amountNaira: quoteNaira,
                    notes: quoteNotes || undefined,
                  },
                  () => {
                    setQuoteNaira("");
                    setQuoteNotes("");
                    setNotice("Quote sent to customer for approval.");
                  },
                );
              }}
              className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4"
            >
              <p className="text-xs font-semibold text-[var(--ink)]">
                {quotes.length > 0
                  ? "Need to change the price? Send a new quote (replaces the old one and requires customer acceptance)."
                  : "Send your quote in Naira:"}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={quoteNaira}
                  onChange={(e) => setQuoteNaira(e.target.value)}
                  placeholder="Amount in Naira (e.g. 15000)"
                  className="luxury-input font-mono-tech min-h-11 px-3.5 text-sm font-semibold"
                />
                <input
                  type="text"
                  maxLength={500}
                  value={quoteNotes}
                  onChange={(e) => setQuoteNotes(e.target.value)}
                  placeholder="Optional breakdown (parts, labour)"
                  className="luxury-input min-h-11 px-3.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={busy !== null || !quoteNaira.trim()}
                className="min-h-11 w-full rounded-xl bg-[var(--brand)] px-5 text-xs font-bold text-[var(--brand-fg)] transition hover:bg-[var(--brand-dark)] disabled:opacity-50 sm:w-auto"
              >
                {busy === "quote" ? "Sending quote..." : "Send Quote"}
              </button>
            </form>
          ) : null}

          {/* Quote History */}
          {quotes.length > 0 ? (
            <ul className="divide-y divide-[var(--border)] text-xs">
              {quotes.map((q) => (
                <li key={q.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <span className="font-mono-tech font-bold text-[var(--ink)]">
                      {formatKoboAsNaira(q.amount_kobo)}
                    </span>
                    {q.notes ? (
                      <span className="ml-2 text-[var(--ink-muted)]">{q.notes}</span>
                    ) : null}
                  </div>
                  <span className="font-mono-tech rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                    {q.status}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[var(--ink-muted)]">No quotes sent yet.</p>
          )}
        </section>
      ) : null}

      {/* Artisan Job Progress Controls */}
      {viewerRole === "artisan" &&
      ["quote_accepted", "paid", "en_route", "in_progress"].includes(job.status) ? (
        <section className="luxury-card p-5 sm:p-6">
          <span className="font-mono-tech block text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
            FIELD ACTION
          </span>
          <h2 className="mt-1 text-sm font-bold text-[var(--ink)]">Update Job Progress</h2>
          <div className="mt-3 flex flex-wrap gap-3">
            {job.status === "quote_accepted" || job.status === "paid" ? (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() =>
                  runAction(
                    "en_route",
                    `/api/jobs/${job.id}/status`,
                    { nextStatus: "en_route" },
                    () => setNotice("Marked as En Route. Customer notified."),
                  )
                }
                className="min-h-12 flex-1 rounded-xl bg-[var(--brand)] px-4 text-sm font-bold text-[var(--brand-fg)] transition hover:bg-[var(--brand-dark)]"
              >
                I&apos;m En Route
              </button>
            ) : null}

            {job.status === "en_route" ? (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() =>
                  runAction(
                    "arrived",
                    `/api/jobs/${job.id}/status`,
                    { nextStatus: "arrived" },
                    () =>
                      setNotice(
                        "Marked as Arrived. Ask the customer for their 4-digit start code.",
                      ),
                  )
                }
                className="min-h-12 flex-1 rounded-xl bg-[var(--brand)] px-4 text-sm font-bold text-[var(--brand-fg)] transition hover:bg-[var(--brand-dark)]"
              >
                I Have Arrived
              </button>
            ) : null}

            {job.status === "in_progress" ? (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() =>
                  runAction(
                    "completed",
                    `/api/jobs/${job.id}/status`,
                    { nextStatus: "completed" },
                    () => setNotice("Job marked Completed!"),
                  )
                }
                className="min-h-12 flex-1 rounded-xl bg-[var(--brand)] px-4 text-sm font-bold text-[var(--brand-fg)] transition hover:bg-[var(--brand-dark)]"
              >
                Mark Job Completed
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Safety Bar: Share Job, SOS, and Cancel (with Terms cancel fee rule) */}
      {(viewerRole === "customer" || viewerRole === "artisan") && isActiveJob ? (
        <section className="luxury-card space-y-3.5 p-5 sm:p-6">
          <span className="font-mono-tech block text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--ink-muted)]">
            SAFETY &amp; DISPATCH CONTROLS
          </span>

          <div className="flex flex-wrap gap-2.5">
            {viewerRole === "customer" ? (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() =>
                  runAction("share", `/api/jobs/${job.id}/share`, {}, (json) => {
                    setShareResult({
                      shareUrl: String(json.shareUrl ?? ""),
                      smsSentTo: json.smsSentTo ? String(json.smsSentTo) : null,
                    });
                  })
                }
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2 text-xs font-bold text-[var(--ink)] transition hover:bg-[var(--surface-elevated)]"
              >
                <Share2 className="h-4 w-4 text-[var(--brand)]" />
                Share job
              </button>
            ) : null}

            <button
              type="button"
              disabled={busy !== null}
              onClick={() =>
                runAction("sos", `/api/jobs/${job.id}/sos`, {}, (json) => {
                  setSosModal({
                    emergencyNumber: String(json.emergencyNumber ?? "112"),
                    trustedContactPhone: json.trustedContactPhone
                      ? String(json.trustedContactPhone)
                      : null,
                    trustedContactName: json.trustedContactName
                      ? String(json.trustedContactName)
                      : null,
                    alertedTrustedContact: Boolean(json.alertedTrustedContact),
                  });
                })
              }
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-red-700"
            >
              <AlertTriangle className="h-4 w-4" />
              SOS Emergency
            </button>

            {canCancel ? (
              <button
                type="button"
                onClick={() => setShowCancelBox((v) => !v)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-bold text-[var(--danger)] transition hover:bg-red-500/20"
              >
                Cancel job
              </button>
            ) : null}
          </div>

          {shareResult ? (
            <div className="rounded-xl border border-[var(--brand)]/30 bg-[var(--brand-soft)] p-3.5 text-xs text-[var(--ink)]">
              <p className="flex items-center gap-1.5 font-bold text-[var(--brand)]">
                <CheckCircle2 className="h-4 w-4" />
                Live safety tracking link created
              </p>
              {shareResult.smsSentTo ? (
                <p className="mt-1 text-[var(--ink-muted)]">
                  SMS link sent to {shareResult.smsSentTo}.
                </p>
              ) : (
                <p className="mt-1 text-[var(--ink-muted)]">
                  Save a Trusted Contact on your dashboard to auto-send SMS next time.
                </p>
              )}
              <a
                href={shareResult.shareUrl}
                target="_blank"
                rel="noreferrer"
                className="font-mono-tech mt-2 block break-all text-[11px] text-[var(--brand)] underline"
              >
                {shareResult.shareUrl}
              </a>
            </div>
          ) : null}

          {sosModal ? (
            <div className="space-y-3 rounded-xl border-2 border-red-500/50 bg-red-500/10 p-4 text-xs text-[var(--ink)]">
              <p className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--danger)]">
                <ShieldAlert className="h-4 w-4" />
                Emergency SOS Actions
              </p>
              <p className="text-[var(--ink-muted)]">
                {sosModal.alertedTrustedContact
                  ? `An urgent SOS SMS has been sent to ${sosModal.trustedContactName}.`
                  : "Call Nigeria Emergency 112 immediately if you are in danger."}
              </p>
              <div className="flex flex-wrap gap-2">
                <a
                  href={`tel:${sosModal.emergencyNumber}`}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
                >
                  <PhoneCall className="h-4 w-4" />
                  Call 112 Now
                </a>
                {sosModal.trustedContactPhone ? (
                  <a
                    href={`tel:${sosModal.trustedContactPhone}`}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-red-500/35 bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--danger)]"
                  >
                    <PhoneCall className="h-4 w-4" />
                    Call {sosModal.trustedContactName ?? "Trusted Contact"}
                  </a>
                ) : null}
              </div>
            </div>
          ) : null}

          {showCancelBox && canCancel ? (
            <div className="space-y-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-xs">
              <p className="font-bold text-[var(--ink)]">
                {estimatedCustomerCancelFeeKobo > 0
                  ? `Cancellation fee notice: Because the artisan is already ${job.status.replace("_", " ")}, a cancellation fee of ${formatKoboAsNaira(estimatedCustomerCancelFeeKobo)} applies under our Terms.`
                  : "Free cancellation: No cancellation fee applies at this stage."}
              </p>
              <input
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Optional reason for cancelling"
                className="luxury-input min-h-10 w-full px-3 text-xs"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() =>
                    runAction(
                      "cancel",
                      `/api/jobs/${job.id}/cancel`,
                      { reason: cancelReason || undefined },
                      () => {
                        setShowCancelBox(false);
                        setNotice("Job cancelled.");
                      },
                    )
                  }
                  className="min-h-10 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-red-700"
                >
                  Confirm Cancellation
                </button>
                <button
                  type="button"
                  onClick={() => setShowCancelBox(false)}
                  className="min-h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-elevated)]"
                >
                  Keep job
                </button>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Step 6: Pay After Job (Paystack Checkout, Confirm & Disputes) */}
      <JobPaymentPanel
        job={job}
        viewerRole={viewerRole}
        payment={payment}
        dispute={dispute}
        onUpdated={loadJob}
      />

      {/* Step 7: Ratings (strictly after job is confirmed) */}
      <JobRatingPanel
        job={job}
        viewerRole={viewerRole}
        reviews={reviews ?? []}
        onUpdated={loadJob}
      />

      {/* Step 5: In-app Job Chat (opens ONLY after acceptance, between customer & artisan) */}
      {(viewerRole === "customer" || viewerRole === "artisan") &&
      job.artisan_id &&
      job.status !== "requested" &&
      job.status !== "expired" ? (
        <JobChatPanel
          jobId={job.id}
          otherLabel={
            viewerRole === "customer"
              ? (artisanSummary?.full_name ?? "Your Artisan")
              : "Customer"
          }
        />
      ) : null}
    </div>
  );
}
