/**
 * Purpose: Server actions for validating guest_pass QR codes and recording QR entries at reception.
 * Inputs: Property id, scanned/manual qr_code, pass id, optional doc_num and exception note.
 * Outputs: Validation outcome with pass summary or check-in confirmation result.
 */

'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { ENTRY_TYPE } from '@/lib/constants/entries';
import type { GuestPassStatus, GuestPassType } from '@/lib/constants/guests';
import type { UserRoleType } from '@/lib/constants/roles';
import {
  canRecordEntry,
  evaluateQrEntry,
  validateManualEntryInput,
  type QrEntryCheckResult,
} from '@/features/entries/logic';

export interface ValidatedQrPassSummary {
  passId: string;
  unitId: string;
  unitName: string;
  guestId: string;
  guestName: string;
  guestHasDocNum: boolean;
  regBy: string;
  passType: GuestPassType;
  status: GuestPassStatus;
  validFrom: string;
  validTo: string;
  qrCode: string;
}

export interface ValidateQrPassResponse {
  ok: boolean;
  reason?: QrEntryCheckResult['reason'] | 'not_found' | 'unauthorized';
  pass?: ValidatedQrPassSummary;
}

export interface ConfirmQrEntryResponse {
  ok: boolean;
  reason?: QrEntryCheckResult['reason'] | 'not_found' | 'unauthorized' | 'record_error';
}

/**
 * Resolves the active contact_id and role for the authenticated user in a property.
 */
async function getActorRole(
  supabase: Awaited<ReturnType<typeof createClient>>,
  propertyId: string
): Promise<{ contactId: string; role: UserRoleType } | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from('user_role')
    .select('contact_id, role')
    .eq('user_id', user.id)
    .eq('property_id', propertyId)
    .eq('status', 'active')
    .limit(1)
    .maybeSingle();

  if (!data || !data.contact_id) return null;
  return { contactId: data.contact_id, role: data.role as UserRoleType };
}

/**
 * Looks up a guest_pass by qr_code within a property and evaluates entry eligibility.
 * @param propertyId - Property UUID.
 * @param rawQrCode - Scanned or manually entered QR code string.
 * @returns Validation decision and pass summary when found.
 */
export async function validateQrPassAction(
  propertyId: string,
  rawQrCode: string
): Promise<ValidateQrPassResponse> {
  const qrCode = rawQrCode.trim();
  if (!qrCode) {
    return { ok: false, reason: 'not_found' };
  }

  const supabase = await createClient();
  const actor = await getActorRole(supabase, propertyId);
  if (!actor || !canRecordEntry(actor.role)) {
    return { ok: false, reason: 'unauthorized' };
  }

  const { data: row, error } = await supabase
    .from('guest_pass')
    .select(
      `
      id,
      property_id,
      unit_id,
      guest_id,
      reg_by,
      pass_type,
      status,
      valid_from,
      valid_to,
      qr_code,
      private_unit ( name ),
      guest:contact!guest_pass_guest_id_fkey ( display_name, doc_num )
    `
    )
    .eq('property_id', propertyId)
    .eq('qr_code', qrCode)
    .maybeSingle();

  if (error || !row) {
    return { ok: false, reason: 'not_found' };
  }

  const unitRel = row.private_unit as { name: string } | null;
  const guestRel = row.guest as { display_name: string; doc_num: string | null } | null;
  const guestHasDocNum = Boolean(guestRel?.doc_num && guestRel.doc_num.trim().length > 0);

  const check = evaluateQrEntry({
    passPropertyId: row.property_id,
    actorPropertyId: propertyId,
    passStatus: row.status as GuestPassStatus,
    passType: row.pass_type as GuestPassType,
    validFrom: row.valid_from,
    validTo: row.valid_to,
    guestHasDocNum,
    // Defer missing doc_num enforcement to the confirm step so staff can input it.
    exceptionNote: 'pending_confirmation',
  });

  return {
    ok: check.allowed,
    reason: check.reason,
    pass: {
      passId: row.id,
      unitId: row.unit_id,
      unitName: unitRel?.name ?? row.unit_id,
      guestId: row.guest_id,
      guestName: guestRel?.display_name ?? row.guest_id,
      guestHasDocNum,
      regBy: row.reg_by,
      passType: row.pass_type as GuestPassType,
      status: row.status as GuestPassStatus,
      validFrom: row.valid_from,
      validTo: row.valid_to,
      qrCode: row.qr_code,
    },
  };
}

/**
 * Confirms a QR check-in by inserting entry_log, updating guest_pass status, and recording activity_event.
 * @param propertyId - Property UUID.
 * @param passId - guest_pass UUID.
 * @param providedDocNum - Optional document number collected at reception.
 * @param exceptionNote - Optional exception note when doc_num is not provided.
 * @returns Confirmation outcome.
 */
export async function confirmQrEntryAction(
  propertyId: string,
  passId: string,
  providedDocNum?: string,
  exceptionNote?: string
): Promise<ConfirmQrEntryResponse> {
  const supabase = await createClient();
  const actor = await getActorRole(supabase, propertyId);
  if (!actor || !canRecordEntry(actor.role)) {
    return { ok: false, reason: 'unauthorized' };
  }

  const { data: row, error } = await supabase
    .from('guest_pass')
    .select(
      `
      id,
      property_id,
      unit_id,
      guest_id,
      reg_by,
      pass_type,
      status,
      valid_from,
      valid_to,
      guest:contact!guest_pass_guest_id_fkey ( doc_num )
    `
    )
    .eq('property_id', propertyId)
    .eq('id', passId)
    .maybeSingle();

  if (error || !row) {
    return { ok: false, reason: 'not_found' };
  }

  const guestRel = row.guest as { doc_num: string | null } | null;
  const guestHasDocNum = Boolean(guestRel?.doc_num && guestRel.doc_num.trim().length > 0);
  const trimmedDoc = providedDocNum?.trim() || undefined;
  const trimmedNote = exceptionNote?.trim() || undefined;

  const check = evaluateQrEntry({
    passPropertyId: row.property_id,
    actorPropertyId: propertyId,
    passStatus: row.status as GuestPassStatus,
    passType: row.pass_type as GuestPassType,
    validFrom: row.valid_from,
    validTo: row.valid_to,
    guestHasDocNum,
    providedDocNum: trimmedDoc,
    exceptionNote: trimmedNote,
  });

  if (!check.allowed) {
    // BR-03 / DEC-04: persist lazy expiration when an active pass is validated after valid_to.
    if (check.reason === 'pass_expired' && check.nextPassStatus !== row.status) {
      await supabase
        .from('guest_pass')
        .update({ status: check.nextPassStatus })
        .eq('id', row.id)
        .eq('property_id', propertyId);
      revalidatePath(`/properties/${propertyId}/guests`);
    }
    return { ok: false, reason: check.reason };
  }

  // BR-05 / AC-04: reconcile missing doc_num at reception; reuse existing contact if duplicate.
  let resolvedGuestId = row.guest_id;
  if (!guestHasDocNum && trimmedDoc) {
    const { data: existingContact } = await supabase
      .from('contact')
      .select('id')
      .eq('property_id', propertyId)
      .eq('doc_num', trimmedDoc)
      .neq('id', row.guest_id)
      .limit(1)
      .maybeSingle();

    if (existingContact?.id) {
      resolvedGuestId = existingContact.id;

      const { data: existingRel } = await supabase
        .from('contact_relationship')
        .select('id')
        .eq('property_id', propertyId)
        .eq('contact_id', resolvedGuestId)
        .eq('ref_type', 'private_unit')
        .eq('ref_id', row.unit_id)
        .eq('role', 'guest')
        .limit(1)
        .maybeSingle();

      if (!existingRel) {
        await supabase.from('contact_relationship').insert({
          property_id: propertyId,
          contact_id: resolvedGuestId,
          ref_type: 'private_unit',
          ref_id: row.unit_id,
          role: 'guest',
          valid_from: new Date().toISOString().slice(0, 10),
          is_active: true,
        });
      }

      await supabase
        .from('guest_pass')
        .update({ guest_id: resolvedGuestId })
        .eq('id', row.id)
        .eq('property_id', propertyId);

      // Deactivate the temporary contact without hard delete.
      await supabase
        .from('contact')
        .update({ is_active: false })
        .eq('id', row.guest_id)
        .eq('property_id', propertyId);
    } else {
      await supabase
        .from('contact')
        .update({ doc_num: trimmedDoc })
        .eq('id', row.guest_id)
        .eq('property_id', propertyId);
    }
  }

  const { data: entry, error: entryError } = await supabase
    .from('entry_log')
    .insert({
      property_id: propertyId,
      unit_id: row.unit_id,
      guest_id: resolvedGuestId,
      pass_id: row.id,
      entry_type: ENTRY_TYPE.QR,
      appr_by: row.reg_by,
      rec_by: actor.contactId,
      note: trimmedNote ?? null,
    })
    .select('id')
    .single();

  if (entryError || !entry) {
    return { ok: false, reason: 'record_error' };
  }

  if (check.nextPassStatus !== row.status) {
    await supabase
      .from('guest_pass')
      .update({ status: check.nextPassStatus })
      .eq('id', row.id)
      .eq('property_id', propertyId);
  }

  await supabase.from('activity_event').insert({
    property_id: propertyId,
    unit_id: row.unit_id,
    ref_type: 'entry_log',
    ref_id: entry.id,
    event_type: 'entry_recorded',
    actor_id: actor.contactId,
    detail: { entry_type: ENTRY_TYPE.QR, pass_id: row.id, next_pass_status: check.nextPassStatus },
  });

  revalidatePath(`/properties/${propertyId}/entries`);
  revalidatePath(`/properties/${propertyId}/guests`);
  return { ok: true };
}

/**
 * Records a guest check-out timestamp on an existing entry_log row.
 * Does not modify the associated guest_pass status.
 * @param propertyId - Property UUID.
 * @param entryId - entry_log UUID.
 * @returns Success flag or error reason.
 */
export async function recordCheckOutAction(
  propertyId: string,
  entryId: string
): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const actor = await getActorRole(supabase, propertyId);
  if (!actor || !canRecordEntry(actor.role)) {
    return { ok: false };
  }

  const { data: updated, error } = await supabase
    .from('entry_log')
    .update({ out_at: new Date().toISOString() })
    .eq('id', entryId)
    .eq('property_id', propertyId)
    .is('out_at', null)
    .select('id, unit_id')
    .maybeSingle();

  if (error || !updated) {
    return { ok: false };
  }

  await supabase.from('activity_event').insert({
    property_id: propertyId,
    unit_id: updated.unit_id,
    ref_type: 'entry_log',
    ref_id: updated.id,
    event_type: 'entry_checked_out',
    actor_id: actor.contactId,
  });

  revalidatePath(`/properties`, 'layout');
  return { ok: true };
}

export interface CreateManualEntryPayload {
  unitId: string;
  guestId: string;
  apprBy: string;
  docNum?: string;
  inAt?: string;
  inAtEdited?: boolean;
  note?: string;
}

/**
 * Records a manual entry exception (no QR or failed/used QR) with required appr_by and rec_by.
 * @param propertyId - Property UUID.
 * @param payload - Unit, guest contact, approving contact, and optional note.
 * @returns Success flag and optional error codes.
 */
export async function createManualEntryAction(
  propertyId: string,
  payload: CreateManualEntryPayload
): Promise<{ ok: boolean; errors?: string[] }> {
  const supabase = await createClient();
  const actor = await getActorRole(supabase, propertyId);
  if (!actor || !canRecordEntry(actor.role)) {
    return { ok: false, errors: ['unauthorized'] };
  }

  const validation = validateManualEntryInput({
    unitId: payload.unitId,
    guestId: payload.guestId,
    apprBy: payload.apprBy,
    recBy: actor.contactId,
  });

  if (!validation.valid) {
    return { ok: false, errors: validation.errors };
  }

  // Reconcile guest doc_num on contact when provided during manual check-in.
  const trimmedDoc = payload.docNum?.trim();
  if (trimmedDoc) {
    await supabase
      .from('contact')
      .update({ doc_num: trimmedDoc })
      .eq('id', payload.guestId)
      .eq('property_id', propertyId);
  }

  const inAtIso = payload.inAt ? new Date(payload.inAt).toISOString() : new Date().toISOString();

  const { data: entry, error } = await supabase
    .from('entry_log')
    .insert({
      property_id: propertyId,
      unit_id: payload.unitId,
      guest_id: payload.guestId,
      pass_id: null,
      entry_type: ENTRY_TYPE.MANUAL,
      in_at: inAtIso,
      appr_by: payload.apprBy,
      rec_by: actor.contactId,
      note: payload.note?.trim() || null,
    })
    .select('id')
    .single();

  if (error || !entry) {
    return { ok: false, errors: [error?.message ?? 'record_error'] };
  }

  await supabase.from('activity_event').insert({
    property_id: propertyId,
    unit_id: payload.unitId,
    ref_type: 'entry_log',
    ref_id: entry.id,
    event_type: payload.inAtEdited ? 'entry_manual_in_at_edited' : 'entry_manual_recorded',
    actor_id: actor.contactId,
    detail: {
      entry_type: ENTRY_TYPE.MANUAL,
      in_at_edited: Boolean(payload.inAtEdited),
      in_at: inAtIso,
    },
  });

  revalidatePath('/properties', 'layout');
  return { ok: true };
}
