import { NextResponse } from "next/server";

/**
 * Retired email/password login endpoint. Authentication is Google Sign-In only via `/api/auth/session`.
 */
export async function POST() {
  return NextResponse.json(
    {
      error: "Email and password login has been removed. Please log in with Google.",
    },
    { status: 410 },
  );
}
