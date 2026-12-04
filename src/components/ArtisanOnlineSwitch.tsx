"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MapPin, Radio, ShieldAlert, Sun } from "lucide-react";
import type { VerificationStatus } from "@/lib/constants";
import {
  HEARTBEAT_INTERVAL_MS,
  OFFLINE_TIMEOUT_MINUTES,
  roundCoordTo100m,
} from "@/lib/location";
import { formatLagosDateTime } from "@/lib/time";

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener?: (type: string, listener: () => void) => void;
}

interface ArtisanOnlineSwitchProps {
  verificationStatus: VerificationStatus;
  initialIsOnline: boolean;
  initialLastSeenAt: string | null;
  initialHasLocationConsent: boolean;
}

export function ArtisanOnlineSwitch({
  verificationStatus,
  initialIsOnline,
  initialLastSeenAt,
  initialHasLocationConsent,
}: ArtisanOnlineSwitchProps) {
  const isApproved = verificationStatus === "approved";

  const [isOnline, setIsOnline] = useState(isApproved && initialIsOnline);
  const [lastSeenAt, setLastSeenAt] = useState<string | null>(initialLastSeenAt);
  const [approxCoords, setApproxCoords] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [hasLocationConsent, setHasLocationConsent] = useState(initialHasLocationConsent);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [wakeLockSupported, setWakeLockSupported] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);
  const heartbeatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const releaseWakeLock = useCallback(async () => {
    if (wakeLockRef.current) {
      try {
        await wakeLockRef.current.release();
      } catch {
        // Ignore release errors
      }
      wakeLockRef.current = null;
    }
    setWakeLockActive(false);
  }, []);

  const acquireWakeLock = useCallback(async () => {
    if (typeof navigator === "undefined" || !("wakeLock" in navigator)) {
      setWakeLockSupported(false);
      setWakeLockActive(false);
      return;
    }
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: "screen") => Promise<WakeLockSentinelLike> };
      };
      const sentinel = await nav.wakeLock?.request("screen");
      if (sentinel) {
        wakeLockRef.current = sentinel;
        setWakeLockActive(true);
        sentinel.addEventListener?.("release", () => {
          setWakeLockActive(false);
        });
      }
    } catch {
      setWakeLockActive(false);
    }
  }, []);

  const requestBrowserCoords = useCallback((): Promise<{ lat: number; lng: number }> => {
    return new Promise((resolve, reject) => {
      if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
        reject(new Error("Your browser does not support GPS location."));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            lat: roundCoordTo100m(pos.coords.latitude),
            lng: roundCoordTo100m(pos.coords.longitude),
          });
        },
        (geoErr) => {
          if (geoErr.code === geoErr.PERMISSION_DENIED) {
            reject(
              new Error(
                "Browser location permission was denied. Please allow location access in your browser settings to go Online.",
              ),
            );
          } else {
            reject(
              new Error(
                "Could not read your GPS position. Move to an open area and try again.",
              ),
            );
          }
        },
        {
          enableHighAccuracy: false, // Battery-friendly; we only need ~100m accuracy
          timeout: 12_000,
          maximumAge: 30_000,
        },
      );
    });
  }, []);

  const sendHeartbeat = useCallback(async () => {
    try {
      let coords: { lat: number; lng: number } | undefined;
      try {
        coords = await requestBrowserCoords();
      } catch {
        // If one GPS read momentarily fails, server reuses last ~100m point
      }

      const res = await fetch("/api/artisan/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isOnline: true,
          ...(coords ? { lat: coords.lat, lng: coords.lng } : {}),
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        presence?: {
          is_online: boolean;
          last_seen_at: string;
          approx_lat: number | null;
          approx_lng: number | null;
        };
      };

      if (!res.ok) {
        setError(data.error ?? "Heartbeat failed.");
        setIsOnline(false);
        await releaseWakeLock();
        return;
      }

      if (data.presence) {
        setLastSeenAt(data.presence.last_seen_at);
        if (
          data.presence.approx_lat !== null &&
          data.presence.approx_lng !== null
        ) {
          setApproxCoords({
            lat: data.presence.approx_lat,
            lng: data.presence.approx_lng,
          });
        }
      }
    } catch {
      // Keep trying on next 60s interval
    }
  }, [requestBrowserCoords, releaseWakeLock]);

  // Manage 60-second heartbeat + Wake Lock while Online
  useEffect(() => {
    if (!isOnline) {
      if (heartbeatTimerRef.current) {
        clearInterval(heartbeatTimerRef.current);
        heartbeatTimerRef.current = null;
      }
      releaseWakeLock();
      return;
    }

    acquireWakeLock();
    heartbeatTimerRef.current = setInterval(() => {
      sendHeartbeat();
    }, HEARTBEAT_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        acquireWakeLock();
        sendHeartbeat();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      if (heartbeatTimerRef.current) {
        clearInterval(heartbeatTimerRef.current);
        heartbeatTimerRef.current = null;
      }
      document.removeEventListener("visibilitychange", handleVisibility);
      releaseWakeLock();
    };
  }, [isOnline, acquireWakeLock, releaseWakeLock, sendHeartbeat]);

  async function handleToggleOnline() {
    if (busy || !isApproved) return;
    setBusy(true);
    setError(null);

    try {
      if (isOnline) {
        const res = await fetch("/api/artisan/presence", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isOnline: false }),
        });
        if (!res.ok) {
          const data = (await res.json()) as { error?: string };
          setError(data.error ?? "Could not switch Offline.");
          return;
        }
        setIsOnline(false);
        await releaseWakeLock();
        return;
      }

      // 1. Ensure withdrawable 'location' consent is granted before reading GPS
      if (!hasLocationConsent) {
        const consentRes = await fetch("/api/consents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ consentType: "location", granted: true }),
        });
        if (!consentRes.ok) {
          setError("Could not record your location consent. Please try again.");
          return;
        }
        setHasLocationConsent(true);
      }

      // 2. Ask browser geolocation permission & round to ~100m
      const coords = await requestBrowserCoords();

      // 3. Go Online on server
      const res = await fetch("/api/artisan/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isOnline: true,
          lat: coords.lat,
          lng: coords.lng,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        presence?: {
          is_online: boolean;
          last_seen_at: string;
          approx_lat: number | null;
          approx_lng: number | null;
        };
      };

      if (!res.ok) {
        setError(data.error ?? "Could not go Online.");
        return;
      }

      setIsOnline(true);
      if (data.presence) {
        setLastSeenAt(data.presence.last_seen_at);
        if (
          data.presence.approx_lat !== null &&
          data.presence.approx_lng !== null
        ) {
          setApproxCoords({
            lat: data.presence.approx_lat,
            lng: data.presence.approx_lng,
          });
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not go Online right now. Please check GPS permission.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="luxury-card p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
              isOnline
                ? "border-[var(--brand)]/30 bg-[var(--brand-soft)] text-[var(--brand)]"
                : "border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--ink-muted)]"
            }`}
          >
            <Radio
              className={`h-4 w-4 ${isOnline ? "animate-pulse" : ""}`}
              aria-hidden="true"
            />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif-display text-xl font-semibold text-[var(--ink)]">
                Availability Status
              </h2>
              <span
                className={`font-mono-tech inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] ${
                  isOnline
                    ? "border-[var(--brand)]/30 bg-[var(--brand-soft)] text-[var(--brand)]"
                    : "border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--ink-muted)]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isOnline ? "bg-[var(--brand)]" : "bg-[var(--ink-muted)]"
                  }`}
                />
                {isOnline ? "Online" : "Offline"}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
              Online means the app is open. While Online, we send your approximate location
              (rounded to ~100 m, no history) every 60 seconds and keep your screen awake.
              You are automatically set Offline after {OFFLINE_TIMEOUT_MINUTES} minutes
              without a signal.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={!isApproved || busy}
          onClick={handleToggleOnline}
          className={`min-h-11 shrink-0 rounded-xl px-5 py-2.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
            isOnline
              ? "border border-[var(--danger)]/35 bg-[var(--danger)]/10 text-[var(--danger)] hover:bg-[var(--danger)]/15"
              : "bg-[var(--brand)] text-[var(--brand-fg)] shadow-xs hover:bg-[var(--brand-dark)]"
          }`}
        >
          {busy
            ? "Updating..."
            : isOnline
              ? "Go Offline"
              : "Go Online"}
        </button>
      </div>

      {!isApproved ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] p-3.5 text-xs text-[var(--ink)]">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]"
            aria-hidden="true"
          />
          <p>
            Only <strong>approved</strong> artisans can go Online. Your current
            verification status is{" "}
            <strong className="capitalize text-[var(--accent)]">{verificationStatus}</strong>.
          </p>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-[var(--danger)]/35 bg-[var(--danger)]/10 px-3.5 py-2.5 text-xs text-[var(--danger)]"
        >
          {error}
        </div>
      ) : null}

      {isApproved ? (
        <div className="mt-4 grid gap-2.5 border-t border-[var(--border)] pt-4 text-xs sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
            <span className="font-mono-tech flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              <MapPin className="h-3.5 w-3.5 text-[var(--brand)]" aria-hidden="true" />
              Approx. point (~100m)
            </span>
            <p className="font-mono-tech mt-1.5 font-semibold text-[var(--ink)]">
              {approxCoords
                ? `${approxCoords.lat.toFixed(3)}, ${approxCoords.lng.toFixed(3)}`
                : "Not active"}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
            <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              Last signal (Lagos)
            </span>
            <p className="mt-1.5 font-semibold text-[var(--ink)]">
              {formatLagosDateTime(lastSeenAt)}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
            <span className="font-mono-tech flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              <Sun className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              Screen Wake Lock
            </span>
            <p className="mt-1.5 font-semibold text-[var(--ink)]">
              {!isOnline
                ? "Inactive"
                : wakeLockActive
                  ? "Screen kept awake"
                  : wakeLockSupported
                    ? "Waiting for focus"
                    : "Not supported on browser"}
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
