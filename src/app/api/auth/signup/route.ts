import { NextResponse } from "next/server";

/**
 * Retired email/password registration endpoint. Registration is Google Sign-In only via `/api/auth/session`.
 */
export async function POST() {
  return NextResponse.json(
    {
      error:
        "Email and password registration has been removed. Please continue with Google Sign-In.",
    },
    { status: 410 },
  );
}
