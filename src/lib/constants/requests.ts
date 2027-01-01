/**
 * Purpose: Define fixed constants and state transition helpers for the requests module.
 * Inputs: None.
 * Outputs: Read-only constants, derived union types, and validation helpers.
 */

/**
 * Allowed values for request.req_type.
 */
export const REQUEST_TYPES = ['request', 'incident'] as const;
export type RequestType = (typeof REQUEST_TYPES)[number];

export const REQUEST_TYPE = {
  REQUEST: 'request',
  INCIDENT: 'incident',
} as const satisfies Record<string, RequestType>;

/**
 * Allowed values for request.priority.
 */
export const REQUEST_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export type RequestPriority = (typeof REQUEST_PRIORITIES)[number];

export const REQUEST_PRIORITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'urgent',
} as const satisfies Record<string, RequestPriority>;

/**
 * Allowed values for request.status.
 */
export const REQUEST_STATUSES = [
  'open',
  'in_progress',
  'closed_resolved',
  'closed_derived',
  'cancelled',
] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const REQUEST_STATUS = {
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  CLOSED_RESOLVED: 'closed_resolved',
  CLOSED_DERIVED: 'closed_derived',
  CANCELLED: 'cancelled',
} as const satisfies Record<string, RequestStatus>;

/**
 * Terminal statuses that require closed_at to be populated.
 */
export const CLOSED_REQUEST_STATUSES = [
  'closed_resolved',
  'closed_derived',
  'cancelled',
] as const;

/**
 * Allowed state transitions for request.status.
 */
export const ALLOWED_REQUEST_TRANSITIONS: Record<RequestStatus, readonly RequestStatus[]> = {
  open: ['in_progress', 'closed_derived', 'cancelled'],
  in_progress: ['closed_resolved', 'closed_derived', 'cancelled'],
  closed_resolved: [],
  closed_derived: [],
  cancelled: [],
};

/**
 * Checks whether a transition between two request statuses is permitted.
 * @param from - Current status.
 * @param to - Target status.
 * @returns True if the transition is permitted.
 */
export function canTransitionRequestStatus(from: RequestStatus, to: RequestStatus): boolean {
  return ALLOWED_REQUEST_TRANSITIONS[from].includes(to);
}

/**
 * Checks whether a request status is a closed/terminal status.
 * @param status - Request status to evaluate.
 * @returns True if the status is closed_resolved, closed_derived, or cancelled.
 */
export function isClosedRequestStatus(status: RequestStatus): boolean {
  return (CLOSED_REQUEST_STATUSES as readonly string[]).includes(status);
}

/**
 * Checks whether an actor can mark a request as closed_resolved (DEC-03).
 * Managers can always resolve; staff can only resolve when assigned to them.
 * @param role - Acting user's role in the property.
 * @param actorContactId - Contact id of the acting user.
 * @param assignedToContactId - Contact id assigned to the request, if any.
 * @returns True if the actor is allowed to mark the request as closed_resolved.
 */
export function canActorResolveRequest(
  role: string,
  actorContactId: string,
  assignedToContactId: string | null,
): boolean {
  if (role === 'manager') {
    return true;
  }
  if (role === 'staff') {
    return assignedToContactId !== null && assignedToContactId === actorContactId;
  }
  return false;
}

/**
 * Config option category code for editable request categories.
 */
export const REQUEST_CATEGORY_CONFIG = 'request_category';

/**
 * Private Supabase Storage bucket for optional request attachments.
 */
export const REQUEST_ATTACHMENTS_BUCKET = 'request-attachments';
