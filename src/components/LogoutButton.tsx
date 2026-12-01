"use client";

import { useState } from "react";
import { signOut } from "firebase/auth";
import { LogOut } from "lucide-react";
import {
  getFirebaseAuth,
  isFirebaseClientConfigured,
} from "@/lib/firebase/client";

declare global {
  interface Window {
    __oniseSigningOut?: boolean;
  }
}

export const SIGNING_OUT_EVENT = "onise:signing-out";

let signingOutFlag = false;

/**
 * Sets a shared signing-out guard so background Firebase token listeners abort
 * before cookies are cleared and never race with the logout redirect.
 */
export function markSigningOut(value: boolean): void {
  signingOutFlag = value;
  if (typeof window !== "undefined") {
    window.__oniseSigningOut = value;
    if (value) {
      window.dispatchEvent(new Event(SIGNING_OUT_EVENT));
    }
  }
}

/** Returns true while a client-initiated sign-out is in progress. */
export function isSigningOut(): boolean {
  if (signingOutFlag) return true;
  if (typeof window !== "undefined" && window.__oniseSigningOut === true) {
    return true;
  }
  return false;
}

export function LogoutButton({ className = "" }: { className?: string }) {
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    if (loading) return;
    setLoading(true);
    markSigningOut(true);

    try {
      if (isFirebaseClientConfigured()) {
        await signOut(getFirebaseAuth()).catch(() => {});
      }
      await fetch("/api/auth/logout", {
        method: "POST",
        cache: "no-store",
        credentials: "same-origin",
      }).catch(() => {});
    } finally {
      window.location.assign("/login");
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      aria-label="Sign out"
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-semibold text-[var(--ink)] shadow-xs transition hover:border-[var(--danger)]/40 hover:bg-[var(--surface-elevated)] hover:text-[var(--danger)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)] disabled:cursor-not-allowed disabled:opacity-60 sm:px-3.5 ${className}`}
    >
      <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{loading ? "Signing out..." : "Sign out"}</span>
    </button>
  );
}
