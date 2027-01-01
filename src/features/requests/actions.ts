/**
 * Purpose: Data mutations and activity_event logging for the requests module.
 * Inputs: Authenticated Supabase client, acting user context, and validated payloads.
 * Outputs: Created/updated record IDs or explicit validation/database error codes.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';
import { ACTIVITY_EVENT } from '@/lib/constants/events';
import { REQUEST_STATUS, type RequestStatus } from '@/lib/constants/requests';
import {
  validateCreateRequestInput,
  validateRequestCommentInput,
  validateRequestStatusTransition,
  type CreateRequestInput,
} from '@/features/requests/validation';

export interface RequestActorContext {
  contactId: string;
  role: string;
}

/**
 * Creates a request or incident without blocking on unit_service (BR-01)
 * and logs request_created to activity_event without sensitive personal data.
 * @param supabase - Authenticated Supabase client.
 * @param actor - Acting user context.
 * @param input - Request creation payload.
 * @returns Created request ID or error code.
 */
export async function createRequest(
  supabase: SupabaseClient<Database>,
  actor: RequestActorContext,
  input: CreateRequestInput,
): Promise<{ id: string | null; error: string | null }> {
  const validation = validateCreateRequestInput(input);
  if (!validation.ok || !validation.data) {
    return { id: null, error: validation.error ?? 'invalid_input' };
  }

  const payload = validation.data;
  const { data, error } = await supabase
    .from('request')
    .insert({
      property_id: payload.propertyId,
      unit_id: payload.unitId ?? null,
      area_id: payload.areaId ?? null,
      req_type: payload.reqType,
      category: payload.category,
      subcategory: payload.subcategory ?? null,
      priority: payload.priority,
      title: payload.title,
      description: payload.description,
      due_at: payload.dueAt ?? null,
      status: REQUEST_STATUS.OPEN,
      affects_unit: payload.affectsUnit ?? false,
      is_general: payload.isGeneral ?? false,
      created_by: actor.contactId,
    })
    .select('id')
    .single();

  if (error || !data) {
    return { id: null, error: error?.message ?? 'create_failed' };
  }

  await supabase.from('activity_event').insert({
    property_id: payload.propertyId,
    unit_id: payload.unitId ?? null,
    actor_id: actor.contactId,
    event_type: ACTIVITY_EVENT.REQUEST_CREATED,
    ref_type: 'request',
    ref_id: data.id,
    detail: {
      req_type: payload.reqType,
      category: payload.category,
      priority: payload.priority,
    },
  });

  return { id: data.id, error: null };
}

/**
 * Transitions a request status, enforces DEC-03 for closed_resolved,
 * stamps closed_at on terminal states, and logs the event to activity_event.
 * @param supabase - Authenticated Supabase client.
 * @param actor - Acting user context.
 * @param params - Request identifiers and transition details.
 * @returns Success flag or error code.
 */
export async function updateRequestStatus(
  supabase: SupabaseClient<Database>,
  actor: RequestActorContext,
  params: {
    propertyId: string;
    unitId: string | null;
    requestId: string;
    currentStatus: RequestStatus;
    nextStatus: RequestStatus;
    assignedToContactId: string | null;
  },
): Promise<{ ok: boolean; error: string | null }> {
  const validation = validateRequestStatusTransition({
    currentStatus: params.currentStatus,
    nextStatus: params.nextStatus,
    actorRole: actor.role,
    actorContactId: actor.contactId,
    assignedToContactId: params.assignedToContactId,
  });

  if (!validation.ok || !validation.data) {
    return { ok: false, error: validation.error ?? 'invalid_transition' };
  }

  const closedAt = validation.data.shouldSetClosedAt ? new Date().toISOString() : null;
  const { error } = await supabase
    .from('request')
    .update({
      status: params.nextStatus,
      closed_at: closedAt,
    })
    .eq('id', params.requestId)
    .eq('property_id', params.propertyId);

  if (error) {
    return { ok: false, error: error.message };
  }

  const eventType = validation.data.shouldSetClosedAt
    ? ACTIVITY_EVENT.REQUEST_CLOSED
    : ACTIVITY_EVENT.REQUEST_STATUS_CHANGED;

  await supabase.from('activity_event').insert({
    property_id: params.propertyId,
    unit_id: params.unitId,
    actor_id: actor.contactId,
    event_type: eventType,
    ref_type: 'request',
    ref_id: params.requestId,
    detail: {
      from_status: params.currentStatus,
      to_status: params.nextStatus,
    },
  });

  return { ok: true, error: null };
}

/**
 * Adds a public or internal comment to a request and logs request_comment_added.
 * @param supabase - Authenticated Supabase client.
 * @param actor - Acting user context.
 * @param params - Request comment parameters.
 * @returns Created comment ID or error code.
 */
export async function addRequestComment(
  supabase: SupabaseClient<Database>,
  actor: RequestActorContext,
  params: {
    propertyId: string;
    unitId: string | null;
    requestId: string;
    body: string;
    isInternal: boolean;
  },
): Promise<{ id: string | null; error: string | null }> {
  const validation = validateRequestCommentInput(params.body, params.isInternal, actor.role);
  if (!validation.ok || !validation.data) {
    return { id: null, error: validation.error ?? 'invalid_comment' };
  }

  const { data, error } = await supabase
    .from('request_comment')
    .insert({
      property_id: params.propertyId,
      request_id: params.requestId,
      author_id: actor.contactId,
      body: validation.data.body,
      is_internal: validation.data.isInternal,
    })
    .select('id')
    .single();

  if (error || !data) {
    return { id: null, error: error?.message ?? 'comment_failed' };
  }

  await supabase.from('activity_event').insert({
    property_id: params.propertyId,
    unit_id: params.unitId,
    actor_id: actor.contactId,
    event_type: ACTIVITY_EVENT.REQUEST_COMMENT_ADDED,
    ref_type: 'request',
    ref_id: params.requestId,
    detail: {
      visibility: validation.data.isInternal ? 'internal' : 'public',
    },
  });

  return { id: data.id, error: null };
}
