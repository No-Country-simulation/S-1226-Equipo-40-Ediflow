/**
 * Purpose: Query guest_pass records for a property or a single pass detail.
 * Inputs: Supabase server client, property id, optional pass id.
 * Outputs: Guest pass view models with effective (lazy-expired) statuses.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';
import { getEffectiveGuestPassStatus } from '@/features/guests/logic';
import type { GuestPassStatus, GuestPassType } from '@/lib/constants/guests';

export interface GuestPassListItem {
  id: string;
  propertyId: string;
  unitId: string;
  unitName: string;
  guestId: string;
  guestName: string;
  regBy: string;
  regByName: string;
  passType: GuestPassType;
  maxGuests: number;
  companionsNote: string | null;
  validFrom: string;
  validTo: string;
  qrCode: string;
  status: GuestPassStatus;
}

/**
 * Lists guest passes for a property ordered by most recent first.
 * Applies lazy expiration evaluation via getEffectiveGuestPassStatus (FL-04).
 * @param supabase - Authenticated Supabase server client.
 * @param propertyId - Property UUID.
 * @returns Array of guest pass items or null on error.
 */
export async function listGuestPasses(
  supabase: SupabaseClient<Database>,
  propertyId: string
): Promise<{ data: GuestPassListItem[] | null; error: string | null }> {
  const { data, error } = await supabase
    .from('guest_pass')
    .select(
      `
      id,
      property_id,
      unit_id,
      guest_id,
      reg_by,
      pass_type,
      max_guests,
      companions_note,
      valid_from,
      valid_to,
      qr_code,
      status,
      private_unit ( name ),
      guest:contact!guest_pass_guest_id_fkey ( display_name ),
      creator:contact!guest_pass_reg_by_fkey ( display_name )
    `
    )
    .eq('property_id', propertyId)
    .order('created_at', { ascending: false });

  if (error || !data) {
    return { data: null, error: error?.message ?? 'load_error' };
  }

  const now = new Date();
  const items: GuestPassListItem[] = data.map((row) => {
    const unitRel = row.private_unit as { name: string } | null;
    const guestRel = row.guest as { display_name: string } | null;
    const creatorRel = row.creator as { display_name: string } | null;
    const rawStatus = row.status as GuestPassStatus;

    return {
      id: row.id,
      propertyId: row.property_id,
      unitId: row.unit_id,
      unitName: unitRel?.name ?? row.unit_id,
      guestId: row.guest_id,
      guestName: guestRel?.display_name ?? row.guest_id,
      regBy: row.reg_by,
      regByName: creatorRel?.display_name ?? row.reg_by,
      passType: row.pass_type as GuestPassType,
      maxGuests: row.max_guests,
      companionsNote: row.companions_note,
      validFrom: row.valid_from,
      validTo: row.valid_to,
      qrCode: row.qr_code,
      status: getEffectiveGuestPassStatus({ status: rawStatus, validTo: row.valid_to }, now),
    };
  });

  return { data: items, error: null };
}

/**
 * Fetches a single guest_pass record scoped to a property.
 * @param supabase - Authenticated Supabase server client.
 * @param propertyId - Property UUID.
 * @param passId - Guest pass UUID.
 * @returns Guest pass detail item or null if not found / forbidden by RLS.
 */
export async function getGuestPassById(
  supabase: SupabaseClient<Database>,
  propertyId: string,
  passId: string
): Promise<{ data: GuestPassListItem | null; error: string | null }> {
  const { data, error } = await listGuestPasses(supabase, propertyId);
  if (error || !data) {
    return { data: null, error };
  }
  const match = data.find((item) => item.id === passId) ?? null;
  return { data: match, error: null };
}
