/**
 * Purpose: Upload an optional building image to Supabase Storage and return its public URL.
 * Inputs: Supabase browser client, property code, and selected File object.
 * Outputs: Public URL string or throws an error message from Storage.
 */

import type { SupabaseClient } from '@supabase/supabase-js';

const PROPERTY_IMAGES_BUCKET = 'property-images';

/**
 * Uploads a building image file to the property-images bucket.
 *
 * @param supabase - Authenticated Supabase browser client.
 * @param propertyCode - Property code used to organize the file path.
 * @param file - Image file selected by the user.
 * @returns Public URL of the uploaded image.
 * @throws Error if the upload fails.
 */
export async function uploadPropertyImage(
  supabase: SupabaseClient,
  propertyCode: string,
  file: File
): Promise<string> {
  const safeCode = propertyCode.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
  const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
  const filePath = `${safeCode}/${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from(PROPERTY_IMAGES_BUCKET)
    .upload(filePath, file, { upsert: true });

  if (error) {
    throw new Error(error.message);
  }

  const { data } = supabase.storage.from(PROPERTY_IMAGES_BUCKET).getPublicUrl(filePath);
  return data.publicUrl;
}
