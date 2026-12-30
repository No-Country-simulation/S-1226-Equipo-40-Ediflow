# Ediflow

[English](README.md) | [Español](README.es.md)

**Ediflow** es una plataforma para gestionar edificios y condominios. Centraliza residentes, accesos, entregas, reservas, mudanzas, incidentes y solicitudes en una sola fuente trazable de información.

> **Objetivo:** Seleccionar una propiedad o una unidad y ver toda la información relevante y el historial de acciones sin buscar en varios lugares.

---

## Vista previa

*Las capturas de pantalla y gráficos se agregarán aquí cuando la interfaz principal esté lista (`docs/assets/`).*

```mermaid
flowchart LR
    P[Propiedad] --> U[Unidades y áreas comunes]
    U --> C[Contactos y roles]
    U --> O[Operaciones: Visitas, Entregas, Reservas, Mudanzas]
    O --> A[Historial de actividad]
```

---

## Documentación

Para evitar que este archivo crezca demasiado, las guías detalladas viven en documentos separados:

* **Instalación y configuración:** *(pendiente — `docs/setup.md`)*
* **Brief del proyecto:** [docs/project-brief.md](docs/project-brief.md)
* **Reglas del equipo y agentes:** [AGENTS.md](AGENTS.md)
* **Decisiones de diseño:** [docs/decisions/core_foundation_design_decisions.md](docs/decisions/core_foundation_design_decisions.md) · [docs/decisions/platform_admin_design_decisions.md](docs/decisions/platform_admin_design_decisions.md) *(proposed)*
* **Plantilla de spec de módulo:** [docs/templates/module-spec-template.md](docs/templates/module-spec-template.md)
* **Guía de contribución:** [CONTRIBUTING.md](CONTRIBUTING.md)

---

## Stack tecnológico

* **Frontend / App:** Next.js (App Router, TypeScript) y Tailwind CSS
* **Backend / Datos:** Supabase (Postgres, Auth, Row Level Security)

---

## Próximos pasos

1. **Invitación y creación automática de usuarios (Supabase Auth):** Automatizar el envío de invitaciones por correo y el vínculo de `user_id` en `user_role` al otorgar acceso (`FL-02`). Actualmente, la UI permite crear/solicitar registros en `user_role`, pero **el envío automático de invitaciones y creación de logins aún no está implementado** — para el MVP, crea los usuarios de prueba manualmente en Supabase Dashboard (`Authentication → Users`) y vincula su `UID` en `public.user_role` / `public.platform_admin`.
2. Agregar guía de instalación (`docs/setup.md`) y actualizar `docs/data-model/` con `platform_admin` y `property.image_url`.
3. Continuar con los módulos operativos (`deliveries`, `reservations`, `requests`, `moves`).
4. Agregar capturas de pantalla y material visual en `docs/assets/`.

---

## Equipo

**Equipo 40 — S-1226**
