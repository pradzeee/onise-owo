"use client";

import { useEffect } from "react";
import { onIdTokenChanged } from "firebase/auth";
import {
  getFirebaseAuth,
  isFirebaseClientConfigured,
} from "@/lib/firebase/client";
import { isSigningOut, SIGNING_OUT_EVENT } from "./LogoutButton";

/**
 * Keeps the server-side HTTP-only Firebase ID token cookie synchronized
 * whenever the Firebase SDK refreshes the user's 1-hour JWT in the background.
 * Aborts immediately when sign-out is initiated so cleared cookies are never restored.
 */
export function FirebaseTokenSync() {
  useEffect(() => {
    if (!isFirebaseClientConfigured()) return;

    let active = true;
    let controller: AbortController | null = null;

    function handleSigningOut() {
      controller?.abort();
      controller = null;
    }

    window.addEventListener(SIGNING_OUT_EVENT, handleSigningOut);

    const auth = getFirebaseAuth();
    const unsubscribe = onIdTokenChanged(auth, async (user) => {
      if (!active || !user || isSigningOut()) return;

      controller?.abort();
      const nextController = new AbortController();
      controller = nextController;

      try {
        const idToken = await user.getIdToken();
        if (!active || isSigningOut() || nextController.signal.aborted) return;

        await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken, mode: "refresh" }),
          signal: nextController.signal,
          cache: "no-store",
        });
      } catch {
        // Ignore silent background sync errors or intentional aborts during sign-out
      } finally {
        if (controller === nextController) {
          controller = null;
        }
      }
    });

    return () => {
      active = false;
      controller?.abort();
      controller = null;
      window.removeEventListener(SIGNING_OUT_EVENT, handleSigningOut);
      unsubscribe();
    };
  }, []);

  return null;
}
