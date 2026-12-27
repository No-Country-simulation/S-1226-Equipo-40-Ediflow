-- Purpose: Create core database schema for the Trunk module (property, physical
--          structure, contacts, relationships, user roles, configuration, and
--          activity history).
-- Related task: Refs #6

-- Reusable trigger function to keep updated_at current on mutable tables.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. property
CREATE TABLE public.property (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  address text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_property_updated_at
  BEFORE UPDATE ON public.property
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. location (hierarchical: tower, floor, zone)
CREATE TABLE public.location (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.property(id),
  code text NOT NULL,
  name text NOT NULL,
  parent_id uuid REFERENCES public.location(id),
  sort_order int,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_location_property_code UNIQUE (property_id, code)
);

CREATE INDEX idx_location_property_id ON public.location(property_id);
CREATE INDEX idx_location_parent_id ON public.location(parent_id);

CREATE TRIGGER trg_location_updated_at
  BEFORE UPDATE ON public.location
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. private_unit
CREATE TABLE public.private_unit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.property(id),
  code text NOT NULL,
  name text NOT NULL,
  location_id uuid REFERENCES public.location(id),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_private_unit_property_code UNIQUE (property_id, code)
);

CREATE INDEX idx_private_unit_property_id ON public.private_unit(property_id);
CREATE INDEX idx_private_unit_location_id ON public.private_unit(location_id);

CREATE TRIGGER trg_private_unit_updated_at
  BEFORE UPDATE ON public.private_unit
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. common_area
CREATE TABLE public.common_area (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.property(id),
  code text NOT NULL,
  name text NOT NULL,
  location_id uuid REFERENCES public.location(id),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_common_area_property_code UNIQUE (property_id, code)
);

CREATE INDEX idx_common_area_property_id ON public.common_area(property_id);
CREATE INDEX idx_common_area_location_id ON public.common_area(location_id);

CREATE TRIGGER trg_common_area_updated_at
  BEFORE UPDATE ON public.common_area
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. contact
CREATE TABLE public.contact (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.property(id),
  code text NOT NULL,
  type text NOT NULL,
  first_name text NOT NULL,
  last_name text,
  display_name text NOT NULL,
  doc_type text,
  doc_num text,
  phone text,
  email text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_contact_property_code UNIQUE (property_id, code),
  CONSTRAINT chk_contact_type CHECK (type IN ('person', 'company'))
);

CREATE INDEX idx_contact_property_id ON public.contact(property_id);
CREATE INDEX idx_contact_doc_num ON public.contact(property_id, doc_num) WHERE doc_num IS NOT NULL;

CREATE TRIGGER trg_contact_updated_at
  BEFORE UPDATE ON public.contact
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. contact_relationship
CREATE TABLE public.contact_relationship (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.property(id),
  contact_id uuid NOT NULL REFERENCES public.contact(id),
  ref_type text NOT NULL,
  ref_id uuid NOT NULL,
  role text NOT NULL,
  valid_from date NOT NULL,
  valid_to date,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_contact_relationship_ref_type CHECK (ref_type IN ('private_unit', 'property')),
  CONSTRAINT chk_contact_relationship_role CHECK (
    role IN ('manager', 'staff', 'owner', 'tenant', 'resident', 'guest', 'provider')
  ),
  CONSTRAINT chk_contact_relationship_dates CHECK (valid_to IS NULL OR valid_to >= valid_from)
);

CREATE INDEX idx_contact_relationship_property_id ON public.contact_relationship(property_id);
CREATE INDEX idx_contact_relationship_contact_id ON public.contact_relationship(contact_id);
CREATE INDEX idx_contact_relationship_ref ON public.contact_relationship(ref_type, ref_id);
CREATE INDEX idx_contact_relationship_active_role
  ON public.contact_relationship(property_id, ref_type, ref_id, role)
  WHERE is_active = true AND valid_to IS NULL;

CREATE TRIGGER trg_contact_relationship_updated_at
  BEFORE UPDATE ON public.contact_relationship
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. user_role (granted_by is nullable for resident pending requests)
CREATE TABLE public.user_role (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.property(id),
  user_id uuid REFERENCES auth.users(id),
  contact_id uuid NOT NULL REFERENCES public.contact(id),
  unit_id uuid REFERENCES public.private_unit(id),
  role text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  granted_by uuid REFERENCES public.contact(id),
  granted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_user_role_role CHECK (
    role IN ('manager', 'staff', 'owner', 'tenant', 'resident')
  ),
  CONSTRAINT chk_user_role_status CHECK (
    status IN ('pending', 'active', 'suspended', 'revoked')
  ),
  CONSTRAINT chk_user_role_unit_scope CHECK (
    (role IN ('manager', 'staff') AND unit_id IS NULL)
    OR (role IN ('owner', 'tenant', 'resident') AND unit_id IS NOT NULL)
  )
);

CREATE INDEX idx_user_role_property_id ON public.user_role(property_id);
CREATE INDEX idx_user_role_user_id ON public.user_role(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_user_role_contact_id ON public.user_role(contact_id);
CREATE INDEX idx_user_role_unit_id ON public.user_role(unit_id) WHERE unit_id IS NOT NULL;
CREATE INDEX idx_user_role_status ON public.user_role(property_id, status);

CREATE TRIGGER trg_user_role_updated_at
  BEFORE UPDATE ON public.user_role
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. config_option (editable catalogs per property)
CREATE TABLE public.config_option (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.property(id),
  category text NOT NULL,
  code text NOT NULL,
  name text NOT NULL,
  sort_order int,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_config_option_property_category_code UNIQUE (property_id, category, code)
);

CREATE INDEX idx_config_option_property_id ON public.config_option(property_id);

CREATE TRIGGER trg_config_option_updated_at
  BEFORE UPDATE ON public.config_option
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 9. property_config
CREATE TABLE public.property_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.property(id),
  cfg_key text NOT NULL,
  cfg_val text NOT NULL,
  cfg_type text NOT NULL,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_property_config_property_key UNIQUE (property_id, cfg_key),
  CONSTRAINT chk_property_config_type CHECK (cfg_type IN ('int', 'bool', 'text'))
);

CREATE INDEX idx_property_config_property_id ON public.property_config(property_id);

CREATE TRIGGER trg_property_config_updated_at
  BEFORE UPDATE ON public.property_config
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 10. activity_event (append-only; intentionally omits updated_at)
CREATE TABLE public.activity_event (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.property(id),
  unit_id uuid REFERENCES public.private_unit(id),
  actor_id uuid REFERENCES public.contact(id),
  event_type text NOT NULL,
  ref_type text NOT NULL,
  ref_id uuid NOT NULL,
  detail jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_activity_event_type CHECK (
    event_type IN (
      'contact_created',
      'relationship_started',
      'relationship_ended',
      'access_requested',
      'access_granted',
      'access_rejected',
      'access_activated',
      'access_suspended',
      'access_restored',
      'access_revoked',
      'config_changed',
      'srv_locked',
      'srv_unlocked',
      'guest_registered',
      'entry_recorded'
    )
  )
);

CREATE INDEX idx_activity_event_property_id ON public.activity_event(property_id);
CREATE INDEX idx_activity_event_unit_id ON public.activity_event(unit_id) WHERE unit_id IS NOT NULL;
CREATE INDEX idx_activity_event_ref ON public.activity_event(ref_type, ref_id);
CREATE INDEX idx_activity_event_created_at ON public.activity_event(property_id, created_at DESC);
