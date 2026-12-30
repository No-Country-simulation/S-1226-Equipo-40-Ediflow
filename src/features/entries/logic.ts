/**
 * Purpose: Pure business logic and validation helpers for the entries module.
 * Inputs: Guest pass state, document number inputs, manual entry payloads, and actor roles.
 * Outputs: Validation results, next pass status, and missing doc_num reconciliation decisions.
 */

import { GUEST_PASS_STATUS, GUEST_PASS_TYPE, type GuestPassStatus, type GuestPassType } from '@/lib/constants/guests';
import type { UserRoleType } from '@/lib/constants/roles';

export interface QrEntryCheckInput {
  passPropertyId: string;
  actorPropertyId: string;
  passStatus: GuestPassStatus;
  passType: GuestPassType;
  validFrom: string;
  validTo: string;
  guestHasDocNum: boolean;
  providedDocNum?: string | null;
  exceptionNote?: string | null;
}

export interface QrEntryCheckResult {
  allowed: boolean;
  reason?:
    | 'wrong_property'
    | 'pass_cancelled'
    | 'pass_used'
    | 'pass_expired'
    | 'not_yet_valid'
    | 'doc_num_or_note_required';
  nextPassStatus: GuestPassStatus;
}

export interface ManualEntryInput {
  unitId: string;
  guestId: string;
  apprBy: string;
  recBy: string;
}

/**
 * Evaluates whether a guest_pass QR can be checked in and determines its next status (FL-01, BR-03, BR-04, BR-05).
 * @param input - Pass metadata, validity window, and optional document/exception note.
 * @param now - Reference date (defaults to current time).
 * @returns Decision containing allowed flag, optional rejection reason, and resulting pass status.
 */
export function evaluateQrEntry(
  input: QrEntryCheckInput,
  now: Date = new Date()
): QrEntryCheckResult {
  if (input.passPropertyId !== input.actorPropertyId) {
    return { allowed: false, reason: 'wrong_property', nextPassStatus: input.passStatus };
  }
  if (input.passStatus === GUEST_PASS_STATUS.CANCELLED) {
    return { allowed: false, reason: 'pass_cancelled', nextPassStatus: input.passStatus };
  }
  if (input.passStatus === GUEST_PASS_STATUS.USED) {
    return { allowed: false, reason: 'pass_used', nextPassStatus: input.passStatus };
  }
  if (input.passStatus === GUEST_PASS_STATUS.EXPIRED) {
    return { allowed: false, reason: 'pass_expired', nextPassStatus: input.passStatus };
  }

  const nowMs = now.getTime();
  if (new Date(input.validTo).getTime() < nowMs) {
    return { allowed: false, reason: 'pass_expired', nextPassStatus: GUEST_PASS_STATUS.EXPIRED };
  }
  if (new Date(input.validFrom).getTime() > nowMs) {
    return { allowed: false, reason: 'not_yet_valid', nextPassStatus: input.passStatus };
  }

  // BR-05 / DEC-01: missing doc_num requires either capturing it now or documenting an exception note.
  const hasProvidedDoc = Boolean(input.providedDocNum && input.providedDocNum.trim().length > 0);
  const hasNote = Boolean(input.exceptionNote && input.exceptionNote.trim().length > 0);
  if (!input.guestHasDocNum && !hasProvidedDoc && !hasNote) {
    return {
      allowed: false,
      reason: 'doc_num_or_note_required',
      nextPassStatus: input.passStatus,
    };
  }

  const nextPassStatus: GuestPassStatus =
    input.passType === GUEST_PASS_TYPE.SINGLE_USE
      ? GUEST_PASS_STATUS.USED
      : GUEST_PASS_STATUS.ACTIVE;

  return { allowed: true, nextPassStatus };
}

/**
 * Validates required fields for a manual entry exception (FL-02, BR-06).
 * @param input - Candidate manual entry fields.
 * @returns Validation result with machine-readable error codes.
 */
export function validateManualEntryInput(input: ManualEntryInput): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  if (!input.unitId.trim()) {
    errors.push('unit_required');
  }
  if (!input.guestId.trim()) {
    errors.push('guest_required');
  }
  if (!input.apprBy.trim()) {
    errors.push('approver_required');
  }
  if (!input.recBy.trim()) {
    errors.push('recorder_required');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Checks whether an actor can record entries or check-outs at reception (BR-07).
 * @param role - Actor system role.
 * @returns True only for manager and staff.
 */
export function canRecordEntry(role: UserRoleType): boolean {
  return role === 'manager' || role === 'staff';
}
