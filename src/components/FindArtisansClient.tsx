"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Compass,
  MapPin,
  Navigation,
  ShieldCheck,
  Star,
} from "lucide-react";
import { TRADES, type ArtisanTrade, type NearbyArtisanResult } from "@/lib/constants";
import {
  DEFAULT_NIGERIA_CENTER,
  DISCOVERY_RADIUS_METERS,
  NIGERIA_CITY_PRESETS,
  formatDistanceMeters,
  roundCoordTo100m,
} from "@/lib/location";

const NearbyArtisansMap = dynamic(
  () => import("./NearbyArtisansMap").then((m) => m.NearbyArtisansMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-72 w-full items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] font-mono-tech text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)] sm:h-80">
        Loading OpenStreetMap...
      </div>
    ),
  },
);

export function FindArtisansClient({
  initialTrade = "plumber",
}: {
  initialTrade?: ArtisanTrade;
}) {
  const [trade, setTrade] = useState<ArtisanTrade>(initialTrade);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationLabel, setLocationLabel] = useState<string>("");
  const [artisans, setArtisans] = useState<NearbyArtisanResult[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeTradeMeta = TRADES.find((t) => t.id === trade);

  const fetchNearby = useCallback(
    async (nextTrade: ArtisanTrade, targetCoords: { lat: number; lng: number }) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          trade: nextTrade,
          lat: String(roundCoordTo100m(targetCoords.lat)),
          lng: String(roundCoordTo100m(targetCoords.lng)),
          radius: String(DISCOVERY_RADIUS_METERS),
        });

        const res = await fetch(`/api/artisans/nearby?${params.toString()}`);
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          artisans?: NearbyArtisanResult[];
        };

        if (!res.ok) {
          setError(data.error ?? "Could not load nearby artisans.");
          setArtisans([]);
          return;
        }

        setArtisans(data.artisans ?? []);
      } catch {
        setError("Network error searching nearby artisans.");
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  // Re-fetch automatically when trade or coordinates change
  useEffect(() => {
    if (!coords) return;
    fetchNearby(trade, coords);
  }, [trade, coords, fetchNearby]);

  async function handleRequestBrowserLocation() {
    if (locating) return;
    setLocating(true);
    setError(null);

    try {
      // 1. Save withdrawable 'location' consent
      await fetch("/api/consents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consentType: "location", granted: true }),
      }).catch(() => {});

      if (!("geolocation" in navigator)) {
        setError("Your browser does not support GPS. Pick a Nigerian area below instead.");
        return;
      }

      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 12_000,
          maximumAge: 60_000,
        });
      });

      const rounded = {
        lat: roundCoordTo100m(pos.coords.latitude),
        lng: roundCoordTo100m(pos.coords.longitude),
      };
      setCoords(rounded);
      setLocationLabel(
        `Your GPS area (${rounded.lat.toFixed(3)}, ${rounded.lng.toFixed(3)})`,
      );
    } catch {
      setError(
        "Browser location permission was denied or unavailable. Choose an area preset below to browse nearby artisans.",
      );
    } finally {
      setLocating(false);
    }
  }

  function handleSelectPreset(preset: (typeof NIGERIA_CITY_PRESETS)[number]) {
    setError(null);
    setCoords({ lat: preset.lat, lng: preset.lng });
    setLocationLabel(preset.label);
  }

  return (
    <div className="space-y-5">
      {/* Trade selector */}
      <section className="luxury-card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
            STEP 01 • PICK A TRADE
          </p>
          {activeTradeMeta ? (
            <span className="text-xs text-[var(--ink-muted)]">
              {activeTradeMeta.description}
            </span>
          ) : null}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {TRADES.map((t) => {
            const active = trade === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTrade(t.id)}
                className={`min-h-10 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "border border-[var(--brand)] bg-[var(--brand)] text-[var(--brand-fg)] shadow-xs"
                    : "border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--ink)] hover:border-[var(--brand)]/40 hover:bg-[var(--surface-elevated)]"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Location permission step */}
      <section className="luxury-card p-5">
        <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
          STEP 02 • SEARCH AREA (WITHIN 10 KM)
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
          We ask browser permission before reading your location and round it to ~100 m
          with no location history stored.
        </p>

        <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={locating}
            onClick={handleRequestBrowserLocation}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-xs font-bold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)] active:scale-[0.98] disabled:opacity-60"
          >
            <Navigation className="h-4 w-4" />
            {locating ? "Getting location..." : "Use my current location"}
          </button>

          <select
            aria-label="Or pick a Nigerian city area"
            defaultValue=""
            onChange={(e) => {
              const found = NIGERIA_CITY_PRESETS.find((p) => p.label === e.target.value);
              if (found) handleSelectPreset(found);
            }}
            className="luxury-input min-h-11 px-3.5 text-xs font-medium"
          >
            <option value="" disabled>
              Or pick an area in Nigeria...
            </option>
            {NIGERIA_CITY_PRESETS.map((preset) => (
              <option key={preset.label} value={preset.label}>
                {preset.label}
              </option>
            ))}
          </select>
        </div>

        {locationLabel ? (
          <div className="mt-3.5 inline-flex items-center gap-2 rounded-xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] px-3.5 py-2 text-xs text-[var(--brand)]">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>
              Searching within <span className="font-mono-tech font-semibold">10 km</span>{" "}
              of <strong className="text-[var(--ink)]">{locationLabel}</strong>
            </span>
          </div>
        ) : null}
      </section>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-medium text-[var(--danger)]"
        >
          {error}
        </div>
      ) : null}

      {/* Map + Results */}
      {coords ? (
        <>
          <NearbyArtisansMap
            center={coords ?? DEFAULT_NIGERIA_CENTER}
            artisans={artisans}
            selectedArtisanId={selectedId}
            onSelectArtisan={setSelectedId}
          />

          <section className="space-y-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-serif-display text-xl font-semibold text-[var(--ink)] sm:text-2xl">
                Verified Online Artisans{" "}
                <span className="font-mono-tech text-sm font-semibold text-[var(--brand)]">
                  ({artisans.length})
                </span>
              </h2>
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                Sorted by distance • rating
              </span>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] p-3.5 text-xs">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]" />
              <div className="flex flex-1 flex-wrap items-center justify-between gap-2.5">
                <p className="leading-relaxed text-[var(--ink)]">
                  Artisan phone numbers and your exact address stay hidden until a job is
                  accepted.
                </p>
                {artisans.length > 0 ? (
                  <Link
                    href={`/jobs/new?trade=${encodeURIComponent(trade)}&lat=${coords.lat}&lng=${coords.lng}&area=${encodeURIComponent(locationLabel)}`}
                    className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[var(--brand)] px-3.5 py-1.5 text-xs font-bold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)]"
                  >
                    Request nearest 3
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ) : null}
              </div>
            </div>

            {loading ? (
              <div className="luxury-card p-7 text-center text-sm text-[var(--ink-muted)]">
                Searching verified artisans within 10 km...
              </div>
            ) : artisans.length === 0 ? (
              <div className="luxury-card p-7 text-center text-sm text-[var(--ink-muted)]">
                No verified, Online{" "}
                <strong className="capitalize text-[var(--ink)]">
                  {trade.replace("_", " ")}s
                </strong>{" "}
                found within 10 km right now. Try another trade or area.
              </div>
            ) : (
              <div className="space-y-3">
                {artisans.map((artisan) => {
                  const initials = artisan.full_name
                    .split(" ")
                    .map((s) => s[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                  const isSelected = selectedId === artisan.artisan_id;

                  return (
                    <article
                      key={artisan.artisan_id}
                      onClick={() => setSelectedId(artisan.artisan_id)}
                      className={`luxury-card flex cursor-pointer items-center gap-3.5 p-4 transition sm:p-5 ${
                        isSelected
                          ? "border-[var(--brand)] ring-2 ring-[var(--brand)]/20"
                          : "hover:border-[var(--brand)]/40"
                      }`}
                    >
                      {artisan.photo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={artisan.photo_url}
                          alt={artisan.full_name}
                          className="h-14 w-14 shrink-0 rounded-full border border-[var(--border)] object-cover"
                        />
                      ) : (
                        <div className="font-serif-display flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[var(--brand)]/25 bg-[var(--brand-soft)] text-base font-semibold text-[var(--brand)]">
                          {initials}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <h3 className="truncate text-sm font-bold text-[var(--ink)] sm:text-base">
                              {artisan.full_name}
                            </h3>
                            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--brand)]/25 bg-[var(--brand-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--brand)]">
                              <ShieldCheck className="h-3 w-3" />
                              Verified
                            </span>
                          </div>

                          <span className="font-mono-tech inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink)]">
                            {formatDistanceMeters(artisan.distance_meters)}
                          </span>
                        </div>

                        <p className="mt-1 text-xs text-[var(--ink-muted)]">
                          {artisan.work_area}
                        </p>

                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs">
                            <Star className="h-3.5 w-3.5 fill-[var(--accent)] text-[var(--accent)]" />
                            {artisan.rating_count > 0 ? (
                              <span className="font-mono-tech font-semibold text-[var(--accent)]">
                                {artisan.rating_avg.toFixed(1)}{" "}
                                <span className="font-sans font-normal text-[var(--ink-muted)]">
                                  ({artisan.rating_count} reviews)
                                </span>
                              </span>
                            ) : (
                              <span className="text-[var(--ink-muted)]">
                                New verified artisan
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <Link
                              href={`/artisans/${encodeURIComponent(artisan.artisan_id)}`}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex min-h-9 items-center rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-elevated)]"
                            >
                              Profile
                            </Link>
                            <Link
                              href={`/jobs/new?trade=${encodeURIComponent(trade)}&lat=${coords.lat}&lng=${coords.lng}&area=${encodeURIComponent(locationLabel)}&artisanId=${encodeURIComponent(artisan.artisan_id)}&artisanName=${encodeURIComponent(artisan.full_name)}`}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex min-h-9 items-center rounded-xl border border-[var(--brand)]/40 bg-[var(--brand-soft)] px-3.5 py-1.5 text-xs font-bold text-[var(--brand)] transition hover:bg-[var(--brand)] hover:text-[var(--brand-fg)]"
                            >
                              Request
                            </Link>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      ) : (
        <div className="luxury-card border-dashed p-8 text-center">
          <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--accent)]">
            <Compass className="h-5 w-5" />
          </span>
          <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
            Tap <strong className="text-[var(--ink)]">Use my current location</strong> or
            select a Nigerian area above to see verified, Online artisans within 10 km.
          </p>
        </div>
      )}
    </div>
  );
}
