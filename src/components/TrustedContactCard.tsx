"use client";

import { useEffect, useState } from "react";
import { Shield, Trash2 } from "lucide-react";

export function TrustedContactCard() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [savedMasked, setSavedMasked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/trusted-contact")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.contact) {
          setName(data.contact.contactName);
          setPhone(data.contact.contactPhone);
          setSavedMasked(data.contact.maskedPhone);
        }
      })
      .catch(() => {});
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/trusted-contact", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contactName: name, contactPhone: phone }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        contact?: { maskedPhone: string };
      };
      if (!res.ok) {
        setError(data.error ?? "Could not save trusted contact.");
        return;
      }
      setSavedMasked(data.contact?.maskedPhone ?? null);
      setMessage("Trusted contact saved for Share Job & SOS safety alerts.");
    } catch {
      setError("Network error saving contact.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (busy) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await fetch("/api/trusted-contact", { method: "DELETE" });
      setName("");
      setPhone("");
      setSavedMasked(null);
      setMessage("Trusted contact removed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="luxury-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--brand)]/20 bg-[var(--brand-soft)] text-[var(--brand)]">
            <Shield className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif-display text-xl font-semibold text-[var(--ink)]">
                Safety Trusted Contact
              </h2>
              {savedMasked ? (
                <span className="font-mono-tech rounded-full border border-[var(--brand)]/25 bg-[var(--brand-soft)] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--brand)]">
                  {savedMasked}
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
              When you tap <strong className="text-[var(--ink)]">Share job</strong> or{" "}
              <strong className="text-[var(--ink)]">SOS</strong> on an active job, we
              notify this trusted person by SMS and let you call them in one tap.
            </p>
          </div>
        </div>

        {savedMasked ? (
          <button
            type="button"
            disabled={busy}
            onClick={handleDelete}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-2.5 py-1.5 text-xs font-semibold text-[var(--danger)] transition hover:bg-[var(--danger)]/15 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Remove
          </button>
        ) : null}
      </div>

      <form onSubmit={handleSave} className="mt-4 grid gap-3 sm:grid-cols-3">
        <input
          type="text"
          required
          aria-label="Trusted contact name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Contact name (e.g. Tunde)"
          className="luxury-input min-h-11 px-3.5 text-sm"
        />
        <input
          type="tel"
          required
          aria-label="Trusted contact phone number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="0803 123 4567"
          className="luxury-input min-h-11 px-3.5 text-sm"
        />
        <button
          type="submit"
          disabled={busy}
          className="min-h-11 rounded-xl bg-[var(--brand)] px-4 text-xs font-bold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)] disabled:opacity-50"
        >
          {busy ? "Saving..." : savedMasked ? "Update contact" : "Save contact"}
        </button>
      </form>

      {error ? (
        <p role="alert" className="mt-2.5 text-xs font-medium text-[var(--danger)]">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="mt-2.5 text-xs font-medium text-[var(--brand)]">{message}</p>
      ) : null}
    </section>
  );
}
