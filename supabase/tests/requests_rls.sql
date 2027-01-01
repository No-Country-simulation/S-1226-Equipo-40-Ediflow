-- Purpose: RLS verification checklist/tests for the requests module.
-- Related task: Refs #80

BEGIN;

-- Verify RLS is enabled on all three tables
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_tables
    WHERE schemaname = 'public' AND tablename = 'request' AND rowsecurity = true
  ) THEN
    RAISE EXCEPTION 'RLS must be enabled on public.request';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_tables
    WHERE schemaname = 'public' AND tablename = 'request_comment' AND rowsecurity = true
  ) THEN
    RAISE EXCEPTION 'RLS must be enabled on public.request_comment';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_tables
    WHERE schemaname = 'public' AND tablename = 'request_attachment' AND rowsecurity = true
  ) THEN
    RAISE EXCEPTION 'RLS must be enabled on public.request_attachment';
  END IF;
END $$;

-- Verify no DELETE policies exist (no hard deletes)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('request', 'request_comment', 'request_attachment')
      AND cmd = 'DELETE'
  ) THEN
    RAISE EXCEPTION 'No DELETE policies should exist on request tables';
  END IF;
END $$;

-- Verify request_general_summary excludes created_by and assigned_to (DEC-05)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'request_general_summary'
      AND column_name IN ('created_by', 'assigned_to')
  ) THEN
    RAISE EXCEPTION 'request_general_summary must not expose created_by or assigned_to';
  END IF;
END $$;

ROLLBACK;
