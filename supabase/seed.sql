-- Purpose: Fictitious seed data for local development of the Trunk module.
-- All names, documents, phones, and emails are 100% fictitious.
-- Related task: Refs #17

-- Fixed UUIDs for deterministic local testing.
-- Property
INSERT INTO public.property (id, code, name, address) VALUES
  ('10000000-0000-4000-8000-000000000001', 'DEMO-01', 'Edificio Demo Norte', 'Av. Ficticia 123, Ciudad Ejemplo')
ON CONFLICT (code) DO NOTHING;

-- Locations (Tower -> Floors)
INSERT INTO public.location (id, property_id, code, name, parent_id, sort_order) VALUES
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'TOWER-A', 'Torre A', NULL, 1),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'FLOOR-A1', 'Piso 1', '20000000-0000-4000-8000-000000000001', 1),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'FLOOR-A2', 'Piso 2', '20000000-0000-4000-8000-000000000001', 2)
ON CONFLICT (property_id, code) DO NOTHING;

-- Private units (Apt 101 will be rented, Apt 201 will be non-rented)
INSERT INTO public.private_unit (id, property_id, code, name, location_id) VALUES
  ('30000000-0000-4000-8000-000000000101', '10000000-0000-4000-8000-000000000001', 'APT-101', 'Apt 101', '20000000-0000-4000-8000-000000000002'),
  ('30000000-0000-4000-8000-000000000201', '10000000-0000-4000-8000-000000000001', 'APT-201', 'Apt 201', '20000000-0000-4000-8000-000000000003')
ON CONFLICT (property_id, code) DO NOTHING;

-- Common areas
INSERT INTO public.common_area (id, property_id, code, name, location_id) VALUES
  ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'AREA-HALL', 'Salón Comunal', '20000000-0000-4000-8000-000000000002'),
  ('40000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'AREA-GRILL', 'Zona de Parrilla', '20000000-0000-4000-8000-000000000003')
ON CONFLICT (property_id, code) DO NOTHING;

-- Property configuration
INSERT INTO public.property_config (property_id, cfg_key, cfg_val, cfg_type, description) VALUES
  ('10000000-0000-4000-8000-000000000001', 'unit_user_cap', '4', 'int', 'Maximum active system users per unit.'),
  ('10000000-0000-4000-8000-000000000001', 'owner_use_rented', 'false', 'bool', 'Whether the owner can use common areas and register guests while the unit is rented.')
ON CONFLICT (property_id, cfg_key) DO NOTHING;

-- Editable catalogs (config_option)
INSERT INTO public.config_option (property_id, category, code, name, sort_order) VALUES
  ('10000000-0000-4000-8000-000000000001', 'service', 'area_booking', 'Reserva de áreas comunes', 1),
  ('10000000-0000-4000-8000-000000000001', 'service', 'guest_reg', 'Registro de visitas', 2),
  ('10000000-0000-4000-8000-000000000001', 'service', 'move_req', 'Solicitud de mudanza', 3),
  ('10000000-0000-4000-8000-000000000001', 'doc_type', 'national_id', 'Documento Nacional', 1),
  ('10000000-0000-4000-8000-000000000001', 'doc_type', 'passport', 'Pasaporte', 2)
ON CONFLICT (property_id, category, code) DO NOTHING;

-- Contacts covering all roles (100% fictitious)
INSERT INTO public.contact (id, property_id, code, type, first_name, last_name, display_name, doc_type, doc_num, phone, email) VALUES
  ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'C-MGR-01', 'person', 'Alex', 'Demo', 'Alex Demo', 'national_id', '00000001', '+00 000 000 001', 'manager.demo@example.test'),
  ('50000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'C-STF-01', 'person', 'Pat', 'Demo', 'Pat Demo', 'national_id', '00000002', '+00 000 000 002', 'staff.demo@example.test'),
  ('50000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'C-OWN-01', 'person', 'Sam', 'Demo', 'Sam Demo', 'national_id', '00000003', '+00 000 000 003', 'owner1.demo@example.test'),
  ('50000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'C-TEN-01', 'person', 'Jordan', 'Demo', 'Jordan Demo', 'national_id', '00000004', '+00 000 000 004', 'tenant1.demo@example.test'),
  ('50000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', 'C-RES-01', 'person', 'Taylor', 'Demo', 'Taylor Demo', 'national_id', '00000005', '+00 000 000 005', 'resident1.demo@example.test'),
  ('50000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000001', 'C-OWN-02', 'person', 'Morgan', 'Demo', 'Morgan Demo', 'national_id', '00000006', '+00 000 000 006', 'owner2.demo@example.test'),
  ('50000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000001', 'C-RES-02', 'person', 'Casey', 'Demo', 'Casey Demo', 'national_id', '00000007', '+00 000 000 007', 'resident2.demo@example.test'),
  ('50000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000001', 'C-GST-01', 'person', 'Jamie', 'Demo', 'Jamie Demo', 'passport', 'DEMO-P-001', '+00 000 000 008', 'guest1.demo@example.test'),
  ('50000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000001', 'C-PRV-01', 'company', 'Servicios Demo SRL', NULL, 'Servicios Demo SRL', 'national_id', '00000009', '+00 000 000 009', 'provider.demo@example.test')
ON CONFLICT (property_id, code) DO NOTHING;

-- Contact relationships (Apt 101 is rented; Apt 201 is not rented)
INSERT INTO public.contact_relationship (property_id, contact_id, ref_type, ref_id, role, valid_from, valid_to) VALUES
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', 'property', '10000000-0000-4000-8000-000000000001', 'manager', '2026-01-01', NULL),
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', 'property', '10000000-0000-4000-8000-000000000001', 'staff', '2026-01-01', NULL),
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000003', 'private_unit', '30000000-0000-4000-8000-000000000101', 'owner', '2025-01-01', NULL),
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000004', 'private_unit', '30000000-0000-4000-8000-000000000101', 'tenant', '2026-06-01', NULL),
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000005', 'private_unit', '30000000-0000-4000-8000-000000000101', 'resident', '2026-06-01', NULL),
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000006', 'private_unit', '30000000-0000-4000-8000-000000000201', 'owner', '2025-01-01', NULL),
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000007', 'private_unit', '30000000-0000-4000-8000-000000000201', 'resident', '2025-02-01', NULL),
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000008', 'private_unit', '30000000-0000-4000-8000-000000000201', 'guest', '2026-08-01', NULL),
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000009', 'property', '10000000-0000-4000-8000-000000000001', 'provider', '2026-01-01', NULL);

-- User roles (user_id left NULL until Supabase Auth invitations are accepted)
INSERT INTO public.user_role (property_id, user_id, contact_id, unit_id, role, status, granted_by, granted_at) VALUES
  ('10000000-0000-4000-8000-000000000001', NULL, '50000000-0000-4000-8000-000000000001', NULL, 'manager', 'active', '50000000-0000-4000-8000-000000000001', now()),
  ('10000000-0000-4000-8000-000000000001', NULL, '50000000-0000-4000-8000-000000000002', NULL, 'staff', 'active', '50000000-0000-4000-8000-000000000001', now()),
  ('10000000-0000-4000-8000-000000000001', NULL, '50000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000101', 'owner', 'active', '50000000-0000-4000-8000-000000000001', now()),
  ('10000000-0000-4000-8000-000000000001', NULL, '50000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000101', 'tenant', 'active', '50000000-0000-4000-8000-000000000001', now()),
  ('10000000-0000-4000-8000-000000000001', NULL, '50000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000101', 'resident', 'active', '50000000-0000-4000-8000-000000000004', now()),
  ('10000000-0000-4000-8000-000000000001', NULL, '50000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000201', 'owner', 'active', '50000000-0000-4000-8000-000000000001', now()),
  ('10000000-0000-4000-8000-000000000001', NULL, '50000000-0000-4000-8000-000000000007', '30000000-0000-4000-8000-000000000201', 'resident', 'active', '50000000-0000-4000-8000-000000000006', now());

-- Initial activity_event entry (no personal fields stored)
INSERT INTO public.activity_event (property_id, unit_id, actor_id, event_type, ref_type, ref_id, detail) VALUES
  ('10000000-0000-4000-8000-000000000001', NULL, '50000000-0000-4000-8000-000000000001', 'config_changed', 'property_config', '10000000-0000-4000-8000-000000000001', '{"key":"unit_user_cap","value":"4"}'::jsonb);

-- Guests module seed data (Refs #42, 100% fictitious)
-- Guest without doc_num to test BR-11 / entries reconciliation
INSERT INTO public.contact (id, property_id, code, type, first_name, last_name, display_name, doc_type, doc_num, phone, email) VALUES
  ('50000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000001', 'C-GST-02', 'person', 'Robin', 'Demo', 'Robin Demo', NULL, NULL, NULL, NULL)
ON CONFLICT (property_id, code) DO NOTHING;

-- Reuse C-GST-01 on Apt 101 (already linked to Apt 201) and link C-GST-02 to Apt 201
INSERT INTO public.contact_relationship (property_id, contact_id, ref_type, ref_id, role, valid_from, valid_to) VALUES
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000008', 'private_unit', '30000000-0000-4000-8000-000000000101', 'guest', '2026-09-01', NULL),
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000010', 'private_unit', '30000000-0000-4000-8000-000000000201', 'guest', '2026-10-01', NULL);

-- Guest passes: active single_use, active recurring, cancelled, and expired (valid_to in the past)
INSERT INTO public.guest_pass (id, property_id, unit_id, guest_id, reg_by, pass_type, max_guests, companions_note, valid_from, valid_to, qr_code, status) VALUES
  ('60000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000201', '50000000-0000-4000-8000-000000000008', '50000000-0000-4000-8000-000000000006', 'single_use', 1, NULL, now() - interval '1 hour', now() + interval '2 days', 'QR-DEMO-SINGLE-001', 'active'),
  ('60000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000101', '50000000-0000-4000-8000-000000000008', '50000000-0000-4000-8000-000000000004', 'recurring', 3, 'Acompanante Demo 1, Acompanante Demo 2', now() - interval '1 day', now() + interval '30 days', 'QR-DEMO-RECUR-002', 'active'),
  ('60000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000201', '50000000-0000-4000-8000-000000000008', '50000000-0000-4000-8000-000000000007', 'single_use', 1, NULL, now() + interval '1 day', now() + interval '2 days', 'QR-DEMO-CANCEL-003', 'cancelled'),
  ('60000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000201', '50000000-0000-4000-8000-000000000010', '50000000-0000-4000-8000-000000000006', 'single_use', 1, NULL, now() - interval '5 days', now() - interval '4 days', 'QR-DEMO-EXPIRED-004', 'active')
ON CONFLICT (qr_code) DO NOTHING;
