import { NextResponse } from "next/server";

/**
 * Retired legacy email-OTP endpoint. All authentication is standardized through
 * Google Sign-In (`/api/auth/session`) or Supabase Auth.
 */
export async function POST() {
  return NextResponse.json(
    { error: "This login method has been retired. Please log in with Google." },
    { status: 410 },
  );
}
