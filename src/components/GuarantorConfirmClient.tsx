"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, ShieldCheck } from "lucide-react";
import { formatLagosDateTime } from "@/lib/time";

interface GuarantorConfirmClientProps {
  token: string;
  guarantorName: string;
  artisanFullName: string;
  artisanTrade: string;
  artisanWorkArea: string;
  maskedPhone: string;
  initialStatus: string;
  initialConfirmedAt: string | null;
}

export function GuarantorConfirmClient({
  token,
  guarantorName,
  artisanFullName,
  artisanTrade,
  artisanWorkArea,
  maskedPhone,
  initialStatus,
  initialConfirmedAt,
}: GuarantorConfirmClientProps) {
  const [status, setStatus] = useState(initialStatus);
  const [confirmedAt, setConfirmedAt] = useState<string | null>(initialConfirmedAt);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [otpRequested, setOtpRequested] = useState(false);
  const [otp, setOtp] = useState("");
  const [devOtpPreview, setDevOtpPreview] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => (c <= 1 ? 0 : c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  async function handleSendOtp() {
    if (busy || !privacyAccepted) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/guarantor/${encodeURIComponent(token)}/request-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acceptedPrivacyNotice: true }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        alreadyConfirmed?: boolean;
        cooldownSeconds?: number;
        retryAfterSeconds?: number;
        devOtpPreview?: string;
      };

      if (!res.ok) {
        setError(data.error ?? "Could not send verification code.");
        if (data.retryAfterSeconds) setCooldown(data.retryAfterSeconds);
        return;
      }

      if (data.alreadyConfirmed) {
        setStatus("confirmed");
        return;
      }

      setOtpRequested(true);
      setCooldown(data.cooldownSeconds ?? 60);
      if (data.devOtpPreview) {
        setDevOtpPreview(data.devOtpPreview);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (busy || otp.length !== 6) return;
    setBusy(true);
    setError(null);

    try {
      const res = await fetch(`/api/guarantor/${encodeURIComponent(token)}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: otp,
          acceptedPrivacyNotice: true,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        status?: string;
        confirmedAt?: string;
      };

      if (!res.ok) {
        setError(data.error ?? "Invalid code. Please try again.");
        return;
      }

      setStatus("confirmed");
      setConfirmedAt(data.confirmedAt ?? new Date().toISOString());
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (status === "confirmed") {
    return (
      <section className="luxury-card p-7 text-center sm:p-8">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--brand)]/30 bg-[var(--brand-soft)] text-[var(--brand)]">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="font-mono-tech mt-4 text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--brand)]">
          02 — GUARANTOR CONFIRMED
        </p>
        <h2 className="font-serif-display mt-1.5 text-3xl font-semibold text-[var(--ink)]">
          Confirmation Complete
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-muted)]">
          Thank you, <strong className="text-[var(--ink)]">{guarantorName}</strong>. You have respectfully
          vouched for <strong className="text-[var(--ink)]">{artisanFullName}</strong> (
          <span className="capitalize">{artisanTrade.replace("_", " ")}</span> in{" "}
          {artisanWorkArea}) on Oníṣẹ́ ọwọ́.
        </p>
        {confirmedAt ? (
          <p className="font-mono-tech mt-4 inline-block rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-1 text-[11px] text-[var(--ink-muted)]">
            Confirmed at {formatLagosDateTime(confirmedAt)}
          </p>
        ) : null}
      </section>
    );
  }

  return (
    <section className="luxury-card space-y-5 p-6 sm:p-8">
      <div>
        <p className="font-mono-tech text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
          02 — GUARANTOR
        </p>
        <h1 className="font-serif-display mt-1.5 text-3xl font-semibold tracking-tight text-[var(--ink)]">
          Hello, <span className="italic text-[var(--brand)]">{guarantorName}</span>
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
          <strong className="text-[var(--ink)]">{artisanFullName}</strong> (
          <span className="capitalize">{artisanTrade.replace("_", " ")}</span> in{" "}
          {artisanWorkArea}) has listed you as their character guarantor on{" "}
          <strong className="text-[var(--ink)]">Oníṣẹ́ ọwọ́</strong>.
        </p>
      </div>

      {/* Short Privacy Notice */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 text-xs leading-relaxed text-[var(--ink-muted)]">
        <div className="flex items-center gap-2 font-semibold text-[var(--ink)]">
          <ShieldCheck className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
          Short Privacy Notice (NDPA 2023)
        </div>
        <p className="mt-1.5">
          We collected your name and mobile number (
          <span className="font-mono-tech text-[var(--ink)]">{maskedPhone}</span>) solely to confirm that
          you know this artisan and vouch for their identity for platform safety. We never
          display your phone number to customers, never use it for marketing, and will
          erase it if the artisan deletes their account or upon your request.
        </p>
      </div>

      <label
        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm transition ${
          privacyAccepted
            ? "border-[var(--brand)] bg-[var(--brand-soft)]/55 text-[var(--ink)]"
            : "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--ink)] hover:bg-[var(--surface-elevated)]"
        }`}
      >
        <input
          type="checkbox"
          checked={privacyAccepted}
          onChange={(e) => setPrivacyAccepted(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 rounded border-[var(--border)] accent-[var(--brand)]"
        />
        <span className="leading-relaxed">
          I have read the privacy notice and confirm that I know{" "}
          <strong>{artisanFullName}</strong> personally.
        </span>
      </label>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)]/35 bg-[var(--danger)]/10 px-4 py-3 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      ) : null}

      {devOtpPreview ? (
        <div className="rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] p-3.5 text-xs text-[var(--ink)]">
          <span className="font-semibold text-[var(--accent)]">Local dev mode OTP:</span>{" "}
          <span className="font-mono-tech text-base font-bold tracking-widest text-[var(--ink)]">
            {devOtpPreview}
          </span>
        </div>
      ) : null}

      {!otpRequested ? (
        <button
          type="button"
          disabled={!privacyAccepted || busy || cooldown > 0}
          onClick={handleSendOtp}
          className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)] disabled:cursor-not-allowed disabled:opacity-55 sm:text-base"
        >
          {busy
            ? "Sending one-time code..."
            : `Send 6-digit code to ${maskedPhone}`}
        </button>
      ) : (
        <form onSubmit={handleConfirm} className="space-y-4">
          <div>
            <label
              htmlFor="guarantor-otp"
              className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
            >
              Enter the 6-digit SMS code sent to{" "}
              <span className="font-mono-tech">{maskedPhone}</span>
            </label>
            <div className="relative flex items-center">
              <KeyRound
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--brand)]"
                aria-hidden="true"
              />
              <input
                id="guarantor-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="123456"
                className="luxury-input font-mono-tech min-h-12 w-full pl-10 pr-4 text-center text-xl font-bold tracking-[0.35em]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy || otp.length !== 6 || !privacyAccepted}
            className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)] disabled:cursor-not-allowed disabled:opacity-55 sm:text-base"
          >
            {busy ? "Confirming..." : "Confirm as Guarantor"}
          </button>

          <button
            type="button"
            disabled={busy || cooldown > 0}
            onClick={handleSendOtp}
            className="w-full text-center text-xs font-semibold text-[var(--ink-muted)] underline transition hover:text-[var(--ink)] disabled:no-underline disabled:opacity-50"
          >
            {cooldown > 0 ? `Resend available in ${cooldown}s` : "Resend one-time code"}
          </button>
        </form>
      )}
    </section>
  );
}
