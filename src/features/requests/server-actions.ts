'use server';

/**
 * Purpose: Next.js Server Action wrapper for creating requests and incidents.
 * Inputs: FormData from CreateRequestModal.
 * Outputs: Success flag or explicit error message; revalidates the requests list route.
 */

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { addRequestComment, createRequest, updateRequestStatus } from '@/features/requests/actions';
import { resolveProperty } from '@/features/properties/resolve-property';
import { ACTIVITY_EVENT } from '@/lib/constants/events';
import {
  REQUEST_ATTACHMENTS_BUCKET,
  type RequestPriority,
  type RequestStatus,
  type RequestType,
} from '@/lib/constants/requests';

export interface CreateRequestActionState {
  ok: boolean;
  error: string | null;
}

/**
 * Creates a new request or incident for the authenticated user.
 * @param _prevState - Previous form action state.
 * @param formData - Submitted form fields.
 * @returns Action state indicating success or failure.
 */
export async function createRequestAction(
  _prevState: CreateRequestActionState,
  formData: FormData,
): Promise<CreateRequestActionState> {
  const segment = String(formData.get('propertySegment') ?? '').trim();
  const reqType = String(formData.get('reqType') ?? 'request') as RequestType;
  const priority = String(formData.get('priority') ?? 'medium') as RequestPriority;
  const category = String(formData.get('category') ?? 'general').trim();
  const subcategoryRaw = String(formData.get('subcategory') ?? '').trim();
  const subcategory = subcategoryRaw || null;
  const dueAtRaw = String(formData.get('dueAt') ?? '').trim();
  const parsedDueAt = dueAtRaw ? new Date(dueAtRaw) : null;
  const dueAt = parsedDueAt && !Number.isNaN(parsedDueAt.getTime()) ? parsedDueAt.toISOString() : null;
  const title = String(formData.get('title') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const locationType = String(formData.get('locationType') ?? 'property');
  const unitId = locationType === 'unit' ? String(formData.get('unitId') ?? '').trim() || null : null;
  const areaId = locationType === 'area' ? String(formData.get('areaId') ?? '').trim() || null : null;
  const affectsUnit = formData.get('affectsUnit') === 'on';
  const isGeneral = formData.get('isGeneral') === 'on' || locationType === 'property';

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: 'not_authenticated' };
  }

  const propertyRes = await resolveProperty(supabase, segment);
  if (propertyRes.error || !propertyRes.data) {
    return { ok: false, error: 'property_not_found' };
  }
  const propertyId = propertyRes.data.id;

  const { data: roleRow } = await supabase
    .from('user_role')
    .select('contact_id, role')
    .eq('property_id', propertyId)
    .eq('user_id', user.id)
    .eq('status', 'active')
    .limit(1)
    .maybeSingle();

  if (!roleRow) {
    return { ok: false, error: 'no_active_role' };
  }

  const result = await createRequest(
    supabase,
    { contactId: roleRow.contact_id, role: roleRow.role },
    {
      propertyId,
      unitId,
      areaId,
      reqType,
      category,
      subcategory,
      priority,
      title,
      description,
      dueAt,
      affectsUnit,
      isGeneral,
    },
  );

  if (result.error || !result.id) {
    return { ok: false, error: result.error ?? 'create_failed' };
  }

  // Upload optional photo attachments to private Storage bucket and record metadata.
  const files = formData
    .getAll('attachments')
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);

  for (const file of files) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${propertyId}/${result.id}/${Date.now()}-${safeName}`;
    const { error: uploadError } = await supabase.storage
      .from(REQUEST_ATTACHMENTS_BUCKET)
      .upload(storagePath, file, {
        contentType: file.type || 'application/octet-stream',
        upsert: false,
      });

    if (!uploadError) {
      await supabase.from('request_attachment').insert({
        property_id: propertyId,
        request_id: result.id,
        storage_path: storagePath,
        uploaded_by: roleRow.contact_id,
      });
    }
  }

  revalidatePath(`/properties/${segment}/requests`);
  return { ok: true, error: null };
}

/**
 * Updates an existing request (fields or cancellation with reason).
 * RLS enforces that creators can only edit/cancel while status is 'open'.
 * @param _prevState - Previous form action state.
 * @param formData - Submitted form fields.
 * @returns Action state indicating success or failure.
 */
export async function updateRequestAction(
  _prevState: CreateRequestActionState,
  formData: FormData,
): Promise<CreateRequestActionState> {
  const segment = String(formData.get('propertySegment') ?? '').trim();
  const requestId = String(formData.get('requestId') ?? '').trim();
  const title = String(formData.get('title') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const category = String(formData.get('category') ?? '').trim();
  const subcategoryRaw = String(formData.get('subcategory') ?? '').trim();
  const subcategory = subcategoryRaw || null;
  const priority = String(formData.get('priority') ?? 'medium') as RequestPriority;
  const dueAtRaw = String(formData.get('dueAt') ?? '').trim();
  const parsedDueAt = dueAtRaw ? new Date(dueAtRaw) : null;
  const dueAt = parsedDueAt && !Number.isNaN(parsedDueAt.getTime()) ? parsedDueAt.toISOString() : null;
  const intent = String(formData.get('intent') ?? 'save');
  const cancelReasonRaw = String(formData.get('cancelReason') ?? '').trim();

  if (!requestId || !title || !description || !category) {
    return { ok: false, error: 'missing_required_fields' };
  }

  const supabase = await createClient();
  const propertyRes = await resolveProperty(supabase, segment);
  if (propertyRes.error || !propertyRes.data) {
    return { ok: false, error: 'property_not_found' };
  }
  const propertyId = propertyRes.data.id;

  const isCancel = intent === 'cancel';
  const { error } = await supabase
    .from('request')
    .update({
      title,
      description,
      category,
      subcategory,
      priority,
      due_at: dueAt,
      ...(isCancel
        ? {
            status: 'cancelled',
            closed_at: new Date().toISOString(),
            cancel_reason: cancelReasonRaw || null,
          }
        : {}),
    })
    .eq('id', requestId)
    .eq('property_id', propertyId);

  if (error) {
    return { ok: false, error: error.message };
  }

  // Upload any newly attached photos during edit to the private Storage bucket.
  const files = formData
    .getAll('attachments')
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);

  if (files.length > 0) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: roleRow } = user
      ? await supabase
          .from('user_role')
          .select('contact_id')
          .eq('property_id', propertyId)
          .eq('user_id', user.id)
          .eq('status', 'active')
          .limit(1)
          .maybeSingle()
      : { data: null };

    if (roleRow) {
      for (const file of files) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const storagePath = `${propertyId}/${requestId}/${Date.now()}-${safeName}`;
        const { error: uploadError } = await supabase.storage
          .from(REQUEST_ATTACHMENTS_BUCKET)
          .upload(storagePath, file, {
            contentType: file.type || 'application/octet-stream',
            upsert: false,
          });

        if (!uploadError) {
          await supabase.from('request_attachment').insert({
            property_id: propertyId,
            request_id: requestId,
            storage_path: storagePath,
            uploaded_by: roleRow.contact_id,
          });
        }
      }
    }
  }

  revalidatePath(`/properties/${segment}/requests`);
  revalidatePath(`/properties/${segment}/requests/${requestId}`);
  return { ok: true, error: null };
}

/**
 * Adds a public comment or internal note to a request (DEC-08).
 * @param formData - Submitted form fields.
 */
export async function addRequestCommentAction(formData: FormData): Promise<void> {
  const segment = String(formData.get('propertySegment') ?? '').trim();
  const requestId = String(formData.get('requestId') ?? '').trim();
  const unitIdRaw = String(formData.get('unitId') ?? '').trim();
  const body = String(formData.get('body') ?? '').trim();
  const isInternal = formData.get('isInternal') === 'on';

  if (!segment || !requestId || !body) {
    return;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return;
  }

  const propertyRes = await resolveProperty(supabase, segment);
  if (propertyRes.error || !propertyRes.data) {
    return;
  }
  const propertyId = propertyRes.data.id;

  const { data: roleRow } = await supabase
    .from('user_role')
    .select('contact_id, role')
    .eq('property_id', propertyId)
    .eq('user_id', user.id)
    .eq('status', 'active')
    .limit(1)
    .maybeSingle();

  if (!roleRow) {
    return;
  }

  await addRequestComment(
    supabase,
    { contactId: roleRow.contact_id, role: roleRow.role },
    {
      propertyId,
      unitId: unitIdRaw || null,
      requestId,
      body,
      isInternal,
    },
  );

  revalidatePath(`/properties/${segment}/requests/${requestId}`);
}

/**
 * Transitions a request status from the detail screen (SCR-03), enforcing DEC-03.
 * @param formData - Submitted form fields.
 */
export async function changeRequestStatusAction(formData: FormData): Promise<void> {
  const segment = String(formData.get('propertySegment') ?? '').trim();
  const requestId = String(formData.get('requestId') ?? '').trim();
  const unitIdRaw = String(formData.get('unitId') ?? '').trim();
  const currentStatus = String(formData.get('currentStatus') ?? '').trim() as RequestStatus;
  const nextStatus = String(formData.get('nextStatus') ?? '').trim() as RequestStatus;
  const assignedToRaw = String(formData.get('assignedTo') ?? '').trim();

  if (!segment || !requestId || !currentStatus || !nextStatus) {
    return;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return;
  }

  const propertyRes = await resolveProperty(supabase, segment);
  if (propertyRes.error || !propertyRes.data) {
    return;
  }
  const propertyId = propertyRes.data.id;

  const { data: roleRow } = await supabase
    .from('user_role')
    .select('contact_id, role')
    .eq('property_id', propertyId)
    .eq('user_id', user.id)
    .eq('status', 'active')
    .limit(1)
    .maybeSingle();

  if (!roleRow) {
    return;
  }

  await updateRequestStatus(
    supabase,
    { contactId: roleRow.contact_id, role: roleRow.role },
    {
      propertyId,
      unitId: unitIdRaw || null,
      requestId,
      currentStatus,
      nextStatus,
      assignedToContactId: assignedToRaw || null,
    },
  );

  revalidatePath(`/properties/${segment}/requests/${requestId}`);
  revalidatePath(`/properties/${segment}/requests`);
}

/**
 * Assigns or reassigns a responsible contact (manager, staff, or provider) to a request.
 * Logs request_assigned in activity_event without sensitive personal data.
 * @param formData - Submitted form fields.
 */
export async function assignRequestAction(formData: FormData): Promise<void> {
  const segment = String(formData.get('propertySegment') ?? '').trim();
  const requestId = String(formData.get('requestId') ?? '').trim();
  const unitIdRaw = String(formData.get('unitId') ?? '').trim();
  const assignedToRaw = String(formData.get('assignedTo') ?? '').trim();
  const dueAtRaw = String(formData.get('dueAt') ?? '').trim();
  const parsedDueAt = dueAtRaw ? new Date(dueAtRaw) : null;
  const dueAt = parsedDueAt && !Number.isNaN(parsedDueAt.getTime()) ? parsedDueAt.toISOString() : null;

  if (!segment || !requestId) {
    return;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return;
  }

  const propertyRes = await resolveProperty(supabase, segment);
  if (propertyRes.error || !propertyRes.data) {
    return;
  }
  const propertyId = propertyRes.data.id;

  const { data: roleRow } = await supabase
    .from('user_role')
    .select('contact_id, role')
    .eq('property_id', propertyId)
    .eq('user_id', user.id)
    .eq('status', 'active')
    .limit(1)
    .maybeSingle();

  if (!roleRow || (roleRow.role !== 'manager' && roleRow.role !== 'staff')) {
    return;
  }

  const assignedTo = assignedToRaw || null;
  const { error } = await supabase
    .from('request')
    .update({ assigned_to: assignedTo, due_at: dueAt })
    .eq('id', requestId)
    .eq('property_id', propertyId);

  if (error) {
    return;
  }

  await supabase.from('activity_event').insert({
    property_id: propertyId,
    unit_id: unitIdRaw || null,
    actor_id: roleRow.contact_id,
    event_type: ACTIVITY_EVENT.REQUEST_ASSIGNED,
    ref_type: 'request',
    ref_id: requestId,
    detail: {
      assigned_to: assignedTo,
    },
  });

  revalidatePath(`/properties/${segment}/requests/${requestId}`);
  revalidatePath(`/properties/${segment}/requests/${requestId}/manage`);
  revalidatePath(`/properties/${segment}/requests`);
}
