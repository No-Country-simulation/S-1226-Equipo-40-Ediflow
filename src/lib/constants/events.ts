/**
 * Purpose: Define approved activity_event.event_type constants.
 * Inputs: None.
 * Outputs: Read-only event constants and derived TypeScript union type.
 */

/**
 * All approved event types accepted by activity_event.event_type.
 */
export const ACTIVITY_EVENT_TYPES = [
  'contact_created',
  'relationship_started',
  'relationship_ended',
  'access_requested',
  'access_granted',
  'access_rejected',
  'access_activated',
  'access_suspended',
  'access_restored',
  'access_revoked',
  'config_changed',
  'srv_locked',
  'srv_unlocked',
  'guest_registered',
  'guest_pass_cancelled',
  'entry_recorded',
  'request_created',
  'request_assigned',
  'request_status_changed',
  'request_comment_added',
  'request_closed',
] as const;

export type ActivityEventType = (typeof ACTIVITY_EVENT_TYPES)[number];

/**
 * Named constants for Trunk and core module events.
 */
export const ACTIVITY_EVENT = {
  CONTACT_CREATED: 'contact_created',
  RELATIONSHIP_STARTED: 'relationship_started',
  RELATIONSHIP_ENDED: 'relationship_ended',
  ACCESS_REQUESTED: 'access_requested',
  ACCESS_GRANTED: 'access_granted',
  ACCESS_REJECTED: 'access_rejected',
  ACCESS_ACTIVATED: 'access_activated',
  ACCESS_SUSPENDED: 'access_suspended',
  ACCESS_RESTORED: 'access_restored',
  ACCESS_REVOKED: 'access_revoked',
  CONFIG_CHANGED: 'config_changed',
  SRV_LOCKED: 'srv_locked',
  SRV_UNLOCKED: 'srv_unlocked',
  GUEST_REGISTERED: 'guest_registered',
  GUEST_PASS_CANCELLED: 'guest_pass_cancelled',
  ENTRY_RECORDED: 'entry_recorded',
  REQUEST_CREATED: 'request_created',
  REQUEST_ASSIGNED: 'request_assigned',
  REQUEST_STATUS_CHANGED: 'request_status_changed',
  REQUEST_COMMENT_ADDED: 'request_comment_added',
  REQUEST_CLOSED: 'request_closed',
} as const satisfies Record<string, ActivityEventType>;
