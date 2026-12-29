# Modelo de datos — Entries

* **Estado:** approved
* **Migraciones:** `20261228000002_entries_schema_and_rls.sql`
* **Referencias:** `docs/specs/entries.md`, `docs/decisions/guests_and_entries_decisions.md`, `docs/data-model/guests.md`

## Tablas

### 1. `entry_log`
Registro de ingreso (y opcionalmente salida) de personas a una `property` y `private_unit`, ya sea mediante QR (`guest_pass`) o ingreso manual de excepción.

| Columna | Tipo | Restricciones | Notas |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | PK | `gen_random_uuid()` |
| `property_id` | `uuid` | NOT NULL, FK `property(id)` | |
| `unit_id` | `uuid` | NOT NULL, FK `private_unit(id)` | |
| `guest_id` | `uuid` | NOT NULL, FK `contact(id)` | Persona que ingresa. |
| `pass_id` | `uuid` | NULL, FK `guest_pass(id)` | Obligatorio si `entry_type = 'qr'`; nulo si `'manual'`. |
| `entry_type` | `text` | NOT NULL | `CHECK (entry_type IN ('qr', 'manual'))` |
| `in_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | Fecha/hora de ingreso. |
| `out_at` | `timestamptz` | NULL | Fecha/hora de salida (`>= in_at`). |
| `appr_by` | `uuid` | NOT NULL, FK `contact(id)` | Quien aprobó el ingreso (`reg_by` en QR). |
| `rec_by` | `uuid` | NOT NULL, FK `contact(id)` | Quien validó/registró en portería. |
| `note` | `text` | NULL | Motivo u observación (obligatoria si falta `doc_num` por excepción). |
| `created_at` / `updated_at` | `timestamptz` | NOT NULL | |

## Políticas Row Level Security (RLS)

RLS está habilitado en `public.entry_log`. No existe política `DELETE` (sin borrado físico).

* **`SELECT` (`entry_log_select`):** `manager` y `staff` ven toda la `property`; `owner`, `tenant` y `resident` solo ven los ingresos de sus unidades.
* **`INSERT` (`entry_log_insert`):** solo `manager` y `staff`.
* **`UPDATE` (`entry_log_update`):** solo `manager` y `staff` (por ejemplo, para registrar `out_at`).
