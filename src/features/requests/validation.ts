/**
 * Purpose: Pure domain types and validation helpers for the requests feature.
 * Inputs: Raw form/action payloads for creating, updating, and commenting on requests.
 * Outputs: Validated inputs or explicit Spanish/English error codes.
 */

import {
  canActorResolveRequest,
  canTransitionRequestStatus,
  isClosedRequestStatus,
  REQUEST_PRIORITIES,
  REQUEST_STATUS,
  REQUEST_TYPES,
  type RequestPriority,
  type RequestStatus,
  type RequestType,
} from '@/lib/constants/requests';

export interface CreateRequestInput {
  propertyId: string;
  unitId?: string | null;
  areaId?: string | null;
  reqType: RequestType;
  category: string;
  subcategory?: string | null;
  priority: RequestPriority;
  title: string;
  description: string;
  dueAt?: string | null;
  affectsUnit?: boolean;
  isGeneral?: boolean;
}

export interface UpdateRequestStatusInput {
  currentStatus: RequestStatus;
  nextStatus: RequestStatus;
  actorRole: string;
  actorContactId: string;
  assignedToContactId: string | null;
}

export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

/**
 * Validates input payload for creating a request or incident.
 * Note: unit_service restrictions are intentionally never checked (BR-01).
 * @param input - Candidate request creation payload.
 * @returns Validation result with normalized data or an error code.
 */
export function validateCreateRequestInput(
  input: CreateRequestInput,
): ValidationResult<CreateRequestInput> {
  if (!input.propertyId.trim()) {
    return { ok: false, error: 'property_required' };
  }
  if (input.unitId && input.areaId) {
    return { ok: false, error: 'invalid_location_both_set' };
  }
  if (!(REQUEST_TYPES as readonly string[]).includes(input.reqType)) {
    return { ok: false, error: 'invalid_req_type' };
  }
  if (!(REQUEST_PRIORITIES as readonly string[]).includes(input.priority)) {
    return { ok: false, error: 'invalid_priority' };
  }
  if (!input.category.trim()) {
    return { ok: false, error: 'category_required' };
  }
  if (!input.title.trim()) {
    return { ok: false, error: 'title_required' };
  }
  if (!input.description.trim()) {
    return { ok: false, error: 'description_required' };
  }

  return {
    ok: true,
    data: {
      ...input,
      category: input.category.trim(),
      title: input.title.trim(),
      description: input.description.trim(),
      affectsUnit: Boolean(input.affectsUnit),
      isGeneral: Boolean(input.isGeneral),
    },
  };
}

/**
 * Validates a status transition and enforces DEC-03 for closed_resolved.
 * @param input - Current/target status and acting user context.
 * @returns Validation result indicating whether closed_at should be stamped.
 */
export function validateRequestStatusTransition(
  input: UpdateRequestStatusInput,
): ValidationResult<{ shouldSetClosedAt: boolean }> {
  if (!canTransitionRequestStatus(input.currentStatus, input.nextStatus)) {
    return { ok: false, error: 'invalid_status_transition' };
  }

  if (
    input.nextStatus === REQUEST_STATUS.CLOSED_RESOLVED &&
    !canActorResolveRequest(input.actorRole, input.actorContactId, input.assignedToContactId)
  ) {
    return { ok: false, error: 'forbidden_resolve_unassigned' };
  }

  return {
    ok: true,
    data: {
      shouldSetClosedAt: isClosedRequestStatus(input.nextStatus),
    },
  };
}

/**
 * Validates a comment body and ensures unit roles cannot post internal notes (DEC-08).
 * @param body - Comment text.
 * @param isInternal - Whether the note is internal to manager/staff.
 * @param actorRole - Acting user's role.
 * @returns Validation result with trimmed body or an error code.
 */
export function validateRequestCommentInput(
  body: string,
  isInternal: boolean,
  actorRole: string,
): ValidationResult<{ body: string; isInternal: boolean }> {
  const trimmed = body.trim();
  if (!trimmed) {
    return { ok: false, error: 'comment_body_required' };
  }
  if (isInternal && actorRole !== 'manager' && actorRole !== 'staff') {
    return { ok: false, error: 'forbidden_internal_comment' };
  }
  return { ok: true, data: { body: trimmed, isInternal } };
}
