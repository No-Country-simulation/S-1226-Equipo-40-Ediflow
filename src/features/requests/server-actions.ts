'use server';

/**
 * Purpose: Next.js Server Action wrapper for creating requests and incidents.
 * Inputs: FormData from CreateRequestModal.
 * Outputs: Success flag or explicit error message; revalidates the requests list route.
 */

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createRequest } from '@/features/requests/actions';
import { resolveProperty } from '@/features/properties/resolve-property';
import type { RequestPriority, RequestType } from '@/lib/constants/requests';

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
      priority,
      title,
      description,
      affectsUnit,
      isGeneral,
    },
  );

  if (result.error) {
    return { ok: false, error: result.error };
  }

  revalidatePath(`/properties/${segment}/requests`);
  return { ok: true, error: null };
}
