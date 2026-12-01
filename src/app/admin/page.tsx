import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import {
  AdminDashboardClient,
  type SafetySuspensionRow,
  type UserReportRow,
} from "@/components/AdminDashboardClient";
import { Header } from "@/components/Header";
import { checkAdminTwoStep } from "@/lib/admin-auth";
import type {
  ArtisanProfileRecord,
  AuditLogRecord,
  DisputeRecord,
  JobRecord,
  ProfileRecord,
} from "@/lib/constants";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

export default async function AdminDashboardPage() {
  const check = await checkAdminTwoStep();
  if (!check.authenticated) {
    redirect("/login");
  }
  if (!check.isAdmin) {
    redirect("/dashboard");
  }
  if (!check.mfaVerified) {
    redirect("/admin/mfa?next=/admin");
  }

  // All reads execute under the authenticated admin's JWT (RLS enforces public.is_admin)
  const supabase = await createSupabaseServerClient();

  const [
    { data: pendingArtisans },
    { data: users },
    { data: jobs },
    { data: disputes },
    { data: reports },
    { data: suspensions },
    { data: auditLogs },
  ] = await Promise.all([
    supabase
      .from("artisan_profiles")
      .select("*")
      .eq("verification_status", "pending")
      .order("updated_at", { ascending: false })
      .limit(50),
    supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("jobs")
      .select(
        "id, customer_id, artisan_id, trade, description, approx_area_label, status, accepted_amount_kobo, cancel_fee_kobo, created_at, updated_at",
      )
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("disputes")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("user_reports")
      .select(
        "id, reporter_id, reported_user_id, job_id, category, details, status, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("safety_suspensions")
      .select("*")
      .order("human_review_due_at", { ascending: true })
      .limit(50),
    supabase
      .from("audit_log")
      .select("id, actor_id, action, target_type, target_id, metadata, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  return (
    <div className="ambient-canvas flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
      <Header isAuthenticated roleLabel="admin" />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-muted)] transition hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to dashboard
          </Link>
        </div>

        <section className="luxury-card p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono-tech text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
              01 — ADMIN CONSOLE
            </p>
            <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-[var(--brand)]/30 bg-[var(--brand-soft)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--brand)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand)]" />
              MFA Session Active
            </span>
          </div>
          <div className="mt-3 flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] text-[var(--brand)]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-serif-display text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
                Oníṣẹ́ ọwọ́ <span className="italic text-[var(--brand)]">Operations Console</span>
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                Two-step verified session active. Every action is recorded in{" "}
                <code className="font-mono-tech rounded border border-[var(--border)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-xs text-[var(--ink)]">
                  audit_log
                </code>
                . Urgent safety suspensions apply immediately and require human review
                within 2 business days.
              </p>
            </div>
          </div>
        </section>

        <AdminDashboardClient
          pendingArtisans={(pendingArtisans ?? []) as ArtisanProfileRecord[]}
          users={(users ?? []) as ProfileRecord[]}
          jobs={(jobs ?? []) as JobRecord[]}
          disputes={(disputes ?? []) as DisputeRecord[]}
          reports={(reports ?? []) as UserReportRow[]}
          suspensions={(suspensions ?? []) as SafetySuspensionRow[]}
          auditLogs={(auditLogs ?? []) as AuditLogRecord[]}
        />
      </main>
    </div>
  );
}
