import { LEGAL_VERSIONS, type ArtisanTrade } from "@/lib/constants";
import { logger } from "@/lib/logger";
import {
  createSupabaseAdminClient,
  isRealSupabaseAdminConfigured,
} from "@/lib/supabase/admin";
import {
  createSupabaseServerClient,
  isRealSupabaseConfigured,
} from "@/lib/supabase/server";

export interface SupabaseBridgeInput {
  firebaseUid: string;
  email: string;
  displayName: string;
  mode: "login" | "signup" | "refresh";
  role?: "customer" | "artisan";
  trade?: ArtisanTrade;
  existingFirestoreRole?: "customer" | "artisan";
  existingFirestoreTrade?: string | null;
}

export interface SupabaseBridgeResult {
  handled: boolean;
  errorStatus?: number;
  errorMessage?: string;
  nextPath?: string;
}

/**
 * Ensures a Google-authenticated Firebase user has a linked Supabase Auth user
 * (`auth.users` UUID) and valid HTTP-only Supabase session cookies so all
 * Postgres RLS policies, RPCs, and Storage buckets enforce real row ownership.
 */
export async function syncFirebaseUserToSupabaseSession(
  input: SupabaseBridgeInput,
): Promise<SupabaseBridgeResult> {
  if (!isRealSupabaseConfigured() || !isRealSupabaseAdminConfigured()) {
    return { handled: false };
  }

  const supabase = await createSupabaseServerClient();

  if (input.mode === "refresh") {
    const {
      data: { user: activeUser },
    } = await supabase.auth.getUser();
    if (activeUser && activeUser.email?.toLowerCase() === input.email) {
      return { handled: true, nextPath: "/dashboard" };
    }
  }

  const admin = createSupabaseAdminClient();

  // 1. Resolve or provision the corresponding Supabase Auth user by verified Google email
  let linkRes = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: input.email,
  });

  if (linkRes.error || !linkRes.data?.user || !linkRes.data.properties?.hashed_token) {
    const created = await admin.auth.admin.createUser({
      email: input.email,
      email_confirm: true,
      user_metadata: {
        display_name: input.displayName,
        firebase_uid: input.firebaseUid,
      },
      app_metadata: {
        provider: "google",
        firebase_uid: input.firebaseUid,
      },
    });

    if (created.error && !created.error.message.toLowerCase().includes("already")) {
      logger.error("auth.supabase_bridge_create_failed", {
        message: created.error.message,
      });
      return {
        handled: true,
        errorStatus: 500,
        errorMessage: "Could not provision user account in database.",
      };
    }

    linkRes = await admin.auth.admin.generateLink({
      type: "magiclink",
      email: input.email,
    });
  }

  const supabaseUser = linkRes.data?.user;
  const hashedToken = linkRes.data?.properties?.hashed_token;

  if (linkRes.error || !supabaseUser?.id || !hashedToken) {
    logger.error("auth.supabase_bridge_link_failed", {
      message: linkRes.error?.message ?? "missing_link",
    });
    return {
      handled: true,
      errorStatus: 500,
      errorMessage: "Could not initialize database session.",
    };
  }

  // 2. Check existing profile state before minting cookies
  const { data: existingProfile } = await admin
    .from("profiles")
    .select("role, account_status")
    .eq("id", supabaseUser.id)
    .maybeSingle();

  if (
    existingProfile &&
    existingProfile.account_status !== "active" &&
    existingProfile.account_status !== "paused"
  ) {
    return {
      handled: true,
      errorStatus: 403,
      errorMessage: "This account has been suspended or scheduled for deletion.",
    };
  }

  if (input.mode === "signup" && existingProfile?.role) {
    return {
      handled: true,
      errorStatus: 409,
      errorMessage: `An account with this email already exists as a ${existingProfile.role}. Please log in instead.`,
    };
  }

  // 3. Exchange single-use server token for HTTP-only Supabase Auth session cookies
  const { error: otpError } = await supabase.auth.verifyOtp({
    token_hash: hashedToken,
    type: "magiclink",
  });

  if (otpError) {
    logger.error("auth.supabase_bridge_verify_failed", {
      message: otpError.message,
    });
    return {
      handled: true,
      errorStatus: 500,
      errorMessage: "Could not establish secure database session cookies.",
    };
  }

  // 4. Complete role onboarding on signup or migrate pre-existing Firestore role seamlessly
  const targetRole =
    input.mode === "signup"
      ? input.role
      : !existingProfile?.role
        ? input.existingFirestoreRole
        : undefined;
  const targetTrade =
    input.mode === "signup" ? input.trade : (input.existingFirestoreTrade ?? undefined);

  if (targetRole) {
    const { error: onbErr } = await supabase.rpc("complete_onboarding", {
      p_role: targetRole,
      p_terms_version: LEGAL_VERSIONS.terms_of_service,
      p_privacy_version: LEGAL_VERSIONS.privacy_policy,
      p_accepted_required: true,
      p_idempotency_key: `fb-signup-${input.firebaseUid}`,
    });

    if (onbErr) {
      logger.warn("auth.supabase_bridge_onboarding_failed", {
        code: onbErr.code,
      });
    } else if (targetRole === "artisan" && targetTrade) {
      await admin.from("artisan_profiles").upsert({
        user_id: supabaseUser.id,
        full_name: input.displayName,
        trade: targetTrade,
        bio: "",
        work_area: "",
        verification_status: "unverified",
        is_online: false,
      });
    }

    return {
      handled: true,
      nextPath:
        input.mode === "signup" && targetRole === "artisan"
          ? "/artisan/onboarding"
          : "/dashboard",
    };
  }

  return {
    handled: true,
    nextPath: existingProfile?.role ? "/dashboard" : "/onboarding",
  };
}
