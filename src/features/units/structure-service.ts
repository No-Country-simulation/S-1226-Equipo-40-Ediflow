/**
 * Purpose: Validate payloads for hierarchical locations, private units, and common areas.
 * Inputs: Structure entity metadata (code, name, property_id, optional parent/location).
 * Outputs: Validated payloads ready for persistence.
 */

import type { Database } from '@/types/database.types';

export type LocationRow = Database['public']['Tables']['location']['Row'];
export type LocationInsert = Database['public']['Tables']['location']['Insert'];
export type PrivateUnitRow = Database['public']['Tables']['private_unit']['Row'];
export type PrivateUnitInsert = Database['public']['Tables']['private_unit']['Insert'];
export type CommonAreaRow = Database['public']['Tables']['common_area']['Row'];
export type CommonAreaInsert = Database['public']['Tables']['common_area']['Insert'];

/**
 * Input to create or update a hierarchical location (tower, floor, zone).
 */
export interface LocationInput {
  property_id: string;
  code: string;
  name: string;
  parent_id?: string | null;
  sort_order?: number | null;
}

/**
 * Input to create or update a private unit or common area.
 */
export interface SpaceInput {
  property_id: string;
  code: string;
  name: string;
  location_id?: string | null;
}

/**
 * Validates a location payload and prevents self-referencing parent ids.
 * @param input - Location input fields.
 * @param currentId - Existing location id when updating.
 * @returns Trimmed location payload.
 * @throws Error when required fields are empty or parent_id equals currentId.
 */
export function validateLocationInput(input: LocationInput, currentId?: string): LocationInput {
  const code = input.code.trim();
  const name = input.name.trim();
  if (!input.property_id.trim()) {
    throw new Error('property_id is required.');
  }
  if (!code || !name) {
    throw new Error('Location code and name are required.');
  }
  if (currentId && input.parent_id === currentId) {
    throw new Error('A location cannot be its own parent.');
  }
  return {
    property_id: input.property_id,
    code,
    name,
    parent_id: input.parent_id ?? null,
    sort_order: input.sort_order ?? null,
  };
}

/**
 * Validates a private_unit or common_area payload.
 * @param input - Space input fields.
 * @returns Trimmed space payload.
 * @throws Error when required fields are missing.
 */
export function validateSpaceInput(input: SpaceInput): SpaceInput {
  const code = input.code.trim();
  const name = input.name.trim();
  if (!input.property_id.trim()) {
    throw new Error('property_id is required.');
  }
  if (!code || !name) {
    throw new Error('Code and name are required.');
  }
  return {
    property_id: input.property_id,
    code,
    name,
    location_id: input.location_id ?? null,
  };
}
