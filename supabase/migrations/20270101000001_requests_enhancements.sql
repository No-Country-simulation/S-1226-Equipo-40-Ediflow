-- Purpose: Add subcategory, due_at, and cancel_reason to request, and allow creator to edit/cancel while status is open.
-- Related task: Requests module enhancements (refs docs/specs/requests.md)

-- 1. Add optional columns to public.request
ALTER TABLE public.request
  ADD COLUMN IF NOT EXISTS subcategory text,
  ADD COLUMN IF NOT EXISTS due_at timestamptz,
  ADD COLUMN IF NOT EXISTS cancel_reason text;

-- 2. Recreate request_general_summary to include subcategory and due_at (still excluding created_by and assigned_to)
CREATE OR REPLACE VIEW public.request_general_summary AS
SELECT
  r.id,
  r.property_id,
  r.area_id,
  r.req_type,
  r.category,
  r.title,
  r.status,
  r.created_at,
  r.subcategory,
  r.due_at
FROM public.request r
WHERE r.is_general = true;

-- 3. Update RLS policy request_update:
--    - manager: full update in property
--    - staff: update in property, can only set closed_resolved when assigned to them (DEC-03)
--    - creator: can edit or cancel only while the current status is 'open' (cannot move to in_progress/closed_resolved/closed_derived)
DROP POLICY IF EXISTS request_update ON public.request;

CREATE POLICY request_update ON public.request
  FOR UPDATE TO authenticated
  USING (
    public.has_property_role(property_id, ARRAY['manager', 'staff'])
    OR (
      created_by = public.current_contact_id(property_id)
      AND status = 'open'
    )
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
    OR (
      created_by = public.current_contact_id(property_id)
      AND status IN ('open', 'cancelled')
    )
  );
