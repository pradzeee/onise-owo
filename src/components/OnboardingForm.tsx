"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Briefcase, CheckCircle2, Hammer, Search } from "lucide-react";
import { TRADES, type SelectableRole } from "@/lib/constants";

function createIdempotencyKey(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `onb-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function OnboardingForm() {
  const router = useRouter();
  const [role, setRole] = useState<SelectableRole | null>(null);
  const [trade, setTrade] = useState<string>("plumber");
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (!role) {
      setError("Please select how you want to use Oníṣẹ́ ọwọ́.");
      return;
    }

    if (!accepted) {
      setError(
        "Please confirm you are 18 or older and accept the Terms of Service and Privacy Policy.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding/complete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Idempotency-Key": idempotencyKeyRef.current,
        },
        body: JSON.stringify({
          role,
          trade: role === "artisan" ? trade : undefined,
          acceptedAgeAndLegal: true,
          idempotencyKey: idempotencyKeyRef.current,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        nextPath?: string;
      };

      if (!res.ok) {
        setError(data.error ?? "Could not save your account setup.");
        return;
      }

      router.push(data.nextPath ?? "/dashboard");
      router.refresh();
    } catch {
      setError(
        "Network error. Please try again — your request is safe to retry.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="luxury-card space-y-5 p-5 sm:p-7"
    >
      <div>
        <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--brand)]">
          01 — ROLE SELECTION
        </p>
        <h2 className="font-serif-display mt-1 text-2xl font-semibold text-[var(--ink)]">
          Choose your account type
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
          Select whether you want to hire nearby verified artisans or offer your
          trade.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setRole("customer")}
            aria-pressed={role === "customer"}
            className={`relative flex flex-col items-start rounded-2xl border p-4 text-left transition ${
              role === "customer"
                ? "border-[var(--brand)] bg-[var(--brand-soft)] ring-2 ring-[var(--brand)]/20"
                : "border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--ink-muted)]/40 hover:bg-[var(--surface-elevated)]"
            }`}
          >
            <div className="flex w-full items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] text-[var(--brand)]">
                <Search className="h-5 w-5" aria-hidden="true" />
              </span>
              {role === "customer" ? (
                <CheckCircle2
                  className="h-5 w-5 text-[var(--brand)]"
                  aria-hidden="true"
                />
              ) : null}
            </div>
            <span className="mt-3 text-base font-bold text-[var(--ink)]">
              Customer
            </span>
            <span className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
              Find verified plumbers, electricians, tailors, mechanics, and more
              near you.
            </span>
          </button>

          <button
            type="button"
            onClick={() => setRole("artisan")}
            aria-pressed={role === "artisan"}
            className={`relative flex flex-col items-start rounded-2xl border p-4 text-left transition ${
              role === "artisan"
                ? "border-[var(--brand)] bg-[var(--brand-soft)] ring-2 ring-[var(--brand)]/20"
                : "border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--ink-muted)]/40 hover:bg-[var(--surface-elevated)]"
            }`}
          >
            <div className="flex w-full items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--accent)]/25 bg-[var(--accent-soft)] text-[var(--accent)]">
                <Hammer className="h-5 w-5" aria-hidden="true" />
              </span>
              {role === "artisan" ? (
                <CheckCircle2
                  className="h-5 w-5 text-[var(--brand)]"
                  aria-hidden="true"
                />
              ) : null}
            </div>
            <span className="mt-3 text-base font-bold text-[var(--ink)]">
              Artisan
            </span>
            <span className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
              Get verified, receive nearby job requests, send quotes, and get
              paid via Paystack.
            </span>
          </button>
        </div>
      </div>

      {role === "artisan" ? (
        <div className="rounded-xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] p-4">
          <label
            htmlFor="onboardingTrade"
            className="font-mono-tech mb-2 block text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--brand)]"
          >
            02 — Select Your Primary Trade
          </label>
          <div className="relative">
            <Briefcase
              className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[var(--brand)]"
              aria-hidden="true"
            />
            <select
              id="onboardingTrade"
              name="trade"
              value={trade}
              onChange={(e) => setTrade(e.target.value)}
              className="luxury-input min-h-11 w-full pl-10 pr-4 text-sm font-semibold"
            >
              {TRADES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label} ({t.description})
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : null}

      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            required
            className="mt-0.5 h-5 w-5 shrink-0 rounded border-[var(--border)] accent-[var(--brand)]"
          />
          <span className="text-sm leading-relaxed text-[var(--ink-muted)]">
            I am 18 or older and I accept the{" "}
            <Link
              href="/terms"
              target="_blank"
              className="font-semibold text-[var(--brand)] underline underline-offset-2"
            >
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              target="_blank"
              className="font-semibold text-[var(--brand)] underline underline-offset-2"
            >
              Privacy Policy
            </Link>
            .
          </span>
        </label>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)]/35 bg-[var(--danger)]/10 px-3.5 py-2.5 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={submitting || !role || !accepted}
        className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[var(--brand)] px-4 py-3 text-base font-semibold text-[var(--brand-fg)] shadow-sm transition hover:bg-[var(--brand-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? "Saving..." : "Continue to Oníṣẹ́ ọwọ́"}
      </button>
    </form>
  );
}
