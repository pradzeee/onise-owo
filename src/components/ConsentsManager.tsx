"use client";

import { useState } from "react";
import {
  Bell,
  CheckCircle2,
  ChevronDown,
  History,
  MapPin,
  ScanFace,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { ConsentRecord, OptionalConsentType, UserRole } from "@/lib/constants";
import { formatLagosDateTime } from "@/lib/time";

interface ConsentsManagerProps {
  role: UserRole;
  initialConsents: ConsentRecord[];
}

interface ConsentItemConfig {
  type: OptionalConsentType;
  title: string;
  description: string;
  icon: typeof MapPin;
  artisanOnly?: boolean;
}

const OPTIONAL_ITEMS: ConsentItemConfig[] = [
  {
    type: "location",
    title: "Location access",
    description:
      "Allows matching with nearby artisans within 10 km (rounded to ~100 m, no history stored). You can withdraw this at any time.",
    icon: MapPin,
  },
  {
    type: "notifications",
    title: "Push & alert notifications",
    description:
      "Receive instant job alerts, quotes, and status updates via web push notifications. You can withdraw this at any time.",
    icon: Bell,
  },
  {
    type: "face_matching",
    title: "Biometric face matching (Artisans only)",
    description:
      "Allows our licensed verification provider to compare your live selfie with your NIN photo to verify your identity. You can withdraw this consent at any time.",
    icon: ScanFace,
    artisanOnly: true,
  },
];

const CONSENT_LABELS: Record<string, string> = {
  age_18_plus: "18+ Age Confirmation",
  terms_of_service: "Terms of Service",
  privacy_policy: "Privacy Policy",
  location: "Location Access",
  notifications: "Notifications",
  face_matching: "Face Matching (Artisan Verification)",
};

export function ConsentsManager({ role, initialConsents }: ConsentsManagerProps) {
  const [consents, setConsents] = useState<ConsentRecord[]>(initialConsents);
  const [busyType, setBusyType] = useState<OptionalConsentType | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visibleOptionalItems = OPTIONAL_ITEMS.filter(
    (item) => !item.artisanOnly || role === "artisan",
  );

  function getActiveConsent(type: OptionalConsentType): ConsentRecord | undefined {
    return consents.find(
      (c) => c.consent_type === type && c.granted && !c.withdrawn_at,
    );
  }

  function hasWithdrawnRecord(type: OptionalConsentType): boolean {
    return consents.some(
      (c) => c.consent_type === type && (!c.granted || Boolean(c.withdrawn_at)),
    );
  }

  async function toggleConsent(type: OptionalConsentType, nextGranted: boolean) {
    if (busyType) return;
    setBusyType(type);
    setError(null);

    try {
      const res = await fetch("/api/consents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consentType: type,
          granted: nextGranted,
        }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not update consent.");
        return;
      }

      // Reload canonical consent ledger from server
      const listRes = await fetch("/api/consents");
      if (listRes.ok) {
        const listData = (await listRes.json()) as { consents: ConsentRecord[] };
        setConsents(listData.consents);
      }
    } catch {
      setError("Network error while updating consent. Please try again.");
    } finally {
      setBusyType(null);
    }
  }

  const recordCountLabel = `${consents.length} ${consents.length === 1 ? "record" : "records"}`;

  return (
    <section
      id="privacy"
      aria-labelledby="privacy-permissions-heading"
      className="luxury-card scroll-mt-24 overflow-hidden"
    >
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
              NDPA 2023 • PRIVACY &amp; PERMISSIONS
            </p>
            <h2
              id="privacy-permissions-heading"
              className="font-serif-display mt-1 text-2xl font-semibold text-[var(--ink)]"
            >
              Privacy &amp; Permissions
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
              Each optional consent is versioned with an Africa/Lagos timestamp and can be
              granted or withdrawn at any time.
            </p>
          </div>
          <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-[var(--brand)]/25 bg-[var(--brand-soft)] px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--brand)]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Ledger active
          </span>
        </div>

        {error ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[var(--danger)]/35 bg-[var(--danger)]/10 px-3.5 py-2.5 text-xs text-[var(--danger)]"
          >
            {error}
          </div>
        ) : null}

        <div className="mt-5 divide-y divide-[var(--border)]">
          {visibleOptionalItems.map((item) => {
            const Icon = item.icon;
            const active = getActiveConsent(item.type);
            const withdrawn = !active && hasWithdrawnRecord(item.type);
            const isBusy = busyType === item.type;

            return (
              <div
                key={item.type}
                className="flex flex-col gap-3.5 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--brand)]/20 bg-[var(--brand-soft)] text-[var(--brand)]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[var(--ink)]">
                        {item.title}
                      </h3>
                      <span
                        className={`font-mono-tech inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] ${
                          active
                            ? "border-[var(--brand)]/30 bg-[var(--brand-soft)] text-[var(--brand)]"
                            : withdrawn
                              ? "border-[var(--accent)]/30 bg-[var(--accent-soft)] text-[var(--accent)]"
                              : "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--ink-muted)]"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            active
                              ? "bg-[var(--brand)]"
                              : withdrawn
                                ? "bg-[var(--accent)]"
                                : "bg-[var(--ink-muted)]"
                          }`}
                        />
                        {active ? "Granted" : "Withdrawn"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                      {item.description}
                    </p>
                    {active ? (
                      <p className="font-mono-tech mt-1.5 text-[11px] text-[var(--ink-muted)]">
                        v{active.version} • {formatLagosDateTime(active.consented_at)}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-end gap-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(active)}
                    aria-label={`${active ? "Withdraw" : "Grant"} ${item.title}`}
                    disabled={isBusy}
                    onClick={() => toggleConsent(item.type, !active)}
                    className={`inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition disabled:opacity-60 sm:w-auto ${
                      active
                        ? "border border-[var(--danger)]/35 bg-[var(--danger)]/10 text-[var(--danger)] hover:bg-[var(--danger)]/15"
                        : "bg-[var(--brand)] text-[var(--brand-fg)] shadow-xs hover:bg-[var(--brand-dark)]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                        active ? "bg-[var(--danger)]/25" : "bg-current/25"
                      }`}
                    >
                      <span
                        className={`h-3 w-3 rounded-full transition-transform ${
                          active
                            ? "translate-x-3 bg-[var(--danger)]"
                            : "translate-x-0 bg-current"
                        }`}
                      />
                    </span>
                    <span>
                      {isBusy
                        ? "Updating..."
                        : active
                          ? "Withdraw"
                          : "Grant access"}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Collapsible Saved Consent History Drawer */}
      <div className="border-t border-[var(--border)] bg-[var(--surface-subtle)]/75">
        <button
          type="button"
          aria-expanded={historyOpen}
          aria-controls="saved-consent-history-drawer"
          onClick={() => setHistoryOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition hover:bg-[var(--surface-elevated)]/60 sm:px-6"
        >
          <span className="flex flex-wrap items-center gap-2.5">
            <History className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span className="text-xs font-semibold text-[var(--ink)] sm:text-sm">
              Saved Consent History
            </span>
            <span className="font-mono-tech rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-muted)]">
              {recordCountLabel}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
            <span>{historyOpen ? "Hide" : "Inspect"}</span>
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${
                historyOpen ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </span>
        </button>

        <div
          id="saved-consent-history-drawer"
          className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
            historyOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden">
            <div className="border-t border-[var(--border)] px-5 py-4 sm:px-6">
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                Stored in UTC • Displayed in West Africa Time (Africa/Lagos)
              </p>

              {consents.length === 0 ? (
                <p className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-xs text-[var(--ink-muted)]">
                  No consent records found yet.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs">
                  {consents.map((record) => {
                    const isGranted = record.granted && !record.withdrawn_at;
                    return (
                      <li
                        key={record.id}
                        className="flex flex-col gap-1.5 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          {isGranted ? (
                            <CheckCircle2
                              className="h-4 w-4 shrink-0 text-[var(--brand)]"
                              aria-hidden="true"
                            />
                          ) : (
                            <XCircle
                              className="h-4 w-4 shrink-0 text-[var(--ink-muted)]"
                              aria-hidden="true"
                            />
                          )}
                          <span className="font-semibold text-[var(--ink)]">
                            {CONSENT_LABELS[record.consent_type] ?? record.consent_type}
                          </span>
                          <span className="font-mono-tech rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--ink-muted)]">
                            {record.version}
                          </span>
                        </div>
                        <div className="space-y-0.5 text-[11px] text-[var(--ink-muted)] sm:text-right">
                          <div className="flex flex-wrap items-center gap-x-2 sm:justify-end">
                            <span>Granted: {formatLagosDateTime(record.consented_at)}</span>
                            {record.withdrawn_at ? (
                              <span className="font-medium text-[var(--danger)]">
                                • Withdrawn: {formatLagosDateTime(record.withdrawn_at)}
                              </span>
                            ) : null}
                          </div>
                          <p className="font-mono-tech text-[10px] opacity-75">
                            UTC: {record.withdrawn_at ?? record.consented_at}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
