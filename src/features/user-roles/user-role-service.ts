/**
 * Purpose: Enforce the full user_role lifecycle, access delegation, unit cap,
 *          and tenancy/ownership side effects.
 * Inputs: Actor role, unit state, existing user_role records, and property cap.
 * Outputs: Validated transitions, side-effect updates, and activity_event descriptors.
 */

import { INVITATION_EXPIRY_DAYS, PROPERTY_CONFIG_DEFAULTS } from '@/lib/constants/config';
import { ACTIVITY_EVENT, type ActivityEventType } from '@/lib/constants/events';
import { isLoginRole, type RelationshipRole, type UserRoleType } from '@/lib/constants/roles';
import {
  USER_ROLE_STATUS,
  canTransitionUserRoleStatus,
  type UserRoleStatus,
} from '@/lib/constants/statuses';
import type { Database } from '@/types/database.types';

export type UserRoleRow = Database['public']['Tables']['user_role']['Row'];
export type UserRoleInsert = Database['public']['Tables']['user_role']['Insert'];

/**
 * Minimal user_role representation used by lifecycle rules.
 */
export interface UserRoleRecord
  extends Pick<
    UserRoleRow,
    'id' | 'property_id' | 'contact_id' | 'unit_id' | 'granted_by' | 'granted_at' | 'revoked_at' | 'created_at'
  > {
  role: UserRoleType;
  status: UserRoleStatus;
}

/**
 * Side-effect update to apply to an existing user_role record.
 */
export interface UserRoleStatusUpdate {
  id: string;
  next_status: UserRoleStatus;
  event_type: ActivityEventType;
}

/**
 * Counts active system users in a unit toward unit_user_cap (BR-10 / AC-06).
 * While a tenant is active, the owner's active access is excluded from the count.
 * @param roles - All user_role records for the unit.
 * @param unitRented - Whether the unit currently has an active tenant relationship.
 * @returns Count of active users that consume unit_user_cap.
 */
export function countActiveUsersForCap(
  roles: readonly UserRoleRecord[],
  unitRented: boolean,
): number {
  return roles.filter((r) => {
    if (r.status !== USER_ROLE_STATUS.ACTIVE) {
      return false;
    }
    if (unitRented && r.role === 'owner') {
      return false;
    }
    return true;
  }).length;
}

/**
 * Ensures adding one more active user does not exceed unit_user_cap (BR-10).
 * @param roles - Existing user_role records for the unit.
 * @param unitRented - Whether the unit is rented.
 * @param cap - Property unit_user_cap setting (defaults to 4).
 * @throws Error if the cap would be exceeded.
 */
export function assertUnitUserCapAvailable(
  roles: readonly UserRoleRecord[],
  unitRented: boolean,
  cap: number = PROPERTY_CONFIG_DEFAULTS.unit_user_cap,
): void {
  const current = countActiveUsersForCap(roles, unitRented);
  if (current >= cap) {
    throw new Error(`Unit user cap (${cap}) has been reached.`);
  }
}

/**
 * Validates whether an actor can grant or request a user_role (FL-02, FL-03, BR-02, BR-06).
 * @param actorRole - System role of the acting user.
 * @param actorContactId - Contact id of the acting user.
 * @param targetRole - Role being granted or requested.
 * @param unitRented - Whether the target unit is currently rented.
 * @returns Initial status and granted_by value plus the event_type to record.
 * @throws Error if targetRole cannot log in or actor lacks permission.
 */
export function prepareAccessGrantOrRequest(
  actorRole: UserRoleType,
  actorContactId: string,
  targetRole: RelationshipRole,
  unitRented: boolean,
): {
  status: UserRoleStatus;
  granted_by: string | null;
  event_type: ActivityEventType;
} {
  if (!isLoginRole(targetRole)) {
    throw new Error(`Role "${targetRole}" cannot have a system login (user_role).`);
  }

  if (actorRole === 'manager') {
    return {
      status: USER_ROLE_STATUS.PENDING,
      granted_by: actorContactId,
      event_type: ACTIVITY_EVENT.ACCESS_GRANTED,
    };
  }

  if (actorRole === 'owner' && !unitRented && targetRole === 'resident') {
    return {
      status: USER_ROLE_STATUS.PENDING,
      granted_by: actorContactId,
      event_type: ACTIVITY_EVENT.ACCESS_GRANTED,
    };
  }

  if (actorRole === 'tenant' && unitRented && targetRole === 'resident') {
    return {
      status: USER_ROLE_STATUS.PENDING,
      granted_by: actorContactId,
      event_type: ACTIVITY_EVENT.ACCESS_GRANTED,
    };
  }

  if (actorRole === 'resident' && targetRole === 'resident') {
    return {
      status: USER_ROLE_STATUS.PENDING,
      granted_by: null,
      event_type: ACTIVITY_EVENT.ACCESS_REQUESTED,
    };
  }

  throw new Error(`Role "${actorRole}" is not allowed to grant "${targetRole}" access.`);
}

/**
 * Validates a status transition on a user_role and protects the last active manager (DEC-06).
 * @param target - Existing user_role record.
 * @param nextStatus - Desired next status.
 * @param propertyRoles - All user_role records for the property.
 * @throws Error if the transition is invalid or revokes the last active manager.
 */
export function assertValidStatusTransition(
  target: UserRoleRecord,
  nextStatus: UserRoleStatus,
  propertyRoles: readonly UserRoleRecord[],
): void {
  if (!canTransitionUserRoleStatus(target.status, nextStatus)) {
    throw new Error(`Invalid status transition from "${target.status}" to "${nextStatus}".`);
  }

  if (target.role === 'manager' && nextStatus === USER_ROLE_STATUS.REVOKED) {
    const activeManagers = propertyRoles.filter(
      (r) => r.role === 'manager' && r.status === USER_ROLE_STATUS.ACTIVE,
    );
    if (activeManagers.length <= 1 && target.status === USER_ROLE_STATUS.ACTIVE) {
      throw new Error('Cannot revoke the last active manager of the property.');
    }
  }
}

/**
 * Returns true if a pending invitation has exceeded the 7-day expiry window (DEC-05).
 * @param createdAtIso - ISO timestamp when the invitation was created.
 * @param nowIso - Reference ISO timestamp.
 * @returns Whether the invitation is expired.
 */
export function isInvitationExpired(createdAtIso: string, nowIso: string): boolean {
  const createdMs = Date.parse(createdAtIso);
  const nowMs = Date.parse(nowIso);
  const expiryMs = INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
  return nowMs - createdMs >= expiryMs;
}

/**
 * Computes side effects when a tenant relationship starts on a unit (FL-04 / BR-07 / DEC-07).
 * Suspends active resident accesses granted by an owner; keeps manager-granted and owner active.
 * @param unitRoles - All user_role records for the unit.
 * @param ownerContactIds - Contact ids holding the owner role for the unit.
 * @returns Status updates to apply.
 */
export function getTenantStartSideEffects(
  unitRoles: readonly UserRoleRecord[],
  ownerContactIds: ReadonlySet<string>,
): UserRoleStatusUpdate[] {
  return unitRoles
    .filter(
      (r) =>
        r.role === 'resident' &&
        r.status === USER_ROLE_STATUS.ACTIVE &&
        r.granted_by !== null &&
        ownerContactIds.has(r.granted_by),
    )
    .map((r) => ({
      id: r.id,
      next_status: USER_ROLE_STATUS.SUSPENDED,
      event_type: ACTIVITY_EVENT.ACCESS_SUSPENDED,
    }));
}

/**
 * Computes side effects when a tenant relationship ends on a unit (FL-05 / BR-08).
 * Revokes tenant accesses and resident accesses granted by the tenant, and restores
 * suspended owner-granted resident accesses to active.
 * @param unitRoles - All user_role records for the unit.
 * @param tenantContactId - Contact id of the departing tenant.
 * @param ownerContactIds - Contact ids holding the owner role for the unit.
 * @returns Status updates to apply.
 */
export function getTenantEndSideEffects(
  unitRoles: readonly UserRoleRecord[],
  tenantContactId: string,
  ownerContactIds: ReadonlySet<string>,
): UserRoleStatusUpdate[] {
  const updates: UserRoleStatusUpdate[] = [];

  for (const r of unitRoles) {
    if (
      r.status !== USER_ROLE_STATUS.REVOKED &&
      ((r.role === 'tenant' && r.contact_id === tenantContactId) ||
        (r.role === 'resident' && r.granted_by === tenantContactId))
    ) {
      updates.push({
        id: r.id,
        next_status: USER_ROLE_STATUS.REVOKED,
        event_type: ACTIVITY_EVENT.ACCESS_REVOKED,
      });
    } else if (
      r.role === 'resident' &&
      r.status === USER_ROLE_STATUS.SUSPENDED &&
      r.granted_by !== null &&
      ownerContactIds.has(r.granted_by)
    ) {
      updates.push({
        id: r.id,
        next_status: USER_ROLE_STATUS.ACTIVE,
        event_type: ACTIVITY_EVENT.ACCESS_RESTORED,
      });
    }
  }

  return updates;
}

/**
 * Computes side effects when an owner relationship ends on a unit (FL-06 / BR-09 / AC-10).
 * Revokes only the owner's user_role; their resident accesses remain active.
 * @param unitRoles - All user_role records for the unit.
 * @param ownerContactId - Contact id of the departing owner.
 * @returns Status updates to apply.
 */
export function getOwnerEndSideEffects(
  unitRoles: readonly UserRoleRecord[],
  ownerContactId: string,
): UserRoleStatusUpdate[] {
  return unitRoles
    .filter(
      (r) =>
        r.role === 'owner' &&
        r.contact_id === ownerContactId &&
        r.status !== USER_ROLE_STATUS.REVOKED,
    )
    .map((r) => ({
      id: r.id,
      next_status: USER_ROLE_STATUS.REVOKED,
      event_type: ACTIVITY_EVENT.ACCESS_REVOKED,
    }));
}
