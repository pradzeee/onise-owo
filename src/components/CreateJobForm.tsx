"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Lock, MapPin, Navigation, ShieldCheck, Users } from "lucide-react";
import { TRADES, type ArtisanTrade, type DispatchMode } from "@/lib/constants";
const MAX_JOB_PHOTOS = 3;
import {
  DEFAULT_NIGERIA_CENTER,
  NIGERIA_CITY_PRESETS,
  roundCoordTo100m,
} from "@/lib/location";

interface CreateJobFormProps {
  initialTrade?: ArtisanTrade;
  initialLat?: number;
  initialLng?: number;
  initialArea?: string;
  targetArtisanId?: string;
  targetArtisanName?: string;
}

function createIdemKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `job-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function CreateJobForm({
  initialTrade = "plumber",
  initialLat,
  initialLng,
  initialArea = "",
  targetArtisanId,
  targetArtisanName,
}: CreateJobFormProps) {
  const router = useRouter();
  const [trade, setTrade] = useState<ArtisanTrade>(initialTrade);
  const [dispatchMode, setDispatchMode] = useState<DispatchMode>(
    targetArtisanId ? "direct" : "nearest_3",
  );
  const [description, setDescription] = useState("");
  const [approxAreaLabel, setApproxAreaLabel] = useState(initialArea);
  const [exactAddress, setExactAddress] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: initialLat ?? DEFAULT_NIGERIA_CENTER.lat,
    lng: initialLng ?? DEFAULT_NIGERIA_CENTER.lng,
  });
  const [photos, setPhotos] = useState<File[]>([]);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const idemKeyRef = useRef<string>(createIdemKey());

  async function handleUseGpsPin() {
    if (locating) return;
    setLocating(true);
    setError(null);
    try {
      if (!("geolocation" in navigator)) {
        setError("GPS not supported in this browser. Pick an area preset below.");
        return;
      }
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 12_000,
        });
      });
      setCoords({
        lat: Number(pos.coords.latitude.toFixed(6)),
        lng: Number(pos.coords.longitude.toFixed(6)),
      });
    } catch {
      setError("Could not read GPS pin. Select a Nigerian area preset instead.");
    } finally {
      setLocating(false);
    }
  }

  function handlePhotosChange(fileList: FileList | null) {
    if (!fileList) return;
    const selected = Array.from(fileList).slice(0, MAX_JOB_PHOTOS);
    setPhotos(selected);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (description.trim().length < 10) {
      setError("Please describe the job in at least 10 characters.");
      return;
    }
    if (approxAreaLabel.trim().length < 2) {
      setError("Enter your general neighbourhood/area (e.g. Ikeja, Lagos).");
      return;
    }
    if (exactAddress.trim().length < 5) {
      setError("Enter your exact address (revealed only after an artisan accepts).");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.set("trade", trade);
      fd.set("dispatchMode", dispatchMode);
      if (dispatchMode === "direct" && targetArtisanId) {
        fd.set("targetArtisanId", targetArtisanId);
      }
      fd.set("description", description.trim());
      fd.set("approxAreaLabel", approxAreaLabel.trim());
      fd.set("exactAddress", exactAddress.trim());
      fd.set("lat", String(coords.lat));
      fd.set("lng", String(coords.lng));
      fd.set("idempotencyKey", idemKeyRef.current);

      for (const file of photos.slice(0, MAX_JOB_PHOTOS)) {
        fd.append("photos", file);
      }

      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "X-Idempotency-Key": idemKeyRef.current },
        body: fd,
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        jobId?: string;
      };

      if (!res.ok || !data.jobId) {
        setError(data.error ?? "Could not send job request.");
        idemKeyRef.current = createIdemKey();
        return;
      }

      router.push(`/jobs/${data.jobId}`);
      router.refresh();
    } catch {
      setError("Network error while sending request. Safe to retry.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="luxury-card space-y-6 p-5 sm:p-7">
      {/* Step 1: Dispatch mode */}
      <div className="space-y-3">
        <div>
          <span className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
            STEP 01 • DISPATCH MODE
          </span>
          <label className="mt-1 block text-sm font-bold text-[var(--ink)]">
            How should we send this request?
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setDispatchMode("nearest_3")}
            className={`rounded-2xl border p-4 text-left transition ${
              dispatchMode === "nearest_3"
                ? "border-[var(--brand)] bg-[var(--brand-soft)] ring-1 ring-[var(--brand)]/30"
                : "border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--brand)]/40 hover:bg-[var(--surface-elevated)]"
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--ink)]">
              <Users className="h-4 w-4 text-[var(--brand)]" />
              Nearest 3 verified artisans
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
              Sends to 3 nearby Online artisans at once (60s per round, up to 3 rounds).
              First to accept wins.
            </p>
          </button>

          {targetArtisanId ? (
            <button
              type="button"
              onClick={() => setDispatchMode("direct")}
              className={`rounded-2xl border p-4 text-left transition ${
                dispatchMode === "direct"
                  ? "border-[var(--brand)] bg-[var(--brand-soft)] ring-1 ring-[var(--brand)]/30"
                  : "border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--brand)]/40 hover:bg-[var(--surface-elevated)]"
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--ink)]">
                <ShieldCheck className="h-4 w-4 text-[var(--brand)]" />
                Direct: {targetArtisanName ?? "Selected artisan"}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                Send this request exclusively to the verified artisan you picked.
              </p>
            </button>
          ) : null}
        </div>
      </div>

      {/* Step 2: Trade & Description */}
      <div className="space-y-4 border-t border-[var(--border)] pt-5">
        <span className="font-mono-tech block text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
          STEP 02 • TRADE &amp; SCOPE
        </span>

        <div>
          <label
            htmlFor="job-trade"
            className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
          >
            Trade needed
          </label>
          <select
            id="job-trade"
            value={trade}
            disabled={dispatchMode === "direct" && Boolean(targetArtisanId)}
            onChange={(e) => setTrade(e.target.value as ArtisanTrade)}
            className="luxury-input min-h-12 w-full px-3.5 text-sm font-medium disabled:opacity-60"
          >
            {TRADES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="job-desc"
            className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
          >
            What do you need done?
          </label>
          <textarea
            id="job-desc"
            rows={3}
            required
            maxLength={1000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Kitchen sink pipe is leaking under the cabinet and needs a replacement trap and seal."
            className="luxury-input w-full p-3.5 text-sm leading-relaxed"
          />
        </div>
      </div>

      {/* Step 3: Up to 3 Photos (EXIF stripped + compressed <= 300 KB) */}
      <div className="space-y-2 border-t border-[var(--border)] pt-5">
        <span className="font-mono-tech block text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
          STEP 03 • EVIDENCE PHOTOS
        </span>
        <label
          htmlFor="job-photos"
          className="block text-xs font-semibold text-[var(--ink)]"
        >
          Photos (optional, up to {MAX_JOB_PHOTOS})
        </label>
        <label className="flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3 text-xs text-[var(--ink-muted)] transition hover:border-[var(--brand)]/50 hover:bg-[var(--surface-elevated)]">
          <span className="flex min-w-0 items-center gap-2.5">
            <Camera className="h-4 w-4 shrink-0 text-[var(--brand)]" />
            <span className="truncate">
              {photos.length > 0
                ? `${photos.length} photo(s) selected: ${photos.map((p) => p.name).join(", ")}`
                : "Add up to 3 photos (EXIF stripped & compressed to ~300 KB)"}
            </span>
          </span>
          <input
            id="job-photos"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => handlePhotosChange(e.target.files)}
            className="sr-only"
          />
          <span className="shrink-0 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--brand)] shadow-xs">
            Choose
          </span>
        </label>
      </div>

      {/* Step 4: Location pin + General area + Private Exact Address */}
      <div className="space-y-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-mono-tech block text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
              STEP 04 • PRIVATE LOCATION
            </span>
            <span className="mt-1 flex items-center gap-1.5 text-sm font-bold text-[var(--ink)]">
              <MapPin className="h-4 w-4 text-[var(--brand)]" />
              Address &amp; Location Pin
            </span>
          </div>
          <button
            type="button"
            disabled={locating}
            onClick={handleUseGpsPin}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[var(--brand)] px-3.5 py-1.5 text-xs font-semibold text-[var(--brand-fg)] transition hover:bg-[var(--brand-dark)] disabled:opacity-60"
          >
            <Navigation className="h-3.5 w-3.5" />
            {locating ? "Pinning..." : "Use my GPS pin"}
          </button>
        </div>

        <select
          aria-label="Pick Nigerian area preset"
          defaultValue=""
          onChange={(e) => {
            const p = NIGERIA_CITY_PRESETS.find((item) => item.label === e.target.value);
            if (p) {
              setCoords({ lat: p.lat, lng: p.lng });
              if (!approxAreaLabel) setApproxAreaLabel(p.label);
            }
          }}
          className="luxury-input min-h-11 w-full px-3.5 text-xs font-medium"
        >
          <option value="" disabled>
            Or choose a Nigerian area pin...
          </option>
          {NIGERIA_CITY_PRESETS.map((p) => (
            <option key={p.label} value={p.label}>
              {p.label}
            </option>
          ))}
        </select>

        <p className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
          Approx. search pin (~100m): {roundCoordTo100m(coords.lat).toFixed(3)},{" "}
          {roundCoordTo100m(coords.lng).toFixed(3)}
        </p>

        <div>
          <label
            htmlFor="approxArea"
            className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
          >
            General area / neighbourhood (shown before acceptance)
          </label>
          <input
            id="approxArea"
            type="text"
            required
            value={approxAreaLabel}
            onChange={(e) => setApproxAreaLabel(e.target.value)}
            placeholder="e.g. Allen Avenue area, Ikeja, Lagos"
            className="luxury-input min-h-11 w-full px-3.5 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="exactAddress"
            className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
          >
            Exact street address &amp; gate instructions (HIDDEN until accepted)
          </label>
          <input
            id="exactAddress"
            type="text"
            required
            value={exactAddress}
            onChange={(e) => setExactAddress(e.target.value)}
            placeholder="e.g. Flat 3B, 14 Toyin Street, Ikeja (blue gate)"
            className="luxury-input min-h-11 w-full px-3.5 text-sm"
          />
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[var(--brand)]">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            Protected by row-level security: artisans cannot see your exact street address
            until they accept the job.
          </p>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-medium text-[var(--danger)]"
        >
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[var(--brand)] px-4 py-3 text-sm font-bold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)] active:scale-[0.99] disabled:opacity-60 sm:text-base"
      >
        {submitting
          ? "Compressing photos & notifying artisans..."
          : dispatchMode === "direct"
            ? "Send direct request"
            : "Send to nearest 3 verified artisans"}
      </button>
    </form>
  );
}
