-- Purpose: Add Storage RLS policies for private bucket request-attachments so authenticated users can upload and read request photos.
-- Related task: Requests module attachments storage RLS (refs docs/specs/requests.md)

DROP POLICY IF EXISTS request_attachments_select ON storage.objects;
DROP POLICY IF EXISTS request_attachments_insert ON storage.objects;

CREATE POLICY request_attachments_select ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'request-attachments');

CREATE POLICY request_attachments_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'request-attachments');
