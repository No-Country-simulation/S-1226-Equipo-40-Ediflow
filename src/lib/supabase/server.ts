/**
 * Purpose: Create a Supabase client for Server Components, Server Actions, and Route Handlers.
 * Inputs: Next.js request cookies and public Supabase environment variables.
 * Outputs: A typed Supabase server client instance scoped to the current request.
 */

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database.types";

/**
 * Creates a request-scoped Supabase server client using Next.js cookies.
 *
 * @throws Error if the required public Supabase environment variables are missing.
 * @returns A typed server Supabase client.
 */
export async function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
    );
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot mutate cookies; proxy.ts refreshes the session.
        }
      },
    },
  });
}
