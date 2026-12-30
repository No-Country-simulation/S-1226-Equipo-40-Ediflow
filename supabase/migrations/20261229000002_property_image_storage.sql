-- Purpose: Add optional image_url column to property and configure property-images storage bucket with RLS.
-- Related task: Refs #property-images

-- 1. Optional image URL on property
ALTER TABLE public.property
  ADD COLUMN IF NOT EXISTS image_url text;

-- 2. Allow platform admins to update properties from /select-property
CREATE POLICY property_platform_admin_update ON public.property
  FOR UPDATE TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

-- 3. Public storage bucket for building images
INSERT INTO storage.buckets (id, name, public)
VALUES ('property-images', 'property-images', true)
ON CONFLICT (id) DO NOTHING;

-- 4. Storage RLS policies for property-images
CREATE POLICY property_images_public_read ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'property-images');

CREATE POLICY property_images_admin_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'property-images'
    AND (
      public.is_platform_admin()
      OR EXISTS (
        SELECT 1
        FROM public.user_role
        WHERE user_id = auth.uid()
          AND role = 'manager'
          AND status = 'active'
      )
    )
  );

CREATE POLICY property_images_admin_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'property-images'
    AND (
      public.is_platform_admin()
      OR EXISTS (
        SELECT 1
        FROM public.user_role
        WHERE user_id = auth.uid()
          AND role = 'manager'
          AND status = 'active'
      )
    )
  )
  WITH CHECK (
    bucket_id = 'property-images'
    AND (
      public.is_platform_admin()
      OR EXISTS (
        SELECT 1
        FROM public.user_role
        WHERE user_id = auth.uid()
          AND role = 'manager'
          AND status = 'active'
      )
    )
  );
