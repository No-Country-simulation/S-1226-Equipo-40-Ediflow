/**
 * Purpose: Define property_config keys, types, and default values for Trunk.
 * Inputs: None.
 * Outputs: Read-only configuration constants and derived TypeScript types.
 */

/**
 * Valid value types stored in property_config.cfg_type.
 */
export const PROPERTY_CONFIG_TYPES = ['int', 'bool', 'text'] as const;
export type PropertyConfigType = (typeof PROPERTY_CONFIG_TYPES)[number];

/**
 * Known property_config keys for the Trunk module.
 */
export const PROPERTY_CONFIG_KEYS = {
  UNIT_USER_CAP: 'unit_user_cap',
  OWNER_USE_RENTED: 'owner_use_rented',
} as const;

export type PropertyConfigKey = (typeof PROPERTY_CONFIG_KEYS)[keyof typeof PROPERTY_CONFIG_KEYS];

/**
 * Default values applied when a property has no override row in property_config.
 */
export const PROPERTY_CONFIG_DEFAULTS = {
  unit_user_cap: 4,
  owner_use_rented: false,
} as const;

/**
 * Number of days after which a pending user_role invitation expires (DEC-05).
 */
export const INVITATION_EXPIRY_DAYS = 7;
