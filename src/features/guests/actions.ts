/**
 * Purpose: Server action to register/reuse a guest contact and issue a guest_pass with QR code.
 * Inputs: propertyId and guest pass form input.
 * Outputs: Created guest_pass id or validation/permission error code.
 */

'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { GUEST_PASS_STATUS, type GuestPassType } from '@/lib/constants/guests';
import {
  canCancelGuestPass,
  canCreateGuestPass,
  validateGuestPassInput,
  type PhysicalDescriptionInput,
} from '@/features/guests/logic';
import type { UserRoleType } from '@/lib/constants/roles';

export interface CreateGuestPassPayload {
  unitId: string;
  firstName: string;
  docNum?: string;
  physicalDescription?: PhysicalDescriptionInput;
  passType: GuestPassType;
  maxGuests: number;
  companionsNote?: string;
  validFrom: string;
  validTo: string;
}

export interface CreateGuestPassResult {
  ok: boolean;
  passId?: string;
  errors?: string[];
}

function generateQrCode(): string {
  return `EF-${randomBytes(5).toString('hex').toUpperCase()}`;
}

/**
 * Registers or reuses a guest contact, ensures the unit relationship, and issues a guest_pass.
 * @param propertyId - Property UUID.
 * @param payload - Guest and pass details from the invite modal.
 * @returns Object with ok flag and created passId or error codes.
 */
export async function createGuestPassAction(
  propertyId: string,
  payload: CreateGuestPassPayload
): Promise<CreateGuestPassResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, errors: ['unauthorized'] };
  }

  const { data: roleRow } = await supabase
    .from('user_role')
    .select('contact_id, role')
    .eq('user_id', user.id)
    .eq('property_id', propertyId)
    .eq('status', 'active')
    .limit(1)
    .maybeSingle();

  if (!roleRow?.contact_id) {
    return { ok: false, errors: ['unauthorized'] };
  }

  const actorRole = roleRow.role as UserRoleType;

  const { data: ownerUseConfig } = await supabase
    .from('property_config')
    .select('cfg_val')
    .eq('property_id', propertyId)
    .eq('cfg_key', 'owner_use_rented')
    .limit(1)
    .maybeSingle();

  const today = new Date().toISOString().slice(0, 10);
  const { data: activeTenant } = await supabase
    .from('contact_relationship')
    .select('id, valid_from, valid_to')
    .eq('property_id', propertyId)
    .eq('ref_type', 'private_unit')
    .eq('ref_id', payload.unitId)
    .eq('role', 'tenant')
    .lte('valid_from', today)
    .or(`valid_to.is.null,valid_to.gte.${today}`)
    .limit(1)
    .maybeSingle();

  // unit_service table is not yet in the database schema; treat guest_reg as enabled by default.
  const permission = canCreateGuestPass({
    role: actorRole,
    isUnitRented: Boolean(activeTenant),
    ownerUseRented: ownerUseConfig?.cfg_val === 'true',
    isGuestRegRestricted: false,
  });

  if (!permission.allowed) {
    return { ok: false, errors: [permission.reason ?? 'unauthorized'] };
  }

  const validation = validateGuestPassInput({
    unitId: payload.unitId,
    firstName: payload.firstName,
    docNum: payload.docNum ?? null,
    physicalDescription: payload.physicalDescription ?? null,
    passType: payload.passType,
    maxGuests: payload.maxGuests,
    validFrom: payload.validFrom,
    validTo: payload.validTo,
  });

  if (!validation.valid) {
    return { ok: false, errors: validation.errors };
  }

  const trimmedFirstName = payload.firstName.trim();
  const trimmedDocNum = payload.docNum?.trim() || null;

  // Reuse an existing guest contact by doc_num within the same property to avoid duplicates.
  let guestId: string | null = null;
  if (trimmedDocNum) {
    const { data: existing } = await supabase
      .from('contact')
      .select('id')
      .eq('property_id', propertyId)
      .eq('doc_num', trimmedDocNum)
      .limit(1)
      .maybeSingle();
    guestId = existing?.id ?? null;
  }

  if (!guestId) {
    const { count } = await supabase
      .from('contact')
      .select('id', { count: 'exact', head: true })
      .eq('property_id', propertyId);
    const contactCode = `C-${String((count ?? 0) + 1).padStart(4, '0')}`;

    const { data: createdContact, error: contactError } = await supabase
      .from('contact')
      .insert({
        property_id: propertyId,
        code: contactCode,
        first_name: trimmedFirstName,
        display_name: trimmedFirstName,
        type: 'person',
        doc_num: trimmedDocNum,
        is_active: true,
      })
      .select('id')
      .single();

    if (contactError || !createdContact) {
      return { ok: false, errors: [contactError?.message ?? 'contact_create_failed'] };
    }
    guestId = createdContact.id;
  }

  const { data: existingRel } = await supabase
    .from('contact_relationship')
    .select('id')
    .eq('property_id', propertyId)
    .eq('contact_id', guestId)
    .eq('ref_type', 'private_unit')
    .eq('ref_id', payload.unitId)
    .eq('role', 'guest')
    .limit(1)
    .maybeSingle();

  if (!existingRel) {
    await supabase.from('contact_relationship').insert({
      property_id: propertyId,
      contact_id: guestId,
      ref_type: 'private_unit',
      ref_id: payload.unitId,
      role: 'guest',
      valid_from: today,
      is_active: true,
    });
  }

  const qrCode = generateQrCode();
  const { data: pass, error: passError } = await supabase
    .from('guest_pass')
    .insert({
      property_id: propertyId,
      unit_id: payload.unitId,
      guest_id: guestId,
      reg_by: roleRow.contact_id,
      pass_type: payload.passType,
      max_guests: payload.maxGuests,
      companions_note: payload.companionsNote?.trim() || null,
      valid_from: new Date(payload.validFrom).toISOString(),
      valid_to: new Date(payload.validTo).toISOString(),
      qr_code: qrCode,
      status: GUEST_PASS_STATUS.ACTIVE,
    })
    .select('id')
    .single();

  if (passError || !pass) {
    return { ok: false, errors: ['pass_create_failed'] };
  }

  await supabase.from('activity_event').insert({
    property_id: propertyId,
    unit_id: payload.unitId,
    ref_type: 'guest_pass',
    ref_id: pass.id,
    event_type: 'guest_registered',
    actor_id: roleRow.contact_id,
    detail: { pass_type: payload.passType, max_guests: payload.maxGuests },
  });

  revalidatePath(`/properties/${propertyId}/guests`);
  return { ok: true, passId: pass.id };
}

export interface CancelGuestPassResult {
  ok: boolean;
  error?: string;
}

/**
 * Cancels an active guest_pass without deleting the record (FL-03, BR-07, AC-05).
 * @param propertyId - Property UUID.
 * @param passId - guest_pass UUID to cancel.
 * @returns Object indicating success or error code.
 */
export async function cancelGuestPassAction(
  propertyId: string,
  passId: string
): Promise<CancelGuestPassResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: 'unauthorized' };
  }

  const { data: roleRow } = await supabase
    .from('user_role')
    .select('contact_id, role')
    .eq('user_id', user.id)
    .eq('property_id', propertyId)
    .eq('status', 'active')
    .limit(1)
    .maybeSingle();

  if (!roleRow?.contact_id) {
    return { ok: false, error: 'unauthorized' };
  }

  const { data: passRow, error: passError } = await supabase
    .from('guest_pass')
    .select('id, unit_id, reg_by, status')
    .eq('id', passId)
    .eq('property_id', propertyId)
    .maybeSingle();

  if (passError || !passRow) {
    return { ok: false, error: 'not_found' };
  }

  const allowed = canCancelGuestPass({
    role: roleRow.role as UserRoleType,
    actorContactId: roleRow.contact_id,
    passRegBy: passRow.reg_by,
    passStatus: passRow.status as 'active' | 'used' | 'expired' | 'cancelled',
  });

  if (!allowed) {
    return { ok: false, error: 'forbidden' };
  }

  const { error: updateError } = await supabase
    .from('guest_pass')
    .update({ status: GUEST_PASS_STATUS.CANCELLED })
    .eq('id', passRow.id)
    .eq('property_id', propertyId);

  if (updateError) {
    return { ok: false, error: 'cancel_failed' };
  }

  await supabase.from('activity_event').insert({
    property_id: propertyId,
    unit_id: passRow.unit_id,
    ref_type: 'guest_pass',
    ref_id: passRow.id,
    event_type: 'guest_pass_cancelled',
    actor_id: roleRow.contact_id,
    detail: {},
  });

  revalidatePath(`/properties/${propertyId}/guests`);
  return { ok: true };
}
