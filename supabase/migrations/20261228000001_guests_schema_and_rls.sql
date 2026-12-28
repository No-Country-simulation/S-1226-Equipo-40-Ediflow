-- Purpose: Create guest_pass table, add guest_pass_cancelled event type, and configure RLS policies.
-- Related task: Refs #41

-- 1. guest_pass
CREATE TABLE public.guest_pass (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.property(id),
  unit_id uuid NOT NULL REFERENCES public.private_unit(id),
  guest_id uuid NOT NULL REFERENCES public.contact(id),
  reg_by uuid NOT NULL REFERENCES public.contact(id),
  pass_type text NOT NULL DEFAULT 'single_use',
  max_guests int NOT NULL DEFAULT 1,
  companions_note text,
  valid_from timestamptz NOT NULL,
  valid_to timestamptz NOT NULL,
  qr_code text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_guest_pass_qr_code UNIQUE (qr_code),
  CONSTRAINT chk_guest_pass_type CHECK (pass_type IN ('single_use', 'recurring')),
  CONSTRAINT chk_guest_pass_status CHECK (status IN ('active', 'used', 'expired', 'cancelled')),
  CONSTRAINT chk_guest_pass_max_guests CHECK (max_guests >= 1),
  CONSTRAINT chk_guest_pass_validity CHECK (valid_to > valid_from)
);

CREATE INDEX idx_guest_pass_property_id ON public.guest_pass(property_id);
CREATE INDEX idx_guest_pass_unit_id ON public.guest_pass(unit_id);
CREATE INDEX idx_guest_pass_guest_id ON public.guest_pass(guest_id);
CREATE INDEX idx_guest_pass_status ON public.guest_pass(property_id, status);
CREATE INDEX idx_guest_pass_validity ON public.guest_pass(property_id, valid_from, valid_to);

CREATE TRIGGER trg_guest_pass_updated_at
  BEFORE UPDATE ON public.guest_pass
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Allow guest_pass_cancelled in activity_event.event_type
ALTER TABLE public.activity_event
  DROP CONSTRAINT chk_activity_event_type;

ALTER TABLE public.activity_event
  ADD CONSTRAINT chk_activity_event_type CHECK (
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
      'guest_pass_cancelled',
      'entry_recorded'
    )
  );

-- 3. Row Level Security on guest_pass
ALTER TABLE public.guest_pass ENABLE ROW LEVEL SECURITY;

-- manager and staff read all passes in the property; unit roles read only their own units.
CREATE POLICY guest_pass_select ON public.guest_pass
  FOR SELECT TO authenticated
  USING (
    public.has_property_role(property_id, ARRAY['manager', 'staff'])
    OR public.has_unit_role(property_id, unit_id, ARRAY['owner', 'tenant', 'resident'])
  );

-- staff cannot create passes; manager can create for any unit; unit roles only for their own units.
CREATE POLICY guest_pass_insert ON public.guest_pass
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_property_role(property_id, ARRAY['manager'])
    OR public.has_unit_role(property_id, unit_id, ARRAY['owner', 'tenant', 'resident'])
  );

-- Only manager or the creator (reg_by) can update a pass (e.g. cancel it). No DELETE policy.
CREATE POLICY guest_pass_update ON public.guest_pass
  FOR UPDATE TO authenticated
  USING (
    public.has_property_role(property_id, ARRAY['manager'])
    OR reg_by = public.current_contact_id(property_id)
  )
  WITH CHECK (
    public.has_property_role(property_id, ARRAY['manager'])
    OR reg_by = public.current_contact_id(property_id)
  );

-- 4. Privileges for authenticated role (RLS remains enforced)
GRANT SELECT, INSERT, UPDATE ON public.guest_pass TO authenticated;
