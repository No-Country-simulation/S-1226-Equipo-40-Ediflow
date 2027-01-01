-- Purpose: Seed editable request categories and subcategories into config_option.
-- Related task: Requests module catalog options (refs docs/specs/requests.md)
-- Uses fictitious/demo property id from supabase/seed.sql. Safe to re-run (idempotent).

INSERT INTO public.config_option (property_id, category, code, name, sort_order) VALUES
  -- General categories (request_category)
  ('10000000-0000-4000-8000-000000000001', 'request_category', 'maintenance', 'Mantenimiento', 1),
  ('10000000-0000-4000-8000-000000000001', 'request_category', 'utilities', 'Servicios básicos', 2),
  ('10000000-0000-4000-8000-000000000001', 'request_category', 'coexistence', 'Convivencia', 3),
  ('10000000-0000-4000-8000-000000000001', 'request_category', 'cleaning', 'Limpieza', 4),
  ('10000000-0000-4000-8000-000000000001', 'request_category', 'security', 'Seguridad', 5),
  ('10000000-0000-4000-8000-000000000001', 'request_category', 'general', 'General', 6),
  ('10000000-0000-4000-8000-000000000001', 'request_category', 'other', 'Otros', 7),

  -- Subcategories (request_subcategory) grouped by prefix "<category>.<subcategory>"
  ('10000000-0000-4000-8000-000000000001', 'request_subcategory', 'maintenance.plumbing', 'Plomería / Gasfitería', 1),
  ('10000000-0000-4000-8000-000000000001', 'request_subcategory', 'maintenance.electrical', 'Electricidad', 2),
  ('10000000-0000-4000-8000-000000000001', 'request_subcategory', 'maintenance.elevator', 'Ascensor', 3),
  ('10000000-0000-4000-8000-000000000001', 'request_subcategory', 'utilities.lighting', 'Iluminación', 4),
  ('10000000-0000-4000-8000-000000000001', 'request_subcategory', 'utilities.water', 'Agua', 5),
  ('10000000-0000-4000-8000-000000000001', 'request_subcategory', 'coexistence.noise', 'Ruidos molestos', 6),
  ('10000000-0000-4000-8000-000000000001', 'request_subcategory', 'coexistence.disorder', 'Desorden en áreas comunes', 7),
  ('10000000-0000-4000-8000-000000000001', 'request_subcategory', 'cleaning.common_area', 'Limpieza de áreas comunes', 8),
  ('10000000-0000-4000-8000-000000000001', 'request_subcategory', 'security.access', 'Control de acceso / Cerraduras', 9),
  ('10000000-0000-4000-8000-000000000001', 'request_subcategory', 'maintenance.other', 'Otros (Mantenimiento)', 10),
  ('10000000-0000-4000-8000-000000000001', 'request_subcategory', 'utilities.other', 'Otros (Servicios básicos)', 11),
  ('10000000-0000-4000-8000-000000000001', 'request_subcategory', 'coexistence.other', 'Otros (Convivencia)', 12),
  ('10000000-0000-4000-8000-000000000001', 'request_subcategory', 'cleaning.other', 'Otros (Limpieza)', 13),
  ('10000000-0000-4000-8000-000000000001', 'request_subcategory', 'security.other', 'Otros (Seguridad)', 14),
  ('10000000-0000-4000-8000-000000000001', 'request_subcategory', 'general.other', 'Otros (General)', 15)
ON CONFLICT (property_id, category, code) DO NOTHING;
