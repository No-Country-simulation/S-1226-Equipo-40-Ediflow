-- Purpose: SQL test checklist for Trunk RLS policies, constraints, and business rules
--          (AC-02 to AC-12, AC-07, DEC-03). Run against a local/dev database after
--          applying Trunk migrations and supabase/seed.sql.
-- Related task: Refs #16

BEGIN;

-- 1. Verify all 10 Trunk tables have RLS enabled.
DO $$
DECLARE
  missing_rls text[];
BEGIN
  SELECT array_agg(tablename)
  INTO missing_rls
  FROM pg_tables
  WHERE schemaname = 'public'
    AND tablename IN (
      'property',
      'location',
      'private_unit',
      'common_area',
      'contact',
      'contact_relationship',
      'user_role',
      'config_option',
      'property_config',
      'activity_event'
    )
    AND rowsecurity = false;

  IF missing_rls IS NOT NULL THEN
    RAISE EXCEPTION 'RLS is not enabled on tables: %', missing_rls;
  END IF;
END $$;

-- 2. Verify guest and provider cannot be inserted into user_role (BR-06 / AC-09).
DO $$
BEGIN
  INSERT INTO public.user_role (property_id, contact_id, unit_id, role, status)
  VALUES (
    '10000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000008',
    '30000000-0000-4000-8000-000000000201',
    'guest',
    'pending'
  );
  RAISE EXCEPTION 'Expected CHECK constraint failure for guest role in user_role';
EXCEPTION WHEN check_violation THEN
  NULL;
END $$;

DO $$
BEGIN
  INSERT INTO public.user_role (property_id, contact_id, unit_id, role, status)
  VALUES (
    '10000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000009',
    NULL,
    'provider',
    'pending'
  );
  RAISE EXCEPTION 'Expected CHECK constraint failure for provider role in user_role';
EXCEPTION WHEN check_violation THEN
  NULL;
END $$;

-- 3. Verify contact_relationship date range constraint (valid_to >= valid_from).
DO $$
BEGIN
  INSERT INTO public.contact_relationship (
    property_id, contact_id, ref_type, ref_id, role, valid_from, valid_to
  )
  VALUES (
    '10000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000007',
    'private_unit',
    '30000000-0000-4000-8000-000000000201',
    'resident',
    '2026-06-01',
    '2026-05-01'
  );
  RAISE EXCEPTION 'Expected CHECK constraint failure for invalid date range';
EXCEPTION WHEN check_violation THEN
  NULL;
END $$;

-- 4. Verify activity_event has no updated_at column (append-only).
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'activity_event'
      AND column_name = 'updated_at'
  ) THEN
    RAISE EXCEPTION 'activity_event must not have an updated_at column';
  END IF;
END $$;

-- 5. Verify activity_event has no UPDATE or DELETE RLS policies.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'activity_event'
      AND cmd IN ('UPDATE', 'DELETE')
  ) THEN
    RAISE EXCEPTION 'activity_event must be append-only (no UPDATE/DELETE policies)';
  END IF;
END $$;

ROLLBACK;
