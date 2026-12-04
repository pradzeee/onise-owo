"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  PauseCircle,
  Phone,
  Trash2,
} from "lucide-react";
import { formatLagosDateTime } from "@/lib/time";
import { TurnstileWidget } from "./TurnstileWidget";

interface AccountDeletionFlowProps {
  mode: "public" | "authenticated";
  isArtisan?: boolean;
  onPauseRequested?: () => Promise<void>;
  embedded?: boolean;
}

export function AccountDeletionFlow({
  mode,
  isArtisan = false,
  onPauseRequested,
  embedded = false,
}: AccountDeletionFlowProps) {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaReset, setCaptchaReset] = useState(0);

  const [step, setStep] = useState<"review" | "otp" | "done">("review");
  const [maskedPhone, setMaskedPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [devOtpPreview, setDevOtpPreview] = useState<string | null>(null);
  const [scheduledPurgeAt, setScheduledPurgeAt] = useState<string | null>(null);

  const [blockers, setBlockers] = useState<{
    reasons: string[];
    canPause: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCaptchaChange = useCallback((token: string) => {
    setCaptchaToken(token);
  }, []);

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBlockers(null);

    if (mode === "public" && !captchaToken) {
      setError("Please complete the human verification check first.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/account/delete/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "public"
            ? { phone, captchaToken }
            : phone.trim()
              ? { phone }
              : {},
        ),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        blocked?: boolean;
        blockers?: { reasons: string[] };
        canPause?: boolean;
        maskedPhone?: string;
        devOtpPreview?: string;
      };

      if (res.status === 409 && data.blocked && data.blockers) {
        setBlockers({
          reasons: data.blockers.reasons,
          canPause: Boolean(data.canPause || isArtisan),
        });
        return;
      }

      if (!res.ok) {
        setError(data.error ?? "Could not send deletion confirmation code.");
        setCaptchaReset((n) => n + 1);
        return;
      }

      setMaskedPhone(data.maskedPhone ?? "");
      if (data.devOtpPreview) setDevOtpPreview(data.devOtpPreview);
      setStep("otp");
    } catch {
      setError("Network error requesting deletion code.");
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmDeletion(e: React.FormEvent) {
    e.preventDefault();
    if (busy || otp.length !== 6) return;
    setError(null);
    setBlockers(null);
    setBusy(true);

    try {
      const res = await fetch("/api/account/delete/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(mode === "public" ? { phone } : {}),
          code: otp,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        blocked?: boolean;
        blockers?: { reasons: string[] };
        scheduledPurgeAt?: string;
      };

      if (res.status === 409 && data.blocked && data.blockers) {
        setBlockers({
          reasons: data.blockers.reasons,
          canPause: isArtisan,
        });
        setStep("review");
        return;
      }

      if (!res.ok) {
        setError(data.error ?? "Incorrect confirmation code.");
        return;
      }

      setScheduledPurgeAt(data.scheduledPurgeAt ?? null);
      setStep("done");
      if (mode === "authenticated") {
        router.refresh();
      }
    } catch {
      setError("Network error confirming account deletion.");
    } finally {
      setBusy(false);
    }
  }

  const containerClass = embedded
    ? "space-y-5"
    : "luxury-card space-y-5 border-[var(--danger)]/35 p-5 sm:p-6";

  if (step === "done") {
    return (
      <div
        className={
          embedded
            ? "space-y-4 rounded-xl border border-[var(--brand)]/30 bg-[var(--brand-soft)] p-5"
            : "luxury-card space-y-4 border-[var(--brand)]/30 p-6"
        }
      >
        <div className="flex items-start gap-3">
          <CheckCircle2
            className="mt-0.5 h-6 w-6 shrink-0 text-[var(--brand)]"
            aria-hidden="true"
          />
          <div>
            <h2 className="font-serif-display text-xl font-semibold text-[var(--ink)]">
              Account Marked for Deletion
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-[var(--ink)]">
              Your account has been marked <strong>deleted</strong> immediately, hidden
              from all searches, all active sessions have been logged out, and your push
              subscriptions and trusted contacts have been deleted.
            </p>
            <p className="mt-2 text-xs text-[var(--ink-muted)]">
              Permanent erasure of personal data, verification files, chat, and job photos
              will complete within 30 days
              {scheduledPurgeAt
                ? ` (scheduled by ${formatLagosDateTime(scheduledPurgeAt)})`
                : ""}
              . You will receive a final SMS confirmation when complete.
            </p>
          </div>
        </div>

        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-xl bg-[var(--brand)] px-4 py-2 text-xs font-bold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)]"
        >
          Return to home
        </Link>
      </div>
    );
  }

  return (
    <div className={containerClass}>
      {!embedded ? (
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 text-[var(--danger)]">
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-serif-display text-xl font-semibold text-[var(--ink)]">
              Delete My Account
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              Please review what will be erased and what is retained by law before
              confirming with a 6-digit SMS code.
            </p>
          </div>
        </div>
      ) : null}

      {/* Clear disclosure of what is deleted vs kept */}
      <div className="grid gap-3 text-xs sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--danger)]/25 bg-[var(--danger)]/8 p-4">
          <p className="font-bold text-[var(--danger)]">
            Deleted immediately &amp; within 30 days
          </p>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[var(--ink)]">
            <li>Account hidden from search &amp; all sessions logged out at once</li>
            <li>Push subscriptions &amp; trusted contacts deleted immediately</li>
            <li>
              Within 30 days: profile, selfie &amp; verification files, guarantor details,
              NIN &amp; phone hashes, chat messages, job photos, addresses, and auth user
            </li>
          </ul>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
          <p className="font-bold text-[var(--ink)]">What is anonymised or kept by law</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[var(--ink-muted)]">
            <li>Reviews you wrote are anonymised (name removed)</li>
            <li>
              Payment accounting records are kept for{" "}
              <strong className="text-[var(--ink)]">6 years</strong> with your name
              replaced by an anonymous ID (no card details)
            </li>
            <li>
              Accounts removed for fraud or violence keep only NIN/phone hashes, reason
              and date in ban records for up to{" "}
              <strong className="text-[var(--ink)]">5 years</strong>
            </li>
            <li>A deletion log with no personal details is kept for audit compliance</li>
          </ul>
        </div>
      </div>

      {/* Exact blocker explanation + Pause offer */}
      {blockers ? (
        <div className="space-y-3 rounded-xl border border-[var(--accent)]/45 bg-[var(--accent-soft)] p-4 text-xs text-[var(--ink)]">
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]"
              aria-hidden="true"
            />
            <div>
              <p className="font-bold text-[var(--accent)]">
                Deletion is blocked right now:
              </p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {blockers.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
              <p className="mt-1.5 text-[var(--ink-muted)]">
                Once these items are completed or resolved, you can delete your account.
              </p>
            </div>
          </div>

          {blockers.canPause && onPauseRequested ? (
            <button
              type="button"
              onClick={onPauseRequested}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)] transition hover:opacity-90"
            >
              <PauseCircle className="h-4 w-4" aria-hidden="true" />
              Pause my account instead
            </button>
          ) : blockers.canPause ? (
            <Link
              href="/settings"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)] transition hover:opacity-90"
            >
              <PauseCircle className="h-4 w-4" aria-hidden="true" />
              Go to Settings to pause your account
            </Link>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)]/35 bg-[var(--danger)]/10 px-3.5 py-2.5 text-xs text-[var(--danger)]"
        >
          {error}
        </div>
      ) : null}

      {step === "review" ? (
        <form onSubmit={handleRequestOtp} className="space-y-4">
          {mode === "public" ? (
            <>
              <div>
                <label
                  htmlFor="del-phone"
                  className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
                >
                  Nigerian mobile number on your account
                </label>
                <div className="relative flex items-center">
                  <span className="pointer-events-none absolute left-3.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)]">
                    <Phone className="h-3.5 w-3.5 text-[var(--danger)]" aria-hidden="true" />
                    +234
                  </span>
                  <input
                    id="del-phone"
                    type="tel"
                    inputMode="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0803 123 4567"
                    className="luxury-input min-h-12 w-full pl-20 pr-3.5 text-base"
                  />
                </div>
              </div>

              <TurnstileWidget
                onTokenChange={handleCaptchaChange}
                resetSignal={captchaReset}
              />
            </>
          ) : null}

          <button
            type="submit"
            disabled={busy || (mode === "public" && (!phone.trim() || !captchaToken))}
            className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[var(--danger)] px-4 py-3 text-xs font-bold text-[var(--danger-fg)] shadow-xs transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
          >
            {busy ? "Checking blockers & sending OTP..." : "Send Deletion Confirmation Code"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleConfirmDeletion} className="space-y-4">
          <p className="text-xs text-[var(--ink-muted)]">
            Enter the 6-digit SMS confirmation code sent to{" "}
            <strong className="text-[var(--ink)]">{maskedPhone || "your phone"}</strong>.
          </p>

          {devOtpPreview ? (
            <div className="rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] p-3 text-xs text-[var(--ink)]">
              <strong>Local dev mode OTP:</strong>{" "}
              <span className="font-mono-tech text-base font-bold tracking-widest text-[var(--accent)]">
                {devOtpPreview}
              </span>
            </div>
          ) : null}

          <div className="relative flex items-center">
            <KeyRound
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--danger)]"
              aria-hidden="true"
            />
            <input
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

          <div className="flex gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setStep("review");
                setOtp("");
                setError(null);
              }}
              className="min-h-12 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-4 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-subtle)]"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={busy || otp.length !== 6}
              className="min-h-12 flex-1 rounded-xl bg-[var(--danger)] px-4 text-xs font-bold text-[var(--danger-fg)] shadow-xs transition hover:opacity-90 disabled:opacity-50 sm:text-sm"
            >
              {busy ? "Deleting account..." : "Confirm Permanent Account Deletion"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
