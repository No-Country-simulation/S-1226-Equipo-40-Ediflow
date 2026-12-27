/**
 * Purpose: Validate and build payloads for property and property_config operations.
 * Inputs: Property metadata, configuration keys, and values.
 * Outputs: Validated records and config_changed event payloads.
 */

import {
  PROPERTY_CONFIG_TYPES,
  type PropertyConfigKey,
  type PropertyConfigType,
} from '@/lib/constants/config';
import { ACTIVITY_EVENT } from '@/lib/constants/events';
import type { Database } from '@/types/database.types';

export type PropertyRow = Database['public']['Tables']['property']['Row'];
export type PropertyInsert = Database['public']['Tables']['property']['Insert'];
export type PropertyConfigRow = Database['public']['Tables']['property_config']['Row'];
export type PropertyConfigInsert = Database['public']['Tables']['property_config']['Insert'];

/**
 * Input to create or update a property.
 */
export interface PropertyInput {
  code: string;
  name: string;
  address?: string | null;
}

/**
 * Input to update a property_config value.
 */
export interface UpdatePropertyConfigInput {
  property_id: string;
  actor_id: string;
  cfg_key: PropertyConfigKey;
  cfg_type: PropertyConfigType;
  previous_val: string | null;
  new_val: string;
  description?: string | null;
}

/**
 * Validates property creation or update input.
 * @param input - Property fields.
 * @returns Trimmed property payload.
 * @throws Error when code or name is empty.
 */
export function validatePropertyInput(input: PropertyInput): PropertyInput {
  const code = input.code.trim();
  const name = input.name.trim();
  if (!code) {
    throw new Error('Property code is required.');
  }
  if (!name) {
    throw new Error('Property name is required.');
  }
  return {
    code,
    name,
    address: input.address ? input.address.trim() : null,
  };
}

/**
 * Validates a property_config change and returns both the update payload and its audit event detail.
 * @param input - Configuration change input.
 * @returns Config payload and non-PII config_changed event descriptor.
 * @throws Error when cfg_type is invalid or value does not match cfg_type.
 */
export function preparePropertyConfigChange(input: UpdatePropertyConfigInput) {
  if (!(PROPERTY_CONFIG_TYPES as readonly string[]).includes(input.cfg_type)) {
    throw new Error(`Invalid property_config type: ${input.cfg_type}`);
  }

  const trimmed = input.new_val.trim();
  if (input.cfg_type === 'int') {
    const parsed = Number(trimmed);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw new Error(`Configuration "${input.cfg_key}" must be a positive integer.`);
    }
  } else if (input.cfg_type === 'bool' && trimmed !== 'true' && trimmed !== 'false') {
    throw new Error(`Configuration "${input.cfg_key}" must be "true" or "false".`);
  }

  return {
    config: {
      property_id: input.property_id,
      cfg_key: input.cfg_key,
      cfg_val: trimmed,
      cfg_type: input.cfg_type,
      description: input.description ?? null,
    },
    event: {
      property_id: input.property_id,
      actor_id: input.actor_id,
      event_type: ACTIVITY_EVENT.CONFIG_CHANGED,
      ref_type: 'property_config',
      ref_id: input.property_id,
      detail: {
        cfg_key: input.cfg_key,
        previous_val: input.previous_val,
        new_val: trimmed,
      },
    },
  };
}

/**
 * Builds a soft-deactivation update payload (BR-12: no hard deletes).
 * @returns Object setting is_active to false.
 */
export function deactivateRecordPayload(): { is_active: false } {
  return { is_active: false };
}
