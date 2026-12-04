"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, ShieldCheck } from "lucide-react";

interface AdminMfaClientProps {
  nextPath: string;
}

export function AdminMfaClient({ nextPath }: AdminMfaClientProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [enrolled, setEnrolled] = useState(false);
  const [setupSecret, setSetupSecret] = useState<string | null>(null);
  const [otpAuthUri, setOtpAuthUri] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/mfa/status", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.mfaVerified) {
          router.replace(nextPath);
          return;
        }
        setEnrolled(Boolean(data.enrolled));
        setSetupSecret(data.setupSecretBase32 ?? null);
        setOtpAuthUri(data.otpAuthUri ?? null);
      })
      .catch(() => setError("Could not initialize admin two-step verification."))
      .finally(() => setLoading(false));
  }, [nextPath, router]);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || code.length !== 6) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/mfa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Invalid 6-digit authenticator code.");
        return;
      }

      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Network error verifying code.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="luxury-card p-8 text-center text-sm text-[var(--ink-muted)]">
        <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[var(--accent)]">
          01 — ADMIN SECURITY
        </p>
        <p className="mt-2">Checking admin two-step verification...</p>
      </div>
    );
  }

  return (
    <section className="luxury-card space-y-6 p-6 sm:p-8">
      <div>
        <p className="font-mono-tech text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
          01 — ADMIN SECURITY
        </p>
        <div className="mt-3 flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] text-[var(--brand)]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-serif-display text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
              Two-Step <span className="italic text-[var(--brand)]">Verification</span>
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
              {enrolled
                ? "Enter the current 6-digit TOTP code from your authenticator app to unlock the admin console for 4 hours."
                : "First-time setup: add the secret key below into Google Authenticator, Authy, or 1Password, then enter the 6-digit code it generates."}
            </p>
          </div>
        </div>
      </div>

      {!enrolled && setupSecret ? (
        <div className="space-y-2.5 rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] p-4 text-xs text-[var(--ink)]">
          <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            Authenticator Setup Key (Base32)
          </p>
          <p className="font-mono-tech rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm font-bold tracking-wider text-[var(--ink)] break-all">
            {setupSecret}
          </p>
          {otpAuthUri ? (
            <details className="pt-1">
              <summary className="cursor-pointer font-semibold text-[var(--accent)] underline">
                Show otpauth:// URI
              </summary>
              <p className="font-mono-tech mt-1.5 break-all text-[11px] text-[var(--ink-muted)]">
                {otpAuthUri}
              </p>
            </details>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)]/35 bg-[var(--danger)]/10 px-4 py-3 text-xs text-[var(--danger)]"
        >
          {error}
        </div>
      ) : null}

      <form onSubmit={handleVerify} className="space-y-4">
        <div>
          <label
            htmlFor="admin-totp-code"
            className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
          >
            6-digit authenticator code
          </label>
          <div className="relative flex items-center">
            <KeyRound
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--brand)]"
              aria-hidden="true"
            />
            <input
              id="admin-totp-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="000000"
              className="luxury-input font-mono-tech min-h-12 w-full pl-10 pr-4 text-center text-xl font-bold tracking-[0.35em]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || code.length !== 6}
          className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)] disabled:cursor-not-allowed disabled:opacity-55"
        >
          {submitting ? "Verifying..." : "Verify & Unlock Admin Console"}
        </button>
      </form>
    </section>
  );
}
