"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, RefreshCw, ShieldAlert } from "lucide-react";
import type { ReconciliationReportRecord } from "@/lib/constants";
import { formatKoboAsNaira } from "@/lib/money";
import { formatLagosDateTime } from "@/lib/time";

interface AdminReconciliationClientProps {
  reports: ReconciliationReportRecord[];
  defaultDate: string;
}

export function AdminReconciliationClient({
  reports,
  defaultDate,
}: AdminReconciliationClientProps) {
  const router = useRouter();
  const [reportDate, setReportDate] = useState(defaultDate);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleRunReconciliation() {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/cron/reconcile-payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportDate }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        summary?: { status: string; reportDate: string };
      };
      if (!res.ok) {
        setError(json.error ?? "Reconciliation failed.");
        return;
      }
      setNotice(
        `Reconciliation for ${json.summary?.reportDate} completed with status: ${json.summary?.status}.`,
      );
      router.refresh();
    } catch {
      setError("Network error running reconciliation.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="luxury-card flex flex-wrap items-end justify-between gap-4 p-5 sm:p-6">
        <div>
          <label
            htmlFor="rec-date"
            className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--ink-muted)]"
          >
            Africa/Lagos Report Date
          </label>
          <input
            id="rec-date"
            type="date"
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
            className="luxury-input font-mono-tech min-h-11 px-3.5 text-sm"
          />
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={handleRunReconciliation}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--brand)] px-5 py-2.5 text-xs font-semibold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)] disabled:opacity-55"
        >
          <RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} aria-hidden="true" />
          {busy ? "Reconciling with Paystack..." : "Run Daily Reconciliation"}
        </button>
      </section>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)]/35 bg-[var(--danger)]/10 px-4 py-3 text-xs text-[var(--danger)]"
        >
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="rounded-xl border border-[var(--brand)]/30 bg-[var(--brand-soft)] px-4 py-3 text-xs font-medium text-[var(--brand)]">
          {notice}
        </div>
      ) : null}

      <section className="space-y-4">
        {reports.length === 0 ? (
          <div className="luxury-card p-8 text-center text-sm text-[var(--ink-muted)]">
            No daily reconciliation reports generated yet.
          </div>
        ) : (
          reports.map((r) => {
            const badgeTone =
              r.status === "matched"
                ? "border-[var(--brand)]/30 bg-[var(--brand-soft)] text-[var(--brand)]"
                : r.status === "discrepancy"
                  ? "border-[var(--danger)]/35 bg-[var(--danger)]/10 text-[var(--danger)]"
                  : "border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--accent)]";

            return (
              <article
                key={r.id}
                className="luxury-card space-y-4 p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-serif-display text-2xl font-semibold text-[var(--ink)]">
                      {r.report_date}{" "}
                      <span className="font-mono-tech text-xs font-normal uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                        (WAT)
                      </span>
                    </h2>
                    <p className="font-mono-tech mt-0.5 text-[11px] text-[var(--ink-muted)]">
                      Updated {formatLagosDateTime(r.updated_at)}
                    </p>
                  </div>
                  <span
                    className={`font-mono-tech inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] ${badgeTone}`}
                  >
                    {r.status === "matched" ? (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {r.status.replace("_", " ")}
                  </span>
                </div>

                <dl className="grid gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 text-xs sm:grid-cols-3">
                  <div className="rounded-lg border border-[var(--border)]/60 bg-[var(--surface)] p-3.5">
                    <dt className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                      Our DB Paid ({r.our_paid_count} txns)
                    </dt>
                    <dd className="font-mono-tech mt-1.5 text-lg font-bold tabular-nums text-[var(--ink)]">
                      {formatKoboAsNaira(Number(r.our_paid_total_kobo))}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-[var(--border)]/60 bg-[var(--surface)] p-3.5">
                    <dt className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                      Platform Commission (15%)
                    </dt>
                    <dd className="font-mono-tech mt-1.5 text-lg font-bold tabular-nums text-[var(--accent)]">
                      {formatKoboAsNaira(Number(r.our_commission_total_kobo))}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-[var(--border)]/60 bg-[var(--surface)] p-3.5">
                    <dt className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                      Paystack Settled ({r.paystack_paid_count} txns)
                    </dt>
                    <dd className="font-mono-tech mt-1.5 text-lg font-bold tabular-nums text-[var(--brand)]">
                      {formatKoboAsNaira(Number(r.paystack_paid_total_kobo))}
                    </dd>
                  </div>
                </dl>

                {r.status === "discrepancy" ? (
                  <div className="space-y-1.5 rounded-xl border border-[var(--danger)]/35 bg-[var(--danger)]/10 p-3.5 text-xs text-[var(--danger)]">
                    {r.missing_in_our_db_refs.length > 0 ? (
                      <p className="font-mono-tech text-[11px]">
                        <strong>Missing in our DB:</strong>{" "}
                        {r.missing_in_our_db_refs.join(", ")}
                      </p>
                    ) : null}
                    {r.missing_in_paystack_refs.length > 0 ? (
                      <p className="font-mono-tech text-[11px]">
                        <strong>Missing in Paystack:</strong>{" "}
                        {r.missing_in_paystack_refs.join(", ")}
                      </p>
                    ) : null}
                    {r.amount_mismatch_refs.length > 0 ? (
                      <p className="font-mono-tech text-[11px]">
                        <strong>Amount mismatches:</strong>{" "}
                        {r.amount_mismatch_refs.join(", ")}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
