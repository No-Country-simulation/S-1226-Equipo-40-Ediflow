/**
 * Purpose: Query entry_log records for a property.
 * Inputs: Supabase server client and property id.
 * Outputs: Ordered list of entry_log view models filtered by RLS.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';
import type { EntryType } from '@/lib/constants/entries';

export interface EntryLogListItem {
  id: string;
  propertyId: string;
  unitId: string;
  unitName: string;
  guestId: string;
  guestName: string;
  passId: string | null;
  entryType: EntryType;
  inAt: string;
  outAt: string | null;
  apprByName: string;
  recByName: string;
  note: string | null;
}

/**
 * Lists entry_log records for a property ordered by most recent check-in first.
 * @param supabase - Authenticated Supabase server client.
 * @param propertyId - Property UUID.
 * @returns Array of entry log items or error message.
 */
export async function listEntryLogs(
  supabase: SupabaseClient<Database>,
  propertyId: string
): Promise<{ data: EntryLogListItem[] | null; error: string | null }> {
  const { data, error } = await supabase
    .from('entry_log')
    .select(
      `
      id,
      property_id,
      unit_id,
      guest_id,
      pass_id,
      entry_type,
      in_at,
      out_at,
      note,
      private_unit ( name ),
      guest:contact!entry_log_guest_id_fkey ( display_name ),
      approver:contact!entry_log_appr_by_fkey ( display_name ),
      recorder:contact!entry_log_rec_by_fkey ( display_name )
    `
    )
    .eq('property_id', propertyId)
    .order('in_at', { ascending: false });

  if (error || !data) {
    return { data: null, error: error?.message ?? 'load_error' };
  }

  const items: EntryLogListItem[] = data.map((row) => {
    const unitRel = row.private_unit as { name: string } | null;
    const guestRel = row.guest as { display_name: string } | null;
    const approverRel = row.approver as { display_name: string } | null;
    const recorderRel = row.recorder as { display_name: string } | null;

    return {
      id: row.id,
      propertyId: row.property_id,
      unitId: row.unit_id,
      unitName: unitRel?.name ?? row.unit_id,
      guestId: row.guest_id,
      guestName: guestRel?.display_name ?? row.guest_id,
      passId: row.pass_id,
      entryType: row.entry_type as EntryType,
      inAt: row.in_at,
      outAt: row.out_at,
      apprByName: approverRel?.display_name ?? '-',
      recByName: recorderRel?.display_name ?? '-',
      note: row.note,
    };
  });

  return { data: items, error: null };
}
