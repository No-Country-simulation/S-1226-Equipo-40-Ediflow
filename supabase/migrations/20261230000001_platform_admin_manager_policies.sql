-- Purpose: Allow platform_admin to manage contact, contact_relationship, and user_role when assigning property managers.
-- Related task: Refs #platform-admin

-- contact
CREATE POLICY contact_platform_admin_select ON public.contact
  FOR SELECT TO authenticated
  USING (public.is_platform_admin());

CREATE POLICY contact_platform_admin_insert ON public.contact
  FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin());

CREATE POLICY contact_platform_admin_update ON public.contact
  FOR UPDATE TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

-- contact_relationship
CREATE POLICY contact_relationship_platform_admin_select ON public.contact_relationship
  FOR SELECT TO authenticated
  USING (public.is_platform_admin());

CREATE POLICY contact_relationship_platform_admin_insert ON public.contact_relationship
  FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin());

-- user_role
CREATE POLICY user_role_platform_admin_select ON public.user_role
  FOR SELECT TO authenticated
  USING (public.is_platform_admin());

CREATE POLICY user_role_platform_admin_insert ON public.user_role
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    AND role = 'manager'
  );
