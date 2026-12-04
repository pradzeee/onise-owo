import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  Lock,
  Phone,
  Search,
  Settings,
  ShieldCheck,
  UserCheck,
  Wrench,
} from "lucide-react";
import { ArtisanOnlineSwitch } from "@/components/ArtisanOnlineSwitch";
import { Header } from "@/components/Header";
import { PushNotificationsCard } from "@/components/PushNotificationsCard";
import { TrustedContactCard } from "@/components/TrustedContactCard";
import {
  TRADES,
  type ConsentRecord,
  type ProfileRecord,
} from "@/lib/constants";
import {
  fetchFirestoreUserProfile,
  getActiveFirebaseSession,
  isFirebaseServerConfigured,
} from "@/lib/firebase/server";
import {
  createSupabaseServerClient,
  isRealSupabaseConfigured,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  if (!isSupabaseServerConfigured()) {
    redirect("/login");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profileData } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const profile = profileData as ProfileRecord | null;
  if (!profile?.role) {
    redirect("/onboarding");
  }

  const cookieStore = await cookies();
  const previewPhone = cookieStore.get("onise_user_phone")?.value;
  let userPhone =
    (profile as { phone?: string | null })?.phone || user.phone || previewPhone;
  let artisanTrade = (user.user_metadata as { trade?: string } | undefined)?.trade;

  const [{ data: consentsData }, { data: artisanData }] = await Promise.all([
    supabase
      .from("consents")
      .select(
        "id, user_id, consent_type, version, granted, consented_at, withdrawn_at, created_at",
      )
      .eq("user_id", user.id)
      .order("consented_at", { ascending: false }),
    profile.role === "artisan"
      ? supabase
          .from("artisan_profiles")
          .select("is_online, last_seen_at, verification_status, trade")
          .eq("user_id", user.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  let consents = (consentsData ?? []) as ConsentRecord[];

  // Hydrate live Firebase/Firestore user consents, phone, and trade when active
  if (!isRealSupabaseConfigured() && isFirebaseServerConfigured()) {
    const fbSession = await getActiveFirebaseSession();
    if (fbSession) {
      if (!userPhone && fbSession.phone) userPhone = fbSession.phone;
      if (!artisanTrade && fbSession.trade) artisanTrade = fbSession.trade;
      if (fbSession.idToken) {
        const fsProfile = await fetchFirestoreUserProfile(
          fbSession.uid,
          fbSession.idToken,
        );
        if (fsProfile) {
          if (fsProfile.phone) userPhone = fsProfile.phone;
          if (fsProfile.trade) artisanTrade = fsProfile.trade;
          const entries = Object.entries(fsProfile.consents ?? {});
          if (entries.length > 0) {
            const ts = fsProfile.updatedAt || fsProfile.createdAt;
            consents = entries
              .filter(([, granted]) => typeof granted === "boolean")
              .map(([consentType, granted]) => ({
                id: `fs-${fsProfile.uid}-${consentType}`,
                user_id: fsProfile.uid,
                consent_type: consentType as ConsentRecord["consent_type"],
                version: fsProfile.acceptedTermsVersion || "2026-11-v1",
                granted: Boolean(granted),
                consented_at: ts,
                withdrawn_at: granted ? null : ts,
                created_at: ts,
              }));
          }
        }
      }
    }
  }

  const resolvedTradeId = artisanData?.trade ?? artisanTrade;
  const resolvedTradeLabel =
    TRADES.find((t) => t.id === resolvedTradeId)?.label ?? resolvedTradeId;

  const hasLocationConsent = consents.some(
    (c) => c.consent_type === "location" && c.granted && !c.withdrawn_at,
  );

  const displayName = profile.display_name
    ? profile.display_name
    : profile.role === "artisan"
      ? "Artisan Studio"
      : profile.role === "admin"
        ? "Admin Console"
        : "Customer Workspace";

  const verificationDotClass =
    profile.verification_status === "approved"
      ? "bg-[var(--brand)]"
      : profile.verification_status === "pending"
        ? "bg-[var(--accent)]"
        : profile.verification_status === "rejected" ||
            profile.verification_status === "suspended"
          ? "bg-[var(--danger)]"
          : "bg-[var(--ink-muted)]";

  return (
    <div className="ambient-canvas flex min-h-dvh flex-col">
      <Header isAuthenticated roleLabel={profile.role} />

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Hero Overview Card */}
        <section className="luxury-card p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono-tech text-[11px] font-medium uppercase tracking-[0.22em] text-[var(--accent)]">
                01 — OVERVIEW
              </p>
              <h1 className="font-serif-display mt-1.5 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
                Welcome, <span className="italic">{displayName}</span>
              </h1>
              {user.email ? (
                <p className="mt-1 text-xs text-[var(--ink-muted)]">{user.email}</p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {profile.role === "artisan" && resolvedTradeLabel ? (
                <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-[var(--brand)]/25 bg-[var(--brand-soft)] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--brand)]">
                  <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                  {resolvedTradeLabel}
                </span>
              ) : null}
              <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink)]">
                <UserCheck className="h-3.5 w-3.5 text-[var(--brand)]" aria-hidden="true" />
                {profile.account_status}
              </span>
            </div>
          </div>

          {/* 3-Card Telemetry Grid */}
          <dl className="mt-6 grid gap-3 border-t border-[var(--border)] pt-5 text-xs sm:grid-cols-3">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
              <dt className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                Account Role
              </dt>
              <dd className="mt-1.5 text-sm font-semibold capitalize text-[var(--ink)]">
                {profile.role}
                {profile.role === "artisan" && resolvedTradeLabel
                  ? ` • ${resolvedTradeLabel}`
                  : ""}
              </dd>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
              <dt className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                Verification
              </dt>
              <dd className="mt-1.5 flex items-center gap-2 text-sm font-semibold capitalize text-[var(--ink)]">
                <span className={`h-2 w-2 rounded-full ${verificationDotClass}`} />
                <span>{profile.verification_status}</span>
              </dd>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
              <dt className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                Rating
              </dt>
              <dd className="mt-1.5 flex flex-wrap items-center gap-2 text-sm font-semibold text-[var(--ink)]">
                <span>
                  {profile.rating_count > 0
                    ? `★ ${Number(profile.rating_avg).toFixed(2)} (${profile.rating_count})`
                    : "No reviews yet"}
                </span>
                {profile.role === "artisan" && profile.verification_status === "approved" ? (
                  <Link
                    href={`/artisans/${user.id}`}
                    className="text-xs font-semibold text-[var(--brand)] underline underline-offset-2 hover:opacity-80"
                  >
                    View profile
                  </Link>
                ) : null}
              </dd>
            </div>
          </dl>

          {/* Missing phone number reminder banner */}
          {!userPhone ? (
            <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-xs text-[var(--ink)]">
                <Phone
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-bold">Add your Nigerian Phone Number</p>
                  <p className="mt-0.5 text-[var(--ink-muted)]">
                    Add your mobile number in Settings to receive SMS alerts and allow
                    contacts to reach you for jobs.
                  </p>
                </div>
              </div>
              <Link
                href="/settings#phone"
                className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)] shadow-xs transition hover:opacity-90"
              >
                Add Phone
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : null}

          {/* Role-specific primary action banner */}
          {profile.role === "artisan" ? (
            <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-xs text-[var(--ink)]">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-bold text-[var(--brand)]">
                    {profile.verification_status === "approved"
                      ? "You are a verified artisan!"
                      : profile.verification_status === "pending"
                        ? "Verification in progress"
                        : "Complete Artisan Verification"}
                  </p>
                  <p className="mt-0.5 text-[var(--ink-muted)]">
                    {profile.verification_status === "approved"
                      ? "Switch Online below to appear in nearby customer searches within 10 km."
                      : "Only approved artisans can go Online. Submit your NIN face match, payout details, and guarantor confirmation."}
                  </p>
                </div>
              </div>
              <Link
                href="/artisan/onboarding"
                className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 py-2 text-xs font-bold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)]"
              >
                {profile.verification_status === "unverified"
                  ? "Start verification"
                  : "View verification"}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : profile.role === "admin" ? (
            <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-xs text-[var(--ink)]">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-bold text-[var(--accent)]">Admin Review Queue</p>
                  <p className="mt-0.5 text-[var(--ink-muted)]">
                    Review artisan verification applications, inspect private selfies via
                    60-second audited links, and approve or reject with reasons.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/admin"
                  className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--brand)] px-3.5 py-2 text-xs font-bold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)]"
                >
                  Admin Dashboard
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/admin/verifications"
                  className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink)] transition hover:bg-[var(--surface-elevated)]"
                >
                  Verifications
                </Link>
                <Link
                  href="/admin/reconciliation"
                  className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink)] transition hover:bg-[var(--surface-elevated)]"
                >
                  Reconciliation
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-xs text-[var(--ink)]">
                <Search
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-bold text-[var(--brand)]">
                    Find nearby verified artisans
                  </p>
                  <p className="mt-0.5 text-[var(--ink-muted)]">
                    Pick a trade to see verified, Online artisans within 10 km on the map,
                    sorted by distance and rating.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/find"
                  className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 py-2 text-xs font-bold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)]"
                >
                  Find artisans
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/jobs/new"
                  className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--brand)]/35 bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--brand)] transition hover:bg-[var(--surface-elevated)]"
                >
                  New request
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* Quick Navigation Grid */}
        <section className="grid gap-4 sm:grid-cols-2">
          <Link
            href="/jobs"
            className="luxury-card group flex items-center justify-between gap-3 p-5 hover:-translate-y-0.5 hover:border-[var(--brand)]/45"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--brand)]/20 bg-[var(--brand-soft)] text-[var(--brand)]">
                <Briefcase className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-serif-display text-lg font-semibold text-[var(--ink)]">
                  Jobs &amp; Requests
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  {profile.role === "artisan"
                    ? "Incoming requests, Naira quotes & start codes."
                    : "Track requests, quotes, start codes & share status."}
                </p>
              </div>
            </div>
            <ArrowRight
              className="h-4 w-4 shrink-0 text-[var(--brand)] transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>

          <Link
            href="/settings#privacy"
            className="luxury-card group flex items-center justify-between gap-3 p-5 hover:-translate-y-0.5 hover:border-[var(--brand)]/45"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--brand)]/20 bg-[var(--brand-soft)] text-[var(--brand)]">
                <Settings className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-serif-display text-lg font-semibold text-[var(--ink)]">
                  Settings &amp; Privacy
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  Manage permissions, NDPA consent history, phone &amp; data export.
                </p>
              </div>
            </div>
            <ArrowRight
              className="h-4 w-4 shrink-0 text-[var(--brand)] transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </section>

        {/* Artisan Online/Offline switch */}
        {profile.role === "artisan" ? (
          <ArtisanOnlineSwitch
            verificationStatus={
              (artisanData?.verification_status as ProfileRecord["verification_status"]) ??
              profile.verification_status
            }
            initialIsOnline={Boolean(artisanData?.is_online)}
            initialLastSeenAt={artisanData?.last_seen_at ?? null}
            initialHasLocationConsent={hasLocationConsent}
          />
        ) : null}

        {/* Trusted contact & Notifications */}
        <TrustedContactCard />
        <PushNotificationsCard />

        {/* Compact Privacy & Consents strip */}
        <div className="luxury-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--accent)]">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="text-xs text-[var(--ink-muted)]">
              <strong className="font-semibold text-[var(--ink)]">
                Privacy &amp; Consents:
              </strong>{" "}
              Location, push alerts, and your NDPA 2023 consent ledger live in Settings.
            </p>
          </div>
          <Link
            href="/settings#privacy"
            className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[var(--brand)] underline underline-offset-4 transition hover:opacity-80"
          >
            Manage Privacy &amp; Consents
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[var(--ink-muted)]">
          <span>All dates shown in Africa/Lagos (WAT). Stored in UTC.</span>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/settings#privacy"
              className="font-semibold text-[var(--brand)] underline underline-offset-4 transition hover:opacity-80"
            >
              Privacy &amp; Consents
            </Link>
            <Link
              href="/settings"
              className="underline underline-offset-4 transition hover:text-[var(--ink)]"
            >
              Settings (Download / Pause / Delete)
            </Link>
            <Link
              href="/terms"
              className="underline underline-offset-4 transition hover:text-[var(--ink)]"
            >
              Terms of Service
            </Link>
            <Link
              href="/privacy"
              className="underline underline-offset-4 transition hover:text-[var(--ink)]"
            >
              Privacy Policy
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
