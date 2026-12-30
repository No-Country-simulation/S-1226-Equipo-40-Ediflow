'use server';

/**
 * Purpose: Server Actions for managing contacts and contact_relationship lifecycles on SCR-04.
 * Inputs: FormData submissions and record ids from contacts forms.
 * Outputs: ActionState indicating success or a user-facing error message, plus path revalidation.
 */

import { revalidatePath } from 'next/cache';
import { buildActivityEvent } from '@/features/activity/activity-service';
import {
  assertCanDeactivateContact,
  assertCanEndRelationship,
  findContactByDocNum,
  prepareCreateContact,
  prepareStartRelationship,
  type ContactRelationshipRecord,
} from '@/features/contacts/contact-service';
import { ACTIVITY_EVENT } from '@/lib/constants/events';
import type {
  ContactType,
  RelationshipRefType,
  RelationshipRole,
} from '@/lib/constants/roles';
import { createClient } from '@/lib/supabase/server';

export interface ContactActionState {
  status: 'idle' | 'success' | 'error';
  message: string;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Creates a contact or reuses an existing one matched by doc_num (BR-11 / AC-08).
 * Logs contact_created in activity_event without PII.
 * @param propertyId - Target property id.
 * @param _prevState - Previous action state.
 * @param formData - Submitted form fields.
 * @returns Updated action state.
 */
export async function createContactAction(
  propertyId: string,
  _prevState: ContactActionState,
  formData: FormData,
): Promise<ContactActionState> {
  try {
    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      return { status: 'error', message: 'Debes iniciar sesión para registrar contactos.' };
    }

    const docNum = String(formData.get('doc_num') ?? '').trim();
    if (docNum) {
      const { data: existing, error: lookupError } = await supabase
        .from('contact')
        .select('id, property_id, doc_num, is_active')
        .eq('property_id', propertyId)
        .eq('doc_num', docNum);

      if (lookupError) {
        return { status: 'error', message: lookupError.message };
      }

      const match = findContactByDocNum(existing ?? [], docNum);
      if (match) {
        return {
          status: 'success',
          message: 'El contacto ya existía con ese documento; se reutilizó sin duplicar.',
        };
      }
    }

    let contactCode = String(formData.get('code') ?? '').trim();
    if (!contactCode) {
      const { count } = await supabase
        .from('contact')
        .select('id', { count: 'exact', head: true })
        .eq('property_id', propertyId);
      contactCode = `C-${String((count ?? 0) + 1).padStart(4, '0')}`;
    }

    const { data: actorRole } = await supabase
      .from('user_role')
      .select('contact_id')
      .eq('property_id', propertyId)
      .eq('user_id', userData.user.id)
      .limit(1)
      .maybeSingle();

    const { contact, event } = prepareCreateContact({
      property_id: propertyId,
      actor_id: actorRole?.contact_id ?? userData.user.id,
      code: contactCode,
      type: String(formData.get('type') ?? 'person') as ContactType,
      first_name: String(formData.get('first_name') ?? ''),
      last_name: String(formData.get('last_name') ?? '') || null,
      display_name: String(formData.get('display_name') ?? ''),
      doc_type: String(formData.get('doc_type') ?? '') || null,
      doc_num: docNum || null,
      phone: String(formData.get('phone') ?? '') || null,
      email: String(formData.get('email') ?? '') || null,
    });

    const { data: inserted, error: insertError } = await supabase
      .from('contact')
      .insert(contact)
      .select('id')
      .single();

    if (insertError || !inserted) {
      return {
        status: 'error',
        message: insertError?.message ?? 'No se pudo crear el contacto.',
      };
    }

    const eventPayload = buildActivityEvent({
      ...event,
      actor_id: actorRole?.contact_id ?? inserted.id,
      ref_id: inserted.id,
    });
    const { error: eventError } = await supabase.from('activity_event').insert(eventPayload);
    if (eventError) {
      return {
        status: 'error',
        message: `Contacto creado, pero falló el registro de evento: ${eventError.message}`,
      };
    }

    revalidatePath('/properties', 'layout');
    return { status: 'success', message: 'Contacto registrado.' };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'No se pudo registrar el contacto.',
    };
  }
}

/**
 * Updates basic fields of an existing contact.
 * @param propertyId - Target property id.
 * @param contactId - Target contact id.
 * @param _prevState - Previous action state.
 * @param formData - Submitted form fields.
 * @returns Updated action state.
 */
export async function updateContactAction(
  propertyId: string,
  contactId: string,
  _prevState: ContactActionState,
  formData: FormData,
): Promise<ContactActionState> {
  try {
    const firstName = String(formData.get('first_name') ?? '').trim();
    const lastName = String(formData.get('last_name') ?? '').trim() || null;
    const displayName =
      String(formData.get('display_name') ?? '').trim() ||
      [firstName, lastName].filter(Boolean).join(' ');
    const type = String(formData.get('type') ?? 'person') as ContactType;
    const docType = String(formData.get('doc_type') ?? '').trim() || null;
    const docNum = String(formData.get('doc_num') ?? '').trim() || null;
    const phone = String(formData.get('phone') ?? '').trim() || null;
    const email = String(formData.get('email') ?? '').trim() || null;

    if (!displayName) {
      return { status: 'error', message: 'El nombre es obligatorio.' };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from('contact')
      .update({
        type,
        first_name: firstName,
        last_name: lastName,
        display_name: displayName,
        doc_type: docType,
        doc_num: docNum,
        phone,
        email,
      })
      .eq('id', contactId)
      .eq('property_id', propertyId);

    if (error) {
      return { status: 'error', message: error.message };
    }

    revalidatePath('/properties', 'layout');
    return { status: 'success', message: 'Contacto actualizado.' };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'No se pudo actualizar el contacto.',
    };
  }
}

/**
 * Soft-deactivates a contact if it has no active relationships (BR-13).
 * @param propertyId - Target property id.
 * @param contactId - Target contact id.
 * @returns Updated action state.
 */
export async function deactivateContactAction(
  propertyId: string,
  contactId: string,
): Promise<ContactActionState> {
  try {
    const supabase = await createClient();
    const { data: relations, error: relError } = await supabase
      .from('contact_relationship')
      .select('id, property_id, contact_id, ref_type, ref_id, role, valid_from, valid_to, is_active')
      .eq('property_id', propertyId)
      .eq('contact_id', contactId);

    if (relError) {
      return { status: 'error', message: relError.message };
    }

    assertCanDeactivateContact(
      contactId,
      (relations ?? []) as ContactRelationshipRecord[],
      todayIso(),
    );

    const { error } = await supabase
      .from('contact')
      .update({ is_active: false })
      .eq('id', contactId)
      .eq('property_id', propertyId);

    if (error) {
      return { status: 'error', message: error.message };
    }

    revalidatePath('/properties', 'layout');
    return { status: 'success', message: 'Contacto desactivado.' };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'No se pudo desactivar el contacto.',
    };
  }
}

/**
 * Starts a new contact_relationship and records relationship_started in activity_event.
 * @param propertyId - Target property id.
 * @param _prevState - Previous action state.
 * @param formData - Submitted form fields (contact_id, role, ref_type, ref_id, valid_from).
 * @returns Updated action state.
 */
export async function startRelationshipAction(
  propertyId: string,
  _prevState: ContactActionState,
  formData: FormData,
): Promise<ContactActionState> {
  try {
    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      return { status: 'error', message: 'Debes iniciar sesión para crear vínculos.' };
    }

    const role = String(formData.get('role') ?? '') as RelationshipRole;
    const isPropertyRole = role === 'manager' || role === 'staff' || role === 'provider';
    const refType: RelationshipRefType = isPropertyRole ? 'property' : 'private_unit';
    const refId = isPropertyRole ? propertyId : String(formData.get('ref_id') ?? '').trim();

    if (!refId) {
      return { status: 'error', message: 'Debes seleccionar una unidad para este rol.' };
    }

    const contactId = String(formData.get('contact_id') ?? '').trim();
    const { data: actorRole } = await supabase
      .from('user_role')
      .select('contact_id')
      .eq('property_id', propertyId)
      .eq('user_id', userData.user.id)
      .limit(1)
      .maybeSingle();

    const { relationship, event } = prepareStartRelationship({
      property_id: propertyId,
      actor_id: actorRole?.contact_id ?? contactId,
      contact_id: contactId,
      ref_type: refType,
      ref_id: refId,
      role,
      valid_from: String(formData.get('valid_from') ?? todayIso()),
    });

    const { data: inserted, error: insertError } = await supabase
      .from('contact_relationship')
      .insert(relationship)
      .select('id')
      .single();

    if (insertError || !inserted) {
      return {
        status: 'error',
        message: insertError?.message ?? 'No se pudo crear el vínculo.',
      };
    }

    const eventPayload = buildActivityEvent({
      ...event,
      ref_id: inserted.id,
    });
    const { error: eventError } = await supabase.from('activity_event').insert(eventPayload);
    if (eventError) {
      return {
        status: 'error',
        message: `Vínculo creado, pero falló el registro de evento: ${eventError.message}`,
      };
    }

    revalidatePath('/properties', 'layout');
    return { status: 'success', message: 'Vínculo iniciado.' };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'No se pudo iniciar el vínculo.',
    };
  }
}

/**
 * Ends a contact_relationship by setting valid_to to today (DEC-06 enforced for last manager).
 * Records relationship_ended in activity_event.
 * @param propertyId - Target property id.
 * @param relationshipId - Target relationship id.
 * @returns Updated action state.
 */
export async function endRelationshipAction(
  propertyId: string,
  relationshipId: string,
): Promise<ContactActionState> {
  try {
    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      return { status: 'error', message: 'Debes iniciar sesión para finalizar vínculos.' };
    }

    const { data: allRelations, error: relError } = await supabase
      .from('contact_relationship')
      .select('id, property_id, contact_id, ref_type, ref_id, role, valid_from, valid_to, is_active')
      .eq('property_id', propertyId);

    if (relError) {
      return { status: 'error', message: relError.message };
    }

    const typed = (allRelations ?? []) as ContactRelationshipRecord[];
    const target = typed.find((r) => r.id === relationshipId);
    if (!target) {
      return { status: 'error', message: 'Vínculo no encontrado.' };
    }

    const endDate = todayIso();
    assertCanEndRelationship(target, typed, endDate);

    const { error } = await supabase
      .from('contact_relationship')
      .update({ valid_to: endDate })
      .eq('id', relationshipId)
      .eq('property_id', propertyId);

    if (error) {
      return { status: 'error', message: error.message };
    }

    const { data: actorRole } = await supabase
      .from('user_role')
      .select('contact_id')
      .eq('property_id', propertyId)
      .eq('user_id', userData.user.id)
      .limit(1)
      .maybeSingle();

    const eventPayload = buildActivityEvent({
      property_id: propertyId,
      unit_id: target.ref_type === 'private_unit' ? target.ref_id : null,
      actor_id: actorRole?.contact_id ?? null,
      event_type: ACTIVITY_EVENT.RELATIONSHIP_ENDED,
      ref_type: 'contact_relationship',
      ref_id: target.id,
      detail: {
        role: target.role,
        ref_type: target.ref_type,
        valid_to: endDate,
      },
    });
    const { error: eventError } = await supabase.from('activity_event').insert(eventPayload);
    if (eventError) {
      return {
        status: 'error',
        message: `Vínculo finalizado, pero falló el registro de evento: ${eventError.message}`,
      };
    }

    revalidatePath('/properties', 'layout');
    return { status: 'success', message: 'Vínculo finalizado.' };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'No se pudo finalizar el vínculo.',
    };
  }
}
