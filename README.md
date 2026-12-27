# Ediflow

[English](README.md) | [Español](README.es.md)

**Ediflow** is a building and condominium management platform. It centralizes residents, access, deliveries, reservations, moves, incidents, and requests in one traceable source of information.

> **Goal:** Select a property or a unit and see all relevant information and action history in one place.

---

## Preview

*Screenshots and demo graphics will be added here once the core UI is ready (`docs/assets/`).*

```mermaid
flowchart LR
    P[Property] --> U[Units & Common Areas]
    U --> C[Contacts & Roles]
    U --> O[Operations: Guests, Deliveries, Reservations, Moves]
    O --> A[Activity History]
```

---

## Documentation

Instead of growing this file, detailed guides live in dedicated documents:

* **Setup & installation:** *(pending — `docs/setup.md`)*
* **Project brief:** [docs/project-brief.md](docs/project-brief.md)
* **Agent & team rules:** [AGENTS.md](AGENTS.md)
* **Design decisions:** [docs/decisions/core_foundation_design_decisions.md](docs/decisions/core_foundation_design_decisions.md)
* **Module spec template:** [docs/templates/module-spec-template.md](docs/templates/module-spec-template.md)
* **Contributing guide:** [CONTRIBUTING.md](CONTRIBUTING.md)

---

## Tech Stack

* **Frontend / App:** Next.js (App Router, TypeScript) & Tailwind CSS
* **Backend / Data:** Supabase (Postgres, Auth, Row Level Security)

---

## Next Steps

1. Add setup guide (`docs/setup.md`) and initial database migrations.
2. Implement authentication and session refresh (`src/proxy.ts`).
3. Build core modules (`properties`, `units`, `contacts`, `user-roles`).
4. Add screenshots and demo assets to `docs/assets/`.

---

## Team

**Equipo 40 — S-1226**
