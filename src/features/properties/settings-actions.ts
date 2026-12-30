'use server';

/**
 * Purpose: Server Actions for mutating property metadata, property_config, and config_option.
 * Inputs: FormData submissions from SCR-02 settings forms.
 * Outputs: ActionState indicating success or a user-facing error message, plus path revalidation.
 */

import { revalidatePath } from 'next/cache';
import { buildActivityEvent } from '@/features/activity/activity-service';
import {
  deactivateRecordPayload,
  preparePropertyConfigChange,
  validatePropertyInput,
} from '@/features/properties/property-service';
import {
  PROPERTY_CONFIG_KEYS,
  PROPERTY_CONFIG_TYPES,
  type PropertyConfigKey,
  type PropertyConfigType,
} from '@/lib/constants/config';
import { createClient } from '@/lib/supabase/server';

export interface SettingsActionState {
  status: 'idle' | 'success' | 'error';
  message: string;
}

const VALID_CONFIG_KEYS = new Set<string>(Object.values(PROPERTY_CONFIG_KEYS));
const VALID_CONFIG_TYPES = new Set<string>(PROPERTY_CONFIG_TYPES);

/**
 * Updates property name, code, and address.
 * @param propertyId - Target property id.
 * @param _prevState - Previous action state.
 * @param formData - Submitted form fields (code, name, address).
 * @returns Updated action state.
 */
export async function updatePropertyAction(
  propertyId: string,
  _prevState: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  try {
    const validated = validatePropertyInput({
      code: String(formData.get('code') ?? ''),
      name: String(formData.get('name') ?? ''),
      address: String(formData.get('address') ?? ''),
    });

    const rawImageUrl = formData.get('image_url');
    const imageUrl = typeof rawImageUrl === 'string' && rawImageUrl.trim() ? rawImageUrl.trim() : null;

    const supabase = await createClient();
    const updatePayload: {
      code: string;
      name: string;
      address: string | null;
      image_url?: string | null;
    } = {
      code: validated.code,
      name: validated.name,
      address: validated.address,
    };

    if (imageUrl !== null) {
      updatePayload.image_url = imageUrl;
    }

    const { error } = await supabase
      .from('property')
      .update(updatePayload)
      .eq('id', propertyId);

    if (error) {
      return { status: 'error', message: error.message };
    }

    revalidatePath('/properties', 'layout');
    return { status: 'success', message: 'Propiedad actualizada.' };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'No se pudo actualizar la propiedad.',
    };
  }
}

/**
 * Updates a property_config value and records a config_changed event in activity_event.
 * @param propertyId - Target property id.
 * @param _prevState - Previous action state.
 * @param formData - Submitted form fields (cfg_key, cfg_type, previous_val, cfg_val, description).
 * @returns Updated action state.
 */
export async function updatePropertyConfigAction(
  propertyId: string,
  _prevState: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  try {
    const rawKey = String(formData.get('cfg_key') ?? '').trim();
    const rawType = String(formData.get('cfg_type') ?? '').trim();
    if (!VALID_CONFIG_KEYS.has(rawKey)) {
      return { status: 'error', message: `Clave de configuración no válida: ${rawKey}` };
    }
    if (!VALID_CONFIG_TYPES.has(rawType)) {
      return { status: 'error', message: `Tipo de configuración no válido: ${rawType}` };
    }

    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      return { status: 'error', message: 'Debes iniciar sesión para editar la configuración.' };
    }

    const previousValRaw = formData.get('previous_val');
    const previousVal = previousValRaw !== null ? String(previousValRaw) : null;
    const newVal = String(formData.get('cfg_val') ?? '');
    const descriptionRaw = formData.get('description');
    const description = descriptionRaw ? String(descriptionRaw).trim() : null;

    const { data: actorRole } = await supabase
      .from('user_role')
      .select('contact_id')
      .eq('property_id', propertyId)
      .eq('user_id', userData.user.id)
      .limit(1)
      .maybeSingle();

    const { config, event } = preparePropertyConfigChange({
      property_id: propertyId,
      actor_id: actorRole?.contact_id ?? '',
      cfg_key: rawKey as PropertyConfigKey,
      cfg_type: rawType as PropertyConfigType,
      previous_val: previousVal,
      new_val: newVal,
      description,
    });

    const { error: upsertError } = await supabase
      .from('property_config')
      .upsert(config, { onConflict: 'property_id,cfg_key' });

    if (upsertError) {
      return { status: 'error', message: upsertError.message };
    }

    const eventPayload = buildActivityEvent(event);
    const { error: eventError } = await supabase.from('activity_event').insert(eventPayload);
    if (eventError) {
      return {
        status: 'error',
        message: `Configuración guardada, pero falló el registro de evento: ${eventError.message}`,
      };
    }

    revalidatePath('/properties', 'layout');
    return { status: 'success', message: `Parámetro ${config.cfg_key} actualizado.` };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'No se pudo actualizar el parámetro.',
    };
  }
}

function slugifyCode(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Creates a new editable config_option row for the property.
 * Auto-generates code from name when omitted.
 * @param propertyId - Target property id.
 * @param _prevState - Previous action state.
 * @param formData - Submitted form fields (category, name, optional code).
 * @returns Updated action state.
 */
export async function createConfigOptionAction(
  propertyId: string,
  _prevState: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  try {
    const category = String(formData.get('category') ?? '').trim();
    const name = String(formData.get('name') ?? '').trim();
    const rawCode = String(formData.get('code') ?? '').trim();
    const code = rawCode ? slugifyCode(rawCode) : slugifyCode(name);

    if (!category || !code || !name) {
      return { status: 'error', message: 'Categoría y nombre son obligatorios.' };
    }

    const supabase = await createClient();
    const { error } = await supabase.from('config_option').insert({
      property_id: propertyId,
      category,
      code,
      name,
    });

    if (error) {
      return { status: 'error', message: error.message };
    }

    revalidatePath('/properties', 'layout');
    return { status: 'success', message: 'Opción agregada al catálogo.' };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'No se pudo agregar la opción.',
    };
  }
}

/**
 * Soft-toggles is_active for a config_option row (BR-12: no hard deletes).
 * @param propertyId - Target property id.
 * @param optionId - Target config_option id.
 * @param nextActive - Desired active state.
 * @returns Updated action state.
 */
export async function toggleConfigOptionAction(
  propertyId: string,
  optionId: string,
  nextActive: boolean,
): Promise<SettingsActionState> {
  try {
    const supabase = await createClient();
    const payload = nextActive ? { is_active: true } : deactivateRecordPayload();
    const { error } = await supabase
      .from('config_option')
      .update(payload)
      .eq('id', optionId)
      .eq('property_id', propertyId);

    if (error) {
      return { status: 'error', message: error.message };
    }

    revalidatePath('/properties', 'layout');
    return {
      status: 'success',
      message: nextActive ? 'Opción activada.' : 'Opción desactivada.',
    };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'No se pudo actualizar el estado.',
    };
  }
}
