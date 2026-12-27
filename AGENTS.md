# Agent Instructions

Instructions for AI agents working in this repository. Humans should follow them too.

---

## 1. Project Context

**Ediflow** is a platform to manage buildings and condominiums. It centralizes residents, access, deliveries, reservations, moves, incidents, and requests in one traceable source of information.

* **Success criterion:** A user selects a property or a unit and sees the relevant information and the history of actions without searching in several places.
* **Stack:** Next.js (App Router) and Supabase (Postgres, Auth, Row Level Security).

---

## 2. Before Changing Anything

* Read `docs/project-brief.md` for product context and scope, and the relevant documents in `docs/` before writing code or migrations.
* Check the status of every document you rely on. Only documents marked `approved` are a basis for implementation. Documents marked `proposed` are open for discussion and must not be implemented as final.
* If the documentation is missing, ambiguous, or contradicts itself, **stop and ask**. Do not fill the gap with assumptions.

---

## 3. Non-Negotiable Rules

* **Do not invent business rules.** If a rule is not documented, ask.
* **Do not change approved decisions.** To change one, propose a new decision (context, alternatives, decision, justification, status) and wait for approval.
* Keep changes small and reviewable. One purpose per change.
* Every database change goes through a migration. Never edit the schema by hand or through a dashboard.
* Never include secrets, keys, tokens, or real personal data in code, commits, seed data, or documentation. Use `.env.example` for variable names only.
* Every change must be linked to a task in GitHub.

---

## 4. Language and Naming

* Code, table names, column names, variables, routes, folder names, commits, and GitHub content are in **English**.
* Functional documentation is in **Spanish**. `README` and key documents are bilingual.
* **Database:** `snake_case`. Column names are short (for example: `ref_type`, `doc_num`, `reg_by`). Variable and configuration key names may be longer when it helps clarity.
* **Routes and folders:** `kebab-case` in English (for example: `select-property`, `forgot-password`).
* Do not use the word `"access"` for system logins. Use `user_role` and `"grant"`. `"Entry"` refers to a person entering the building.

---

## 5. Code Style

* Every code file starts with a header block stating **Purpose**, **Inputs**, and **Outputs**. SQL migrations start with their purpose and the related task.
* Every exported function has a JSDoc block: what it does, parameters, return value, and errors it can throw. Non-obvious logic blocks get a short comment above them.
* Comments explain **why**, not what. Do not leave commented-out code. All comments are in English.
* TypeScript in `strict` mode. No `any`.
* One responsibility per function. Keep functions short.
* Fixed values (roles, statuses, service codes) are constants in `src/lib/constants/`. No loose strings.
* **All user-facing UI text must come from `src/lib/i18n/`** (`es` and `en` dictionaries). Do not hardcode visible strings in pages or components.
* A module in `src/features/` never imports the internals of another module. Shared code goes in `src/components/` or `src/lib/`.
* Validate input at the boundaries (forms, external responses) and handle errors explicitly.
* Never rely on the client for permissions. Security is enforced by Row Level Security policies.
* No `console.log` in committed code.
* Every logic change includes its tests.

### Header Example

```ts
/**
 * Purpose: Grant resident access to a unit.
 * Inputs: unit id, contact id, acting user.
 * Outputs: the created user_role record or a validation error.
 */
```

---

## 6. Commits, Branches, and Pull Requests

For commit format, branch naming, pull request workflow, and merge rules, follow [CONTRIBUTING.md](CONTRIBUTING.md). Agents may open pull requests but never merge their own.

---

## 8. Domain Vocabulary

| Term | Meaning |
| :--- | :--- |
| `property` | A building or condominium. Every table except `property` has `property_id`. |
| `private_unit` | An apartment. Its name describes it (for example: `Apt 502`). |
| `common_area` | A shared space such as a hall, grill, coworking, or court. |
| `contact` | Any person or company: owners, tenants, residents, staff, guests, providers. |
| `contact_relationship` | Links a contact to a unit or property with a role and a validity period. |
| `user_role` | Links a login to a contact, a property and, when applicable, a unit, with a system role and a status. |
| `unit_service` | Service restrictions per unit. No row means the service is enabled. |
| `guest_pass` | Authorization for a guest to visit a unit, with a QR code. |
| `entry_log` | Record of a person entering, by QR or manual. |
| `activity_event` | Append-only history written by every module. |

**Roles:**

* **Can log in:** `manager`, `staff`, `owner`, `tenant`, `resident`
* **Cannot log in:** `guest`, `provider`

---

## 9. Business Rules That Must Not Be Broken

* The `manager` has full control over the property.
* The `owner` grants resident access for owned units while the unit is not rented. The `tenant` does the same while the unit is rented. A `resident` cannot grant access; the request stays pending until someone with permission approves it.
* A unit is rented when a tenant relationship is in effect. This is **derived, never stored**.
* When a tenant starts, resident accesses granted by the owner become suspended. When the tenant ends, tenant accesses are revoked and the suspended ones return to active.
* If an owner stops being the owner, their residents stay active until the manager decides or a new owner is assigned.
* The number of active users per unit is limited by the property setting `unit_user_cap`.
* Guests are linked to units, not to people. A guest invited by another unit is linked again, never duplicated.
* Every guest entry records who registered the guest (`reg_by`) and who approved the entry (`appr_by`). Manual entry is an exception for when there is no QR or it fails; reception records everything, including who approved.
* Service restrictions are set manually by the manager, per service and optionally per common area. Creating incidents and requests is never restricted.
* Every relevant action writes an event to `activity_event`.

---

## 10. Data Conventions

* Every table has `id` (`uuid`), `created_at`, and `updated_at`. Master and configuration tables also have `is_active`.
* **No database enums.** Fixed values are `text` with a `CHECK` constraint. Editable catalogs live in `config_option`. Property settings live in `property_config`.
* **No hard deletes.** Use `is_active` or `status`.
* Relationships that change over time use `valid_from` and `valid_to`.
* **Row Level Security is mandatory on every table.** `manager` and `staff` see the whole property. `owner`, `tenant`, and `resident` see only their own units.
* Never edit `src/types/database.types.ts` by hand. Regenerate it with the Supabase CLI after each migration.

---

## 11. Repository Structure

```text
docs/
  project-brief.md  Product context, goals, and scope
  decisions/        Decision records and approved design decisions
  specs/            Functional specifications, organized by module
  templates/        Reusable documentation templates
  data-model/       Tables, columns and key values

src/
  app/           Routes (App Router)
  components/    Shared UI
  features/      One folder per module
  hooks/
  lib/           Supabase clients, utils, constants
  types/
  proxy.ts       Session refresh and route protection (Next.js 16)

supabase/
  migrations/    The only way to change the database
  functions/     Edge Functions
  tests/
  seed.sql       Fictitious data only

tests/
  e2e/
```

**Modules in `src/features/`:** `properties`, `units`, `contacts`, `user-roles`, `activity`, `guests`, `entries`, `deliveries`, `reservations`, `requests`, `moves`.

---

## 12. Database Changes

* Create a new migration in `supabase/migrations/`. Never modify a migration that was already applied.
* Include in the same migration the table, constraints, indexes, and Row Level Security policies.
* Update `docs/data-model/` in the same change.
* Regenerate the TypeScript types.
* Seed data must be fictitious and must not contain real names, documents, phones, or emails.

---

## 13. Security and Privacy

* Personal fields (`doc_num`, `phone`, `email`) are never written to logs or events.
* Guests registered by a unit are visible only to that unit and to `manager` and `staff`.
* Do not widen a Row Level Security policy to make a feature work. Raise it instead.

---

## 14. Definition of Done

A change is done when it:

* \[ \] follows an approved spec and does not contradict an approved decision;
* \[ \] includes its migration, policies, and updated data model documentation, if it touches the database;
* \[ \] writes the corresponding events to `activity_event`;
* \[ \] has tests for the main flow and for the exceptions described in the spec;
* \[ \] updates any affected documentation (e.g., `docs/data-model/`, `docs/setup.md`, or links in `README.md` / `README.es.md`);
* \[ \] is small enough to review in one sitting.

---

## 15. Functional Specifications

Every module has a single functional specification file at `docs/specs/<module>.md`, created from `docs/templates/module-spec-template.md`.

### Rules

* Functional specifications are written in Spanish. Technical identifiers remain in English.
* Keep one source of truth: reference existing decisions and data model documents instead of duplicating them.
* Use stable IDs when helpful: `FL` (flow), `BR` (business rule), `AC` (acceptance criterion), and `SCR` (screen).
* Use **Mermaid** only when it clarifies state transitions or non-trivial flows.
* A module can only be implemented when its specification is marked `approved`. Documents marked `proposed` must not be treated as implementation authorization.
* Detailed implementation tasks live in GitHub Issues, not in separate markdown files.
* If a requirement is ambiguous, missing, or conflicts with an approved decision, stop and ask. Do not invent a resolution.
* Do not create empty module specs or folders for modules that are not being worked on.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
