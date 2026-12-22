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
* **Decisiones de diseño:** [docs/decisions/core_foundation_design_decisions.md](docs/decisions/core_foundation_design_decisions.md)
* **Plantilla de spec de módulo:** [docs/templates/module-spec-template.md](docs/templates/module-spec-template.md)
* **Guía de contribución:** [CONTRIBUTING.md](CONTRIBUTING.md)

---

## Stack tecnológico

* **Frontend / App:** Next.js (App Router, TypeScript) y Tailwind CSS
* **Backend / Datos:** Supabase (Postgres, Auth, Row Level Security)

---

## Próximos pasos

1. Agregar guía de instalación (`docs/setup.md`) y migraciones iniciales.
2. Implementar autenticación y renovación de sesión (`src/proxy.ts`).
3. Construir los módulos base (`properties`, `units`, `contacts`, `user-roles`).
4. Agregar capturas de pantalla y material visual en `docs/assets/`.

---

## Equipo

**Equipo 40 — S-1226**
