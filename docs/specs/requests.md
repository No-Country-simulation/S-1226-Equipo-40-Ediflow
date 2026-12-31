# Requests (Solicitudes e incidentes)

* **Estado:** approved
* **Última actualización:** 2026-12-31
* **Referencias:** `docs/project-brief.md`, `docs/specs/trunk.md`, `docs/decisions/core_foundation_design_decisions.md`, `docs/data-model/trunk.md`, `docs/templates/module-spec-template.md`

> Esta especificación incorpora todas las decisiones funcionales confirmadas (`DEC-01` a `DEC-10`) y queda en estado `approved` como base para la implementación.

## 1. Objetivo y alcance

El módulo **Requests** centraliza el registro, asignación, seguimiento y resolución de solicitudes (incluyendo mantenimiento) e incidentes reportados en una propiedad. Permite reemplazar los reportes dispersos en WhatsApp, portería o planillas por una fuente única y trazable vinculada a la propiedad, la unidad o área común y las personas involucradas.

* **Incluye:**
  * Registrar solicitudes e incidentes asociados a una `property` y a una `private_unit`, una `common_area`, o a la propiedad en general (sin unidad ni área).
  * Clasificar los registros con tipo fijo (`request` / `incident`), categoría editable en `config_option` y prioridad fija (`low`, `medium`, `high`, `urgent`).
  * Permitir adjuntar fotografías opcionales almacenadas en Supabase Storage privado.
  * Permitir que `owner`, `tenant` y `resident` creen solicitudes o incidentes sin ser bloqueados por restricciones de servicio (`unit_service`).
  * Permitir asignar un responsable opcional (`manager`, `staff` o `provider`).
  * Gestionar comentarios distinguiendo notas internas (`manager`/`staff`) de comentarios visibles para la unidad.
  * Mostrar una vista limitada de reportes generales/de áreas comunes para evitar reportes duplicados.
  * Generar notificaciones internas en la app de Ediflow.
  * Consultar el listado con filtros y el detalle con su historial en `activity_event`, sin datos personales sensibles.
* **No incluye:**
  * Solicitudes de mudanza (`moves`), que tienen su propio módulo y sí son un servicio restringible (`move_req`).
  * Reservas de espacios comunes (`reservations`).
  * Control de paquetes o correspondencia (`deliveries`).
  * Solicitudes de acceso al sistema (`user_role` pendiente), que pertenecen a `trunk`.
  * Canales externos de notificación (WhatsApp/email), fuera del alcance actual.

**Dependencias:**
* Depende de **Trunk** para `property`, `private_unit`, `common_area`, `contact`, `user_role`, `config_option` y `activity_event`.
* Respeta el aislamiento por propiedad y unidad definido en `docs/decisions/core_foundation_design_decisions.md`.

## 2. Actores y reglas clave

| Actor | Puede hacer | Restricciones |
| :--- | :--- | :--- |
| `manager` | Consultar, crear, asignar (`manager`/`staff`/`provider`), actualizar estado, cerrar (`closed_resolved`, `closed_derived`), cancelar y agregar notas internas o comentarios públicos en toda la propiedad. | No puede realizar borrado físico (*hard delete*). |
| `staff` | Consultar y crear solicitudes e incidentes de toda la propiedad; agregar notas internas o comentarios públicos; marcar como `closed_resolved` **únicamente si la tarea le está asignada**. | No puede marcar como resuelta una solicitud/incidente asignado a otro responsable, configurar catálogos ni realizar borrado físico. |
| `owner` | Crear solicitudes e incidentes para sus unidades y áreas comunes/generales; consultar los de sus unidades (si está alquilada, **solo si implican cambios en la unidad**); ver con datos limitados los reportes generales/de áreas comunes para evitar duplicados. | No ve notas internas. En reportes generales de áreas comunes no ve quién lo creó ni a quién está asignado; solo fecha/hora y estado. |
| `tenant` | Crear solicitudes e incidentes para la unidad alquilada y áreas comunes/generales; consultar los de su unidad; ver con datos limitados los reportes generales/de áreas comunes para evitar duplicados. | Solo ve registros de su propia unidad y no ve notas internas. |
| `resident` | Crear solicitudes e incidentes para su unidad y áreas comunes/generales; consultar los de su unidad; ver con datos limitados los reportes generales/de áreas comunes para evitar duplicados. | Solo ve registros de su propia unidad y no ve notas internas. |
| `guest` | Fuera del alcance del módulo. | No tiene inicio de sesión. |
| `provider` | Puede ser asignado como responsable externo de una solicitud o incidente. | No tiene inicio de sesión. |

### Reglas de negocio

* **BR-01 (Nunca restringible):** Crear solicitudes e incidentes **nunca** está restringido por `unit_service`, conforme a `docs/decisions/core_foundation_design_decisions.md` §1.6.
* **BR-02 (Alcance de propiedad):** Todo registro pertenece obligatoriamente a una `property` y debe respetar el aislamiento multi-propiedad mediante Row Level Security.
* **BR-03 (Ubicación):** Se puede asociar a una `private_unit`, a una `common_area`, o a la `property` en general (sin unidad ni área para temas generales).
* **BR-04 (Clasificación):** Tipo fijo (`request` | `incident`), categoría editable en `config_option` y prioridad fija (`low` | `medium` | `high` | `urgent`).
* **BR-05 (Trazabilidad de autoría):** Todo registro conserva quién lo creó (`contact_id` del actor) y cuándo fue creado.
* **BR-06 (Sin borrado físico):** Los registros no se eliminan físicamente; se cierran o cancelan mediante cambio de estado.
* **BR-07 (Resolución por `staff`):** `staff` solo puede marcar una solicitud/incidente como `closed_resolved` si **le está asignado**. Si está asignado a otro responsable, no puede cerrarlo como resuelto.
* **BR-08 (Visibilidad del `owner` en unidad alquilada):** Cuando la unidad está alquilada, el `owner` solo puede ver solicitudes/incidentes de esa unidad **si implican cambios en la unidad**.
* **BR-09 (Vista limitada para evitar duplicados):** Los reportes de reparaciones o soluciones generales (por ejemplo, cambio de focos, ruido, áreas comunes) pueden ser vistos por los `owner` (y usuarios de la propiedad) con información limitada: **no muestran quién lo creó ni a quién está asignado**; muestran la fecha/hora y el estado.
* **BR-10 (Asignación):** Se puede asignar opcionalmente a un contacto con rol `manager`, `staff` o `provider`.
* **BR-11 (Comentarios):** Se distingue entre notas internas (visibles solo para `manager` y `staff`) y comentarios visibles para la unidad.
* **BR-12 (Adjuntos):** Las fotografías opcionales se almacenan en Supabase Storage privado, con acceso restringido según las reglas de visibilidad del registro.
* **BR-13 (Notificaciones):** Por ahora se generan únicamente notificaciones internas en la app de Ediflow.
* **BR-14 (Privacidad en eventos):** Los eventos en `activity_event` no deben incluir `doc_num`, `phone`, `email` ni rutas privadas de almacenamiento.

## 3. Flujos y estados

* **FL-01 — Crear solicitud o incidente:**
  1. Un actor autenticado (`manager`, `staff`, `owner`, `tenant` o `resident`) abre el formulario de creación.
  2. Selecciona tipo (`request` / `incident`), categoría (`config_option`), prioridad (`low` / `medium` / `high` / `urgent`), ubicación (`private_unit`, `common_area` o general de `property`), completa título y descripción, e indica si implica cambios en la unidad cuando corresponda.
  3. Opcionalmente adjunta una o más fotografías (Supabase Storage privado).
  4. El sistema valida campos obligatorios y pertenencia a la misma `property`, **sin verificar restricciones de `unit_service`**.
  5. Se crea el registro en estado `open`, se emite `request_created` en `activity_event` y se genera notificación interna en la app.
  * *Resultado esperado:* solicitud o incidente creado y visible según los permisos de cada actor.

* **FL-02 — Atender, asignar, comentar y cerrar:**
  1. `manager` o `staff` consulta el registro pendiente.
  2. Opcionalmente se asigna un responsable (`manager`, `staff` o `provider`).
  3. Se actualiza el estado a `in_progress` y se agregan notas internas o comentarios visibles para la unidad.
  4. Cuando corresponde, se cierra como `closed_resolved` (por `manager` o por el `staff` asignado) o como `closed_derived` (si se deriva a otra instancia/módulo). También puede cancelarse (`cancelled`).
  5. Cada transición relevante escribe un evento en `activity_event` y genera notificación interna cuando aplique.
  * *Resultado esperado:* historial completo de quién gestionó la solicitud, qué acciones realizó y cuál fue el resultado.

```mermaid
stateDiagram-v2
    [*] --> open
    open --> in_progress : Se inicia atención / asigna responsable
    in_progress --> closed_resolved : Resuelto (manager o staff asignado)
    in_progress --> closed_derived : Cerrado por derivación
    open --> closed_derived : Derivado directamente
    open --> cancelled : Cancelado
    in_progress --> cancelled : Cancelado
```

## 4. Pantallas y rutas

Las rutas siguen la convención actual del App Router bajo `/properties/[id]/`.

| ID | Pantalla | Ruta | Acciones principales |
| :--- | :--- | :--- | :--- |
| SCR-01 | Lista de solicitudes e incidentes | `/properties/[id]/requests` | Listar registros visibles según rol (con vista limitada para reportes generales/áreas comunes); filtrar por estado, tipo, categoría, prioridad, unidad y fecha. |
| SCR-02 | Crear solicitud o incidente | Modal o drawer desde SCR-01 | Completar tipo, categoría, prioridad, ubicación, título, descripción, adjuntos opcionales y si implica cambios en la unidad. |
| SCR-03 | Detalle y seguimiento | `/properties/[id]/requests/[requestId]` | Ver datos permitidos según rol, estado, responsable (si corresponde), adjuntos, notas internas/comentarios públicos e historial en `activity_event`. |

## 5. Eventos y validaciones

### Eventos (`activity_event`)

| Evento | Cuándo se registra | Datos operativos permitidos |
| :--- | :--- | :--- |
| `request_created` | Al crear una solicitud o incidente. | Identificador del registro, unidad (si aplica), tipo, categoría y prioridad. |
| `request_assigned` | Al asignar o reasignar responsable. | Identificador del registro, identificador interno del responsable. |
| `request_status_changed` | Al cambiar el estado del registro. | Identificador del registro, estado anterior y estado nuevo. |
| `request_comment_added` | Al agregar una nota interna o comentario visible. | Identificador del registro, visibilidad (`internal` / `public`). |
| `request_closed` | Al cerrar como `closed_resolved`, `closed_derived` o `cancelled`. | Identificador del registro, estado de cierre y marca temporal. |

* **Privacidad:** no incluir `doc_num`, `phone`, `email`, rutas privadas de almacenamiento ni texto personal sensible en `detail`.

### Validaciones y excepciones

| Situación | Tratamiento |
| :--- | :--- |
| La unidad o área común pertenece a otra `property` | Rechazar el registro. |
| Un usuario de unidad intenta crear o ver un registro privado de otra unidad | Rechazar mediante RLS y validación de permisos. |
| Un `owner` consulta una unidad alquilada con un request que **no** implica cambios en la unidad | Ocultar/rechazar mediante RLS. |
| Un `owner` consulta un reporte general o de área común | Mostrar solo información limitada (fecha/hora y estado, sin autor ni responsable asignado). |
| La unidad tiene servicios restringidos en `unit_service` | Permitir la creación igualmente (**BR-01**). |
| Un `staff` intenta marcar `closed_resolved` un request asignado a otro | Rechazar la operación. |
| Un usuario de unidad intenta ver notas internas | Rechazar mediante RLS. |
| Faltan campos obligatorios (tipo, título o descripción) | Rechazar y mostrar error de validación. |
| Se intenta borrar físicamente un registro | No permitido; usar cierre o cancelación. |

## 6. Criterios de aceptación y tareas

* [ ] **AC-01:** Todo registro queda vinculado a una `property`, opcionalmente a una `private_unit` o `common_area`, y conserva autor y fecha de creación.
* [ ] **AC-02:** `owner`, `tenant` y `resident` pueden crear solicitudes e incidentes incluso cuando su unidad tiene restricciones en `unit_service`.
* [ ] **AC-03:** El ciclo de vida usa los estados `open`, `in_progress`, `closed_resolved`, `closed_derived` y `cancelled`.
* [ ] **AC-04:** `staff` solo puede marcar `closed_resolved` las solicitudes o incidentes que le están asignados.
* [ ] **AC-05:** En una unidad alquilada, el `owner` solo ve los requests que implican cambios en la unidad.
* [ ] **AC-06:** Los reportes de reparaciones o soluciones generales en áreas comunes se muestran con información limitada (sin creador ni responsable asignado, solo fecha/hora y estado) para evitar duplicados.
* [ ] **AC-07:** Se permite asignar responsable (`manager`, `staff` o `provider`), adjuntar fotos opcionales en Supabase Storage privado y distinguir notas internas de comentarios visibles para la unidad.
* [ ] **AC-08:** Tipo (`request` / `incident`) y prioridad (`low`, `medium`, `high`, `urgent`) son valores fijos; categoría vive en `config_option`.
* [ ] **AC-09:** Las acciones relevantes quedan registradas en `activity_event` sin datos personales sensibles y generan notificación interna en la app.
* [ ] **AC-10:** Los flujos principales y excepciones cuentan con pruebas unitarias/integración y pruebas de RLS.
* [ ] Migración, políticas RLS, actualización de `docs/data-model/` y regeneración de tipos TypeScript.
* [ ] Textos visibles en `src/lib/i18n/` (`es` y `en`).

## 7. Decisiones pendientes

*Resuelto. Todas las decisiones fueron confirmadas el 2026-12-31.*

| ID | Tema | Decisión confirmada |
| :--- | :--- | :--- |
| DEC-01 | Estados del ciclo de vida | `open`, `in_progress`, `closed_resolved`, `closed_derived`, `cancelled`. |
| DEC-02 | Asociación de ubicación | **A:** permitir `private_unit`, `common_area` o `property` (sin unidad ni área para temas generales). |
| DEC-03 | Permisos de `staff` | El `staff` puede marcar `closed_resolved` **solo si la tarea le está asignada**, no si le corresponde a otro. |
| DEC-04 | Visibilidad del `owner` en unidad alquilada | El `owner` puede ver requests de la unidad alquilada **solo si implican cambios en la unidad**. |
| DEC-05 | Visibilidad en áreas comunes / temas generales | Visibles con información limitada para evitar duplicados: no muestran quién lo creó ni a quién está asignado; solo fecha/hora y estado. |
| DEC-06 | Asignación de responsables | **B:** asignable opcionalmente a `manager`, `staff` o `provider`. |
| DEC-07 | Adjuntos | **B:** permitir adjuntar fotos opcionales en Supabase Storage privado. |
| DEC-08 | Comentarios | **B:** distinguir notas internas (`manager`/`staff`) de comentarios visibles para la unidad. |
| DEC-09 | Tipo, categoría y prioridad | **A:** tipo fijo (`request` / `incident`), categoría en `config_option` y prioridad fija (`low`, `medium`, `high`, `urgent`). |
| DEC-10 | Notificaciones | Notificación interna en la app de Ediflow por ahora. |
