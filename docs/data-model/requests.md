# Modelo de datos — Requests

* **Estado:** approved
* **Migraciones:** `20261231000001_requests_schema_and_rls.sql`
* **Referencias:** `docs/specs/requests.md`, `docs/decisions/core_foundation_design_decisions.md`, `docs/data-model/trunk.md`

## Tablas

### 1. `request`
Registro de solicitudes (incluido mantenimiento) e incidentes vinculados a una `property` y, opcionalmente, a una `private_unit` o a una `common_area`.

| Columna | Tipo | Restricciones | Notas |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | PK | `gen_random_uuid()` |
| `property_id` | `uuid` | NOT NULL, FK `property(id)` | Aislamiento multi-propiedad. |
| `unit_id` | `uuid` | NULL, FK `private_unit(id)` | Opcional. Debe pertenecer a la misma `property`. |
| `area_id` | `uuid` | NULL, FK `common_area(id)` | Opcional. Debe pertenecer a la misma `property`. |
| `req_type` | `text` | NOT NULL | `CHECK (req_type IN ('request', 'incident'))` |
| `category` | `text` | NOT NULL | Código de `config_option` (`category = 'request_category'`). |
| `priority` | `text` | NOT NULL, DEFAULT `'medium'` | `CHECK (priority IN ('low', 'medium', 'high', 'urgent'))` |
| `title` | `text` | NOT NULL | Resumen corto de la solicitud o incidente. |
| `description` | `text` | NOT NULL | Detalle reportado. |
| `status` | `text` | NOT NULL, DEFAULT `'open'` | `CHECK (status IN ('open', 'in_progress', 'closed_resolved', 'closed_derived', 'cancelled'))` |
| `affects_unit` | `boolean` | NOT NULL, DEFAULT `false` | Indica si implica cambios en la unidad (habilita visibilidad para `owner` en unidad alquilada). |
| `is_general` | `boolean` | NOT NULL, DEFAULT `false` | Indica si es un reporte general/reparación visible con datos limitados para evitar duplicados. |
| `created_by` | `uuid` | NOT NULL, FK `contact(id)` | Autor del registro. |
| `assigned_to` | `uuid` | NULL, FK `contact(id)` | Responsable opcional (`manager`, `staff` o `provider`). |
| `closed_at` | `timestamptz` | NULL | Fecha y hora de cierre (`closed_resolved`, `closed_derived` o `cancelled`). |
| `created_at` / `updated_at` | `timestamptz` | NOT NULL | |

> **Restricción sugerida:** `CHECK (NOT (unit_id IS NOT NULL AND area_id IS NOT NULL))` para evitar asociar simultáneamente una unidad privada y un área común al mismo registro.

### 2. `request_comment`
Comentarios y notas de seguimiento asociados a un `request`.

| Columna | Tipo | Restricciones | Notas |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | PK | `gen_random_uuid()` |
| `property_id` | `uuid` | NOT NULL, FK `property(id)` | Aislamiento multi-propiedad. |
| `request_id` | `uuid` | NOT NULL, FK `request(id)` | |
| `author_id` | `uuid` | NOT NULL, FK `contact(id)` | Persona que escribe la nota o comentario. |
| `body` | `text` | NOT NULL | Contenido del comentario. |
| `is_internal` | `boolean` | NOT NULL, DEFAULT `false` | `true` solo visible para `manager` y `staff`; `false` visible para la unidad. |
| `created_at` / `updated_at` | `timestamptz` | NOT NULL | |

### 3. `request_attachment`
Metadatos de fotografías opcionales almacenadas en Supabase Storage privado.

| Columna | Tipo | Restricciones | Notas |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | PK | `gen_random_uuid()` |
| `property_id` | `uuid` | NOT NULL, FK `property(id)` | Aislamiento multi-propiedad. |
| `request_id` | `uuid` | NOT NULL, FK `request(id)` | |
| `storage_path` | `text` | NOT NULL | Ruta en el bucket privado (nunca exponer en `activity_event`). |
| `uploaded_by` | `uuid` | NOT NULL, FK `contact(id)` | |
| `created_at` / `updated_at` | `timestamptz` | NOT NULL | |

## Cambios en tablas existentes

### `activity_event`
* Agregar al constraint `chk_activity_event_type`:
  * `'request_created'`
  * `'request_assigned'`
  * `'request_status_changed'`
  * `'request_comment_added'`
  * `'request_closed'`
* Nunca almacenar `doc_num`, `phone`, `email` ni `storage_path` en `detail`.

### `config_option`
* Sembrar/usar la categoría `'request_category'` para los tipos/categorías editables de solicitudes e incidentes.

## Vista de consulta limitada

Para cumplir con **BR-09** (`DEC-05`), exponer una vista o RPC (por ejemplo `request_general_summary`) que devuelva únicamente los campos no sensibles de reportes generales/de áreas comunes (`id`, `property_id`, `area_id`, `req_type`, `category`, `title`, `status`, `created_at`) **sin** `created_by` ni `assigned_to`.

## Políticas Row Level Security (RLS)

RLS habilitado en `public.request`, `public.request_comment` y `public.request_attachment`. No existe política `DELETE` (sin borrado físico).

* **`request`:**
  * **`SELECT`:** `manager` y `staff` ven toda la `property`. `tenant` y `resident` ven registros de su unidad. `owner` ve registros de sus unidades; si la unidad está alquilada, solo si `affects_unit = true`.
  * **`INSERT`:** cualquier rol autenticado de la propiedad (`manager`, `staff`, `owner`, `tenant`, `resident`) puede insertar **sin validar `unit_service`**. Los roles de unidad solo pueden crear para sus unidades, para un `common_area` de su propiedad o como tema general (`property`).
  * **`UPDATE`:** `manager` puede actualizar cualquier registro de su `property`. `staff` puede actualizar registros de su `property`, pero solo puede cambiar `status` a `'closed_resolved'` cuando `assigned_to = current_contact_id(property_id)`.
* **`request_comment`:**
  * **`SELECT`:** `manager` y `staff` ven todos los comentarios de su `property`. Usuarios de unidad ven solo los registros de requests visibles para ellos donde `is_internal = false`.
  * **`INSERT`:** `manager` y `staff` pueden insertar comentarios internos o públicos. Usuarios de unidad solo pueden insertar con `is_internal = false` en requests de su unidad.
* **`request_attachment`:**
  * Mismas reglas de visibilidad que `request`. El bucket en Supabase Storage es privado (sin enlaces públicos).
