# Ediflow: Design Decisions

**Core foundation: buildings, units, people, system roles and guest traceability**  
**Version:** 1.0 | **Date:** 18 December 2026 | **Status:** approved

---

## 1. Business decisions

### 1.1 Roles

| Role | Scope | System login | Responsibility |
| :--- | :--- | :--- | :--- |
| `manager` | Whole property | Yes | Full control: grants, suspends and revokes any access; restricts and restores services; manages property configuration. |
| `staff` | Whole property | Yes | Reception operations: validates QR entries, records manual entries and the person who approved them. |
| `owner` | Own units | Yes | Grants resident access to the units they own while the unit is not rented. |
| `tenant` | Rented unit | Yes | Grants resident access while the unit is rented to them. |
| `resident` | Own unit | Yes | Uses the services of the unit. Cannot grant access; requests it from the owner, the tenant or the manager. |
| `guest` | Linked units | No | Registered once, reused by any unit that invites them. |
| `provider` | Whole property | No | Registered once, selectable afterwards. |

### 1.2 Access delegation

- The manager controls everything and can grant or revoke any access.
- The owner grants access to residents for the units they own, while the unit is not rented.
- The tenant grants access to residents while the unit is rented.
- A resident cannot grant access. The request is stored as a pending access and stays pending until the manager, or the owner or tenant as applicable, approves it.
- If an owner stops being the owner, the residents they granted stay active until the manager decides or a new owner is assigned.

### 1.3 Tenancy

- A unit is rented when it has a tenant relationship in effect. The state is derived and not stored.
- When a tenant starts, the resident accesses granted by the owner become suspended. The owner’s own access stays active, with services restricted unless the property allows otherwise.
- When the tenant relationship ends, tenant-side accesses are revoked and the suspended owner-side accesses return to active.
- By default the owner cannot use common areas or register guests while the unit is rented. A property setting can allow it.

### 1.4 User limit per unit

- Each property defines the maximum number of active system users per unit. The default is `4`.
- The count includes all active accesses of the unit, except the owner’s while a tenant is active.
- A grant that exceeds the limit is rejected.

### 1.5 Guests and providers

- A guest is registered once as a contact and linked to a unit. When another unit invites the same guest, a new link is added and the person is not duplicated.
- A provider is registered once as a contact, linked to the property, and selected from the list afterwards.
- Guests are visible only to the units they are linked to.
- Every guest entry records who registered the guest and who let the guest through.
- **Manual entry:** when there is no QR or the QR fails, reception records the full entry (guest, unit, time) and the person who approved it. This is slower than QR and is used only as an exception.

### 1.6 Service restrictions

- The manager restricts services manually, per unit, choosing which services are restricted.
- A restriction can apply to a single common area (for example, when an area was misused) or to several services (for example, when dues are not up to date).
- Every service is enabled by default. A restriction is a record with `enabled` set to `false`.
- **Restrictable services:** common area booking, guest registration and move requests.
- Creating incidents and requests is never restricted.
- Each change is recorded in the activity history with the reason and the person who made it.

---

## 2. Architecture decisions

| Decision | Definition |
| :--- | :--- |
| **Stack** | Next.js and Supabase. |
| **Multi-property** | Every table except `property` carries `property_id`. All data is scoped by property. |
| **Authentication** | Supabase Auth manages logins. Each login is linked to a person and a role through `user_role`. |
| **Authorization** | Row level security policies read `user_role`. Manager and staff see the whole property; owner, tenant and resident see only their own units. |
| **Enumerated values** | No database enums. Fixed values are `text` columns with a `CHECK` constraint; editable catalogs live in `config_option`. |
| **Activity history** | A single append-only table, `activity_event`, receives the events of every module. |
| **Database changes** | Only through migrations. |
| **Language** | Code, table names, column names and variables in English. |

---

## 3. Design decisions

| Decision | Definition |
| :--- | :--- |
| **Naming** | `snake_case`. Column names are short (for example, `srv_lock` style abbreviations only when the meaning stays clear); variable and configuration key names may be more descriptive. |
| **Identifiers** | `uuid` primary keys on every table. |
| **People** | One `contact` table for every person or company, regardless of role. The role is expressed in `contact_relationship`. |
| **Relationships with validity** | Relationships carry `valid_from` and `valid_to`, so history is kept when someone stops being owner, tenant or resident. |
| **Derived values** | Whether a unit is rented is derived from the tenant relationship, not stored. |
| **Locations** | Hierarchical locations (tower, floor, zone) through a self reference. |
| **No hard deletes** | Records are deactivated (`is_active`) or closed through status, so the history stays traceable. |
| **Service restrictions** | Stored as rows in `unit_service`. No row means the service is enabled. |

---

## 4. Data model

All tables include: `id` (`uuid`, primary key), `created_at` and `updated_at` (`timestamptz`).  
All tables except `property` also include `property_id` (`uuid`, foreign key to `property`).  
Master and configuration tables also include `is_active` (`boolean`, default `true`).  
The table `activity_event` is append-only and has no `updated_at`.

### 4.1 `property`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `code` | `text` | Unique. |
| `name` | `text` | |
| `address` | `text` | Optional. |

### 4.2 `location`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `code` | `text` | Unique per property. |
| `name` | `text` | |
| `parent_id` | `uuid` | Self reference, optional. |
| `sort_order` | `int` | Optional. |

### 4.3 `private_unit`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `code` | `text` | Unique per property. |
| `name` | `text` | Describes the unit, for example `Apt 502`. |
| `location_id` | `uuid` | Optional. |

### 4.4 `common_area`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `code` | `text` | Unique per property. |
| `name` | `text` | |
| `location_id` | `uuid` | Optional. |

### 4.5 `contact`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `code` | `text` | Unique per property. |
| `type` | `text` | `person` or `company`. |
| `first_name` | `text` | |
| `last_name` | `text` | Optional. |
| `display_name` | `text` | |
| `doc_type` | `text` | Optional. |
| `doc_num` | `text` | Optional. Used to find an existing person before creating a new one. |
| `phone` | `text` | Optional. |
| `email` | `text` | Optional. |

### 4.6 `contact_relationship`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `contact_id` | `uuid` | Person. |
| `ref_type` | `text` | `private_unit` or `property`. |
| `ref_id` | `uuid` | Unit or property. |
| `role` | `text` | `manager`, `staff`, `owner`, `tenant`, `resident`, `guest`, `provider`. |
| `valid_from` | `date` | |
| `valid_to` | `date` | Optional. Empty while in effect. |

### 4.7 `user_role`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `user_id` | `uuid` | Reference to the login. Empty until the invitation is accepted. |
| `contact_id` | `uuid` | Person. |
| `unit_id` | `uuid` | Unit the access applies to. Empty for manager and staff. |
| `role` | `text` | `manager`, `staff`, `owner`, `tenant`, `resident`. |
| `status` | `text` | `pending`, `active`, `suspended`, `revoked`. |
| `granted_by` | `uuid` | Optional until approved (empty for `resident` requests). `contact_id` of the person who granted or approved the access. |
| `granted_at` | `timestamptz` | |
| `revoked_at` | `timestamptz` | Optional. |

### 4.8 `unit_service`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `unit_id` | `uuid` | |
| `svc_code` | `text` | Service code from `config_option`. |
| `area_id` | `uuid` | Optional. Restricts a single common area. |
| `enabled` | `boolean` | Default `true`. `false` means restricted. |
| `reason` | `text` | Optional. |
| `set_by` | `uuid` | `contact_id` of the manager who made the change. |
| `set_at` | `timestamptz` | |

> **Unique combination:** `unit_id`, `svc_code`, `area_id`.

### 4.9 `guest_pass`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `unit_id` | `uuid` | Destination unit. |
| `guest_id` | `uuid` | `contact_id` of the guest. |
| `reg_by` | `uuid` | `contact_id` of the person who registered the guest. |
| `valid_from` | `timestamptz` | |
| `valid_to` | `timestamptz` | |
| `qr_code` | `text` | Unique. |
| `status` | `text` | `active`, `used`, `expired`, `cancelled`. |

### 4.10 `entry_log`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `unit_id` | `uuid` | |
| `guest_id` | `uuid` | `contact_id` of the person entering. |
| `pass_id` | `uuid` | Empty for manual entries. |
| `entry_type` | `text` | `qr` or `manual`. |
| `in_at` | `timestamptz` | |
| `out_at` | `timestamptz` | Optional. |
| `appr_by` | `uuid` | `contact_id` of the person who approved the entry. |
| `rec_by` | `uuid` | `contact_id` of the reception staff who recorded or validated it. |
| `note` | `text` | Optional. |

> For QR entries, `appr_by` is the person who registered the guest. For manual entries, `rec_by` and `appr_by` are required, and the guest contact is created when it does not exist.

### 4.11 `activity_event`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `unit_id` | `uuid` | Optional. |
| `actor_id` | `uuid` | `contact_id` of the person who acted. |
| `event_type` | `text` | See key values. |
| `ref_type` | `text` | Table of the affected record. |
| `ref_id` | `uuid` | Affected record. |
| `detail` | `jsonb` | Optional additional data. |

### 4.12 `config_option`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `category` | `text` | Catalog name, for example `service`. |
| `code` | `text` | Unique within category and property. |
| `name` | `text` | |
| `sort_order` | `int` | Optional. |

### 4.13 `property_config`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `cfg_key` | `text` | Unique per property. |
| `cfg_val` | `text` | |
| `cfg_type` | `text` | `int`, `bool`, `text`. |
| `description` | `text` | Optional. |

---

## 5. Key values

| Column | Values |
| :--- | :--- |
| `contact.type` | `person`, `company` |
| `contact_relationship.ref_type` | `private_unit`, `property` |
| `contact_relationship.role` | `manager`, `staff`, `owner`, `tenant`, `resident`, `guest`, `provider` |
| `user_role.role` | `manager`, `staff`, `owner`, `tenant`, `resident` |
| `user_role.status` | `pending`, `active`, `suspended`, `revoked` |
| `unit_service.svc_code` | `area_booking`, `guest_reg`, `move_req` |
| `guest_pass.status` | `active`, `used`, `expired`, `cancelled` |
| `entry_log.entry_type` | `qr`, `manual` |
| `activity_event.event_type` (initial) | `contact_created`, `relationship_started`, `relationship_ended`, `access_requested`, `access_granted`, `access_rejected`, `access_activated`, `access_revoked`, `access_suspended`, `access_restored`, `config_changed`, `srv_locked`, `srv_unlocked`, `guest_registered`, `entry_recorded` |

### Property configuration keys

| Key | Type | Default | Meaning |
| :--- | :--- | :--- | :--- |
| `unit_user_cap` | `int` | `4` | Maximum active system users per unit. |
| `owner_use_rented` | `bool` | `false` | Whether the owner can use common areas and register guests while the unit is rented. |