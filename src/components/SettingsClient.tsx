"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Download,
  PauseCircle,
  Phone,
  PlayCircle,
  Trash2,
} from "lucide-react";
import type { AccountStatus, UserRole } from "@/lib/constants";
import { AccountDeletionFlow } from "./AccountDeletionFlow";

interface SettingsClientProps {
  role: UserRole;
  initialAccountStatus: AccountStatus;
  initialPhone?: string | null;
}

export function SettingsClient({
  role,
  initialAccountStatus,
  initialPhone = null,
}: SettingsClientProps) {
  const router = useRouter();
  const [accountStatus, setAccountStatus] =
    useState<AccountStatus>(initialAccountStatus);
  const [pauseBusy, setPauseBusy] = useState(false);
  const [pauseMessage, setPauseMessage] = useState<string | null>(null);
  const [pauseError, setPauseError] = useState<string | null>(null);

  // Phone number state
  const [phone, setPhone] = useState(initialPhone ?? "");
  const [savedPhone, setSavedPhone] = useState<string | null>(initialPhone);
  const [phoneSaving, setPhoneSaving] = useState(false);
  const [phoneSuccess, setPhoneSuccess] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  async function handleSavePhone(e: React.FormEvent) {
    e.preventDefault();
    if (phoneSaving) return;
    setPhoneSaving(true);
    setPhoneError(null);
    setPhoneSuccess(null);

    try {
      const res = await fetch("/api/account/phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        phone?: string;
        maskedPhone?: string;
      };

      if (!res.ok) {
        setPhoneError(data.error ?? "Could not save phone number.");
        return;
      }

      setSavedPhone(data.phone ?? phone);
      setPhoneSuccess(`Phone number saved successfully (${data.maskedPhone ?? phone}).`);
      router.refresh();
    } catch {
      setPhoneError("Network error. Please try again.");
    } finally {
      setPhoneSaving(false);
    }
  }

  async function handleTogglePause(nextPaused: boolean) {
    if (pauseBusy) return;
    setPauseBusy(true);
    setPauseError(null);
    setPauseMessage(null);

    try {
      const res = await fetch("/api/account/pause", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paused: nextPaused }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        accountStatus?: AccountStatus;
      };
      if (!res.ok) {
        setPauseError(data.error ?? "Could not update account status.");
        return;
      }
      setAccountStatus(data.accountStatus ?? (nextPaused ? "paused" : "active"));
      setPauseMessage(
        nextPaused
          ? "Your artisan account is now paused, set Offline, and hidden from customer searches."
          : "Your artisan account is active again. You can go Online from your dashboard.",
      );
      router.refresh();
    } catch {
      setPauseError("Network error updating account status.");
    } finally {
      setPauseBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* 1. Nigerian Phone Number Management */}
      <section id="phone" className="luxury-card scroll-mt-24 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--brand)]/20 bg-[var(--brand-soft)] text-[var(--brand)]">
            <Phone className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
              CONTACT TELEMETRY
            </p>
            <h2 className="font-serif-display mt-0.5 text-xl font-semibold text-[var(--ink)]">
              Nigerian Mobile Phone
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
              Add or update your 11-digit Nigerian phone number to receive SMS notifications
              for job requests, quotes, and instant safety alerts.
            </p>
          </div>
        </div>

        {savedPhone ? (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs">
            <span className="text-[var(--ink-muted)]">Current linked phone</span>
            <span className="font-mono-tech font-semibold text-[var(--ink)]">
              {savedPhone}
            </span>
          </div>
        ) : null}

        {phoneSuccess ? (
          <div className="mt-3.5 flex items-center gap-2 rounded-xl border border-[var(--brand)]/30 bg-[var(--brand-soft)] p-3 text-xs text-[var(--brand)]">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{phoneSuccess}</p>
          </div>
        ) : null}

        {phoneError ? (
          <div
            role="alert"
            className="mt-3.5 rounded-xl border border-[var(--danger)]/35 bg-[var(--danger)]/10 p-3 text-xs text-[var(--danger)]"
          >
            {phoneError}
          </div>
        ) : null}

        <form onSubmit={handleSavePhone} className="mt-4 space-y-3">
          <div>
            <label
              htmlFor="phoneInput"
              className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
            >
              {savedPhone ? "Change Mobile Number" : "Enter Mobile Number"}
            </label>
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-3.5 flex items-center gap-1 text-xs font-semibold text-[var(--ink-muted)]">
                🇳🇬 +234
              </span>
              <input
                id="phoneInput"
                type="tel"
                inputMode="tel"
                placeholder="0803 123 4567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="luxury-input min-h-11 w-full pl-20 pr-3.5 text-sm"
              />
            </div>
            <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
              Standard Nigerian networks supported (MTN, Airtel, Glo, 9mobile).
            </p>
          </div>

          <button
            type="submit"
            disabled={phoneSaving || !phone}
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[var(--brand)] px-4 py-2 text-xs font-bold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)] disabled:opacity-60"
          >
            {phoneSaving
              ? "Saving..."
              : savedPhone
                ? "Update Phone Number"
                : "Save Phone Number"}
          </button>
        </form>
      </section>

      {/* 2. Download My Data */}
      <section
        id="export"
        className="luxury-card flex scroll-mt-24 flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--brand)]/20 bg-[var(--brand-soft)] text-[var(--brand)]">
            <Download className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-serif-display text-xl font-semibold text-[var(--ink)]">
              Download My Data
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
              Download a JSON copy of your profile, consents, jobs, quotes, messages sent,
              payments (no card details), and reviews under Nigeria&apos;s NDPA 2023.
            </p>
          </div>
        </div>
        <a
          href="/api/account/export"
          download
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 py-2 text-xs font-bold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)]"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Download JSON
        </a>
      </section>

      {/* 3. Artisan Pause Account */}
      {role === "artisan" ? (
        <section id="pause" className="luxury-card scroll-mt-24 space-y-3 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                  accountStatus === "paused"
                    ? "border-[var(--accent)]/30 bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--brand)]/20 bg-[var(--brand-soft)] text-[var(--brand)]"
                }`}
              >
                {accountStatus === "paused" ? (
                  <PlayCircle className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <PauseCircle className="h-4 w-4" aria-hidden="true" />
                )}
              </span>
              <div>
                <h2 className="font-serif-display text-xl font-semibold text-[var(--ink)]">
                  Pause My Artisan Account
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                  Need a break? Pausing immediately sets you Offline and hides you from
                  search without losing your verification or reviews.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={pauseBusy}
              onClick={() => handleTogglePause(accountStatus !== "paused")}
              className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition disabled:opacity-60 ${
                accountStatus === "paused"
                  ? "bg-[var(--brand)] text-[var(--brand-fg)] shadow-xs hover:bg-[var(--brand-dark)]"
                  : "border border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--accent)] hover:opacity-90"
              }`}
            >
              {accountStatus === "paused" ? (
                <>
                  <PlayCircle className="h-4 w-4" aria-hidden="true" />
                  Resume Account
                </>
              ) : (
                <>
                  <PauseCircle className="h-4 w-4" aria-hidden="true" />
                  Pause Account
                </>
              )}
            </button>
          </div>

          {pauseMessage ? (
            <p className="text-xs font-medium text-[var(--brand)]">{pauseMessage}</p>
          ) : null}
          {pauseError ? (
            <p role="alert" className="text-xs font-medium text-[var(--danger)]">
              {pauseError}
            </p>
          ) : null}
        </section>
      ) : null}

      {/* 4. Delete My Account */}
      <section
        id="delete-account"
        className="luxury-card scroll-mt-24 space-y-4 border-[var(--danger)]/35 p-5 sm:p-6"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 text-[var(--danger)]">
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--danger)]">
              DANGER ZONE • NDPA 2023 ERASURE
            </p>
            <h2 className="font-serif-display mt-0.5 text-xl font-semibold text-[var(--danger)]">
              Delete My Account
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
              Under Nigeria&apos;s NDPA 2023, you have the right to erase your account and
              personal data. Deletion is permanent after a 30-day grace period. Accounts
              with open jobs, active disputes, or pending payouts cannot be deleted until
              resolved.
            </p>
          </div>
        </div>

        <AccountDeletionFlow
          mode="authenticated"
          isArtisan={role === "artisan"}
          embedded
        />
      </section>
    </div>
  );
}
