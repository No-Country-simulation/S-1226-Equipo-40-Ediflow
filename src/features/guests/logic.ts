/**
 * Purpose: Pure business logic and validation helpers for the guests module.
 * Inputs: Guest pass inputs, unit service flags, role context, and timestamps.
 * Outputs: Validation results, effective pass statuses, and operational descriptions.
 */

import {
  GUEST_PASS_STATUS,
  GUEST_PASS_TYPES,
  type GuestAgeRange,
  type GuestBuild,
  type GuestGender,
  type GuestHeightRange,
  type GuestPassStatus,
  type GuestPassType,
} from '@/lib/constants/guests';
import type { UserRoleType } from '@/lib/constants/roles';

export interface PhysicalDescriptionInput {
  gender: GuestGender;
  ageRange: GuestAgeRange;
  heightRange: GuestHeightRange;
  build: GuestBuild;
}

export interface GuestPassInput {
  unitId: string;
  firstName: string;
  docNum?: string | null;
  physicalDescription?: PhysicalDescriptionInput | null;
  passType: GuestPassType;
  maxGuests: number;
  validFrom: string;
  validTo: string;
}

export interface GuestPassValidationResult {
  valid: boolean;
  errors: string[];
}

export interface CreatePermissionContext {
  role: UserRoleType;
  isUnitRented: boolean;
  ownerUseRented: boolean;
  isGuestRegRestricted: boolean;
}

export interface CancelPermissionContext {
  role: UserRoleType;
  actorContactId: string;
  passRegBy: string;
  passStatus: GuestPassStatus;
}

/**
 * Checks whether an active guest_pass has exceeded its valid_to timestamp (FL-04).
 * @param pass - Pass status and valid_to ISO string.
 * @param now - Reference date (defaults to current time).
 * @returns True if the pass is active and expired.
 */
export function isGuestPassExpired(
  pass: { status: GuestPassStatus; validTo: string },
  now: Date = new Date()
): boolean {
  if (pass.status !== GUEST_PASS_STATUS.ACTIVE) {
    return false;
  }
  return new Date(pass.validTo).getTime() < now.getTime();
}

/**
 * Returns the effective status applying lazy expiration evaluation (DEC-04).
 * @param pass - Pass status and valid_to ISO string.
 * @param now - Reference date (defaults to current time).
 * @returns Effective guest_pass status.
 */
export function getEffectiveGuestPassStatus(
  pass: { status: GuestPassStatus; validTo: string },
  now: Date = new Date()
): GuestPassStatus {
  return isGuestPassExpired(pass, now) ? GUEST_PASS_STATUS.EXPIRED : pass.status;
}

/**
 * Builds a short operational description text from structured physical descriptors (BR-11).
 * Never write this output to activity_event or logs.
 * @param input - Structured physical attributes.
 * @returns Short descriptive string for reception identification.
 */
export function buildPhysicalDescriptionText(input: PhysicalDescriptionInput): string {
  return `gender:${input.gender}, age:${input.ageRange}, height:${input.heightRange}, build:${input.build}`;
}

/**
 * Validates input data before issuing a guest_pass (BR-04, BR-08, BR-11, BR-13).
 * @param input - Candidate guest pass payload.
 * @returns Validation result with machine-readable error codes.
 */
export function validateGuestPassInput(input: GuestPassInput): GuestPassValidationResult {
  const errors: string[] = [];

  if (!input.unitId.trim()) {
    errors.push('unit_required');
  }
  if (!input.firstName.trim()) {
    errors.push('first_name_required');
  }
  if (!GUEST_PASS_TYPES.includes(input.passType)) {
    errors.push('invalid_pass_type');
  }
  if (!Number.isInteger(input.maxGuests) || input.maxGuests < 1) {
    errors.push('invalid_max_guests');
  }

  const fromMs = new Date(input.validFrom).getTime();
  const toMs = new Date(input.validTo).getTime();
  if (Number.isNaN(fromMs) || Number.isNaN(toMs) || toMs <= fromMs) {
    errors.push('invalid_validity_range');
  }

  // BR-11: when doc_num is absent, structured physical description is required.
  const hasDocNum = Boolean(input.docNum && input.docNum.trim().length > 0);
  if (!hasDocNum && !input.physicalDescription) {
    errors.push('physical_description_required');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Checks whether an actor can create a guest_pass on a unit (BR-05, BR-06, DEC-02).
 * @param ctx - Actor role and unit state context.
 * @returns Object with allowed flag and optional denial reason.
 */
export function canCreateGuestPass(ctx: CreatePermissionContext): {
  allowed: boolean;
  reason?: string;
} {
  if (ctx.role === 'staff') {
    return { allowed: false, reason: 'staff_read_only' };
  }
  if (ctx.role === 'manager') {
    return { allowed: true };
  }
  if (ctx.isGuestRegRestricted) {
    return { allowed: false, reason: 'service_restricted' };
  }
  if (ctx.role === 'owner' && ctx.isUnitRented && !ctx.ownerUseRented) {
    return { allowed: false, reason: 'owner_unit_rented' };
  }
  return { allowed: true };
}

/**
 * Checks whether an actor can cancel a guest_pass (BR-07, DEC-02).
 * @param ctx - Actor role, contact id, pass creator id, and pass status.
 * @returns True if the actor is allowed to cancel the pass.
 */
export function canCancelGuestPass(ctx: CancelPermissionContext): boolean {
  if (ctx.passStatus !== GUEST_PASS_STATUS.ACTIVE) {
    return false;
  }
  if (ctx.role === 'staff') {
    return false;
  }
  return ctx.role === 'manager' || ctx.actorContactId === ctx.passRegBy;
}
