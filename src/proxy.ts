/**
 * Purpose: Entry point for Next.js request proxy (session refresh and route protection).
 * Inputs: Incoming NextRequest.
 * Outputs: NextResponse with refreshed session cookies or redirect to /login.
 */

import { type NextRequest, type NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Handles incoming requests at the Next.js proxy boundary.
 *
 * @param request - The incoming Next.js request.
 * @returns A response that refreshes session cookies or redirects unauthenticated users.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
