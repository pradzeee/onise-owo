"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  ExternalLink,
  Landmark,
  ScanFace,
  ShieldCheck,
  Upload,
  UserCheck,
} from "lucide-react";
import { TRADES, type ArtisanTrade } from "@/lib/constants";
import { NIGERIAN_BANKS } from "@/lib/banks";

interface ArtisanOnboardingFormProps {
  initialFullName?: string;
  initialTrade?: ArtisanTrade;
  initialBio?: string;
  initialWorkArea?: string;
}

function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `art-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const STEPS = [
  { num: 1 as const, code: "01", label: "Profile & Payout" },
  { num: 2 as const, code: "02", label: "Biometric Consent" },
  { num: 3 as const, code: "03", label: "NIN & Live Selfie" },
];

export function ArtisanOnboardingForm({
  initialFullName = "",
  initialTrade = "plumber",
  initialBio = "",
  initialWorkArea = "",
}: ArtisanOnboardingFormProps) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Profile, Guarantor, Payout Bank
  const [fullName, setFullName] = useState(initialFullName);
  const [trade, setTrade] = useState<ArtisanTrade>(initialTrade);
  const [bio, setBio] = useState(initialBio);
  const [workArea, setWorkArea] = useState(initialWorkArea);
  const [profilePhoto, setProfilePhoto] = useState<File | null>(null);
  const [guarantorName, setGuarantorName] = useState("");
  const [guarantorPhone, setGuarantorPhone] = useState("");
  const [bankCode, setBankCode] = useState(NIGERIAN_BANKS[6]?.code ?? "058");
  const [accountNumber, setAccountNumber] = useState("");

  // Step 2: Explicit face-matching consent
  const [faceConsentAccepted, setFaceConsentAccepted] = useState(false);

  // Step 3: NIN + Live Selfie
  const [nin, setNin] = useState("");
  const [selfie, setSelfie] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<{
    providerStatus: string;
    livenessPassed: boolean;
    faceMatchPassed: boolean;
    devGuarantorLink?: string;
  } | null>(null);

  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());

  function validateStep1(): string | null {
    if (fullName.trim().length < 2) return "Enter your full legal name.";
    if (!profilePhoto) return "Upload a clear profile photo.";
    if (bio.trim().length < 10) return "Write a short bio (at least 10 characters).";
    if (workArea.trim().length < 2) return "Enter your main work area (e.g. Ikeja, Lagos).";
    if (guarantorName.trim().length < 2) return "Enter your guarantor's full name.";
    if (guarantorPhone.replace(/\D/g, "").length < 10) {
      return "Enter your guarantor's valid Nigerian mobile number.";
    }
    if (!/^\d{10}$/.test(accountNumber.replace(/\s+/g, ""))) {
      return "Enter a valid 10-digit Nigerian bank account number (NUBAN).";
    }
    return null;
  }

  function handleNextFromStep1() {
    const err = validateStep1();
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep(2);
  }

  function handleNextFromStep2() {
    if (!faceConsentAccepted) {
      setError(
        "Please read and confirm your explicit consent for NIN face matching and liveness verification.",
      );
      return;
    }
    setError(null);
    setStep(3);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const cleanNin = nin.replace(/[\s-]/g, "").trim();
    if (!/^\d{11}$/.test(cleanNin)) {
      setError("Enter a valid 11-digit NIN.");
      return;
    }
    if (!selfie) {
      setError("Take or upload a clear live selfie for face matching.");
      return;
    }
    if (!profilePhoto) {
      setError("Profile photo is required.");
      setStep(1);
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.set("fullName", fullName.trim());
      fd.set("trade", trade);
      fd.set("bio", bio.trim());
      fd.set("workArea", workArea.trim());
      fd.set("nin", cleanNin);
      fd.set("guarantorName", guarantorName.trim());
      fd.set("guarantorPhone", guarantorPhone.trim());
      fd.set("bankCode", bankCode);
      fd.set("accountNumber", accountNumber.replace(/\s+/g, "").trim());
      fd.set("faceMatchingConsentAccepted", "true");
      fd.set("idempotencyKey", idempotencyKeyRef.current);
      fd.set("profilePhoto", profilePhoto);
      fd.set("selfie", selfie);

      const res = await fetch("/api/artisan/onboarding", {
        method: "POST",
        headers: {
          "X-Idempotency-Key": idempotencyKeyRef.current,
        },
        body: fd,
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        verification?: {
          providerStatus: string;
          livenessPassed: boolean;
          faceMatchPassed: boolean;
        };
        devGuarantorLink?: string;
      };

      if (!res.ok) {
        setError(data.error ?? "Verification submission failed. Please review your details.");
        // Rotate idempotency key on hard validation/conflict errors so corrected retry succeeds
        idempotencyKeyRef.current = createIdempotencyKey();
        return;
      }

      // Immediately clear sensitive fields from memory
      setNin("");
      setAccountNumber("");
      setSuccessData({
        providerStatus: data.verification?.providerStatus ?? "pending",
        livenessPassed: Boolean(data.verification?.livenessPassed),
        faceMatchPassed: Boolean(data.verification?.faceMatchPassed),
        devGuarantorLink: data.devGuarantorLink,
      });
      router.refresh();
    } catch {
      setError("Network error while submitting. Your request is safe to retry.");
    } finally {
      setSubmitting(false);
    }
  }

  if (successData) {
    return (
      <section className="luxury-card space-y-5 p-6 sm:p-8">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--brand)]/30 bg-[var(--brand-soft)] text-[var(--brand)]">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--brand)]">
              SUBMISSION RECEIVED
            </p>
            <h2 className="font-serif-display mt-1 text-2xl font-semibold text-[var(--ink)]">
              Verification application submitted
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
              Your profile is now <strong className="text-[var(--ink)]">pending admin review</strong>. Your NIN and bank
              details were not stored on our servers.
            </p>
          </div>
        </div>

        <div className="grid gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 text-xs sm:grid-cols-2">
          <div>
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              NIN + Face Match &amp; Liveness
            </p>
            <p className="mt-1.5 text-sm font-semibold capitalize text-[var(--ink)]">
              {successData.providerStatus}{" "}
              <span className="text-[var(--brand)]">
                {successData.providerStatus === "passed" ? "✓" : "✗"}
              </span>
            </p>
          </div>
          <div>
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              Guarantor Confirmation SMS
            </p>
            <p className="mt-1.5 text-sm font-semibold text-[var(--accent)]">
              Sent — awaiting guarantor OTP
            </p>
          </div>
        </div>

        {successData.devGuarantorLink ? (
          <div className="rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] p-4 text-xs text-[var(--ink)]">
            <p className="font-semibold text-[var(--accent)]">
              Local dev mode — Guarantor confirmation link
            </p>
            <p className="mt-1 text-[var(--ink-muted)]">
              Because <code className="font-mono text-[var(--ink)]">APP_SMS_PROVIDER=dev_mock</code>, open
              this link directly to test the guarantor privacy notice + OTP confirmation flow:
            </p>
            <a
              href={successData.devGuarantorLink}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1.5 font-semibold text-[var(--brand)] underline break-all"
            >
              {successData.devGuarantorLink}
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-3 pt-1">
          <Link
            href="/dashboard"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--brand)] px-5 py-2.5 text-sm font-semibold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)]"
          >
            Back to dashboard
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="luxury-card p-6 sm:p-8">
      {/* 3-Step Verification Stepper */}
      <nav aria-label="Verification progress" className="mb-7">
        <ol className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {STEPS.map((item) => {
            const isCurrent = step === item.num;
            const isCompleted = step > item.num;
            return (
              <li
                key={item.num}
                aria-current={isCurrent ? "step" : undefined}
                className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                  isCurrent
                    ? "border-[var(--brand)] bg-[var(--brand)] text-[var(--brand-fg)] shadow-xs"
                    : isCompleted
                      ? "border-[var(--brand)]/30 bg-[var(--brand-soft)] text-[var(--brand)]"
                      : "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--ink-muted)]"
                }`}
              >
                <span
                  className={`font-mono-tech flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                    isCurrent
                      ? "bg-[var(--brand-fg)]/15 text-[var(--brand-fg)]"
                      : isCompleted
                        ? "bg-[var(--brand)] text-[var(--brand-fg)]"
                        : "border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)]"
                  }`}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : item.code}
                </span>
                <span className="truncate text-xs font-semibold">{item.label}</span>
              </li>
            );
          })}
        </ol>
      </nav>

      {error ? (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-[var(--danger)]/35 bg-[var(--danger)]/10 px-4 py-3 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      ) : null}

      {/* STEP 1: Profile, Guarantor, Bank Payout */}
      {step === 1 ? (
        <div className="space-y-6">
          <div className="space-y-4">
            <div>
              <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
                STEP 01A — CRAFT IDENTITY
              </p>
              <h2 className="font-serif-display mt-0.5 text-2xl font-semibold text-[var(--ink)]">
                Your Artisan Profile
              </h2>
            </div>

            <div>
              <label
                htmlFor="fullName"
                className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
              >
                Full name (matches your NIN)
              </label>
              <input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Adebayo Okafor"
                className="luxury-input min-h-12 w-full px-3.5 text-sm sm:text-base"
              />
            </div>

            <div>
              <label
                htmlFor="profilePhoto"
                className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
              >
                Profile photo (shown to customers)
              </label>
              <label
                htmlFor="profilePhoto"
                className="flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3 text-sm text-[var(--ink-muted)] transition hover:border-[var(--brand)]/50 hover:bg-[var(--surface-elevated)]"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Upload className="h-4 w-4 shrink-0 text-[var(--brand)]" aria-hidden="true" />
                  <span className="truncate font-medium text-[var(--ink)]">
                    {profilePhoto
                      ? profilePhoto.name
                      : "Choose JPEG, PNG, or WebP (max 2 MB)"}
                  </span>
                </span>
                <input
                  id="profilePhoto"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setProfilePhoto(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />
                <span className="shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--brand)]">
                  {profilePhoto ? "Change" : "Select"}
                </span>
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="trade"
                  className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
                >
                  Trade
                </label>
                <select
                  id="trade"
                  value={trade}
                  onChange={(e) => setTrade(e.target.value as ArtisanTrade)}
                  className="luxury-input min-h-12 w-full px-3.5 text-sm sm:text-base"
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
                  htmlFor="workArea"
                  className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
                >
                  Primary work area
                </label>
                <input
                  id="workArea"
                  type="text"
                  required
                  value={workArea}
                  onChange={(e) => setWorkArea(e.target.value)}
                  placeholder="e.g. Ikeja, Lagos or Wuse, Abuja"
                  className="luxury-input min-h-12 w-full px-3.5 text-sm sm:text-base"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="bio"
                className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
              >
                Short bio (experience &amp; specialties)
              </label>
              <textarea
                id="bio"
                rows={3}
                maxLength={500}
                required
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="e.g. 8 years fixing home plumbing, boreholes, water heaters, and bathroom fittings across Ikeja and Surulere."
                className="luxury-input w-full p-3.5 text-sm leading-relaxed"
              />
            </div>
          </div>

          <hr className="border-[var(--border)]" />

          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
              <h2 className="font-serif-display text-xl font-semibold text-[var(--ink)]">
                Guarantor Details
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
              We&apos;ll send your guarantor an SMS link with a short privacy notice so they
              can confirm your identity with a one-time code.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="guarantorName"
                  className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
                >
                  Guarantor full name
                </label>
                <input
                  id="guarantorName"
                  type="text"
                  required
                  value={guarantorName}
                  onChange={(e) => setGuarantorName(e.target.value)}
                  placeholder="e.g. Chinedu Eze"
                  className="luxury-input min-h-12 w-full px-3.5 text-sm sm:text-base"
                />
              </div>
              <div>
                <label
                  htmlFor="guarantorPhone"
                  className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
                >
                  Guarantor Nigerian mobile
                </label>
                <input
                  id="guarantorPhone"
                  type="tel"
                  inputMode="tel"
                  required
                  value={guarantorPhone}
                  onChange={(e) => setGuarantorPhone(e.target.value)}
                  placeholder="0803 987 6543"
                  className="luxury-input min-h-12 w-full px-3.5 text-sm sm:text-base"
                />
              </div>
            </div>
          </div>

          <hr className="border-[var(--border)]" />

          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Landmark className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
              <h2 className="font-serif-display text-xl font-semibold text-[var(--ink)]">
                Bank Account for Payouts
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
              Sent securely to Paystack to register your payout recipient code.{" "}
              <strong className="text-[var(--ink)]">
                We never store your bank account details.
              </strong>
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="bankCode"
                  className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
                >
                  Bank
                </label>
                <select
                  id="bankCode"
                  value={bankCode}
                  onChange={(e) => setBankCode(e.target.value)}
                  className="luxury-input min-h-12 w-full px-3.5 text-sm sm:text-base"
                >
                  {NIGERIAN_BANKS.map((bank) => (
                    <option key={bank.code} value={bank.code}>
                      {bank.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="accountNumber"
                  className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
                >
                  10-digit account number (NUBAN)
                </label>
                <input
                  id="accountNumber"
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={accountNumber}
                  onChange={(e) =>
                    setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 10))
                  }
                  placeholder="0123456789"
                  className="luxury-input font-mono-tech min-h-12 w-full px-3.5 text-sm tracking-widest sm:text-base"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNextFromStep1}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)] active:scale-[0.99]"
          >
            Continue to Biometric Consent
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* STEP 2: Explicit Biometric Face Matching Consent Screen (BEFORE NIN check) */}
      {step === 2 ? (
        <div className="space-y-5">
          <div className="flex items-start gap-3.5 rounded-2xl border border-[var(--brand)]/30 bg-[var(--brand-soft)] p-5">
            <ScanFace className="mt-0.5 h-6 w-6 shrink-0 text-[var(--brand)]" aria-hidden="true" />
            <div>
              <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--brand)]">
                NDPA BIOMETRIC CONSENT
              </p>
              <h2 className="font-serif-display mt-0.5 text-2xl font-semibold text-[var(--ink)]">
                Explicit Consent for NIN Check &amp; Face Matching
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                Before we ask for your NIN or selfie, please review how your biometric
                identity verification works under the Nigeria Data Protection Act (NDPA).
              </p>
            </div>
          </div>

          <ul className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 text-sm text-[var(--ink-muted)] sm:p-5">
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]" aria-hidden="true" />
              <span>
                <strong className="text-[var(--ink)]">Face match with liveness check:</strong> Your live selfie will be
                compared with your official NIN ID photo by our licensed Nigerian
                verification provider to confirm you are a real person and the rightful
                owner of the ID.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]" aria-hidden="true" />
              <span>
                <strong className="text-[var(--ink)]">Your NIN is never stored:</strong> We send your NIN only to our
                verification provider. We store only the provider reference, the pass/fail
                result, and a keyed one-way cryptographic hash so the same NIN cannot be
                used on two accounts.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]" aria-hidden="true" />
              <span>
                <strong className="text-[var(--ink)]">Private storage &amp; audit logging:</strong> Your selfie is kept
                in a private bucket. Reviewers can open it only through temporary 60-second
                signed links, and every access is recorded in our audit log.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]" aria-hidden="true" />
              <span>
                <strong className="text-[var(--ink)]">Withdrawable consent:</strong> This consent is recorded separately
                in your consent ledger and can be withdrawn at any time in your dashboard.
              </span>
            </li>
          </ul>

          <label
            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
              faceConsentAccepted
                ? "border-[var(--brand)] bg-[var(--brand-soft)]/60"
                : "border-[var(--border)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-elevated)]"
            }`}
          >
            <input
              type="checkbox"
              checked={faceConsentAccepted}
              onChange={(e) => setFaceConsentAccepted(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 rounded border-[var(--border)] accent-[var(--brand)]"
            />
            <span className="text-sm leading-relaxed text-[var(--ink)]">
              I understand and explicitly consent to my NIN and live selfie being sent to{" "}
              <strong>Oníṣẹ́ ọwọ́&apos;s licensed verification provider</strong> for
              biometric face matching and liveness verification.
            </span>
          </label>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep(1);
              }}
              className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3 text-sm font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-elevated)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>
            <button
              type="button"
              disabled={!faceConsentAccepted}
              onClick={handleNextFromStep2}
              className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-3 text-sm font-semibold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)] disabled:cursor-not-allowed disabled:opacity-55 sm:text-base"
            >
              I Consent — Continue to NIN &amp; Selfie
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {/* STEP 3: NIN + Live Selfie */}
      {step === 3 ? (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
              STEP 03 — IDENTITY &amp; LIVENESS
            </p>
            <h2 className="font-serif-display mt-0.5 text-2xl font-semibold text-[var(--ink)]">
              NIN &amp; Live Selfie Verification
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
              Your NIN is sent directly to our verification provider and is never saved to
              our database.
            </p>
          </div>

          <div>
            <label
              htmlFor="nin"
              className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
            >
              11-digit National Identification Number (NIN)
            </label>
            <input
              id="nin"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={11}
              required
              value={nin}
              onChange={(e) => setNin(e.target.value.replace(/\D/g, "").slice(0, 11))}
              placeholder="12345678901"
              className="luxury-input font-mono-tech min-h-12 w-full px-4 text-lg font-semibold tracking-[0.2em]"
            />
            {process.env.NODE_ENV !== "production" ? (
              <p className="mt-2 rounded-lg border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-2 text-[11px] text-[var(--accent)]">
                Dev mock tip: Any 11-digit NIN passes; enter{" "}
                <code className="font-mono font-bold">00000000000</code> to simulate a failed face
                match/liveness check.
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="selfie"
              className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
            >
              Live selfie (good lighting, face clearly visible)
            </label>
            <label
              htmlFor="selfie"
              className="flex min-h-20 cursor-pointer items-center justify-between gap-3 rounded-xl border-2 border-dashed border-[var(--brand)]/40 bg-[var(--brand-soft)]/50 px-4 py-4 text-sm text-[var(--ink)] transition hover:border-[var(--brand)] hover:bg-[var(--brand-soft)]"
            >
              <span className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand)] text-[var(--brand-fg)]">
                  <Camera className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">
                    {selfie ? selfie.name : "Take live selfie or upload photo"}
                  </span>
                  <span className="font-mono-tech mt-0.5 block text-[10px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                    JPEG, PNG OR WEBP • MAX 4 MB
                  </span>
                </span>
              </span>
              <input
                id="selfie"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="user"
                onChange={(e) => setSelfie(e.target.files?.[0] ?? null)}
                className="sr-only"
              />
              <span className="shrink-0 rounded-lg bg-[var(--brand)] px-3.5 py-1.5 text-xs font-semibold text-[var(--brand-fg)] shadow-xs">
                {selfie ? "Retake" : "Capture"}
              </span>
            </label>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setError(null);
                setStep(2);
              }}
              className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3 text-sm font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-elevated)] disabled:opacity-55"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>
            <button
              type="submit"
              disabled={submitting || nin.length !== 11 || !selfie}
              className="flex min-h-12 flex-1 items-center justify-center rounded-xl bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)] disabled:cursor-not-allowed disabled:opacity-55 sm:text-base"
            >
              {submitting
                ? "Verifying identity & notifying guarantor..."
                : "Submit for Verification"}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
