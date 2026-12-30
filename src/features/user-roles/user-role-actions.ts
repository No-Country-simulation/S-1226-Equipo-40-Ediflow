'use server';

/**
 * Purpose: Server Actions for granting system access and transitioning user_role statuses on SCR-05.
 * Inputs: FormData submissions and target user_role ids.
 * Outputs: ActionState indicating success or a user-facing error message, plus path revalidation.
 */

import { revalidatePath } from 'next/cache';
import { buildActivityEvent } from '@/features/activity/activity-service';
import {
  assertUnitUserCapAvailable,
  assertValidStatusTransition,
  type UserRoleRecord,
} from '@/features/user-roles/user-role-service';
import { PROPERTY_CONFIG_DEFAULTS, PROPERTY_CONFIG_KEYS } from '@/lib/constants/config';
import { ACTIVITY_EVENT, type ActivityEventType } from '@/lib/constants/events';
import { isLoginRole, type RelationshipRole, type UserRoleType } from '@/lib/constants/roles';
import { USER_ROLE_STATUS, type UserRoleStatus } from '@/lib/constants/statuses';
import { createClient } from '@/lib/supabase/server';

export interface UserRoleActionState {
  status: 'idle' | 'success' | 'error';
  message: string;
}

const STATUS_TO_EVENT: Record<UserRoleStatus, ActivityEventType> = {
  pending: ACTIVITY_EVENT.ACCESS_GRANTED,
  active: ACTIVITY_EVENT.ACCESS_ACTIVATED,
  suspended: ACTIVITY_EVENT.ACCESS_SUSPENDED,
  revoked: ACTIVITY_EVENT.ACCESS_REVOKED,
};

/**
 * Grants a pending user_role for a login-eligible role, checking unit_user_cap (BR-06 / BR-10).
 * Records access_granted in activity_event without PII.
 * @param propertyId - Target property id.
 * @param _prevState - Previous action state.
 * @param formData - Submitted form fields (contact_id, role, unit_id).
 * @returns Updated action state.
 */
export async function grantAccessAction(
  propertyId: string,
  _prevState: UserRoleActionState,
  formData: FormData,
): Promise<UserRoleActionState> {
  try {
    const contactId = String(formData.get('contact_id') ?? '').trim();
    const role = String(formData.get('role') ?? '').trim() as RelationshipRole;
    const rawUnitId = String(formData.get('unit_id') ?? '').trim();
    const isPropertyRole = role === 'manager' || role === 'staff';
    const unitId = isPropertyRole ? null : rawUnitId || null;

    if (!contactId) {
      return { status: 'error', message: 'Debes seleccionar un contacto.' };
    }
    if (!isLoginRole(role)) {
      return {
        status: 'error',
        message: `El rol "${role}" no puede tener acceso al sistema (user_role).`,
      };
    }
    if (!isPropertyRole && !unitId) {
      return { status: 'error', message: 'Debes seleccionar una unidad para este rol.' };
    }

    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      return { status: 'error', message: 'Debes iniciar sesión para otorgar accesos.' };
    }

    if (unitId) {
      const [rolesRes, capRes, tenantRes] = await Promise.all([
        supabase
          .from('user_role')
          .select('id, property_id, contact_id, unit_id, role, status, granted_by, granted_at, revoked_at, created_at')
          .eq('property_id', propertyId)
          .eq('unit_id', unitId),
        supabase
          .from('property_config')
          .select('cfg_val')
          .eq('property_id', propertyId)
          .eq('cfg_key', PROPERTY_CONFIG_KEYS.UNIT_USER_CAP)
          .maybeSingle(),
        supabase
          .from('contact_relationship')
          .select('id, valid_from, valid_to, is_active')
          .eq('property_id', propertyId)
          .eq('ref_type', 'private_unit')
          .eq('ref_id', unitId)
          .eq('role', 'tenant'),
      ]);

      if (rolesRes.error || capRes.error || tenantRes.error) {
        const err = rolesRes.error ?? capRes.error ?? tenantRes.error;
        return { status: 'error', message: err?.message ?? 'Error validando cupo de la unidad.' };
      }

      const today = new Date().toISOString().slice(0, 10);
      const unitRented = (tenantRes.data ?? []).some(
        (rel) =>
          rel.is_active &&
          rel.valid_from <= today &&
          (rel.valid_to === null || rel.valid_to >= today),
      );
      const cap = capRes.data ? Number(capRes.data.cfg_val) : PROPERTY_CONFIG_DEFAULTS.unit_user_cap;

      assertUnitUserCapAvailable((rolesRes.data ?? []) as UserRoleRecord[], unitRented, cap);
    }

    const { data: inserted, error: insertError } = await supabase
      .from('user_role')
      .insert({
        property_id: propertyId,
        contact_id: contactId,
        unit_id: unitId,
        role: role as UserRoleType,
        status: USER_ROLE_STATUS.PENDING,
        granted_by: null,
        granted_at: new Date().toISOString(),
      })
      .select('id')
      .single();

    if (insertError || !inserted) {
      return {
        status: 'error',
        message: insertError?.message ?? 'No se pudo otorgar el acceso.',
      };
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
      unit_id: unitId,
      actor_id: actorRole?.contact_id ?? contactId,
      event_type: ACTIVITY_EVENT.ACCESS_GRANTED,
      ref_type: 'user_role',
      ref_id: inserted.id,
      detail: { role },
    });
    const { error: eventError } = await supabase.from('activity_event').insert(eventPayload);
    if (eventError) {
      return {
        status: 'error',
        message: `Acceso creado, pero falló el registro de evento: ${eventError.message}`,
      };
    }

    revalidatePath('/properties', 'layout');
    return { status: 'success', message: 'Acceso otorgado (pendiente).' };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'No se pudo otorgar el acceso.',
    };
  }
}

/**
 * Transitions a user_role status and enforces DEC-06 (last active manager protection).
 * Logs the corresponding access_* event in activity_event.
 * @param propertyId - Target property id.
 * @param userRoleId - Target user_role id.
 * @param nextStatus - Desired next status.
 * @returns Updated action state.
 */
export async function transitionUserRoleStatusAction(
  propertyId: string,
  userRoleId: string,
  nextStatus: UserRoleStatus,
): Promise<UserRoleActionState> {
  try {
    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      return { status: 'error', message: 'Debes iniciar sesión para modificar accesos.' };
    }

    const { data: allRoles, error: fetchError } = await supabase
      .from('user_role')
      .select('id, property_id, contact_id, unit_id, role, status, granted_by, granted_at, revoked_at, created_at')
      .eq('property_id', propertyId);

    if (fetchError) {
      return { status: 'error', message: fetchError.message };
    }

    const typed = (allRoles ?? []) as UserRoleRecord[];
    const target = typed.find((r) => r.id === userRoleId);
    if (!target) {
      return { status: 'error', message: 'Registro user_role no encontrado.' };
    }

    assertValidStatusTransition(target, nextStatus, typed);

    const updatePayload: { status: UserRoleStatus; revoked_at?: string | null } = {
      status: nextStatus,
    };
    if (nextStatus === USER_ROLE_STATUS.REVOKED) {
      updatePayload.revoked_at = new Date().toISOString();
    }

    const { error: updateError } = await supabase
      .from('user_role')
      .update(updatePayload)
      .eq('id', userRoleId)
      .eq('property_id', propertyId);

    if (updateError) {
      return { status: 'error', message: updateError.message };
    }

    const eventType =
      target.status === USER_ROLE_STATUS.SUSPENDED && nextStatus === USER_ROLE_STATUS.ACTIVE
        ? ACTIVITY_EVENT.ACCESS_RESTORED
        : STATUS_TO_EVENT[nextStatus];

    const { data: actorRole } = await supabase
      .from('user_role')
      .select('contact_id')
      .eq('property_id', propertyId)
      .eq('user_id', userData.user.id)
      .limit(1)
      .maybeSingle();

    const eventPayload = buildActivityEvent({
      property_id: propertyId,
      unit_id: target.unit_id,
      actor_id: actorRole?.contact_id ?? null,
      event_type: eventType,
      ref_type: 'user_role',
      ref_id: target.id,
      detail: {
        previous_status: target.status,
        next_status: nextStatus,
      },
    });
    const { error: eventError } = await supabase.from('activity_event').insert(eventPayload);
    if (eventError) {
      return {
        status: 'error',
        message: `Estado actualizado, pero falló el registro de evento: ${eventError.message}`,
      };
    }

    revalidatePath('/properties', 'layout');
    return { status: 'success', message: `Estado actualizado a ${nextStatus}.` };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'No se pudo cambiar el estado.',
    };
  }
}
