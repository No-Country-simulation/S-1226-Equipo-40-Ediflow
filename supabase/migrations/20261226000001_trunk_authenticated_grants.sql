-- Purpose: Grant schema, table, and sequence privileges to the authenticated role.
-- Row Level Security policies remain enforced on every table.
-- Related task: Refs #7

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
