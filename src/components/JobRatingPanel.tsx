"use client";

import { useRef, useState } from "react";
import { CheckCircle2, Star } from "lucide-react";
import type { JobRecord, ReviewRecord } from "@/lib/constants";
import { formatLagosDateTime } from "@/lib/time";

interface JobRatingPanelProps {
  job: JobRecord;
  viewerRole: "customer" | "artisan" | "invited_artisan";
  reviews: ReviewRecord[];
  onUpdated: () => Promise<void>;
}

function createIdemKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `rev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function JobRatingPanel({
  job,
  viewerRole,
  reviews,
  onUpdated,
}: JobRatingPanelProps) {
  const [rating, setRating] = useState<number>(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const idemKeyRef = useRef<string>(createIdemKey());

  // Ratings are strictly ONLY allowed after a confirmed job
  if (job.status !== "confirmed" || viewerRole === "invited_artisan") {
    return null;
  }

  const myReview = reviews.find((r) => r.reviewer_role === viewerRole);
  const otherLabel = viewerRole === "customer" ? "your artisan" : "the customer";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || rating < 1 || rating > 5) return;
    setSubmitting(true);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch(`/api/jobs/${encodeURIComponent(job.id)}/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Idempotency-Key": idemKeyRef.current,
        },
        body: JSON.stringify({
          rating,
          comment: comment.trim() || undefined,
          idempotencyKey: idemKeyRef.current,
        }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not submit your rating.");
        return;
      }

      setNotice("Thank you! Your rating has been saved and added to their profile.");
      await onUpdated();
    } catch {
      setError("Network error submitting rating. Safe to retry.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="luxury-card space-y-4 p-5 sm:p-6">
      <div>
        <span className="font-mono-tech block text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
          03 — ESCROW &amp; CHAT • REVIEW
        </span>
        <h2 className="font-serif-display mt-1 flex items-center gap-2 text-xl font-semibold text-[var(--ink)]">
          <Star className="h-4.5 w-4.5 fill-[var(--accent)] text-[var(--accent)]" />
          Ratings &amp; Reviews
        </h2>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          Each side can submit one 1–5 star review with an optional comment after a job is
          confirmed.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-[var(--danger)]"
        >
          {error}
        </div>
      ) : null}

      {notice ? (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--brand)]/30 bg-[var(--brand-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--brand)]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

      {!myReview ? (
        <form
          onSubmit={handleSubmit}
          className="space-y-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4"
        >
          <p className="text-xs font-semibold text-[var(--ink)]">
            Rate {otherLabel} (1–5 stars):
          </p>

          <div className="flex items-center gap-2" role="radiogroup" aria-label="Star rating">
            {[1, 2, 3, 4, 5].map((star) => {
              const selected = star <= rating;
              return (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={rating === star}
                  aria-label={`${star} star${star > 1 ? "s" : ""}`}
                  onClick={() => setRating(star)}
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border transition active:scale-95 ${
                    selected
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-xs"
                      : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]/50"
                  }`}
                >
                  <Star
                    className={`h-6 w-6 transition ${
                      selected
                        ? "fill-[var(--accent)] text-[var(--accent)]"
                        : "text-[var(--ink-muted)]/40"
                    }`}
                  />
                </button>
              );
            })}
            {rating > 0 ? (
              <span className="font-mono-tech ml-2 text-xs font-bold text-[var(--accent)]">
                {rating} / 5
              </span>
            ) : null}
          </div>

          <textarea
            rows={2}
            maxLength={500}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Optional comment (e.g. Punctual, neat work, fair price)"
            className="luxury-input w-full p-3 text-sm"
          />

          <button
            type="submit"
            disabled={submitting || rating < 1}
            className="min-h-11 rounded-xl bg-[var(--brand)] px-5 text-xs font-bold text-[var(--brand-fg)] transition hover:bg-[var(--brand-dark)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Submitting rating..." : "Submit Rating"}
          </button>
        </form>
      ) : (
        <div className="rounded-xl border border-[var(--brand)]/30 bg-[var(--brand-soft)] p-4 text-xs text-[var(--brand)]">
          <p className="font-mono-tech font-bold">You rated {myReview.rating} / 5 stars</p>
          {myReview.comment ? (
            <p className="mt-1 text-[var(--ink)]">{myReview.comment}</p>
          ) : null}
        </div>
      )}

      {reviews.length > 0 ? (
        <ul className="divide-y divide-[var(--border)] text-xs">
          {reviews.map((rev) => (
            <li key={rev.id} className="py-3.5 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[var(--ink)]">
                    {rev.reviewer_display_name}
                  </span>
                  <span className="font-mono-tech rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--ink-muted)]">
                    {rev.reviewer_role}
                  </span>
                </div>
                <span className="font-mono-tech flex items-center gap-1 font-bold text-[var(--accent)]">
                  <Star className="h-3.5 w-3.5 fill-[var(--accent)] text-[var(--accent)]" />
                  {rev.rating}.0
                </span>
              </div>
              {rev.comment ? (
                <p className="mt-1.5 leading-relaxed text-[var(--ink-muted)]">
                  {rev.comment}
                </p>
              ) : null}
              <p className="font-mono-tech mt-1.5 text-[10px] text-[var(--ink-muted)]">
                {formatLagosDateTime(rev.created_at)}
              </p>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
