import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Scale } from "lucide-react";
import { AdminReconciliationClient } from "@/components/AdminReconciliationClient";
import { Header } from "@/components/Header";
import type { ReconciliationReportRecord } from "@/lib/constants";
import { checkAdminTwoStep } from "@/lib/admin-auth";
import { getLagosDateString } from "@/lib/reconciliation";
import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin — Payment Reconciliation",
};

export default async function AdminReconciliationPage() {
  if (!isSupabaseServerConfigured()) {
    redirect("/login");
  }

  const check = await checkAdminTwoStep();
  if (!check.authenticated) {
    redirect("/login");
  }
  if (!check.isAdmin) {
    redirect("/dashboard");
  }
  if (!check.mfaVerified) {
    redirect("/admin/mfa?next=/admin/reconciliation");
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
    redirect("/dashboard");
  }

  const { data: reports } = await supabase
    .from("reconciliation_reports")
    .select("*")
    .order("report_date", { ascending: false })
    .limit(30);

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
            03 — TREASURY LEDGER
          </p>
          <div className="mt-3 flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] text-[var(--brand)]">
              <Scale className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-serif-display text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
                Daily Paystack <span className="italic text-[var(--brand)]">Reconciliation</span>
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                Compares Oníṣẹ́ ọwọ́&apos;s verified whole-kobo payment ledger against Paystack
                settled transactions each Africa/Lagos day.
              </p>
            </div>
          </div>
        </section>

        <AdminReconciliationClient
          reports={(reports ?? []) as ReconciliationReportRecord[]}
          defaultDate={getLagosDateString()}
        />
      </main>
    </div>
  );
}
