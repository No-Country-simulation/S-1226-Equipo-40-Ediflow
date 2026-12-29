/**
 * Purpose: Define fixed constants for entry_log records.
 * Inputs: None.
 * Outputs: Read-only entry_type constants and derived TypeScript union type.
 */

/**
 * Allowed values for entry_log.entry_type.
 */
export const ENTRY_TYPES = ['qr', 'manual'] as const;
export type EntryType = (typeof ENTRY_TYPES)[number];

export const ENTRY_TYPE = {
  QR: 'qr',
  MANUAL: 'manual',
} as const satisfies Record<string, EntryType>;
