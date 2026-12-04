import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  CheckCircle2,
  Droplets,
  Hammer,
  Lock,
  MapPin,
  Paintbrush,
  Radio,
  Scissors,
  ShieldCheck,
  Sparkles,
  Star,
  Wrench,
  Zap,
} from "lucide-react";
import { Header } from "@/components/Header";
import { HomeAnimatedBackdrop } from "@/components/HomeAnimatedBackdrop";
import { HomeHeroShowcase } from "@/components/HomeHeroShowcase";
import { APP_NAME, TRADES, type ArtisanTrade } from "@/lib/constants";
import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const TRADE_ICONS: Record<ArtisanTrade, typeof Wrench> = {
  plumber: Droplets,
  electrician: Zap,
  tailor: Scissors,
  carpenter: Hammer,
  mechanic: Wrench,
  painter: Paintbrush,
  makeup_artist: Sparkles,
};

const PROCESS_STEPS = [
  {
    step: "01",
    title: "Request",
    summary:
      "Describe the repair or craft needed and connect with verified artisans within a 10 km radius.",
  },
  {
    step: "02",
    title: "Quote",
    summary:
      "Review transparent Naira quotes inside your private job workspace before any work starts.",
  },
  {
    step: "03",
    title: "Escrow",
    summary:
      "Fund the agreed quote via Paystack. Money stays securely held until the job is completed.",
  },
  {
    step: "04",
    title: "Review",
    summary:
      "Inspect the finished work, confirm with your 4-digit OTP to release payout, and leave a rating.",
  },
] as const;

const METRICS = [
  {
    eyebrow: "01 — VERIFIED ARTISANS",
    value: "100% NIN",
    detail: "Facial liveness & guarantor vetted",
  },
  {
    eyebrow: "10 KM RADIUS",
    value: "PostGIS",
    detail: "Rounded ~100m neighbourhood match",
  },
  {
    eyebrow: "PAYSTACK ESCROW",
    value: "OTP Lock",
    detail: "Released only after your inspection",
  },
  {
    eyebrow: "NDPA 2023",
    value: "Zero Leak",
    detail: "No NIN or bank details stored",
  },
] as const;

const TICKER_ITEMS = [
  "Plumbing • Lagos",
  "Electrical • Abuja",
  "Tailoring • Ikeja",
  "Carpentry • Ibadan",
  "Auto Mechanic • Port Harcourt",
  "House Painting • Lekki",
  "Makeup Artistry • Enugu",
  "Solar & Inverter • Kano",
] as const;

export default async function HomePage() {
  let isAuthenticated = false;
  let roleLabel: string | null = null;

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        isAuthenticated = true;
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();
        roleLabel = profile?.role ?? null;
      }
    } catch {
      // Render public view cleanly if backend not ready
    }
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-[var(--bg)] text-[var(--ink)]">
      <HomeAnimatedBackdrop />

      <div className="relative z-20">
        <Header isAuthenticated={isAuthenticated} roleLabel={roleLabel} />
      </div>

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-14">
        {/* 1. Editorial Hero + Interactive Escrow Vault */}
        <section className="grid gap-10 lg:grid-cols-[1.15fr_0.9fr] lg:items-center lg:gap-12">
          <div>
            <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--border)] bg-[var(--surface)]/90 px-4 py-1.5 backdrop-blur-md shadow-xs">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--brand)] opacity-65" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[var(--brand)]" />
              </span>
              <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink)]">
                01 — NIGERIA VERIFIED CRAFT MARKETPLACE
              </span>
            </div>

            <h1 className="font-serif-display mt-5 text-4xl font-semibold leading-[1.02] tracking-tight text-[var(--ink)] sm:text-6xl lg:text-[4.25rem]">
              Reliable hands,{" "}
              <em className="italic font-medium text-[var(--accent)]">
                verified
              </em>{" "}
              near you.
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
              Connect directly with identity-verified plumbers, electricians,
              tailors, carpenters, mechanics, painters, and makeup artists
              across Nigeria. Protected by Paystack escrow and NDPA 2023 privacy
              standards.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              {isAuthenticated ? (
                <>
                  <Link
                    href="/dashboard"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--brand)] px-6 py-3 text-sm font-semibold text-[var(--brand-fg)] shadow-sm transition hover:bg-[var(--brand-dark)] active:scale-[0.98]"
                  >
                    Open Dashboard
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href={roleLabel === "artisan" ? "/jobs" : "/find"}
                    className="inline-flex min-h-12 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]/90 px-6 py-3 text-sm font-semibold text-[var(--ink)] backdrop-blur-md transition hover:border-[var(--brand)]/50 hover:bg-[var(--surface-elevated)]"
                  >
                    {roleLabel === "artisan"
                      ? "View Incoming Jobs"
                      : "Find Nearby Artisans"}
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/signup"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--brand)] px-6 py-3 text-sm font-semibold text-[var(--brand-fg)] shadow-sm transition hover:bg-[var(--brand-dark)] active:scale-[0.98]"
                  >
                    Get started — Register now
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex min-h-12 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]/90 px-6 py-3 text-sm font-semibold text-[var(--ink)] backdrop-blur-md transition hover:border-[var(--brand)]/50 hover:bg-[var(--surface-elevated)]"
                  >
                    Sign in to your account
                  </Link>
                </>
              )}
            </div>

            {/* Compact 4-Item Inline Trust Strip */}
            <div className="mt-7 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-x-5 sm:gap-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--brand)]" aria-hidden="true" />
                Google-Verified Access
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
                <Lock className="h-3.5 w-3.5 text-[var(--brand)]" aria-hidden="true" />
                Paystack Escrow
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
                <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                ~100m Privacy Grid
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
                <BadgeCheck className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                NDPA 2023
              </span>
            </div>
          </div>

          <HomeHeroShowcase />
        </section>

        {/* 2. Seamless Ambient Craft & City Ticker */}
        <section
          aria-label="Trades and Nigerian cities served"
          className="marquee-track mt-12 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]/80 py-3 backdrop-blur-md sm:mt-16"
        >
          <div className="animate-marquee flex w-max items-center gap-6 px-4">
            {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
              <div
                key={`${item}-${idx}`}
                className="flex shrink-0 items-center gap-4 text-xs font-medium text-[var(--ink)]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand)]" aria-hidden="true" />
                <span className="font-mono-tech whitespace-nowrap text-[11px] uppercase tracking-[0.14em]">
                  {item}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Live Metrics Strip */}
        <section
          aria-label="Platform guarantees"
          className="luxury-card mt-8 grid grid-cols-2 divide-y divide-[var(--border)] overflow-hidden sm:mt-10 sm:grid-cols-4 sm:divide-x sm:divide-y-0"
        >
          {METRICS.map((metric) => (
            <div key={metric.eyebrow} className="p-5 sm:p-6">
              <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--brand)]">
                {metric.eyebrow}
              </p>
              <p className="font-serif-display mt-2 text-2xl font-semibold text-[var(--ink)] sm:text-3xl">
                {metric.value}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                {metric.detail}
              </p>
            </div>
          ))}
        </section>

        {/* 4. Seven Crafts Architectural Bento Grid */}
        <section className="mt-14 sm:mt-20">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
                02 — SEVEN CRAFTS
              </p>
              <h2 className="font-serif-display mt-1.5 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
                Verified specialists across{" "}
                <em className="italic font-medium text-[var(--accent)]">
                  seven
                </em>{" "}
                trades
              </h2>
            </div>
            <Link
              href={isAuthenticated ? "/find" : "/signup"}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand)] transition hover:underline"
            >
              {isAuthenticated
                ? "Search nearby trades"
                : "Register as customer or artisan"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0 lg:grid-cols-4">
            {TRADES.map((trade, idx) => {
              const Icon = TRADE_ICONS[trade.id];
              const indexLabel = String(idx + 1).padStart(2, "0");
              return (
                <Link
                  key={trade.id}
                  href={
                    isAuthenticated ? `/find?trade=${trade.id}` : "/signup"
                  }
                  className="luxury-card group flex min-w-[260px] snap-start flex-col justify-between p-5 hover:-translate-y-0.5 hover:border-[var(--brand)]/60 sm:min-w-0"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] text-[var(--brand)]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tech text-[11px] font-medium text-[var(--ink-muted)]">
                          {indexLabel}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                          <Star
                            className="h-3 w-3 fill-current"
                            aria-hidden="true"
                          />
                          4.9
                        </span>
                      </div>
                    </div>

                    <h3 className="font-serif-display mt-4 text-2xl font-semibold text-[var(--ink)] transition group-hover:text-[var(--brand)]">
                      {trade.label}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                      {trade.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-3.5 text-xs font-semibold text-[var(--brand)]">
                    <span>
                      {isAuthenticated
                        ? `Find ${trade.label}s`
                        : "Request an artisan"}
                    </span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              );
            })}

            {/* Balanced 8th Editorial Directory Card */}
            <Link
              href={isAuthenticated ? "/find" : "/signup"}
              className="luxury-card group flex min-w-[260px] snap-start flex-col justify-between border-dashed bg-[var(--surface-subtle)] p-5 hover:-translate-y-0.5 hover:border-[var(--accent)]/60 sm:min-w-0"
            >
              <div>
                <span className="font-mono-tech inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                  ALL TRADES · 10 KM
                </span>
                <h3 className="font-serif-display mt-4 text-2xl font-semibold text-[var(--ink)]">
                  Need a{" "}
                  <em className="italic font-medium text-[var(--accent)]">
                    trusted
                  </em>{" "}
                  hand today?
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                  Browse live availability or join as a verified Nigerian
                  craftsperson.
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-3.5 text-xs font-semibold text-[var(--accent)]">
                <span>
                  {isAuthenticated ? "Explore directory" : "Create free account"}
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
            </Link>
          </div>
        </section>

        {/* 5. Connected 4-Step Escrow Protocol Timeline */}
        <section className="luxury-card mt-14 p-6 sm:mt-20 sm:p-10">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--brand)]">
              03 — ESCROW PROTOCOL
            </p>
            <h2 className="font-serif-display mt-2 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
              How{" "}
              <em className="italic font-medium text-[var(--accent)]">
                {APP_NAME}
              </em>{" "}
              works
            </h2>
            <p className="mt-2.5 text-xs leading-relaxed text-[var(--ink-muted)] sm:text-sm">
              We eliminated the risk of unverified handymen and upfront payment
              disputes with a four-step escrow workflow.
            </p>
          </div>

          <div className="relative mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-12 right-12 top-9 hidden h-0.5 bg-gradient-to-r from-[var(--brand)]/40 via-[var(--accent)]/40 to-[var(--brand)]/40 lg:block"
            />
            {PROCESS_STEPS.map((item) => (
              <div
                key={item.step}
                className="relative z-10 flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--brand)]/35 bg-[var(--brand)] text-xs font-bold text-[var(--brand-fg)] shadow-xs">
                      {item.step}
                    </span>
                    <span className="font-mono-tech text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="font-serif-display mt-4 text-2xl font-semibold text-[var(--ink)]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                    {item.summary}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Built for Both Sides + Three Pillars of Trust */}
        <section className="mt-14 space-y-6 sm:mt-20">
          <div>
            <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
              04 — TRUST ARCHITECTURE
            </p>
            <h2 className="font-serif-display mt-1.5 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
              Built for safety,{" "}
              <em className="italic font-medium text-[var(--accent)]">
                privacy
              </em>
              , and accountability
            </h2>
          </div>

          {/* 2-Column Editorial Audience Comparison */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="luxury-card p-6 sm:p-7">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--brand)]">
                  FOR CUSTOMERS &amp; HOMEOWNERS
                </span>
                <MapPin className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
              </div>
              <h3 className="font-serif-display mt-2 text-2xl font-semibold text-[var(--ink)]">
                Hire with certainty, release on inspection
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]" aria-hidden="true" />
                  <span>Live 10 km PostGIS search sorted by distance and verified reviews.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]" aria-hidden="true" />
                  <span>Upfront Naira quotes locked inside Paystack escrow until completion.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]" aria-hidden="true" />
                  <span>4-digit arrival/release OTP plus trusted-contact SOS safety sharing.</span>
                </li>
              </ul>
            </div>

            <div className="luxury-card p-6 sm:p-7">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
                  FOR VERIFIED NIGERIAN ARTISANS
                </span>
                <Banknote className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              </div>
              <h3 className="font-serif-display mt-2 text-2xl font-semibold text-[var(--ink)]">
                Zero unpaid labour, direct bank payouts
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                <li className="flex items-start gap-2.5">
                  <Radio className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                  <span>Instant Online / Offline toggle to control when nearby clients reach you.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                  <span>Escrow is funded in Paystack before you begin work on site.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                  <span>Verified NIN &amp; guarantor badge that lifts you above unvetted listings.</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="luxury-card p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] text-[var(--brand)]">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="font-serif-display mt-4 text-xl font-semibold text-[var(--ink)]">
                NIN &amp; Selfie Liveness
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                Every registered artisan undergoes facial liveness matching and
                guarantor vetting before going online.
              </p>
            </div>

            <div className="luxury-card p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] text-[var(--brand)]">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="font-serif-display mt-4 text-xl font-semibold text-[var(--ink)]">
                Privacy &amp; NDPA Protected
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                Exact street addresses are never exposed; location is rounded to
                ~100m PostGIS points with zero history retained.
              </p>
            </div>

            <div className="luxury-card p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--accent)]/25 bg-[var(--accent-soft)] text-[var(--accent)]">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="font-serif-display mt-4 text-xl font-semibold text-[var(--ink)]">
                No Upfront Payment Loss
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                Artisans know the job is funded before starting; customers keep
                full control until inspection and OTP release.
              </p>
            </div>
          </div>
        </section>

        {/* 7. Refined Editorial Footer CTA */}
        <section className="luxury-card relative mt-14 overflow-hidden p-7 sm:mt-20 sm:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-[var(--brand-soft)] blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-[var(--accent-soft)] blur-3xl"
          />

          <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--brand)]">
                05 — GET STARTED
              </p>
              <h2 className="font-serif-display mt-2 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
                Ready for craft you can{" "}
                <em className="italic font-medium text-[var(--accent)]">
                  count on
                </em>
                ?
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                Join {APP_NAME} in seconds with Google Sign-In—hire verified
                local artisans or showcase your trade across Nigeria.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:shrink-0">
              <Link
                href={isAuthenticated ? "/dashboard" : "/signup"}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--brand)] px-6 py-2.5 text-sm font-semibold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)]"
              >
                {isAuthenticated ? "Go to Dashboard" : "Create Account"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href={isAuthenticated ? "/find" : "/login"}
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-6 py-2.5 text-sm font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-subtle)]"
              >
                {isAuthenticated ? "Find Artisans" : "Log In"}
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Multi-Column Structured Footer */}
      <footer className="relative z-10 mt-14 border-t border-[var(--border)] bg-[var(--surface-subtle)]/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-3">
            <div>
              <p className="font-serif-display text-xl font-semibold text-[var(--ink)]">
                {APP_NAME}
              </p>
              <p className="font-mono-tech mt-1 text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
                NIGERIA • CRAFT &amp; ESCROW
              </p>
              <p className="mt-3 max-w-xs text-xs leading-relaxed text-[var(--ink-muted)]">
                Connecting Nigerian households and businesses with NIN-verified
                tradespeople under Paystack escrow and NDPA 2023 privacy rules.
              </p>
            </div>

            <div>
              <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink)]">
                Platform
              </p>
              <ul className="mt-3 space-y-2 text-xs text-[var(--ink-muted)]">
                {isAuthenticated ? (
                  <>
                    <li>
                      <Link href="/dashboard" className="font-semibold text-[var(--brand)] hover:underline">
                        Dashboard
                      </Link>
                    </li>
                    <li>
                      <Link href="/find" className="transition hover:text-[var(--ink)]">
                        Find Nearby Artisans
                      </Link>
                    </li>
                    <li>
                      <Link href="/jobs" className="transition hover:text-[var(--ink)]">
                        Jobs &amp; Escrow Ledger
                      </Link>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link href="/signup" className="font-semibold text-[var(--brand)] hover:underline">
                        Create Account
                      </Link>
                    </li>
                    <li>
                      <Link href="/login" className="transition hover:text-[var(--ink)]">
                        Google Sign In
                      </Link>
                    </li>
                    <li>
                      <Link href="/find" className="transition hover:text-[var(--ink)]">
                        Browse Trades
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </div>

            <div>
              <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink)]">
                Trust &amp; Legal
              </p>
              <ul className="mt-3 space-y-2 text-xs text-[var(--ink-muted)]">
                <li>
                  <Link href="/terms" className="transition hover:text-[var(--ink)]">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="transition hover:text-[var(--ink)]">
                    Privacy Policy (NDPA 2023)
                  </Link>
                </li>
                <li>
                  <Link href="/settings#privacy" className="transition hover:text-[var(--ink)]">
                    Consent &amp; Data Controls
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--ink-muted)]">
            <span>
              &copy; {new Date().getFullYear()} {APP_NAME} Nigeria. All rights
              reserved.
            </span>
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              Africa/Lagos (WAT) • Paystack Secured
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
