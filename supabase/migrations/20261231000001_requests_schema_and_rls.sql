-- Purpose: Create request, request_comment, request_attachment tables, limited summary view, activity_event types, private storage bucket, and RLS policies.
-- Related task: Requests module schema and RLS (refs docs/specs/requests.md)

-- 1. request
CREATE TABLE public.request (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.property(id),
  unit_id uuid REFERENCES public.private_unit(id),
  area_id uuid REFERENCES public.common_area(id),
  req_type text NOT NULL,
  category text NOT NULL,
  priority text NOT NULL DEFAULT 'medium',
  title text NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'open',
  affects_unit boolean NOT NULL DEFAULT false,
  is_general boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL REFERENCES public.contact(id),
  assigned_to uuid REFERENCES public.contact(id),
  closed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_request_type CHECK (req_type IN ('request', 'incident')),
  CONSTRAINT chk_request_priority CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  CONSTRAINT chk_request_status CHECK (
    status IN ('open', 'in_progress', 'closed_resolved', 'closed_derived', 'cancelled')
  ),
  CONSTRAINT chk_request_location CHECK (NOT (unit_id IS NOT NULL AND area_id IS NOT NULL)),
  CONSTRAINT chk_request_closed_at CHECK (
    (status IN ('closed_resolved', 'closed_derived', 'cancelled') AND closed_at IS NOT NULL)
    OR (status IN ('open', 'in_progress') AND closed_at IS NULL)
  )
);

CREATE INDEX idx_request_property_id ON public.request(property_id);
CREATE INDEX idx_request_unit_id ON public.request(unit_id) WHERE unit_id IS NOT NULL;
CREATE INDEX idx_request_area_id ON public.request(area_id) WHERE area_id IS NOT NULL;
CREATE INDEX idx_request_status ON public.request(property_id, status);
CREATE INDEX idx_request_assigned_to ON public.request(assigned_to) WHERE assigned_to IS NOT NULL;
CREATE INDEX idx_request_created_by ON public.request(created_by);
CREATE INDEX idx_request_is_general ON public.request(property_id, is_general) WHERE is_general = true;

CREATE TRIGGER trg_request_updated_at
  BEFORE UPDATE ON public.request
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. request_comment
CREATE TABLE public.request_comment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.property(id),
  request_id uuid NOT NULL REFERENCES public.request(id),
  author_id uuid NOT NULL REFERENCES public.contact(id),
  body text NOT NULL,
  is_internal boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_request_comment_property_id ON public.request_comment(property_id);
CREATE INDEX idx_request_comment_request_id ON public.request_comment(request_id);
CREATE INDEX idx_request_comment_author_id ON public.request_comment(author_id);

CREATE TRIGGER trg_request_comment_updated_at
  BEFORE UPDATE ON public.request_comment
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. request_attachment
CREATE TABLE public.request_attachment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.property(id),
  request_id uuid NOT NULL REFERENCES public.request(id),
  storage_path text NOT NULL,
  uploaded_by uuid NOT NULL REFERENCES public.contact(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_request_attachment_property_id ON public.request_attachment(property_id);
CREATE INDEX idx_request_attachment_request_id ON public.request_attachment(request_id);

CREATE TRIGGER trg_request_attachment_updated_at
  BEFORE UPDATE ON public.request_attachment
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Update activity_event.event_type constraint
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
      'entry_recorded',
      'request_created',
      'request_assigned',
      'request_status_changed',
      'request_comment_added',
      'request_closed'
    )
  );

-- 5. Limited view for general / common area requests (DEC-05: no created_by, no assigned_to)
CREATE VIEW public.request_general_summary AS
SELECT
  r.id,
  r.property_id,
  r.area_id,
  r.req_type,
  r.category,
  r.title,
  r.status,
  r.created_at
FROM public.request r
WHERE r.is_general = true;

-- 6. Row Level Security on request
ALTER TABLE public.request ENABLE ROW LEVEL SECURITY;

-- manager and staff read the whole property.
-- tenant and resident read requests of their own unit.
-- owner reads requests of their own unit, or when the unit is rented only if affects_unit = true.
-- creator always reads their own request.
CREATE POLICY request_select ON public.request
  FOR SELECT TO authenticated
  USING (
    public.has_property_role(property_id, ARRAY['manager', 'staff'])
    OR created_by = public.current_contact_id(property_id)
    OR (
      unit_id IS NOT NULL
      AND (
        public.has_unit_role(property_id, unit_id, ARRAY['tenant', 'resident'])
        OR (
          public.has_unit_role(property_id, unit_id, ARRAY['owner'])
          AND (
            affects_unit = true
            OR NOT EXISTS (
              SELECT 1
              FROM public.contact_relationship cr
              WHERE cr.property_id = request.property_id
                AND cr.ref_type = 'private_unit'
                AND cr.ref_id = request.unit_id
                AND cr.role = 'tenant'
                AND cr.valid_from <= CURRENT_DATE
                AND (cr.valid_to IS NULL OR cr.valid_to >= CURRENT_DATE)
            )
          )
        )
      )
    )
  );

-- Any authenticated member of the property can create requests/incidents without unit_service restrictions (BR-01).
CREATE POLICY request_insert ON public.request
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_property_role(property_id, ARRAY['manager', 'staff'])
    OR (
      unit_id IS NOT NULL
      AND public.has_unit_role(property_id, unit_id, ARRAY['owner', 'tenant', 'resident'])
    )
    OR (
      unit_id IS NULL
      AND public.current_contact_id(property_id) IS NOT NULL
    )
  );

-- manager can update any request in the property.
-- staff can update requests, but can only set status = 'closed_resolved' when assigned to them (DEC-03).
CREATE POLICY request_update ON public.request
  FOR UPDATE TO authenticated
  USING (
    public.has_property_role(property_id, ARRAY['manager', 'staff'])
  )
  WITH CHECK (
    public.has_property_role(property_id, ARRAY['manager'])
    OR (
      public.has_property_role(property_id, ARRAY['staff'])
      AND (
        status <> 'closed_resolved'
        OR assigned_to = public.current_contact_id(property_id)
      )
    )
  );

-- 7. Row Level Security on request_comment
ALTER TABLE public.request_comment ENABLE ROW LEVEL SECURITY;

CREATE POLICY request_comment_select ON public.request_comment
  FOR SELECT TO authenticated
  USING (
    public.has_property_role(property_id, ARRAY['manager', 'staff'])
    OR (
      is_internal = false
      AND EXISTS (
        SELECT 1
        FROM public.request r
        WHERE r.id = request_comment.request_id
          AND r.property_id = request_comment.property_id
      )
    )
  );

CREATE POLICY request_comment_insert ON public.request_comment
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_property_role(property_id, ARRAY['manager', 'staff'])
    OR (
      is_internal = false
      AND author_id = public.current_contact_id(property_id)
      AND EXISTS (
        SELECT 1
        FROM public.request r
        WHERE r.id = request_comment.request_id
          AND r.property_id = request_comment.property_id
      )
    )
  );

-- 8. Row Level Security on request_attachment
ALTER TABLE public.request_attachment ENABLE ROW LEVEL SECURITY;

CREATE POLICY request_attachment_select ON public.request_attachment
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.request r
      WHERE r.id = request_attachment.request_id
        AND r.property_id = request_attachment.property_id
    )
  );

CREATE POLICY request_attachment_insert ON public.request_attachment
  FOR INSERT TO authenticated
  WITH CHECK (
    uploaded_by = public.current_contact_id(property_id)
    AND EXISTS (
      SELECT 1
      FROM public.request r
      WHERE r.id = request_attachment.request_id
        AND r.property_id = request_attachment.property_id
    )
  );

-- 9. Private Storage bucket for request attachments
INSERT INTO storage.buckets (id, name, public)
VALUES ('request-attachments', 'request-attachments', false)
ON CONFLICT (id) DO NOTHING;

-- 10. Privileges for authenticated role (RLS remains enforced)
GRANT SELECT, INSERT, UPDATE ON public.request TO authenticated;
GRANT SELECT, INSERT ON public.request_comment TO authenticated;
GRANT SELECT, INSERT ON public.request_attachment TO authenticated;
GRANT SELECT ON public.request_general_summary TO authenticated;
