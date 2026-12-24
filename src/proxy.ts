/**
 * Purpose: Entry point for Next.js request proxy (session refresh and route protection).
 * Inputs: Incoming NextRequest.
 * Outputs: NextResponse allowing the request to continue.
 */

import { type NextRequest, NextResponse } from "next/server";

/**
 * Handles incoming requests at the Next.js proxy boundary.
 * Currently passes requests through until session refresh is implemented.
 *
 * @param _request - The incoming Next.js request.
 * @returns A response that continues processing the request.
 */
export function proxy(_request: NextRequest): NextResponse {
  return NextResponse.next();
}
