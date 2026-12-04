"use client";

import { useEffect, useState } from "react";
import { Lock, MapPin, ShieldCheck, Star } from "lucide-react";

interface EscrowScenario {
  id: string;
  tabLabel: string;
  title: string;
  location: string;
  quote: string;
  rating: string;
  summary: string;
  otpLabel: string;
}

const ESCROW_SCENARIOS: readonly EscrowScenario[] = [
  {
    id: "electrician",
    tabLabel: "Electrician",
    title: "Master Electrician",
    location: "Lekki Phase 1, Lagos • 1.8 km",
    quote: "₦45,000",
    rating: "4.9",
    summary: "Inverter & DB Panel Rewiring",
    otpLabel: "OTP-4829",
  },
  {
    id: "tailor",
    tabLabel: "Tailor",
    title: "Bespoke Tailor",
    location: "Ikeja GRA, Lagos • 2.4 km",
    quote: "₦32,000",
    rating: "5.0",
    summary: "Agbada & Senator Fit Tailoring",
    otpLabel: "OTP-7314",
  },
  {
    id: "mechanic",
    tabLabel: "Mechanic",
    title: "Auto Mechanic",
    location: "Wuse II, Abuja • 3.1 km",
    quote: "₦58,000",
    rating: "4.8",
    summary: "OBD Diagnostics & Brake Service",
    otpLabel: "OTP-6190",
  },
];

const ESCROW_STAGES = [
  "NIN Vetted",
  "Quote Locked",
  "Paystack Held",
  "OTP Release",
] as const;

/**
 * Interactive Hero Escrow Vault & Verified Artisan Showcase cycling through
 * real Nigerian craft scenarios with hover/focus pause and reduced-motion safety.
 */
export function HomeHeroShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);

    function handleChange(event: MediaQueryListEvent) {
      setReducedMotion(event.matches);
    }

    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % ESCROW_SCENARIOS.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, reducedMotion]);

  const active = ESCROW_SCENARIOS[activeIndex];

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {/* Floating Companion Badge — Top Right (sm+) */}
      <div className="mb-3 grid gap-2 sm:mb-0 sm:block">
        <div className="animate-float-slow sm:absolute sm:-top-4 sm:right-5 sm:z-20">
          <span className="font-mono-tech inline-flex w-full items-center justify-center gap-2 rounded-full border border-[var(--brand)]/35 bg-[var(--surface)] px-3.5 py-1.5 text-[11px] font-semibold text-[var(--brand)] shadow-md sm:w-auto">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            100% NIN &amp; Guarantor Vetted
          </span>
        </div>
      </div>

      {/* Main Luxury Escrow Vault Card */}
      <div className="luxury-card relative overflow-hidden p-6 sm:p-7">
        {/* Top Highlight Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent)]/60 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[var(--accent-soft)] blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-12 -left-10 h-40 w-40 rounded-full bg-[var(--brand-soft)] blur-2xl"
        />

        <div className="relative space-y-5">
          {/* Scenario Tabs */}
          <div
            role="tablist"
            aria-label="Live craft scenarios"
            className="grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-1"
          >
            {ESCROW_SCENARIOS.map((item, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveIndex(idx)}
                  className={`font-mono-tech rounded-lg px-2 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] transition ${
                    isSelected
                      ? "bg-[var(--brand)] text-[var(--brand-fg)] shadow-xs"
                      : "text-[var(--ink-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
                  }`}
                >
                  {item.tabLabel}
                </button>
              );
            })}
          </div>

          {/* Header Eyebrow & Verification Badge */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
              LIVE ESCROW PREVIEW
            </span>
            <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-[var(--brand)]/30 bg-[var(--brand-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--brand)]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              NIN + Liveness Verified
            </span>
          </div>

          {/* Artisan Title, Summary, Location & Rating */}
          <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div className="min-w-0">
              <p className="font-serif-display text-2xl font-semibold leading-tight text-[var(--ink)] sm:text-3xl">
                {active.title}
              </p>
              <p className="mt-1 text-xs font-medium text-[var(--ink)]">
                {active.summary}
              </p>
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                <MapPin
                  className="h-3.5 w-3.5 shrink-0 text-[var(--brand)]"
                  aria-hidden="true"
                />
                <span className="truncate">{active.location}</span>
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-bold text-[var(--accent)]">
              <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              {active.rating}
            </span>
          </div>

          {/* 4-Stage Escrow Progress Track */}
          <div className="grid grid-cols-4 gap-1.5" aria-label="Escrow stages">
            {ESCROW_STAGES.map((stage, idx) => {
              const isHeldOrPrior = idx <= 2;
              const isActive = idx === 2;
              return (
                <div key={stage} className="flex flex-col items-center text-center">
                  <div className="relative flex w-full items-center justify-center">
                    {idx < ESCROW_STAGES.length - 1 ? (
                      <span
                        aria-hidden="true"
                        className={`absolute left-1/2 top-1/2 h-0.5 w-full -translate-y-1/2 ${
                          idx < 2 ? "bg-[var(--brand)]" : "bg-[var(--border)]"
                        }`}
                      />
                    ) : null}
                    <span
                      className={`relative z-10 flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-bold ${
                        isActive
                          ? "border-[var(--brand)] bg-[var(--brand)] text-[var(--brand-fg)] ring-4 ring-[var(--brand-soft)]"
                          : isHeldOrPrior
                            ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)]"
                      }`}
                    >
                      {idx + 1}
                    </span>
                  </div>
                  <span
                    className={`font-mono-tech mt-1.5 text-[10px] leading-tight ${
                      isHeldOrPrior
                        ? "font-semibold text-[var(--ink)]"
                        : "text-[var(--ink-muted)]"
                    }`}
                  >
                    {stage}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Structured Escrow Ledger Box */}
          <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--ink-muted)]">Agreed Quote</span>
              <span className="font-mono-tech text-base font-bold text-[var(--ink)]">
                {active.quote}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--ink-muted)]">Escrow Status</span>
              <span className="font-mono-tech inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--brand)]">
                <span className="h-2 w-2 rounded-full bg-[var(--brand)]" />
                Held via Paystack
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--ink-muted)]">Release Gate</span>
              <span className="inline-flex items-center gap-2">
                <span className="text-[var(--ink)]">4-Digit Customer OTP</span>
                <span className="font-mono-tech rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                  {active.otpLabel}
                </span>
              </span>
            </div>
          </div>

          {/* Footer Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Lock
                className="h-3.5 w-3.5 text-[var(--brand)]"
                aria-hidden="true"
              />
              Zero upfront payout risk
            </span>
            <span className="font-mono-tech text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--accent)]">
              ~100m Privacy Grid
            </span>
          </div>
        </div>
      </div>

      {/* Floating Companion Telemetry Badge — Bottom Left (sm+) */}
      <div className="mt-3 sm:mt-0">
        <div
          className="animate-float-slow sm:absolute sm:-bottom-4 sm:left-5 sm:z-20"
          style={{ animationDelay: "1.6s" }}
        >
          <span className="font-mono-tech inline-flex w-full items-center justify-center gap-2 rounded-full border border-[var(--accent)]/35 bg-[var(--surface)] px-3.5 py-1.5 text-[11px] font-semibold text-[var(--accent)] shadow-md sm:w-auto">
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Paystack Escrow Hold • ₦0 Upfront Risk
          </span>
        </div>
      </div>
    </div>
  );
}
