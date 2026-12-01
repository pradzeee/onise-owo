import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Settings } from "lucide-react";
import { ConsentsManager } from "@/components/ConsentsManager";
import { Header } from "@/components/Header";
import { SettingsClient } from "@/components/SettingsClient";
import type { ConsentRecord, ProfileRecord } from "@/lib/constants";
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
  title: "Privacy & Account Settings",
};

export default async function SettingsPage() {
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
    .select("role, account_status")
    .eq("id", user.id)
    .maybeSingle();

  const profile = profileData as Pick<ProfileRecord, "role" | "account_status"> | null;
  if (!profile?.role) {
    redirect("/onboarding");
  }

  const cookieStore = await cookies();
  let initialPhone = user.phone ?? cookieStore.get("onise_user_phone")?.value ?? null;

  const { data: consentsData } = await supabase
    .from("consents")
    .select(
      "id, user_id, consent_type, version, granted, consented_at, withdrawn_at, created_at",
    )
    .eq("user_id", user.id)
    .order("consented_at", { ascending: false });

  let consents = (consentsData ?? []) as ConsentRecord[];

  // Hydrate live Firebase/Firestore user consents and phone when active
  if (!isRealSupabaseConfigured() && isFirebaseServerConfigured()) {
    const fbSession = await getActiveFirebaseSession();
    if (fbSession) {
      if (!initialPhone && fbSession.phone) initialPhone = fbSession.phone;
      if (fbSession.idToken) {
        const fsProfile = await fetchFirestoreUserProfile(
          fbSession.uid,
          fbSession.idToken,
        );
        if (fsProfile) {
          if (fsProfile.phone) initialPhone = fsProfile.phone;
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

  return (
    <div className="ambient-canvas flex min-h-dvh flex-col">
      <Header isAuthenticated roleLabel={profile.role} />

      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="luxury-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-muted)] transition hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to dashboard
            </Link>
            <span className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--accent)]">
              02 — SETTINGS &amp; PRIVACY
            </span>
          </div>

          <h1 className="font-serif-display mt-4 flex items-center gap-2.5 text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
            <Settings className="h-5 w-5 text-[var(--brand)]" aria-hidden="true" />
            Privacy &amp; Account Settings
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)] sm:text-sm">
            Manage your Nigerian phone number, review your NDPA consent ledger, download
            your data, pause listings, or delete your account.
          </p>

          <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
            <a
              href="#phone"
              className="font-mono-tech rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)] transition hover:border-[var(--brand)]/40 hover:text-[var(--ink)]"
            >
              Mobile Phone
            </a>
            <a
              href="#privacy"
              className="font-mono-tech rounded-full border border-[var(--brand)]/25 bg-[var(--brand-soft)] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--brand)] transition hover:opacity-85"
            >
              Privacy &amp; Consents
            </a>
            <a
              href="#export"
              className="font-mono-tech rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)] transition hover:border-[var(--brand)]/40 hover:text-[var(--ink)]"
            >
              Data Export
            </a>
            <a
              href="#delete-account"
              className="font-mono-tech rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)] transition hover:border-[var(--danger)]/40 hover:text-[var(--danger)]"
            >
              Account Erasure
            </a>
          </div>
        </div>

        <ConsentsManager role={profile.role} initialConsents={consents} />

        <SettingsClient
          role={profile.role}
          initialAccountStatus={profile.account_status}
          initialPhone={initialPhone}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-[var(--ink-muted)]">
          <div className="flex flex-wrap gap-4">
            <Link
              href="/privacy"
              className="underline underline-offset-4 transition hover:text-[var(--ink)]"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="underline underline-offset-4 transition hover:text-[var(--ink)]"
            >
              Terms of Service
            </Link>
          </div>
          <Link
            href="/delete-account"
            className="underline underline-offset-4 transition hover:text-[var(--danger)]"
          >
            Delete Account (without login)
          </Link>
        </div>
      </main>
    </div>
  );
}
