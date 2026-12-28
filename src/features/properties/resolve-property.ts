/**
 * Purpose: Resolve a property route segment (either property code or UUID id) to the property record.
 * Inputs: Supabase server client and the route segment string.
 * Outputs: Matching property metadata or null when not found / not visible under RLS.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ResolvedProperty {
  id: string;
  code: string;
  name: string;
  address: string | null;
}

/**
 * Looks up a property by its UUID id or human-readable code.
 *
 * @param supabase - Authenticated Supabase client.
 * @param segment - URL segment (property code or UUID id).
 * @returns Property record if found, otherwise null.
 */
export async function resolveProperty(
  supabase: SupabaseClient<Database>,
  segment: string,
): Promise<{ data: ResolvedProperty | null; error: { message: string } | null }> {
  const decoded = decodeURIComponent(segment).trim();
  const column = UUID_REGEX.test(decoded) ? 'id' : 'code';

  const { data, error } = await supabase
    .from('property')
    .select('id, code, name, address')
    .eq(column, decoded)
    .maybeSingle();

  return { data, error };
}
