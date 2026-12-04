import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CalendarCheck2, MapPin, ShieldCheck, Star } from "lucide-react";
import { Header } from "@/components/Header";
import type { ArtisanPublicProfile, ReviewRecord } from "@/lib/constants";
import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import { formatLagosDate } from "@/lib/time";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Artisan Profile",
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ArtisanPublicProfilePage({
  params,
}: {
  params: Promise<{ artisanId: string }>;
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

  const { artisanId } = await params;
  if (!UUID_REGEX.test(artisanId)) {
    redirect("/find");
  }

  const [{ data: viewerProfile }, { data: profileRows }, { data: reviewsData }] =
    await Promise.all([
      supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
      supabase.rpc("get_artisan_public_profile", { p_artisan_id: artisanId }),
      supabase
        .from("reviews")
        .select(
          "id, job_id, reviewer_id, reviewee_id, reviewer_role, reviewer_display_name, rating, comment, is_anonymized, created_at",
        )
        .eq("reviewee_id", artisanId)
        .eq("reviewer_role", "customer")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

  const artisan = (
    Array.isArray(profileRows) ? profileRows[0] : profileRows
  ) as ArtisanPublicProfile | null;

  if (!artisan) {
    return (
      <div className="ambient-canvas flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
        <Header isAuthenticated roleLabel={viewerProfile?.role ?? null} />
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
          <div className="luxury-card p-7 text-center">
            <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
              01 — PORTFOLIO
            </p>
            <h1 className="font-serif-display mt-2 text-2xl font-semibold text-[var(--ink)]">
              Artisan not found
            </h1>
            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              This artisan profile is unavailable or not yet verified.
            </p>
            <Link
              href="/find"
              className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[var(--brand)] px-5 py-2.5 text-xs font-semibold text-[var(--brand-fg)] transition hover:bg-[var(--brand-dark)]"
            >
              Find nearby artisans
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const reviews = (reviewsData ?? []) as ReviewRecord[];
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
  const photoUrl =
    artisan.photo_path && supabaseUrl
      ? `${supabaseUrl}/storage/v1/object/public/artisan-photos/${artisan.photo_path}`
      : null;

  const initials = artisan.full_name
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const ratingBreakdown = [5, 4, 3, 2, 1].map((stars) => {
    const count = reviews.filter((r) => Math.round(r.rating) === stars).length;
    const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
    return { stars, count, pct };
  });

  return (
    <div className="ambient-canvas flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
      <Header isAuthenticated roleLabel={viewerProfile?.role ?? null} />

      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        <div>
          <Link
            href="/find"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-muted)] transition hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to nearby artisans
          </Link>
        </div>

        {/* Artisan Profile Portfolio */}
        <section className="luxury-card space-y-6 p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoUrl}
                alt={artisan.full_name}
                className="h-20 w-20 shrink-0 rounded-2xl border border-[var(--border)] object-cover shadow-xs"
              />
            ) : (
              <div className="font-serif-display flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] text-2xl font-semibold text-[var(--brand)]">
                {initials}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
                01 — VERIFIED ARTISAN
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                <h1 className="font-serif-display text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
                  {artisan.full_name}
                </h1>
                <span className="font-mono-tech inline-flex items-center gap-1 rounded-full border border-[var(--brand)]/30 bg-[var(--brand-soft)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--brand)]">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Verified {artisan.trade.replace("_", " ")}
                </span>
                {artisan.is_online ? (
                  <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-[var(--brand)]/25 bg-[var(--surface-subtle)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--brand)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand)]" />
                    Online now
                  </span>
                ) : null}
              </div>

              <p className="mt-2 flex flex-wrap items-center gap-2.5 text-xs text-[var(--ink-muted)]">
                <span className="font-semibold capitalize text-[var(--ink)]">
                  {artisan.trade.replace("_", " ")}
                </span>
                <span aria-hidden="true">•</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  {artisan.work_area}
                </span>
              </p>
            </div>
          </div>

          <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 text-sm leading-relaxed text-[var(--ink-muted)]">
            {artisan.bio}
          </p>

          {/* Rating Breakdown */}
          <div className="grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-6 sm:p-5">
            <div className="sm:border-r sm:border-[var(--border)] sm:pr-6">
              <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                CLIENT RATING
              </p>
              {artisan.rating_count > 0 ? (
                <>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="font-mono-tech text-3xl font-bold tabular-nums text-[var(--ink)]">
                      {Number(artisan.rating_avg).toFixed(2)}
                    </span>
                    <span className="font-mono-tech text-xs text-[var(--ink-muted)]">
                      / 5.00
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-1 text-[var(--accent)]">
                    <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    <span className="font-mono-tech text-[11px] font-medium text-[var(--ink-muted)]">
                      {artisan.rating_count} verified review{artisan.rating_count === 1 ? "" : "s"}
                    </span>
                  </div>
                </>
              ) : (
                <p className="mt-2 text-sm text-[var(--ink-muted)]">No reviews yet</p>
              )}
            </div>

            <div className="space-y-1.5">
              {ratingBreakdown.map((row) => (
                <div key={row.stars} className="flex items-center gap-2.5 text-xs">
                  <span className="font-mono-tech w-8 shrink-0 text-[11px] font-medium text-[var(--ink-muted)]">
                    {row.stars} ★
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface-elevated)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent)] transition-all"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                  <span className="font-mono-tech w-7 shrink-0 text-right text-[11px] tabular-nums text-[var(--ink-muted)]">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {artisan.is_online && viewerProfile?.role === "customer" ? (
            <Link
              href={`/jobs/new?trade=${encodeURIComponent(artisan.trade)}&artisanId=${encodeURIComponent(artisan.artisan_id)}&artisanName=${encodeURIComponent(artisan.full_name)}&area=${encodeURIComponent(artisan.work_area)}`}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)] active:scale-[0.99]"
            >
              <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
              Book Artisan — Request {artisan.full_name}
            </Link>
          ) : null}
        </section>

        {/* Verified Reviews List */}
        <section className="luxury-card p-6 sm:p-8">
          <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
            02 — VERIFIED REVIEWS
          </p>
          <h2 className="font-serif-display mt-1 text-2xl font-semibold text-[var(--ink)]">
            Customer Feedback ({artisan.rating_count})
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Only customers who completed and confirmed a job can leave a verified review.
          </p>

          {reviews.length === 0 ? (
            <div className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-6 text-center text-sm text-[var(--ink-muted)]">
              This verified artisan has not received any reviews yet.
            </div>
          ) : (
            <ul className="mt-5 divide-y divide-[var(--border)]">
              {reviews.map((rev) => (
                <li key={rev.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[var(--ink)]">
                      {rev.is_anonymized
                        ? "Anonymous customer"
                        : rev.reviewer_display_name}
                    </span>
                    <span className="font-mono-tech inline-flex items-center gap-1 rounded-full border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                      <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                      {rev.rating}.0 / 5
                    </span>
                  </div>
                  {rev.comment ? (
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                      {rev.comment}
                    </p>
                  ) : null}
                  <p className="font-mono-tech mt-1.5 text-[10px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                    {formatLagosDate(rev.created_at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
