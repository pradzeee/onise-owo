import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Search } from "lucide-react";
import { FindArtisansClient } from "@/components/FindArtisansClient";
import { Header } from "@/components/Header";
import { TRADES, type ArtisanTrade } from "@/lib/constants";
import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Find Nearby Verified Artisans",
};

export default async function FindArtisansPage({
  searchParams,
}: {
  searchParams: Promise<{ trade?: string }>;
}) {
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

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.role) {
    redirect("/onboarding");
  }

  const sp = await searchParams;
  const initialTrade = TRADES.some((t) => t.id === sp.trade)
    ? (sp.trade as ArtisanTrade)
    : "plumber";

  return (
    <div className="ambient-canvas flex min-h-dvh flex-col">
      <Header isAuthenticated roleLabel={profile.role} />

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <section className="luxury-card p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-muted)] transition hover:border-[var(--brand)]/40 hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to dashboard
            </Link>
            <span className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
              01 — DISCOVERY
            </span>
          </div>

          <div className="mt-4 flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] text-[var(--brand)]">
              <Search className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-serif-display text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
                Find Nearby Verified Artisans
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                Showing identity-verified, Online artisans within 10 km, ranked by proximity
                and client rating.
              </p>
            </div>
          </div>
        </section>

        <FindArtisansClient initialTrade={initialTrade} />
      </main>
    </div>
  );
}
