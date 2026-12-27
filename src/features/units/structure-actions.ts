'use server';

/**
 * Purpose: Server Actions for creating and toggling locations, private units, and common areas.
 * Inputs: FormData submissions from SCR-03 structure forms.
 * Outputs: ActionState indicating success or a user-facing error message, plus path revalidation.
 */

import { revalidatePath } from 'next/cache';
import { validateLocationInput, validateSpaceInput } from '@/features/units/structure-service';
import { createClient } from '@/lib/supabase/server';

export interface StructureActionState {
  status: 'idle' | 'success' | 'error';
  message: string;
}

/**
 * Creates a hierarchical location (tower, floor, zone) for a property.
 * @param propertyId - Target property id.
 * @param _prevState - Previous action state.
 * @param formData - Submitted form fields (code, name, parent_id).
 * @returns Updated action state.
 */
export async function createLocationAction(
  propertyId: string,
  _prevState: StructureActionState,
  formData: FormData,
): Promise<StructureActionState> {
  try {
    const rawParent = String(formData.get('parent_id') ?? '').trim();
    const validated = validateLocationInput({
      property_id: propertyId,
      code: String(formData.get('code') ?? ''),
      name: String(formData.get('name') ?? ''),
      parent_id: rawParent || null,
    });

    const supabase = await createClient();
    const { error } = await supabase.from('location').insert({
      property_id: validated.property_id,
      code: validated.code,
      name: validated.name,
      parent_id: validated.parent_id ?? null,
    });

    if (error) {
      return { status: 'error', message: error.message };
    }

    revalidatePath(`/properties/${propertyId}/locations`);
    return { status: 'success', message: 'Ubicación creada.' };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'No se pudo crear la ubicación.',
    };
  }
}

/**
 * Creates a private unit for a property.
 * @param propertyId - Target property id.
 * @param _prevState - Previous action state.
 * @param formData - Submitted form fields (code, name, location_id).
 * @returns Updated action state.
 */
export async function createPrivateUnitAction(
  propertyId: string,
  _prevState: StructureActionState,
  formData: FormData,
): Promise<StructureActionState> {
  try {
    const rawLocation = String(formData.get('location_id') ?? '').trim();
    const validated = validateSpaceInput({
      property_id: propertyId,
      code: String(formData.get('code') ?? ''),
      name: String(formData.get('name') ?? ''),
      location_id: rawLocation || null,
    });

    const supabase = await createClient();
    const { error } = await supabase.from('private_unit').insert({
      property_id: validated.property_id,
      code: validated.code,
      name: validated.name,
      location_id: validated.location_id ?? null,
    });

    if (error) {
      return { status: 'error', message: error.message };
    }

    revalidatePath(`/properties/${propertyId}/locations`);
    return { status: 'success', message: 'Unidad privada creada.' };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'No se pudo crear la unidad.',
    };
  }
}

/**
 * Creates a common area for a property.
 * @param propertyId - Target property id.
 * @param _prevState - Previous action state.
 * @param formData - Submitted form fields (code, name, location_id).
 * @returns Updated action state.
 */
export async function createCommonAreaAction(
  propertyId: string,
  _prevState: StructureActionState,
  formData: FormData,
): Promise<StructureActionState> {
  try {
    const rawLocation = String(formData.get('location_id') ?? '').trim();
    const validated = validateSpaceInput({
      property_id: propertyId,
      code: String(formData.get('code') ?? ''),
      name: String(formData.get('name') ?? ''),
      location_id: rawLocation || null,
    });

    const supabase = await createClient();
    const { error } = await supabase.from('common_area').insert({
      property_id: validated.property_id,
      code: validated.code,
      name: validated.name,
      location_id: validated.location_id ?? null,
    });

    if (error) {
      return { status: 'error', message: error.message };
    }

    revalidatePath(`/properties/${propertyId}/locations`);
    return { status: 'success', message: 'Área común creada.' };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'No se pudo crear el área común.',
    };
  }
}

/**
 * Soft-toggles is_active for a location, private_unit, or common_area (BR-12).
 * @param propertyId - Target property id.
 * @param table - Target table name.
 * @param recordId - Target record id.
 * @param nextActive - Desired active state.
 * @returns Updated action state.
 */
export async function toggleStructureRecordAction(
  propertyId: string,
  table: 'location' | 'private_unit' | 'common_area',
  recordId: string,
  nextActive: boolean,
): Promise<StructureActionState> {
  try {
    const supabase = await createClient();
    const payload = { is_active: nextActive };
    const { error } = await supabase
      .from(table)
      .update(payload)
      .eq('id', recordId)
      .eq('property_id', propertyId);

    if (error) {
      return { status: 'error', message: error.message };
    }

    revalidatePath(`/properties/${propertyId}/locations`);
    return {
      status: 'success',
      message: nextActive ? 'Registro activado.' : 'Registro desactivado.',
    };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'No se pudo actualizar el estado.',
    };
  }
}
