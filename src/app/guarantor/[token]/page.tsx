import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { GuarantorConfirmClient } from "@/components/GuarantorConfirmClient";
import { hashGuarantorToken } from "@/lib/guarantor";
import { maskPhoneForUi } from "@/lib/phone";
import {
  createSupabaseAdminClient,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Guarantor Confirmation",
};

export default async function GuarantorConfirmPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  if (!isSupabaseAdminConfigured() || !token || token.length < 16) {
    return (
      <div className="ambient-canvas flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
        <Header />
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
          <div className="luxury-card p-7 text-center">
            <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
              02 — GUARANTOR
            </p>
            <h1 className="font-serif-display mt-2 text-2xl font-semibold text-[var(--ink)]">
              Invalid guarantor link
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
              This confirmation link is invalid or has expired. Ask the artisan to
              resend their verification request.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[var(--brand)] px-5 py-2.5 text-xs font-semibold text-[var(--brand-fg)] transition hover:bg-[var(--brand-dark)]"
            >
              Go to Oníṣẹ́ ọwọ́
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const admin = createSupabaseAdminClient();
  const tokenHash = hashGuarantorToken(token);

  const { data: guarantor } = await admin
    .from("guarantor_verifications")
    .select("artisan_id, guarantor_name, guarantor_phone_e164, status, confirmed_at")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (!guarantor) {
    return (
      <div className="ambient-canvas flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
        <Header />
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
          <div className="luxury-card p-7 text-center">
            <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
              02 — GUARANTOR
            </p>
            <h1 className="font-serif-display mt-2 text-2xl font-semibold text-[var(--ink)]">
              Link not found
            </h1>
            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              This guarantor confirmation link is no longer valid.
            </p>
          </div>
        </main>
      </div>
    );
  }

  const { data: artisan } = await admin
    .from("artisan_profiles")
    .select("full_name, trade, work_area")
    .eq("user_id", guarantor.artisan_id)
    .maybeSingle();

  return (
    <div className="ambient-canvas flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
      <Header />
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-10">
        <GuarantorConfirmClient
          token={token}
          guarantorName={guarantor.guarantor_name}
          artisanFullName={artisan?.full_name ?? "An artisan"}
          artisanTrade={artisan?.trade ?? "artisan"}
          artisanWorkArea={artisan?.work_area ?? "Nigeria"}
          maskedPhone={maskPhoneForUi(guarantor.guarantor_phone_e164)}
          initialStatus={guarantor.status}
          initialConfirmedAt={guarantor.confirmed_at}
        />
      </main>
    </div>
  );
}
