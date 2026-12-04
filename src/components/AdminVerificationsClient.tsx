"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Eye,
  Lock,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import type {
  ArtisanProfileRecord,
  ArtisanVerificationRecord,
  AuditLogRecord,
  GuarantorVerificationRecord,
} from "@/lib/constants";
import { formatLagosDateTime } from "@/lib/time";

export interface AdminApplicationItem {
  artisan: ArtisanProfileRecord;
  verification: ArtisanVerificationRecord | null;
  guarantor: GuarantorVerificationRecord | null;
}

interface AdminVerificationsClientProps {
  applications: AdminApplicationItem[];
  auditLogs: AuditLogRecord[];
}

export function AdminVerificationsClient({
  applications,
  auditLogs,
}: AdminVerificationsClientProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<string>("pending");
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Ephemeral 60-second signed selfie viewer modal state
  const [activeSelfie, setActiveSelfie] = useState<{
    artisanId: string;
    artisanName: string;
    signedUrl: string;
    secondsLeft: number;
    auditLogId: string;
  } | null>(null);

  useEffect(() => {
    if (!activeSelfie) return;
    if (activeSelfie.secondsLeft <= 0) {
      setActiveSelfie(null);
      return;
    }
    const timer = setInterval(() => {
      setActiveSelfie((prev) =>
        prev && prev.secondsLeft > 1
          ? { ...prev, secondsLeft: prev.secondsLeft - 1 }
          : null,
      );
    }, 1000);
    return () => clearInterval(timer);
  }, [activeSelfie]);

  useEffect(() => {
    if (!activeSelfie) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setActiveSelfie(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeSelfie]);

  const filtered = applications.filter((item) =>
    filter === "all" ? true : item.artisan.verification_status === filter,
  );

  async function handleOpenSelfie(artisanId: string, artisanName: string) {
    if (busyId) return;
    setBusyId(`selfie:${artisanId}`);
    setError(null);
    setFeedback(null);

    try {
      const res = await fetch(
        `/api/admin/verifications/${encodeURIComponent(artisanId)}/signed-url`,
        { method: "POST" },
      );
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        signedUrl?: string;
        expiresInSeconds?: number;
        auditLogId?: string;
      };

      if (!res.ok || !data.signedUrl) {
        setError(data.error ?? "Could not open private verification selfie.");
        return;
      }

      setActiveSelfie({
        artisanId,
        artisanName,
        signedUrl: data.signedUrl,
        secondsLeft: data.expiresInSeconds ?? 60,
        auditLogId: data.auditLogId ?? "",
      });
      router.refresh();
    } catch {
      setError("Network error while opening verification file.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleReview(
    artisanId: string,
    decision: "approved" | "rejected" | "suspended",
  ) {
    if (busyId) return;
    setError(null);
    setFeedback(null);

    const reason = (reasons[artisanId] ?? "").trim();
    if ((decision === "rejected" || decision === "suspended") && reason.length < 5) {
      setError("Enter a clear reason (at least 5 characters) before rejecting or suspending.");
      return;
    }

    setBusyId(`review:${artisanId}`);
    try {
      const res = await fetch(
        `/api/admin/verifications/${encodeURIComponent(artisanId)}/review`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision,
            reason: reason || undefined,
          }),
        },
      );

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not save admin decision.");
        return;
      }

      setFeedback(`Artisan marked as ${decision}. Action recorded in audit_log.`);
      router.refresh();
    } catch {
      setError("Network error while submitting admin review.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Status filter pills */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter verifications by status">
        {["pending", "approved", "rejected", "suspended", "all"].map((tab) => {
          const count =
            tab === "all"
              ? applications.length
              : applications.filter((a) => a.artisan.verification_status === tab).length;
          const active = filter === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`min-h-9 rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                active
                  ? "bg-[var(--brand)] text-[var(--brand-fg)] shadow-xs"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
              }`}
            >
              {tab}{" "}
              <span className="font-mono-tech ml-0.5 text-[11px] opacity-85">({count})</span>
            </button>
          );
        })}
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)]/35 bg-[var(--danger)]/10 px-4 py-3 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      ) : null}

      {feedback ? (
        <div className="rounded-xl border border-[var(--brand)]/30 bg-[var(--brand-soft)] px-4 py-3 text-sm font-medium text-[var(--brand)]">
          {feedback}
        </div>
      ) : null}

      {/* Audited Ephemeral 60-second Signed Selfie Inspection Modal */}
      {activeSelfie ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="selfie-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="luxury-card w-full max-w-xl overflow-hidden border-[var(--accent)]/40 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono-tech flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  AUDITED PRIVATE SELFIE INSPECTION
                </p>
                <h2
                  id="selfie-modal-title"
                  className="font-serif-display mt-1 text-2xl font-semibold text-[var(--ink)]"
                >
                  {activeSelfie.artisanName}
                </h2>
                <p className="font-mono-tech mt-1 text-[11px] text-[var(--ink-muted)]">
                  Signed URL expires in{" "}
                  <span className="font-bold text-[var(--accent)]">
                    {activeSelfie.secondsLeft}s
                  </span>{" "}
                  • Audit ID:{" "}
                  <code className="text-[var(--ink)]">
                    {activeSelfie.auditLogId.slice(0, 8)}
                  </code>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSelfie(null)}
                aria-label="Close private selfie inspection"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--ink-muted)] transition hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeSelfie.signedUrl}
                alt={`Private verification selfie for ${activeSelfie.artisanName}`}
                className="mx-auto max-h-[60vh] rounded-lg object-contain"
              />
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 text-xs text-[var(--ink-muted)]">
              <span>Access permanently logged in audit_log.</span>
              <button
                type="button"
                onClick={() => setActiveSelfie(null)}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-elevated)]"
              >
                Close preview
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Application cards */}
      {filtered.length === 0 ? (
        <div className="luxury-card p-8 text-center text-sm text-[var(--ink-muted)]">
          No artisan applications with status &ldquo;{filter}&rdquo;.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(({ artisan, verification, guarantor }) => {
            const providerPassed =
              verification?.provider_status === "passed" &&
              verification.liveness_passed &&
              verification.face_match_passed;
            const guarantorConfirmed = guarantor?.status === "confirmed";
            const hasPayoutCode = Boolean(artisan.payout_recipient_code);
            const canApprove = providerPassed && guarantorConfirmed && hasPayoutCode;

            const badgeTone =
              artisan.verification_status === "approved"
                ? "border-[var(--brand)]/30 bg-[var(--brand-soft)] text-[var(--brand)]"
                : artisan.verification_status === "rejected" ||
                    artisan.verification_status === "suspended"
                  ? "border-[var(--danger)]/35 bg-[var(--danger)]/10 text-[var(--danger)]"
                  : "border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--accent)]";

            return (
              <article
                key={artisan.user_id}
                className="luxury-card space-y-4 p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-serif-display text-2xl font-semibold text-[var(--ink)]">
                      {artisan.full_name}
                    </h2>
                    <p className="mt-1 text-xs text-[var(--ink-muted)]">
                      <span className="font-semibold capitalize text-[var(--ink)]">
                        {artisan.trade.replace("_", " ")}
                      </span>{" "}
                      • {artisan.work_area} •{" "}
                      <span className="font-mono-tech text-[11px]">
                        Updated {formatLagosDateTime(artisan.updated_at)}
                      </span>
                    </p>
                  </div>
                  <span
                    className={`font-mono-tech rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] ${badgeTone}`}
                  >
                    {artisan.verification_status}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                  {artisan.bio}
                </p>

                {/* Verification gates summary */}
                <div className="grid gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 text-xs sm:grid-cols-3">
                  <div className="flex items-start gap-2.5">
                    {providerPassed ? (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]"
                        aria-hidden="true"
                      />
                    ) : (
                      <XCircle
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--danger)]"
                        aria-hidden="true"
                      />
                    )}
                    <div>
                      <p className="font-semibold text-[var(--ink)]">NIN + Face &amp; Liveness</p>
                      <p className="mt-0.5 capitalize text-[var(--ink-muted)]">
                        {verification
                          ? `${verification.provider_status} (${verification.provider_name})`
                          : "Not submitted"}
                      </p>
                      {verification ? (
                        <p className="font-mono-tech mt-0.5 text-[10px] text-[var(--ink-muted)]">
                          Ref: {verification.provider_reference}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    {guarantorConfirmed ? (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]"
                        aria-hidden="true"
                      />
                    ) : (
                      <Clock
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]"
                        aria-hidden="true"
                      />
                    )}
                    <div>
                      <p className="font-semibold text-[var(--ink)]">Guarantor</p>
                      <p className="mt-0.5 text-[var(--ink-muted)]">
                        {guarantor
                          ? `${guarantor.guarantor_name} (${guarantor.status})`
                          : "Missing"}
                      </p>
                      {guarantor?.confirmed_at ? (
                        <p className="font-mono-tech mt-0.5 text-[10px] text-[var(--ink-muted)]">
                          {formatLagosDateTime(guarantor.confirmed_at)}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    {hasPayoutCode ? (
                      <ShieldCheck
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]"
                        aria-hidden="true"
                      />
                    ) : (
                      <ShieldAlert
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--danger)]"
                        aria-hidden="true"
                      />
                    )}
                    <div>
                      <p className="font-semibold text-[var(--ink)]">Paystack Recipient</p>
                      <p className="font-mono-tech mt-0.5 break-all text-[11px] text-[var(--ink-muted)]">
                        {artisan.payout_recipient_code ?? "Not configured"}
                      </p>
                    </div>
                  </div>
                </div>

                {artisan.rejection_reason ? (
                  <p className="rounded-xl border border-[var(--danger)]/35 bg-[var(--danger)]/10 px-3.5 py-2.5 text-xs text-[var(--danger)]">
                    <strong>Previous reason:</strong> {artisan.rejection_reason}
                  </p>
                ) : null}

                {/* Admin actions */}
                <div className="space-y-3 border-t border-[var(--border)] pt-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={busyId !== null || !verification}
                      onClick={() =>
                        handleOpenSelfie(artisan.user_id, artisan.full_name)
                      }
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-elevated)] disabled:opacity-50"
                    >
                      <Eye className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                      {busyId === `selfie:${artisan.user_id}`
                        ? "Logging & signing..."
                        : "Open private selfie (60s link)"}
                    </button>

                    <button
                      type="button"
                      disabled={busyId !== null || !canApprove}
                      title={
                        canApprove
                          ? "Approve artisan"
                          : "Cannot approve until NIN face match + liveness passed AND guarantor confirmed"
                      }
                      onClick={() => handleReview(artisan.user_id, "approved")}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 py-2 text-xs font-semibold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Approve artisan
                    </button>
                  </div>

                  {!canApprove ? (
                    <p className="text-[11px] text-[var(--accent)]">
                      Approval locked until NIN face match &amp; liveness pass{" "}
                      <strong>and</strong> guarantor confirms via OTP.
                    </p>
                  ) : null}

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={reasons[artisan.user_id] ?? ""}
                      onChange={(e) =>
                        setReasons((prev) => ({
                          ...prev,
                          [artisan.user_id]: e.target.value,
                        }))
                      }
                      placeholder="Reason required to reject or suspend (e.g. Blurry selfie or unverified guarantor)"
                      className="luxury-input min-h-10 flex-1 px-3.5 text-xs"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() => handleReview(artisan.user_id, "rejected")}
                        className="min-h-10 rounded-xl border border-[var(--danger)]/35 bg-[var(--danger)]/10 px-3.5 py-2 text-xs font-semibold text-[var(--danger)] transition hover:bg-[var(--danger)]/20 disabled:opacity-50"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() => handleReview(artisan.user_id, "suspended")}
                        className="min-h-10 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] transition hover:opacity-85 disabled:opacity-50"
                      >
                        Suspend
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Recent Audit Log */}
      <section className="luxury-card p-6">
        <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
          IMMUTABLE TELEMETRY
        </p>
        <h2 className="font-serif-display mt-1 text-2xl font-semibold text-[var(--ink)]">
          Recent Admin Audit Log
        </h2>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          Every private file open (60s signed link) and verification decision is recorded
          here.
        </p>

        {auditLogs.length === 0 ? (
          <p className="mt-4 text-xs text-[var(--ink-muted)]">No audit entries yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-[var(--border)] text-xs">
            {auditLogs.map((log) => (
              <li
                key={log.id}
                className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <span className="font-mono-tech font-semibold text-[var(--ink)]">
                    {log.action}
                  </span>
                  <span className="ml-2 text-[var(--ink-muted)]">
                    Target: {log.target_type} ({log.target_id?.slice(0, 8) ?? "—"})
                  </span>
                </div>
                <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                  {formatLagosDateTime(log.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
