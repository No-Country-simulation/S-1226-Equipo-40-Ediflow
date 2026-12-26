/**
 * Purpose: Provide append-only event recording for activity_event.
 * Inputs: Property id, actor id, event type, target ref, and non-PII detail payload.
 * Outputs: Validated activity_event insert payload ready for persistence.
 */

import type { ActivityEventType } from '@/lib/constants/events';
import type { Database } from '@/types/database.types';

export type ActivityEventRow = Database['public']['Tables']['activity_event']['Row'];
export type ActivityEventInsert = Database['public']['Tables']['activity_event']['Insert'];

const FORBIDDEN_PII_KEYS = new Set(['doc_num', 'phone', 'email']);

/**
 * Input required to append an entry to activity_event.
 */
export interface ActivityEventInput {
  property_id: string;
  unit_id?: string | null;
  actor_id?: string | null;
  event_type: ActivityEventType;
  ref_type: string;
  ref_id: string;
  detail?: Record<string, string | number | boolean | null> | null;
}

/**
 * Validates and builds an activity_event record ensuring no personal fields are logged.
 * @param input - Event attributes to record.
 * @returns Sanitized activity_event payload matching the generated database schema.
 * @throws Error when required identifiers are missing or forbidden PII keys are present.
 */
export function buildActivityEvent(input: ActivityEventInput): ActivityEventInsert {
  if (!input.property_id.trim()) {
    throw new Error('property_id is required to record an activity event.');
  }
  if (!input.ref_type.trim() || !input.ref_id.trim()) {
    throw new Error('ref_type and ref_id are required to record an activity event.');
  }

  if (input.detail) {
    for (const key of Object.keys(input.detail)) {
      if (FORBIDDEN_PII_KEYS.has(key)) {
        throw new Error(`Personal field "${key}" must not be written to activity_event.`);
      }
    }
  }

  return {
    property_id: input.property_id,
    unit_id: input.unit_id ?? null,
    actor_id: input.actor_id ?? null,
    event_type: input.event_type,
    ref_type: input.ref_type,
    ref_id: input.ref_id,
    detail: input.detail ?? null,
  };
}
