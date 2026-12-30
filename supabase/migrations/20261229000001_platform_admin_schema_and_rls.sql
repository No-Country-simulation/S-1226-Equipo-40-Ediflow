-- Purpose: Create platform_admin table, is_platform_admin() helper, and RLS policies for global property management.
-- Related task: Refs #platform-admin

-- 1. platform_admin
CREATE TABLE public.platform_admin (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_platform_admin_user_id ON public.platform_admin(user_id);

CREATE TRIGGER trg_platform_admin_updated_at
  BEFORE UPDATE ON public.platform_admin
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Helper function for RLS policies
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.platform_admin
    WHERE user_id = auth.uid()
      AND is_active = true
  );
$$;

-- 3. Row Level Security on platform_admin
ALTER TABLE public.platform_admin ENABLE ROW LEVEL SECURITY;

-- Users can check their own status; platform admins can view all platform admins.
CREATE POLICY platform_admin_select ON public.platform_admin
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_platform_admin()
  );

-- Only active platform admins can add or update platform_admin rows.
CREATE POLICY platform_admin_insert ON public.platform_admin
  FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin());

CREATE POLICY platform_admin_update ON public.platform_admin
  FOR UPDATE TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

-- 4. Additive policies on property for platform admins
CREATE POLICY property_platform_admin_select ON public.property
  FOR SELECT TO authenticated
  USING (public.is_platform_admin());

CREATE POLICY property_platform_admin_insert ON public.property
  FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin());

-- 5. Privileges for authenticated role (RLS remains enforced)
GRANT SELECT, INSERT, UPDATE ON public.platform_admin TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_platform_admin() TO authenticated;
