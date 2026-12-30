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
* **Design decisions:** [docs/decisions/core_foundation_design_decisions.md](docs/decisions/core_foundation_design_decisions.md) · [docs/decisions/platform_admin_design_decisions.md](docs/decisions/platform_admin_design_decisions.md) *(proposed)*
* **Module spec template:** [docs/templates/module-spec-template.md](docs/templates/module-spec-template.md)
* **Contributing guide:** [CONTRIBUTING.md](CONTRIBUTING.md)

---

## Tech Stack

* **Frontend / App:** Next.js (App Router, TypeScript) & Tailwind CSS
* **Backend / Data:** Supabase (Postgres, Auth, Row Level Security)

---

## Next Steps

1. **User invitation & login provisioning (Supabase Auth):** Automate creating Auth accounts and linking `user_id` on `user_role` when granting access (`FL-02`). Currently, `user_role` records can be granted/requested in the UI, but **automatic email invitations are not implemented yet** — for the MVP, create demo logins manually in Supabase Dashboard (`Authentication → Users`) and link their `UID` to `public.user_role` / `public.platform_admin`.
2. Add setup guide (`docs/setup.md`) and update `docs/data-model/` with `platform_admin` and `property.image_url`.
3. Continue operational modules (`deliveries`, `reservations`, `requests`, `moves`).
4. Add screenshots and demo assets to `docs/assets/`.

---

## Team

**Equipo 40 — S-1226**
