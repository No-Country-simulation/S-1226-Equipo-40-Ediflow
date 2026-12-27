/**
 * Purpose: Create a Supabase client for browser (Client Component) usage.
 * Inputs: Public Supabase environment variables.
 * Outputs: A typed Supabase browser client instance.
 */

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database.types";

/**
 * Returns a Supabase client configured for use in Client Components.
 *
 * @throws Error if the required public Supabase environment variables are missing.
 * @returns A typed browser Supabase client.
 */
export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
    );
  }

  return createBrowserClient<Database>(url, key);
}
