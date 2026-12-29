-- Purpose: Create entry_log table, CHECK constraints, indexes, and RLS policies.
-- Related task: Refs #45

-- 1. entry_log
CREATE TABLE public.entry_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.property(id),
  unit_id uuid NOT NULL REFERENCES public.private_unit(id),
  guest_id uuid NOT NULL REFERENCES public.contact(id),
  pass_id uuid REFERENCES public.guest_pass(id),
  entry_type text NOT NULL,
  in_at timestamptz NOT NULL DEFAULT now(),
  out_at timestamptz,
  appr_by uuid NOT NULL REFERENCES public.contact(id),
  rec_by uuid NOT NULL REFERENCES public.contact(id),
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_entry_log_type CHECK (entry_type IN ('qr', 'manual')),
  CONSTRAINT chk_entry_log_pass_scope CHECK (
    (entry_type = 'qr' AND pass_id IS NOT NULL)
    OR (entry_type = 'manual' AND pass_id IS NULL)
  ),
  CONSTRAINT chk_entry_log_out_at CHECK (out_at IS NULL OR out_at >= in_at)
);

CREATE INDEX idx_entry_log_property_id ON public.entry_log(property_id);
CREATE INDEX idx_entry_log_unit_id ON public.entry_log(unit_id);
CREATE INDEX idx_entry_log_guest_id ON public.entry_log(guest_id);
CREATE INDEX idx_entry_log_pass_id ON public.entry_log(pass_id) WHERE pass_id IS NOT NULL;
CREATE INDEX idx_entry_log_in_at ON public.entry_log(property_id, in_at DESC);

CREATE TRIGGER trg_entry_log_updated_at
  BEFORE UPDATE ON public.entry_log
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Row Level Security on entry_log
ALTER TABLE public.entry_log ENABLE ROW LEVEL SECURITY;

-- manager and staff read the whole property; unit roles read only their own units.
CREATE POLICY entry_log_select ON public.entry_log
  FOR SELECT TO authenticated
  USING (
    public.has_property_role(property_id, ARRAY['manager', 'staff'])
    OR public.has_unit_role(property_id, unit_id, ARRAY['owner', 'tenant', 'resident'])
  );

-- Only manager and staff can record entries at reception.
CREATE POLICY entry_log_insert ON public.entry_log
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_property_role(property_id, ARRAY['manager', 'staff'])
  );

-- Only manager and staff can update entries (e.g. set out_at). No DELETE policy.
CREATE POLICY entry_log_update ON public.entry_log
  FOR UPDATE TO authenticated
  USING (
    public.has_property_role(property_id, ARRAY['manager', 'staff'])
  )
  WITH CHECK (
    public.has_property_role(property_id, ARRAY['manager', 'staff'])
  );

-- 3. Privileges for authenticated role (RLS remains enforced)
GRANT SELECT, INSERT, UPDATE ON public.entry_log TO authenticated;
