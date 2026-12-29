# Modelo de datos — Guests

* **Estado:** approved
* **Migraciones:** `20261228000001_guests_schema_and_rls.sql`
* **Referencias:** `docs/specs/guests.md`, `docs/decisions/guests_and_entries_decisions.md`, `docs/data-model/trunk.md`

## Tablas

### 1. `guest_pass`
Autorización de visita con código QR vinculada a una `private_unit` y a un `contact` (`guest_id`).

| Columna | Tipo | Restricciones | Notas |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | PK | `gen_random_uuid()` |
| `property_id` | `uuid` | NOT NULL, FK `property(id)` | |
| `unit_id` | `uuid` | NOT NULL, FK `private_unit(id)` | |
| `guest_id` | `uuid` | NOT NULL, FK `contact(id)` | Persona responsable del pase. |
| `reg_by` | `uuid` | NOT NULL, FK `contact(id)` | Quien registró el pase. |
| `pass_type` | `text` | NOT NULL, DEFAULT `'single_use'` | `CHECK (pass_type IN ('single_use', 'recurring'))` |
| `max_guests` | `int` | NOT NULL, DEFAULT `1` | `CHECK (max_guests >= 1)` |
| `companions_note` | `text` | NULL | Nombres/notas opcionales de acompañantes. |
| `valid_from` | `timestamptz` | NOT NULL | Inicio de vigencia. |
| `valid_to` | `timestamptz` | NOT NULL | Fin de vigencia (`valid_to > valid_from`). |
| `qr_code` | `text` | NOT NULL, UNIQUE | Código único del QR. |
| `status` | `text` | NOT NULL, DEFAULT `'active'` | `CHECK (status IN ('active', 'used', 'expired', 'cancelled'))` |
| `created_at` / `updated_at` | `timestamptz` | NOT NULL | |

## Cambios en tablas existentes

### `activity_event`
* Se agregó `'guest_pass_cancelled'` al constraint `chk_activity_event_type`.
* Nunca almacenar `doc_num`, `phone`, `email` ni rasgos de descripción física en `detail`.

## Políticas Row Level Security (RLS)

RLS está habilitado en `public.guest_pass`. No existe política `DELETE` (sin borrado físico).

* **`SELECT` (`guest_pass_select`):** `manager` y `staff` ven toda la `property`; `owner`, `tenant` y `resident` solo ven los pases de sus unidades.
* **`INSERT` (`guest_pass_insert`):** `manager` puede crear pases en cualquier unidad de su `property`; `owner`, `tenant` y `resident` solo en sus unidades. `staff` no puede insertar.
* **`UPDATE` (`guest_pass_update`):** solo `manager` o el creador del pase (`reg_by = current_contact_id(property_id)`). `staff` no puede actualizar.
