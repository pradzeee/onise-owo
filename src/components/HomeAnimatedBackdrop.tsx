"use client";

import { useEffect, useRef } from "react";

/**
 * Full-viewport atmospheric canvas for the homescreen featuring drifting aurora
 * orbs, an interactive desktop pointer spotlight, architectural PostGIS grid,
 * rotating 10 km geospatial radar rings with pulsing artisan beacons, and grain.
 */
export function HomeAnimatedBackdrop() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof window === "undefined") return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(pointer: fine)");
    if (reducedMotion.matches || !finePointer.matches) {
      return;
    }

    let rafId = 0;
    let latestX = 0;
    let latestY = 0;

    function flushPointer() {
      rafId = 0;
      if (!el) return;
      el.style.setProperty("--mx", `${latestX}px`);
      el.style.setProperty("--my", `${latestY}px`);
    }

    function onPointerMove(event: PointerEvent) {
      latestX = event.clientX;
      latestY = event.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(flushPointer);
      }
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* 1. Interactive Cursor Spotlight */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          background:
            "radial-gradient(560px circle at var(--mx, 72%) var(--my, 24%), var(--glow-accent), transparent 62%)",
        }}
      />

      {/* 2. Three Drifting Aurora Orbs */}
      <div
        className="animate-aurora-a absolute -right-28 -top-24 h-[34rem] w-[34rem] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle at center, var(--glow-accent) 0%, transparent 70%)",
        }}
      />
      <div
        className="animate-aurora-b absolute -left-32 top-1/4 h-[32rem] w-[32rem] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle at center, var(--glow-brand) 0%, transparent 72%)",
        }}
      />
      <div
        className="animate-aurora-c absolute -bottom-32 right-1/4 h-[28rem] w-[28rem] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle at center, var(--glow-brand) 0%, var(--glow-accent) 45%, transparent 75%)",
        }}
      />

      {/* 3. Architectural Coordinate Grid */}
      <div className="home-grid-pattern absolute inset-0" />

      {/* 4. Diagonal Ambient Specular Sheen */}
      <div
        className="animate-sheen-sweep absolute -inset-x-1/4 -top-1/2 h-[140%] opacity-35"
        style={{
          background:
            "linear-gradient(105deg, transparent 35%, var(--glow-brand) 48%, var(--glow-accent) 52%, transparent 65%)",
        }}
      />

      {/* 5. Animated Geospatial 10 km Radar & Verified Artisan Beacons */}
      <svg
        viewBox="0 0 800 800"
        className="absolute -right-40 -top-24 h-[44rem] w-[44rem] opacity-75 sm:-right-20 sm:-top-16 sm:h-[52rem] sm:w-[52rem]"
        fill="none"
      >
        <defs>
          <radialGradient id="onise-radar-sweep" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.16" />
            <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Rotating Radar Sweep Wedge */}
        <g className="animate-radar-spin">
          <path
            d="M400 400 L400 80 A320 320 0 0 1 660 218 Z"
            fill="url(#onise-radar-sweep)"
          />
          <line
            x1="400"
            y1="400"
            x2="400"
            y2="80"
            stroke="var(--brand)"
            strokeOpacity="0.24"
            strokeWidth="1"
          />
        </g>

        {/* Concentric 10 km Rings */}
        <circle
          cx="400"
          cy="400"
          r="140"
          stroke="currentColor"
          className="text-[var(--border)]"
          strokeDasharray="4 6"
          strokeWidth="1"
        />
        <circle
          cx="400"
          cy="400"
          r="230"
          stroke="currentColor"
          className="text-[var(--border)]"
          strokeDasharray="6 8"
          strokeWidth="1"
        />
        <circle
          cx="400"
          cy="400"
          r="320"
          stroke="currentColor"
          className="text-[var(--border)]"
          strokeDasharray="3 9"
          strokeWidth="1"
        />

        {/* Beacon 1 — Emerald Artisan */}
        <g transform="translate(290, 260)">
          <circle
            r="10"
            fill="var(--brand)"
            fillOpacity="0.35"
            className="animate-beacon-pulse"
          />
          <circle r="4" fill="var(--brand)" />
        </g>

        {/* Beacon 2 — Gold Accent Artisan */}
        <g transform="translate(555, 295)">
          <circle
            r="10"
            fill="var(--accent)"
            fillOpacity="0.35"
            className="animate-beacon-pulse"
            style={{ animationDelay: "1.1s" }}
          />
          <circle r="4" fill="var(--accent)" />
        </g>

        {/* Beacon 3 — Emerald Outer Grid Artisan */}
        <g transform="translate(470, 560)">
          <circle
            r="10"
            fill="var(--brand)"
            fillOpacity="0.35"
            className="animate-beacon-pulse"
            style={{ animationDelay: "2.1s" }}
          />
          <circle r="4" fill="var(--brand)" />
        </g>
      </svg>

      {/* 6. Micro Film Grain Overlay */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.025] dark:opacity-[0.04]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id="onise-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.8"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#onise-grain)" />
      </svg>
    </div>
  );
}
