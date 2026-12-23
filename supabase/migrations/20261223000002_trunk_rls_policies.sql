-- Purpose: Enable Row Level Security and define access policies for all Trunk
--          core tables, isolating data by property and unit and enforcing role
--          permissions.
-- Related task: Refs #7

-- Helper functions (SECURITY DEFINER to avoid recursive RLS lookups on user_role)

CREATE OR REPLACE FUNCTION public.has_property_role(
  p_property_id uuid,
  p_roles text[]
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_role ur
    WHERE ur.user_id = auth.uid()
      AND ur.property_id = p_property_id
      AND ur.status = 'active'
      AND ur.role = ANY (p_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.has_unit_role(
  p_property_id uuid,
  p_unit_id uuid,
  p_roles text[]
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_role ur
    WHERE ur.user_id = auth.uid()
      AND ur.property_id = p_property_id
      AND ur.unit_id = p_unit_id
      AND ur.status = 'active'
      AND ur.role = ANY (p_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_unit_rented(
  p_property_id uuid,
  p_unit_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.contact_relationship cr
    WHERE cr.property_id = p_property_id
      AND cr.ref_type = 'private_unit'
      AND cr.ref_id = p_unit_id
      AND cr.role = 'tenant'
      AND cr.is_active = true
      AND cr.valid_from <= CURRENT_DATE
      AND (cr.valid_to IS NULL OR cr.valid_to >= CURRENT_DATE)
  );
$$;

CREATE OR REPLACE FUNCTION public.current_contact_id(p_property_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT ur.contact_id
  FROM public.user_role ur
  WHERE ur.user_id = auth.uid()
    AND ur.property_id = p_property_id
    AND ur.status = 'active'
  LIMIT 1;
$$;

-- Enable RLS on all 10 Trunk tables
ALTER TABLE public.property ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.location ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_unit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.common_area ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_relationship ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_role ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.config_option ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_event ENABLE ROW LEVEL SECURITY;

-- 1. property
CREATE POLICY property_select ON public.property
  FOR SELECT TO authenticated
  USING (
    public.has_property_role(id, ARRAY['manager', 'staff', 'owner', 'tenant', 'resident'])
  );

CREATE POLICY property_manage ON public.property
  FOR ALL TO authenticated
  USING (public.has_property_role(id, ARRAY['manager']))
  WITH CHECK (public.has_property_role(id, ARRAY['manager']));

-- 2. location
CREATE POLICY location_select ON public.location
  FOR SELECT TO authenticated
  USING (
    public.has_property_role(property_id, ARRAY['manager', 'staff', 'owner', 'tenant', 'resident'])
  );

CREATE POLICY location_manage ON public.location
  FOR ALL TO authenticated
  USING (public.has_property_role(property_id, ARRAY['manager']))
  WITH CHECK (public.has_property_role(property_id, ARRAY['manager']));

-- 3. private_unit
CREATE POLICY private_unit_select ON public.private_unit
  FOR SELECT TO authenticated
  USING (
    public.has_property_role(property_id, ARRAY['manager', 'staff'])
    OR public.has_unit_role(property_id, id, ARRAY['owner', 'tenant', 'resident'])
  );

CREATE POLICY private_unit_manage ON public.private_unit
  FOR ALL TO authenticated
  USING (public.has_property_role(property_id, ARRAY['manager']))
  WITH CHECK (public.has_property_role(property_id, ARRAY['manager']));

-- 4. common_area
CREATE POLICY common_area_select ON public.common_area
  FOR SELECT TO authenticated
  USING (
    public.has_property_role(property_id, ARRAY['manager', 'staff', 'owner', 'tenant', 'resident'])
  );

CREATE POLICY common_area_manage ON public.common_area
  FOR ALL TO authenticated
  USING (public.has_property_role(property_id, ARRAY['manager']))
  WITH CHECK (public.has_property_role(property_id, ARRAY['manager']));

-- 5. contact
-- Note: Staff access to contact PII (doc_num, phone, email) should be restricted
-- via column-level views/RPCs in the application layer (DEC-03).
CREATE POLICY contact_select ON public.contact
  FOR SELECT TO authenticated
  USING (
    public.has_property_role(property_id, ARRAY['manager', 'staff'])
    OR id = public.current_contact_id(property_id)
    OR EXISTS (
      SELECT 1
      FROM public.contact_relationship cr
      WHERE cr.property_id = contact.property_id
        AND cr.contact_id = contact.id
        AND cr.is_active = true
        AND (
          (cr.ref_type = 'property' AND cr.role = 'provider')
          OR (
            cr.ref_type = 'private_unit'
            AND public.has_unit_role(property_id, cr.ref_id, ARRAY['owner', 'tenant', 'resident'])
          )
        )
    )
  );

CREATE POLICY contact_insert ON public.contact
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_property_role(property_id, ARRAY['manager', 'staff'])
    OR public.has_property_role(property_id, ARRAY['owner', 'tenant'])
  );

-- DEC-02: only manager and the resident themselves can update their contact data.
CREATE POLICY contact_update ON public.contact
  FOR UPDATE TO authenticated
  USING (
    public.has_property_role(property_id, ARRAY['manager'])
    OR id = public.current_contact_id(property_id)
  )
  WITH CHECK (
    public.has_property_role(property_id, ARRAY['manager'])
    OR id = public.current_contact_id(property_id)
  );

-- 6. contact_relationship
CREATE POLICY contact_relationship_select ON public.contact_relationship
  FOR SELECT TO authenticated
  USING (
    public.has_property_role(property_id, ARRAY['manager', 'staff'])
    OR (ref_type = 'property' AND role = 'provider')
    OR (
      ref_type = 'private_unit'
      AND public.has_unit_role(property_id, ref_id, ARRAY['owner', 'tenant', 'resident'])
    )
  );

CREATE POLICY contact_relationship_insert ON public.contact_relationship
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_property_role(property_id, ARRAY['manager'])
    OR (
      public.has_property_role(property_id, ARRAY['staff'])
      AND role IN ('guest', 'provider')
    )
    OR (
      ref_type = 'private_unit'
      AND role = 'resident'
      AND (
        (
          public.has_unit_role(property_id, ref_id, ARRAY['owner'])
          AND NOT public.is_unit_rented(property_id, ref_id)
        )
        OR public.has_unit_role(property_id, ref_id, ARRAY['tenant'])
      )
    )
  );

CREATE POLICY contact_relationship_update ON public.contact_relationship
  FOR UPDATE TO authenticated
  USING (public.has_property_role(property_id, ARRAY['manager']))
  WITH CHECK (public.has_property_role(property_id, ARRAY['manager']));

-- 7. user_role (BR-02, AC-02, AC-03, BR-06)
CREATE POLICY user_role_select ON public.user_role
  FOR SELECT TO authenticated
  USING (
    public.has_property_role(property_id, ARRAY['manager', 'staff'])
    OR user_id = auth.uid()
    OR (
      unit_id IS NOT NULL
      AND public.has_unit_role(property_id, unit_id, ARRAY['owner', 'tenant', 'resident'])
    )
  );

CREATE POLICY user_role_insert ON public.user_role
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_property_role(property_id, ARRAY['manager'])
    OR (
      role = 'resident'
      AND unit_id IS NOT NULL
      AND (
        (
          public.has_unit_role(property_id, unit_id, ARRAY['owner'])
          AND NOT public.is_unit_rented(property_id, unit_id)
        )
        OR public.has_unit_role(property_id, unit_id, ARRAY['tenant'])
      )
    )
    OR (
      role = 'resident'
      AND unit_id IS NOT NULL
      AND status = 'pending'
      AND granted_by IS NULL
      AND public.has_unit_role(property_id, unit_id, ARRAY['resident'])
    )
  );

CREATE POLICY user_role_update ON public.user_role
  FOR UPDATE TO authenticated
  USING (
    public.has_property_role(property_id, ARRAY['manager'])
    OR (
      role = 'resident'
      AND unit_id IS NOT NULL
      AND (
        (
          public.has_unit_role(property_id, unit_id, ARRAY['owner'])
          AND NOT public.is_unit_rented(property_id, unit_id)
        )
        OR public.has_unit_role(property_id, unit_id, ARRAY['tenant'])
      )
    )
  )
  WITH CHECK (
    public.has_property_role(property_id, ARRAY['manager'])
    OR (
      role = 'resident'
      AND unit_id IS NOT NULL
      AND (
        (
          public.has_unit_role(property_id, unit_id, ARRAY['owner'])
          AND NOT public.is_unit_rented(property_id, unit_id)
        )
        OR public.has_unit_role(property_id, unit_id, ARRAY['tenant'])
      )
    )
  );

-- 8. config_option
CREATE POLICY config_option_select ON public.config_option
  FOR SELECT TO authenticated
  USING (
    public.has_property_role(property_id, ARRAY['manager', 'staff', 'owner', 'tenant', 'resident'])
  );

CREATE POLICY config_option_manage ON public.config_option
  FOR ALL TO authenticated
  USING (public.has_property_role(property_id, ARRAY['manager']))
  WITH CHECK (public.has_property_role(property_id, ARRAY['manager']));

-- 9. property_config
CREATE POLICY property_config_select ON public.property_config
  FOR SELECT TO authenticated
  USING (
    public.has_property_role(property_id, ARRAY['manager', 'staff', 'owner', 'tenant', 'resident'])
  );

CREATE POLICY property_config_manage ON public.property_config
  FOR ALL TO authenticated
  USING (public.has_property_role(property_id, ARRAY['manager']))
  WITH CHECK (public.has_property_role(property_id, ARRAY['manager']));

-- 10. activity_event (append-only: no UPDATE or DELETE policies)
CREATE POLICY activity_event_select ON public.activity_event
  FOR SELECT TO authenticated
  USING (
    public.has_property_role(property_id, ARRAY['manager', 'staff'])
    OR (
      unit_id IS NOT NULL
      AND public.has_unit_role(property_id, unit_id, ARRAY['owner', 'tenant', 'resident'])
    )
  );

CREATE POLICY activity_event_insert ON public.activity_event
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_property_role(property_id, ARRAY['manager', 'staff', 'owner', 'tenant', 'resident'])
  );
