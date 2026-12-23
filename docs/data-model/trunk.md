# Modelo de datos — Trunk

* **Estado:** approved
* **Migraciones:** `20261223000001_trunk_core_schema.sql`, `20261223000002_trunk_rls_policies.sql`
* **Referencias:** `docs/specs/trunk.md`, `docs/decisions/core_foundation_design_decisions.md`

## Convenciones generales

* Todas las tablas usan `id` (`uuid`, PK con `gen_random_uuid()`).
* Todas las tablas incluyen `created_at` y `updated_at` (`timestamptz`), excepto `activity_event` que es *append-only* y no tiene `updated_at`.
* Todas las tablas excepto `property` incluyen `property_id` (`uuid`, FK a `property`).
* Las tablas maestras y de configuración incluyen `is_active` (`boolean`, default `true`). No se realizan borrados físicos (*hard deletes*).
* No se usan enums de Postgres: los valores fijos se restringen mediante `CHECK` constraints sobre columnas `text`.

## Tablas

### 1. `property`
Propiedad o condominio.

| Columna | Tipo | Restricciones | Notas |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | PK | |
| `code` | `text` | NOT NULL, UNIQUE | Código único de la propiedad. |
| `name` | `text` | NOT NULL | Nombre visible. |
| `address` | `text` | NULL | Dirección opcional. |
| `is_active` | `boolean` | NOT NULL, DEFAULT `true` | |
| `created_at` / `updated_at` | `timestamptz` | NOT NULL | |

### 2. `location`
Estructura física jerárquica (torres, pisos, zonas) mediante auto-referencia `parent_id`.
* **Único:** `(property_id, code)`.

### 3. `private_unit`
Unidad privada (por ejemplo `Apt 502`). Puede asociarse a una `location`.
* **Único:** `(property_id, code)`.

### 4. `common_area`
Área común (por ejemplo salón, parrilla, coworking). Puede asociarse a una `location`.
* **Único:** `(property_id, code)`.

### 5. `contact`
Persona o empresa (`type IN ('person', 'company')`).
* **Único:** `(property_id, code)`.
* **Índice:** `(property_id, doc_num)` parcial para evitar duplicados al buscar por documento.

### 6. `contact_relationship`
Vínculo temporal entre un `contact` y una `property` o `private_unit`.
* `ref_type IN ('private_unit', 'property')`
* `role IN ('manager', 'staff', 'owner', 'tenant', 'resident', 'guest', 'provider')`
* `valid_to IS NULL OR valid_to >= valid_from`

### 7. `user_role`
Grant de acceso al sistema para un `contact`. No admite `guest` ni `provider`.
* `role IN ('manager', 'staff', 'owner', 'tenant', 'resident')`
* `status IN ('pending', 'active', 'suspended', 'revoked')`
* `granted_by` es nullable para soportar solicitudes `pending` creadas por `resident`.
* `unit_id` es obligatorio para `owner`, `tenant` y `resident`, y nulo para `manager` y `staff`.

### 8. `config_option`
Catálogos editables por propiedad.
* **Único:** `(property_id, category, code)`.

### 9. `property_config`
Configuraciones por propiedad (`unit_user_cap`, `owner_use_rented`, etc.).
* `cfg_type IN ('int', 'bool', 'text')`
* **Único:** `(property_id, cfg_key)`.

### 10. `activity_event`
Historial *append-only* de eventos de todos los módulos. No tiene `updated_at`.
* `event_type` validado contra los eventos aprobados en `core_foundation_design_decisions.md`.
* No almacenar datos personales (`doc_num`, `phone`, `email`) en `detail`.

## Políticas Row Level Security (RLS)

RLS está habilitado en las 10 tablas del módulo mediante la migración `20261223000002_trunk_rls_policies.sql`.

* **Funciones auxiliares (`SECURITY DEFINER`):**
  * `has_property_role(property_id, roles)`: verifica roles activos a nivel de propiedad.
  * `has_unit_role(property_id, unit_id, roles)`: verifica roles activos sobre una unidad.
  * `is_unit_rented(property_id, unit_id)`: deriva si la unidad tiene un `tenant` vigente.
  * `current_contact_id(property_id)`: obtiene el `contact_id` del usuario autenticado.
* **Visibilidad general (BR-01 / AC-07):** `manager` y `staff` ven toda la `property`; `owner`, `tenant` y `resident` ven solo sus propias unidades (y los `common_area` / `provider` de la propiedad).
* **Contactos (DEC-02 / DEC-03):** solo `manager` y el propio contacto pueden actualizar sus datos. La restricción de lectura de `doc_num`, `email` y `phone` para `staff` debe reforzarse mediante vistas o RPCs en la capa de aplicación.
* **Delegación de accesos (BR-02 / AC-02 / AC-03):** `owner` solo gestiona `resident` en sus unidades no alquiladas; `tenant` solo en su unidad alquilada; `resident` solo puede insertar solicitudes en estado `pending` con `granted_by` vacío.
* **Historial (`activity_event`):** *append-only* (solo `SELECT` e `INSERT`, sin `UPDATE` ni `DELETE`).
