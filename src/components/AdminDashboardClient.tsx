"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertOctagon,
  Briefcase,
  Clock,
  Flag,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import type {
  ArtisanProfileRecord,
  AuditLogRecord,
  DisputeRecord,
  JobRecord,
  ProfileRecord,
} from "@/lib/constants";
import { formatKoboAsNaira } from "@/lib/money";
import { formatLagosDateTime } from "@/lib/time";

export interface SafetySuspensionRow {
  id: string;
  user_id: string;
  is_urgent: boolean;
  reason: string;
  applied_at: string;
  human_review_due_at: string;
  review_outcome: "pending" | "upheld" | "lifted";
  human_reviewed_at: string | null;
  review_notes: string | null;
}

export interface UserReportRow {
  id: string;
  reporter_id: string;
  reported_user_id: string;
  job_id: string | null;
  category: string;
  details: string;
  status: "open" | "reviewing" | "resolved" | "dismissed";
  created_at: string;
}

interface AdminDashboardClientProps {
  pendingArtisans: ArtisanProfileRecord[];
  users: ProfileRecord[];
  jobs: JobRecord[];
  disputes: DisputeRecord[];
  reports: UserReportRow[];
  suspensions: SafetySuspensionRow[];
  auditLogs: AuditLogRecord[];
}

type TabKey =
  | "approvals"
  | "users"
  | "jobs"
  | "disputes"
  | "reports"
  | "audit";

export function AdminDashboardClient({
  pendingArtisans,
  users,
  jobs,
  disputes,
  reports,
  suspensions,
  auditLogs,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("approvals");
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [removeReasonMap, setRemoveReasonMap] = useState<
    Record<string, "admin_removed" | "fraud" | "violence">
  >({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const pendingSuspensions = suspensions.filter((s) => s.review_outcome === "pending");
  const openDisputes = disputes.filter((d) => d.status === "open");
  const openReports = reports.filter((r) => r.status === "open" || r.status === "reviewing");

  async function callAdminApi(
    key: string,
    url: string,
    body: Record<string, unknown>,
    successMsg: string,
  ) {
    if (busyKey) return;
    setBusyKey(key);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        mfaRequired?: boolean;
      };
      if (data.mfaRequired) {
        router.push("/admin/mfa?next=/admin");
        return;
      }
      if (!res.ok) {
        setError(data.error ?? "Admin action failed.");
        return;
      }
      setNotice(successMsg);
      router.refresh();
    } catch {
      setError("Network error performing admin action.");
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top navigation & summary KPIs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/verifications"
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2 text-xs font-semibold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)]"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Full Verification Queue (60s selfies)
          </Link>
          <Link
            href="/admin/reconciliation"
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--ink)] shadow-xs transition hover:bg-[var(--surface-elevated)]"
          >
            <Scale className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            Daily Paystack Reconciliation
          </Link>
        </div>
      </div>

      {/* KPI Telemetry Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: "Pending Approvals",
            value: pendingArtisans.length,
            tone: pendingArtisans.length > 0 ? "text-[var(--accent)]" : "text-[var(--ink)]",
          },
          {
            label: "Urgent SLA Reviews",
            value: pendingSuspensions.length,
            tone: pendingSuspensions.length > 0 ? "text-[var(--danger)]" : "text-[var(--ink)]",
          },
          {
            label: "Open Disputes",
            value: openDisputes.length,
            tone: openDisputes.length > 0 ? "text-[var(--danger)]" : "text-[var(--ink)]",
          },
          {
            label: "Open Safety Reports",
            value: openReports.length,
            tone: openReports.length > 0 ? "text-[var(--accent)]" : "text-[var(--ink)]",
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="luxury-card p-4"
          >
            <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              {kpi.label}
            </p>
            <p className={`font-mono-tech mt-1.5 text-2xl font-bold tabular-nums ${kpi.tone}`}>
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Urgent safety suspension 2-business-day SLA alert */}
      {pendingSuspensions.length > 0 ? (
        <section className="space-y-3 rounded-2xl border border-[var(--danger)]/45 bg-[var(--danger)]/10 p-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-[var(--danger)]">
            <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
            {pendingSuspensions.length} Urgent Safety Suspension(s) Awaiting Human Review
            (2-Business-Day SLA)
          </p>
          <div className="space-y-3">
            {pendingSuspensions.map((s) => (
              <div
                key={s.id}
                className="space-y-2.5 rounded-xl border border-[var(--danger)]/30 bg-[var(--surface)] p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-tech font-semibold text-[var(--ink)]">
                    User: {s.user_id.slice(0, 8)}...
                  </span>
                  <span className="font-mono-tech flex items-center gap-1.5 font-semibold text-[var(--danger)]">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Review due: {formatLagosDateTime(s.human_review_due_at)}
                  </span>
                </div>
                <p className="text-[var(--ink-muted)]">
                  <strong className="text-[var(--ink)]">Reason:</strong> {s.reason}
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={notesMap[`susp:${s.id}`] ?? ""}
                    onChange={(e) =>
                      setNotesMap((p) => ({ ...p, [`susp:${s.id}`]: e.target.value }))
                    }
                    placeholder="Human review notes (min 5 chars)"
                    className="luxury-input min-h-9 flex-1 px-3 text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        callAdminApi(
                          `susp-up:${s.id}`,
                          `/api/admin/suspensions/${s.id}/review`,
                          { outcome: "upheld", notes: notesMap[`susp:${s.id}`] ?? "" },
                          "Suspension upheld after human review and logged to audit_log.",
                        )
                      }
                      className="min-h-9 rounded-lg bg-[var(--danger)] px-3 text-xs font-semibold text-[var(--danger-fg)] transition hover:opacity-90 disabled:opacity-55"
                    >
                      Uphold
                    </button>
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        callAdminApi(
                          `susp-lift:${s.id}`,
                          `/api/admin/suspensions/${s.id}/review`,
                          { outcome: "lifted", notes: notesMap[`susp:${s.id}`] ?? "" },
                          "Suspension lifted and account restored. Logged to audit_log.",
                        )
                      }
                      className="min-h-9 rounded-lg bg-[var(--brand)] px-3 text-xs font-semibold text-[var(--brand-fg)] transition hover:bg-[var(--brand-dark)] disabled:opacity-55"
                    >
                      Lift Suspension
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="flex flex-wrap gap-2 border-b border-[var(--border)] pb-3.5"
      >
        {[
          { id: "approvals", label: `Pending Approvals (${pendingArtisans.length})`, icon: ShieldCheck },
          { id: "users", label: `Users (${users.length})`, icon: Users },
          { id: "jobs", label: `Jobs (${jobs.length})`, icon: Briefcase },
          { id: "disputes", label: `Disputes (${openDisputes.length} open)`, icon: AlertOctagon },
          { id: "reports", label: `Reports (${openReports.length} open)`, icon: Flag },
          { id: "audit", label: `Audit Log (${auditLogs.length})`, icon: Clock },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setTab(item.id as TabKey)}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? "bg-[var(--brand)] text-[var(--brand-fg)] shadow-xs"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </div>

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

      {/* TAB 1: Artisans Waiting for Approval */}
      {tab === "approvals" ? (
        <section className="space-y-3">
          {pendingArtisans.length === 0 ? (
            <div className="luxury-card p-8 text-center text-sm text-[var(--ink-muted)]">
              No artisans currently waiting for approval.
            </div>
          ) : (
            pendingArtisans.map((art) => (
              <div
                key={art.user_id}
                className="luxury-card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <h2 className="text-sm font-semibold text-[var(--ink)]">{art.full_name}</h2>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    <span className="capitalize text-[var(--ink)]">
                      {art.trade.replace("_", " ")}
                    </span>{" "}
                    • {art.work_area} •{" "}
                    <span className="font-mono-tech text-[11px]">
                      Submitted {formatLagosDateTime(art.updated_at)}
                    </span>
                  </p>
                </div>
                <Link
                  href="/admin/verifications"
                  className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[var(--brand)] px-4 py-2 text-xs font-semibold text-[var(--brand-fg)] transition hover:bg-[var(--brand-dark)]"
                >
                  Inspect Selfie &amp; Review
                </Link>
              </div>
            ))
          )}
        </section>
      ) : null}

      {/* TAB 2: Users (Suspend / Urgent Safety Suspension / Remove Account) */}
      {tab === "users" ? (
        <section className="space-y-3">
          {users.map((u) => (
            <article
              key={u.id}
              className="luxury-card space-y-3 p-5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[var(--ink)]">
                    {u.display_name || "Unnamed User"}{" "}
                    <span className="font-mono-tech text-xs font-normal text-[var(--ink-muted)]">
                      ({u.id.slice(0, 8)})
                    </span>
                  </p>
                  <p className="mt-1 capitalize text-[var(--ink-muted)]">
                    Role: <strong className="text-[var(--ink)]">{u.role ?? "onboarding"}</strong> • Status:{" "}
                    <strong className="text-[var(--ink)]">{u.account_status}</strong> • Verification:{" "}
                    <strong className="text-[var(--ink)]">{u.verification_status}</strong> • Rating:{" "}
                    <span className="font-mono-tech text-[var(--accent)]">
                      {u.rating_count > 0
                        ? `★ ${Number(u.rating_avg).toFixed(2)} (${u.rating_count})`
                        : "None"}
                    </span>
                  </p>
                </div>
                <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                  {formatLagosDateTime(u.created_at)}
                </span>
              </div>

              {u.role !== "admin" && u.account_status !== "deleted" ? (
                <div className="flex flex-col gap-2 border-t border-[var(--border)] pt-3 sm:flex-row">
                  <input
                    type="text"
                    value={notesMap[`user:${u.id}`] ?? ""}
                    onChange={(e) =>
                      setNotesMap((p) => ({ ...p, [`user:${u.id}`]: e.target.value }))
                    }
                    placeholder="Reason for urgent suspension or removal (min 5 chars)"
                    className="luxury-input min-h-9 flex-1 px-3 text-xs"
                  />
                  <select
                    value={removeReasonMap[u.id] ?? "admin_removed"}
                    onChange={(e) =>
                      setRemoveReasonMap((p) => ({
                        ...p,
                        [u.id]: e.target.value as "admin_removed" | "fraud" | "violence",
                      }))
                    }
                    aria-label="Removal reason"
                    className="luxury-input min-h-9 px-2.5 text-xs"
                  >
                    <option value="admin_removed">Remove: Policy</option>
                    <option value="fraud">Remove: Fraud (5y ban)</option>
                    <option value="violence">Remove: Violence (5y ban)</option>
                  </select>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() =>
                      callAdminApi(
                        `susp-user:${u.id}`,
                        `/api/admin/users/${u.id}/suspend`,
                        {
                          reason: notesMap[`user:${u.id}`] ?? "",
                          isUrgent: true,
                        },
                        "Urgent safety suspension applied immediately (2-business-day review scheduled) & logged.",
                      )
                    }
                    className="min-h-9 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 font-semibold text-[var(--accent)] transition hover:opacity-90 disabled:opacity-55"
                  >
                    Urgent Suspend
                  </button>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() =>
                      callAdminApi(
                        `rem-user:${u.id}`,
                        `/api/admin/users/${u.id}/remove`,
                        {
                          removalReason: removeReasonMap[u.id] ?? "admin_removed",
                          notes: notesMap[`user:${u.id}`] ?? "",
                        },
                        "Account removed, sessions terminated, and logged to audit_log.",
                      )
                    }
                    className="min-h-9 rounded-lg bg-[var(--danger)] px-3 font-semibold text-[var(--danger-fg)] transition hover:opacity-90 disabled:opacity-55"
                  >
                    Remove Account
                  </button>
                </div>
              ) : null}
            </article>
          ))}
        </section>
      ) : null}

      {/* TAB 3: Jobs */}
      {tab === "jobs" ? (
        <section className="space-y-3">
          {jobs.length === 0 ? (
            <div className="luxury-card p-8 text-center text-sm text-[var(--ink-muted)]">
              No jobs recorded yet.
            </div>
          ) : (
            jobs.map((j) => (
              <div
                key={j.id}
                className="luxury-card flex flex-wrap items-center justify-between gap-3 p-5 text-xs"
              >
                <div>
                  <p className="text-sm font-semibold capitalize text-[var(--ink)]">
                    {j.trade.replace("_", " ")} • {j.approx_area_label}{" "}
                    <span className="font-mono-tech text-xs font-normal text-[var(--ink-muted)]">
                      ({j.id.slice(0, 8)})
                    </span>
                  </p>
                  <p className="mt-1 text-[var(--ink-muted)] line-clamp-1">{j.description}</p>
                  <p className="font-mono-tech mt-1 text-[11px] text-[var(--ink-muted)]">
                    Created {formatLagosDateTime(j.created_at)}
                    {j.accepted_amount_kobo ? (
                      <>
                        {" • "}
                        <span className="font-semibold text-[var(--ink)]">
                          Agreed: {formatKoboAsNaira(Number(j.accepted_amount_kobo))}
                        </span>
                      </>
                    ) : (
                      ""
                    )}
                  </p>
                </div>
                <span className="font-mono-tech rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ink)]">
                  {j.status.replace("_", " ")}
                </span>
              </div>
            ))
          )}
        </section>
      ) : null}

      {/* TAB 4: Disputes */}
      {tab === "disputes" ? (
        <section className="space-y-3">
          {disputes.length === 0 ? (
            <div className="luxury-card p-8 text-center text-sm text-[var(--ink-muted)]">
              No disputes filed yet.
            </div>
          ) : (
            disputes.map((d) => (
              <article
                key={d.id}
                className="luxury-card space-y-3 p-5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold capitalize text-[var(--ink)]">
                    {d.reason.replace("_", " ")} •{" "}
                    <span className="font-mono-tech text-xs text-[var(--ink-muted)]">
                      Job {d.job_id.slice(0, 8)}
                    </span>
                  </span>
                  <span
                    className={`font-mono-tech rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${
                      d.status === "open"
                        ? "border-[var(--danger)]/35 bg-[var(--danger)]/10 text-[var(--danger)]"
                        : "border-[var(--brand)]/30 bg-[var(--brand-soft)] text-[var(--brand)]"
                    }`}
                  >
                    {d.status.replace("_", " ")}
                  </span>
                </div>
                <p className="leading-relaxed text-[var(--ink-muted)]">{d.details}</p>
                <p className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                  Opened {formatLagosDateTime(d.created_at)}
                </p>

                {d.status === "open" ? (
                  <div className="flex flex-col gap-2 border-t border-[var(--border)] pt-3 sm:flex-row">
                    <input
                      type="text"
                      value={notesMap[`disp:${d.id}`] ?? ""}
                      onChange={(e) =>
                        setNotesMap((p) => ({ ...p, [`disp:${d.id}`]: e.target.value }))
                      }
                      placeholder="Resolution notes (min 5 chars)"
                      className="luxury-input min-h-9 flex-1 px-3 text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          callAdminApi(
                            `disp-rel:${d.id}`,
                            `/api/admin/disputes/${d.id}/resolve`,
                            {
                              resolution: "resolved_release",
                              notes: notesMap[`disp:${d.id}`] ?? "",
                            },
                            "Dispute resolved: payment released to artisan & logged.",
                          )
                        }
                        className="min-h-9 rounded-lg bg-[var(--brand)] px-3 font-semibold text-[var(--brand-fg)] transition hover:bg-[var(--brand-dark)] disabled:opacity-55"
                      >
                        Release to Artisan
                      </button>
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          callAdminApi(
                            `disp-ref:${d.id}`,
                            `/api/admin/disputes/${d.id}/resolve`,
                            {
                              resolution: "resolved_refund",
                              notes: notesMap[`disp:${d.id}`] ?? "",
                            },
                            "Dispute resolved: job marked for refund & logged.",
                          )
                        }
                        className="min-h-9 rounded-lg bg-[var(--danger)] px-3 font-semibold text-[var(--danger-fg)] transition hover:opacity-90 disabled:opacity-55"
                      >
                        Refund Customer
                      </button>
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          callAdminApi(
                            `disp-dis:${d.id}`,
                            `/api/admin/disputes/${d.id}/resolve`,
                            {
                              resolution: "dismissed",
                              notes: notesMap[`disp:${d.id}`] ?? "",
                            },
                            "Dispute dismissed & logged.",
                          )
                        }
                        className="min-h-9 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-elevated)] disabled:opacity-55"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ) : d.resolution_notes ? (
                  <p className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-2.5 text-[var(--ink-muted)]">
                    <strong className="text-[var(--ink)]">Resolution:</strong>{" "}
                    {d.resolution_notes}
                  </p>
                ) : null}
              </article>
            ))
          )}
        </section>
      ) : null}

      {/* TAB 5: Reports */}
      {tab === "reports" ? (
        <section className="space-y-3">
          {reports.length === 0 ? (
            <div className="luxury-card p-8 text-center text-sm text-[var(--ink-muted)]">
              No safety reports submitted yet.
            </div>
          ) : (
            reports.map((r) => (
              <article
                key={r.id}
                className="luxury-card space-y-3 p-5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold capitalize text-[var(--ink)]">
                    {r.category.replace(/_/g, " ")} • Reported user{" "}
                    <code className="font-mono-tech text-xs text-[var(--ink-muted)]">
                      {r.reported_user_id.slice(0, 8)}
                    </code>
                  </span>
                  <span className="font-mono-tech rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
                    {r.status}
                  </span>
                </div>
                <p className="leading-relaxed text-[var(--ink-muted)]">{r.details}</p>
                <p className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                  Filed {formatLagosDateTime(r.created_at)}
                </p>

                {r.status === "open" || r.status === "reviewing" ? (
                  <div className="flex flex-col gap-2 border-t border-[var(--border)] pt-3 sm:flex-row">
                    <input
                      type="text"
                      value={notesMap[`rep:${r.id}`] ?? ""}
                      onChange={(e) =>
                        setNotesMap((p) => ({ ...p, [`rep:${r.id}`]: e.target.value }))
                      }
                      placeholder="Review notes"
                      className="luxury-input min-h-9 flex-1 px-3 text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          callAdminApi(
                            `rep-res:${r.id}`,
                            `/api/admin/reports/${r.id}`,
                            { status: "resolved", notes: notesMap[`rep:${r.id}`] ?? "" },
                            "Report marked resolved & logged to audit_log.",
                          )
                        }
                        className="min-h-9 rounded-lg bg-[var(--brand)] px-3 font-semibold text-[var(--brand-fg)] transition hover:bg-[var(--brand-dark)] disabled:opacity-55"
                      >
                        Resolve
                      </button>
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          callAdminApi(
                            `rep-dis:${r.id}`,
                            `/api/admin/reports/${r.id}`,
                            { status: "dismissed", notes: notesMap[`rep:${r.id}`] ?? "" },
                            "Report dismissed & logged to audit_log.",
                          )
                        }
                        className="min-h-9 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-elevated)] disabled:opacity-55"
                      >
                        Dismiss
                      </button>
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          callAdminApi(
                            `rep-susp:${r.id}`,
                            `/api/admin/users/${r.reported_user_id}/suspend`,
                            {
                              reason:
                                (notesMap[`rep:${r.id}`] ?? "").trim() ||
                                `Urgent safety suspension from report (${r.category})`,
                              isUrgent: true,
                            },
                            "Urgent safety suspension applied immediately on reported user!",
                          )
                        }
                        className="min-h-9 rounded-lg bg-[var(--danger)] px-3 font-semibold text-[var(--danger-fg)] transition hover:opacity-90 disabled:opacity-55"
                      >
                        Urgent Suspend Reported User
                      </button>
                    </div>
                  </div>
                ) : null}
              </article>
            ))
          )}
        </section>
      ) : null}

      {/* TAB 6: Audit Log */}
      {tab === "audit" ? (
        <section className="luxury-card p-5 sm:p-6">
          <ul className="divide-y divide-[var(--border)] text-xs">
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
                    {log.target_type} ({log.target_id?.slice(0, 8) ?? "—"})
                  </span>
                </div>
                <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                  {formatLagosDateTime(log.created_at)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
