/**
 * Purpose: Define fixed constants for guest passes and physical description options.
 * Inputs: None.
 * Outputs: Read-only constants, derived union types, and state transition helpers.
 */

/**
 * Allowed values for guest_pass.pass_type.
 */
export const GUEST_PASS_TYPES = ['single_use', 'recurring'] as const;
export type GuestPassType = (typeof GUEST_PASS_TYPES)[number];

export const GUEST_PASS_TYPE = {
  SINGLE_USE: 'single_use',
  RECURRING: 'recurring',
} as const satisfies Record<string, GuestPassType>;

/**
 * Allowed values for guest_pass.status.
 */
export const GUEST_PASS_STATUSES = ['active', 'used', 'expired', 'cancelled'] as const;
export type GuestPassStatus = (typeof GUEST_PASS_STATUSES)[number];

export const GUEST_PASS_STATUS = {
  ACTIVE: 'active',
  USED: 'used',
  EXPIRED: 'expired',
  CANCELLED: 'cancelled',
} as const satisfies Record<string, GuestPassStatus>;

/**
 * Allowed state transitions for guest_pass.status.
 * used, expired, and cancelled are terminal states.
 */
export const ALLOWED_GUEST_PASS_TRANSITIONS: Record<GuestPassStatus, readonly GuestPassStatus[]> = {
  active: ['used', 'expired', 'cancelled'],
  used: [],
  expired: [],
  cancelled: [],
};

/**
 * Checks whether a transition between two guest_pass statuses is allowed.
 * @param from - Current status.
 * @param to - Target status.
 * @returns True if the transition is permitted.
 */
export function canTransitionGuestPassStatus(from: GuestPassStatus, to: GuestPassStatus): boolean {
  return ALLOWED_GUEST_PASS_TRANSITIONS[from].includes(to);
}

/**
 * Service code checked in unit_service before issuing a guest_pass.
 */
export const GUEST_REG_SERVICE_CODE = 'guest_reg';

/**
 * Structured physical description options used when doc_num is not provided (BR-11).
 */
export const GUEST_GENDERS = ['male', 'female', 'other', 'unspecified'] as const;
export type GuestGender = (typeof GUEST_GENDERS)[number];

export const GUEST_AGE_RANGES = ['under_18', '18_25', '26_35', '36_50', '51_65', 'over_65'] as const;
export type GuestAgeRange = (typeof GUEST_AGE_RANGES)[number];

export const GUEST_HEIGHT_RANGES = ['short', 'medium', 'tall'] as const;
export type GuestHeightRange = (typeof GUEST_HEIGHT_RANGES)[number];

export const GUEST_BUILDS = ['slim', 'average', 'heavy'] as const;
export type GuestBuild = (typeof GUEST_BUILDS)[number];
