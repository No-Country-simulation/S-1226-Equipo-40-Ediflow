/**
 * Purpose: Define fixed status constants for user_role records.
 * Inputs: None.
 * Outputs: Read-only status constants, derived union type, and transition helpers.
 */

/**
 * All valid values for user_role.status.
 */
export const USER_ROLE_STATUSES = ['pending', 'active', 'suspended', 'revoked'] as const;
export type UserRoleStatus = (typeof USER_ROLE_STATUSES)[number];

/**
 * Named status constants to avoid loose strings in business logic and UI.
 */
export const USER_ROLE_STATUS = {
  PENDING: 'pending',
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  REVOKED: 'revoked',
} as const satisfies Record<string, UserRoleStatus>;

/**
 * Allowed state transitions for user_role.status.
 * Revoked is terminal and cannot transition to any other status.
 */
export const ALLOWED_USER_ROLE_TRANSITIONS: Record<UserRoleStatus, readonly UserRoleStatus[]> = {
  pending: ['active', 'revoked'],
  active: ['suspended', 'revoked'],
  suspended: ['active', 'revoked'],
  revoked: [],
};

/**
 * Checks whether a transition between two user_role statuses is allowed.
 * @param from - Current status.
 * @param to - Target status.
 * @returns True if the transition is permitted.
 */
export function canTransitionUserRoleStatus(from: UserRoleStatus, to: UserRoleStatus): boolean {
  return ALLOWED_USER_ROLE_TRANSITIONS[from].includes(to);
}
