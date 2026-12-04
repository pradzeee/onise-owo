import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import {
  AdminVerificationsClient,
  type AdminApplicationItem,
} from "@/components/AdminVerificationsClient";
import { Header } from "@/components/Header";
import type {
  ArtisanProfileRecord,
  ArtisanVerificationRecord,
  AuditLogRecord,
  GuarantorVerificationRecord,
} from "@/lib/constants";
import { checkAdminTwoStep } from "@/lib/admin-auth";
import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin — Artisan Verifications",
};

export default async function AdminVerificationsPage() {
  if (!isSupabaseServerConfigured()) {
    redirect("/login");
  }

  const check = await checkAdminTwoStep();
  if (!check.authenticated) {
    redirect("/login");
  }
  if (check.isAdmin && !check.mfaVerified) {
    redirect("/admin/mfa?next=/admin/verifications");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, account_status")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.role !== "admin" || profile.account_status !== "active") {
    return (
      <div className="ambient-canvas flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
        <Header isAuthenticated roleLabel={profile?.role ?? null} />
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
          <div className="luxury-card border-[var(--danger)]/35 p-7 text-center">
            <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--danger)]">
              02 — RESTRICTED
            </p>
            <h1 className="font-serif-display mt-2 text-2xl font-semibold text-[var(--ink)]">
              Admin access required
            </h1>
            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              Only manually designated database administrators can review artisan
              verifications.
            </p>
            <Link
              href="/dashboard"
              className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[var(--brand)] px-5 py-2.5 text-xs font-semibold text-[var(--brand-fg)] transition hover:bg-[var(--brand-dark)]"
            >
              Return to dashboard
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // Queries run under the authenticated admin's JWT — RLS enforces public.is_admin(auth.uid())
  const [{ data: artisans }, { data: verifications }, { data: guarantors }, { data: logs }] =
    await Promise.all([
      supabase
        .from("artisan_profiles")
        .select("*")
        .order("updated_at", { ascending: false })
        .limit(100),
      supabase
        .from("artisan_verifications")
        .select(
          "id, user_id, provider_name, provider_reference, provider_status, liveness_passed, face_match_passed, checked_at, created_at, updated_at",
        ),
      supabase
        .from("guarantor_verifications")
        .select(
          "id, artisan_id, guarantor_name, status, confirmed_at, sms_sent_at, created_at, updated_at",
        ),
      supabase
        .from("audit_log")
        .select("id, actor_id, action, target_type, target_id, metadata, created_at")
        .order("created_at", { ascending: false })
        .limit(25),
    ]);

  const verifMap = new Map<string, ArtisanVerificationRecord>();
  for (const v of (verifications ?? []) as ArtisanVerificationRecord[]) {
    verifMap.set(v.user_id, v);
  }

  const guarantorMap = new Map<string, GuarantorVerificationRecord>();
  for (const g of (guarantors ?? []) as GuarantorVerificationRecord[]) {
    guarantorMap.set(g.artisan_id, g);
  }

  const applications: AdminApplicationItem[] = ((artisans ?? []) as ArtisanProfileRecord[]).map(
    (artisan) => ({
      artisan,
      verification: verifMap.get(artisan.user_id) ?? null,
      guarantor: guarantorMap.get(artisan.user_id) ?? null,
    }),
  );

  return (
    <div className="ambient-canvas flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
      <Header isAuthenticated roleLabel="admin" />

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-muted)] transition hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Admin console
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-muted)] transition hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
          >
            Dashboard
          </Link>
        </div>

        <section className="luxury-card p-6 sm:p-8">
          <p className="font-mono-tech text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
            02 — VERIFICATION QUEUE
          </p>
          <div className="mt-3 flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] text-[var(--brand)]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-serif-display text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
                Artisan Verification <span className="italic text-[var(--brand)]">Review</span>
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                Private selfies open only through 60-second signed links logged to{" "}
                <code className="font-mono-tech rounded border border-[var(--border)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-xs text-[var(--ink)]">
                  audit_log
                </code>
                . Artisans can be approved only after NIN face match + liveness pass AND
                guarantor confirms.
              </p>
            </div>
          </div>
        </section>

        <AdminVerificationsClient
          applications={applications}
          auditLogs={(logs ?? []) as AuditLogRecord[]}
        />
      </main>
    </div>
  );
}
