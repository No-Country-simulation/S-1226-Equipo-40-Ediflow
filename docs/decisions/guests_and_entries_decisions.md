# Ediflow: Guests & Entries Design Decisions

**Extensions to the approved core foundation for `guests` and `entries`**  
**Version:** 1.0 | **Date:** 2026-12-28 | **Status:** approved  
**Extends:** `docs/decisions/core_foundation_design_decisions.md`  
**Related specs:** `docs/specs/guests.md`, `docs/specs/entries.md`

---

## 1. Context

While defining the functional specifications for `guests` and `entries`, five extensions to the initial `core_foundation_design_decisions.md` model were agreed. Because the core foundation document is already `approved`, these changes are recorded here as a new decision document rather than editing the approved baseline.

---

## 2. Decisions

### 2.1 Pass type (`guest_pass.pass_type`)

- **Decision:** Add `pass_type` (`text` with `CHECK`: `'single_use'`, `'recurring'`, default `'single_use'`) to `guest_pass`.
- **Rule:**
  - `single_use`: transitions from `active` to `used` on the first QR entry.
  - `recurring`: remains `active` for multiple entries within `valid_from`..`valid_to` until expired or cancelled.
- **Justification:** Supports frequent guests without introducing a separate module or duplicating QR, RLS, or event infrastructure.

### 2.2 Group / family QR (`guest_pass.max_guests`)

- **Decision:** A single `guest_pass` QR can cover either an individual visit or a group/family under one responsible contact (`guest_id`, minimum 1 person).
- **Columns:**
  - `max_guests` (`int`, default `1`, `CHECK (max_guests >= 1)`).
  - Optional companion names/notes (stored alongside the pass, not in `activity_event`).
- **Justification:** Reduces friction for families and reception compared to generating one QR per person while preserving accountability on `guest_id` and `reg_by`.

### 2.3 Structured physical description when `doc_num` is absent

- **Decision:** When a unit registers a guest without `doc_num`, the guest can be created with `first_name` and structured physical descriptors (gender, age range, height, build) that automatically generate a short operational reference text.
- **Privacy rule:** Physical description fields are for operational identification at reception only and must never be written to `activity_event` or logs.
- **Reconciliation on entry:** When reception captures the missing `doc_num` in `entries`:
  - If `doc_num` does not exist in the property, update the existing `contact`.
  - If `doc_num` already exists, reassign the `guest_pass` (and add the `contact_relationship` if missing) to the existing `contact` and deactivate the temporary contact (`is_active = false`). **No hard deletes.**

### 2.4 Cancellation event (`guest_pass_cancelled`)

- **Decision:** Add `guest_pass_cancelled` to the allowed `activity_event.event_type` values.
- **Rule:** Only the pass creator (`reg_by`) or `manager` may cancel a `guest_pass`. `staff` cannot create or cancel `guest_pass` records.

### 2.5 Exception for missing `doc_num` on entry

- **Decision:** During QR check-in in `entries`, capturing a missing `doc_num` is required by default. An explicit exception is allowed when the unit resident/owner or `manager` authorizes entry without document, or when the guest enters without authorization; in that case, `entry_log.note` is required explaining what occurred.
- **Justification:** Keeps identification strict by default while allowing reception to record real-world exceptions accurately without blocking traceability.
