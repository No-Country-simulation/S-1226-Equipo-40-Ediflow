/**
 * Purpose: Query request records, comments, attachments, and limited general summaries.
 * Inputs: Authenticated Supabase client and property/request identifiers.
 * Outputs: Typed view models scoped by Row Level Security.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';
import type { RequestPriority, RequestStatus, RequestType } from '@/lib/constants/requests';

export interface RequestListItem {
  id: string;
  propertyId: string;
  unitId: string | null;
  areaId: string | null;
  reqType: RequestType;
  category: string;
  subcategory: string | null;
  priority: RequestPriority;
  title: string;
  description: string;
  status: RequestStatus;
  affectsUnit: boolean;
  isGeneral: boolean;
  createdBy: string;
  assignedTo: string | null;
  dueAt: string | null;
  cancelReason: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RequestGeneralSummaryItem {
  id: string | null;
  propertyId: string | null;
  areaId: string | null;
  reqType: string | null;
  category: string | null;
  subcategory: string | null;
  title: string | null;
  status: string | null;
  dueAt: string | null;
  createdAt: string | null;
}

export interface RequestCommentItem {
  id: string;
  propertyId: string;
  requestId: string;
  authorId: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
}

/**
 * Lists requests visible to the current user for a property, ordered newest first.
 * @param supabase - Authenticated Supabase client.
 * @param propertyId - Property UUID.
 * @returns List of requests or an error message.
 */
export async function listRequests(
  supabase: SupabaseClient<Database>,
  propertyId: string,
): Promise<{ data: RequestListItem[] | null; error: string | null }> {
  const { data, error } = await supabase
    .from('request')
    .select('*')
    .eq('property_id', propertyId)
    .order('created_at', { ascending: false });

  if (error || !data) {
    return { data: null, error: error?.message ?? 'load_error' };
  }

  return {
    data: data.map((row) => ({
      id: row.id,
      propertyId: row.property_id,
      unitId: row.unit_id,
      areaId: row.area_id,
      reqType: row.req_type as RequestType,
      category: row.category,
      subcategory: row.subcategory,
      priority: row.priority as RequestPriority,
      title: row.title,
      description: row.description,
      status: row.status as RequestStatus,
      affectsUnit: row.affects_unit,
      isGeneral: row.is_general,
      createdBy: row.created_by,
      assignedTo: row.assigned_to,
      dueAt: row.due_at,
      cancelReason: row.cancel_reason,
      closedAt: row.closed_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
    error: null,
  };
}

/**
 * Lists limited general/common area request summaries (DEC-05: no creator or assignee).
 * @param supabase - Authenticated Supabase client.
 * @param propertyId - Property UUID.
 * @returns Limited summary rows or an error message.
 */
export async function listGeneralRequestSummaries(
  supabase: SupabaseClient<Database>,
  propertyId: string,
): Promise<{ data: RequestGeneralSummaryItem[] | null; error: string | null }> {
  const { data, error } = await supabase
    .from('request_general_summary')
    .select('id, property_id, area_id, req_type, category, subcategory, title, status, due_at, created_at')
    .eq('property_id', propertyId)
    .order('created_at', { ascending: false });

  if (error || !data) {
    return { data: null, error: error?.message ?? 'load_error' };
  }

  return {
    data: data.map((row) => ({
      id: row.id,
      propertyId: row.property_id,
      areaId: row.area_id,
      reqType: row.req_type,
      category: row.category,
      subcategory: row.subcategory,
      title: row.title,
      status: row.status,
      dueAt: row.due_at,
      createdAt: row.created_at,
    })),
    error: null,
  };
}

/**
 * Lists comments for a request ordered oldest first.
 * RLS hides internal comments from unit roles.
 * @param supabase - Authenticated Supabase client.
 * @param requestId - Request UUID.
 * @returns Comment items or an error message.
 */
export async function listRequestComments(
  supabase: SupabaseClient<Database>,
  requestId: string,
): Promise<{ data: RequestCommentItem[] | null; error: string | null }> {
  const { data, error } = await supabase
    .from('request_comment')
    .select('id, property_id, request_id, author_id, body, is_internal, created_at')
    .eq('request_id', requestId)
    .order('created_at', { ascending: true });

  if (error || !data) {
    return { data: null, error: error?.message ?? 'load_error' };
  }

  return {
    data: data.map((row) => ({
      id: row.id,
      propertyId: row.property_id,
      requestId: row.request_id,
      authorId: row.author_id,
      body: row.body,
      isInternal: row.is_internal,
      createdAt: row.created_at,
    })),
    error: null,
  };
}
