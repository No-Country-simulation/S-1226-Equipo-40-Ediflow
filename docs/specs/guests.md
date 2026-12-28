# Guests (Invitados y pases de visita)

* **Estado:** approved
* **Última actualización:** 2026-12-28
* **Referencias:** `docs/project-brief.md`, `docs/decisions/core_foundation_design_decisions.md`, `docs/specs/trunk.md`, `docs/data-model/trunk.md`

## 1. Objetivo y alcance

El módulo **Guests** permite registrar invitados (`contact` con vínculo `guest` a una `private_unit`) y emitir pases de visita con código QR (`guest_pass`) para autorizar su ingreso a una unidad, manteniendo trazabilidad de quién registró al invitado y privacidad estricta por unidad.

* **Incluye:**
  * Búsqueda y reutilización de `contact` existente (por `doc_num`) al invitar a una persona, evitando duplicados entre unidades.
  * Creación y gestión del vínculo `contact_relationship` con `role = 'guest'` y `ref_type = 'private_unit'`.
  * Emisión, consulta y cancelación de `guest_pass` con `qr_code` único, tipo de pase (`pass_type`: `single_use` o `recurring`), vigencia (`valid_from`, `valid_to`) y estado (`active`, `used`, `expired`, `cancelled`).
  * Descripción física estructurada opcional/obligatoria cuando no se informa `doc_num` (género, rango de edad, estatura, complexión) con generación automática de texto descriptivo.
  * Verificación de permisos y de la restricción de servicio `guest_reg` en `unit_service` (y `owner_use_rented` cuando la unidad está alquilada).
  * Registro de eventos del módulo en `activity_event`.
* **No incluye:**
  * Validación de QR en portería y registro de ingresos/egresos (`entry_log`), que pertenecen al módulo `entries` (`docs/specs/entries.md`, pendiente).
  * Ingresos manuales de excepción en recepción (pertenecen a `entries`).
  * Gestión de `provider` (cubierto en `trunk`).
  * Administración de restricciones `unit_service` (solo se consultan).
  * Implementación técnica, migraciones SQL o políticas RLS detalladas.

**Dependencias:**
* Depende de **Trunk** (`property`, `private_unit`, `contact`, `contact_relationship`, `user_role`, `property_config`, `activity_event`) y de la lectura de `unit_service` (`svc_code = 'guest_reg'`).
* El módulo **`entries`** depende de `guest_pass` para validar ingresos por QR y registrar `appr_by`.

## 2. Actores y reglas clave

| Actor | Puede hacer | Restricciones |
| :--- | :--- | :--- |
| `manager` | Ver todos los invitados y `guest_pass` de la `property`; registrar invitados y emitir o cancelar pases para cualquier unidad. | Ninguna dentro de su `property`. |
| `staff` | Ver los invitados y `guest_pass` de la `property` para operación de recepción. | **No puede crear invitaciones/pases ni cancelarlos.** Para excepciones sin pase usa ingreso manual en `entries`. |
| `owner` | Ver y registrar invitados y emitir `guest_pass` para sus unidades no alquiladas; cancelar los pases que él creó (`reg_by`). | Solo sobre sus unidades. Si la unidad está alquilada, no puede registrar invitados salvo que `owner_use_rented = true`. Sujeto a `unit_service` (`guest_reg`). |
| `tenant` | Ver y registrar invitados y emitir `guest_pass` para su unidad alquilada; cancelar los pases que él creó (`reg_by`). | Solo sobre su unidad con vínculo `tenant` vigente. Sujeto a `unit_service` (`guest_reg`). |
| `resident` | Ver y registrar invitados y emitir `guest_pass` para su unidad; cancelar los pases que él creó (`reg_by`). | Solo sobre su unidad. Sujeto a `unit_service` (`guest_reg`). |
| `guest` | Sin inicio de sesión. | No accede al sistema; recibe el QR compartido por quien lo registró. |
| `provider` | Sin inicio de sesión. | Fuera del alcance de este módulo. |

### Reglas de negocio

* **BR-01:** Un invitado (`guest`) es un `contact` vinculado a una o más `private_unit` mediante `contact_relationship` (`ref_type = 'private_unit'`, `role = 'guest'`). No tiene `user_role`.
* **BR-02:** Antes de crear un `contact` de invitado se busca por `doc_num` dentro de la `property`; si ya existe, se reutiliza y se agrega el nuevo vínculo a la unidad sin duplicar la persona.
* **BR-03:** Los invitados y sus `guest_pass` registrados por una unidad solo son visibles para los usuarios de esa unidad, para `manager` y para `staff`. Una unidad no puede ver los invitados ni pases de otra unidad.
* **BR-04:** Todo `guest_pass` debe registrar `unit_id`, `guest_id`, `reg_by` (`contact_id` de quien registra), `pass_type` (`single_use` por defecto o `recurring`), `valid_from`, `valid_to`, `qr_code` único y `status`.
* **BR-05:** Antes de emitir un `guest_pass`, el sistema verifica que la unidad no tenga restringido el servicio `guest_reg` en `unit_service` (`enabled = false`).
* **BR-06:** Mientras una unidad esté alquilada (derivado según `trunk` BR-03), un `owner` no puede registrar invitados ni emitir `guest_pass`, salvo que `property_config.owner_use_rented` sea `true`.
* **BR-07:** No se eliminan registros: un pase cancelado pasa a `status = 'cancelled'`. Solo pueden cancelarlo la misma persona que lo creó (`reg_by`) o el `manager`.
* **BR-08:** `valid_to` debe ser posterior a `valid_from`.
* **BR-09:** Al utilizar un pase en `entries`, el responsable de aprobación (`entry_log.appr_by`) en ingresos por QR es el `reg_by` del `guest_pass`.
* **BR-10:** `pass_type = 'single_use'` pasa a `used` tras el primer ingreso por QR. `pass_type = 'recurring'` permanece `active` para múltiples ingresos dentro de `valid_from`..`valid_to` hasta vencer o cancelarse.
* **BR-11:** Si al registrar un invitado no se conoce su `doc_num`, se permite crearlo con `first_name` y una descripción física estructurada (género, rango de edad, estatura, complexión) que genera automáticamente un texto de referencia operativa.
* **BR-12:** Cuando el invitado ingrese sin `doc_num` previo, el `staff` completa el documento en `entries`. Si el `doc_num` ya existe en otro `contact` de la `property`, se reasigna el `guest_pass` (y el vínculo `contact_relationship` si falta) al `contact` existente y se **desactiva** el contacto temporal (`is_active = false`), **sin hard delete**.
* **BR-13:** Un `guest_pass` puede cubrir una visita individual o un grupo/familia mediante un único QR a nombre de un responsable (`guest_id`, mínimo 1 persona). Debe especificarse el número máximo de personas (`max_guests`, por defecto `1`) y, de forma opcional, el detalle de nombres de acompañantes.

### Entidades reutilizadas y propias

De `docs/decisions/core_foundation_design_decisions.md`:

* **Reutilizadas:** `property`, `private_unit`, `contact`, `contact_relationship`, `user_role`, `unit_service`, `property_config`, `activity_event`.
* **Principal del módulo:** `guest_pass` (`unit_id`, `guest_id`, `reg_by`, `valid_from`, `valid_to`, `qr_code`, `status`).

## 3. Flujos y estados

* **FL-01 — Registrar invitado y emitir `guest_pass` (`owner`, `tenant`, `resident`, `manager`):**
  1. Selecciona la unidad (si tiene acceso a más de una).
  2. El sistema verifica permiso sobre la unidad, estado de alquiler (si es `owner`) y que `guest_reg` no esté restringido en `unit_service`.
  3. Busca al invitado por `doc_num`. Si existe, reutiliza el `contact`; si no, registra un nuevo `contact` (`type = 'person'`).
  4. Crea o confirma el vínculo `contact_relationship` vigente (`role = 'guest'`, `ref_type = 'private_unit'`).
  5. Define el rango de vigencia (`valid_from`, `valid_to`).
  6. El sistema genera el `guest_pass` con `qr_code` único, `reg_by` del actor y `status = 'active'`.
  7. Registra `guest_registered` en `activity_event`.
  * *Resultado:* pase activo con QR listo para compartir con el invitado y ser validado en `entries`.

* **FL-02 — Reutilizar invitado en otra unidad:**
  1. Una unidad distinta ingresa el `doc_num` de un invitado ya registrado en la `property`.
  2. El sistema reutiliza el `contact` existente sin exponer datos ni historial de otras unidades.
  3. Crea un nuevo `contact_relationship` para la unidad solicitante y continúa en FL-01 (paso 5).
  * *Resultado:* un solo `contact`, múltiples vínculos aislados por unidad.

* **FL-03 — Cancelar un `guest_pass` (`owner`, `tenant`, `resident`, `manager`):**
  1. El actor selecciona un `guest_pass` en estado `active` de su unidad (o cualquier unidad si es `manager`).
  2. Confirma la cancelación.
  3. El pase pasa a `status = 'cancelled'`.
  4. Registra evento en `activity_event` (ver `DEC-03`).
  * *Resultado:* el QR queda invalidado para futuros ingresos en `entries`.

* **FL-04 — Expiración de un `guest_pass`:**
  1. Cuando la fecha/hora actual supera `valid_to` y el pase sigue `active`, pasa a `status = 'expired'` (o se evalúa como expirado al consultarlo/validarlo, ver `DEC-04`).
  * *Resultado:* el QR deja de ser válido para ingresar.

### Transiciones de estado de `guest_pass`

`used`, `expired` y `cancelled` son estados finales. Para volver a invitar a la misma persona se crea un nuevo `guest_pass`.

```mermaid
stateDiagram-v2
    [*] --> active : Pase emitido (FL-01)
    active --> used : Ingreso registrado por QR (módulo entries)
    active --> expired : Supera valid_to sin usarse
    active --> cancelled : Cancelado por unidad o manager
    used --> [*]
    expired --> [*]
    cancelled --> [*]
```

## 4. Pantallas y rutas

| ID | Pantalla | Ruta | Acciones principales |
| :--- | :--- | :--- | :--- |
| SCR-01 | Lista de invitados y pases | `/properties/[code]/guests` | Ver invitados y `guest_pass` filtrados por estado/unidad (según rol), buscar, crear pase, cancelar pase. |
| SCR-02 | Registrar invitado / emitir pase | Modal en `SCR-01` | Buscar por `doc_num`, reutilizar o crear `contact`, definir `valid_from` y `valid_to`, generar `guest_pass`. |
| SCR-03 | Detalle de pase y QR | `/properties/[code]/guests/[passId]` (o modal) | Mostrar código QR, estado, vigencia, invitado, `reg_by` y acción para cancelar o compartir. |

## 5. Eventos y validaciones

* **Eventos (`activity_event`):**
  * `guest_registered`: al crear un `guest_pass` (referencia a `guest_pass`, con `unit_id` y `actor_id = reg_by`).
  * `guest_pass_cancelled`: al cancelar un `guest_pass` (por `reg_by` o `manager`).
  * `contact_created` / `relationship_started`: cuando se crea un `contact` nuevo o un vínculo `guest` nuevo para la unidad.
  * *Privacidad:* nunca escribir `doc_num`, `phone`, `email` ni rasgos de descripción física en `detail` ni en logs.
* **Validaciones / excepciones:**
  * Rechazar si el servicio `guest_reg` está restringido (`unit_service.enabled = false`) para la unidad.
  * Rechazar si el actor es `owner` de una unidad alquilada y `owner_use_rented` es `false`.
  * Rechazar si `valid_to <= valid_from`.
  * Rechazar si el actor intenta leer o cancelar un `guest_pass` de una unidad a la que no pertenece (salvo `manager`, y `staff` solo lectura).
  * En búsqueda por `doc_num`, no filtrar ni mostrar información de otras unidades vinculadas a ese `contact`.

## 6. Criterios de aceptación y tareas

* [ ] **AC-01:** Un usuario autorizado (`manager`, `owner` en unidad no alquilada, `tenant` en unidad alquilada o `resident`) puede registrar un invitado y emitir un `guest_pass` `active` con `qr_code` único.
* [ ] **AC-02:** Invitar a una persona cuyo `doc_num` ya existe en la `property` reutiliza el `contact` y crea solo el vínculo `contact_relationship` faltante para la nueva unidad, sin exponer datos de otras unidades.
* [ ] **AC-03:** Un usuario de la unidad A no puede ver ni cancelar invitados ni pases de la unidad B.
* [ ] **AC-04:** No se puede emitir un `guest_pass` si la unidad tiene `guest_reg` restringido en `unit_service`, ni por un `owner` si la unidad está alquilada y `owner_use_rented = false`.
* [ ] **AC-05:** Cancelar un pase `active` cambia su estado a `cancelled` y no elimina el registro.
* [ ] **AC-06:** Cada emisión de pase escribe `guest_registered` en `activity_event` sin `doc_num`, `phone` ni `email`.
* [ ] Tests del flujo principal y excepciones principales.
* [ ] Migración SQL de `guest_pass` (con constraints, índices y políticas RLS).
* [ ] Documentación actualizada (`docs/data-model/guests.md` o sección en `docs/data-model/`, y tipos regenerados).

## 7. Decisiones pendientes

*Todas las decisiones fueron resueltas el 2026-12-28. Estado de la especificación: `approved`.*

| ID | Tema / pregunta | Alternativas | Recomendada | Decisión |
| :--- | :--- | :--- | :--- | :--- |
| DEC-01 | Un `guest_pass`, ¿sirve para **un solo ingreso** (`active → used`) o permite **múltiples ingresos** dentro de su vigencia (`valid_from` a `valid_to`)? | A) Uso único / B) Multi-uso / C) Ambos | A | **C — Ambos:** se agrega `pass_type` (`single_use` \| `recurring`) en `guest_pass` dentro de `guests`. |
| DEC-02 | ¿Puede el `staff` emitir o cancelar un `guest_pass` en nombre de una unidad? | A) No / B) Sí / C) Otra: ... | A | **A — No:** `staff` solo lee pases. Solo quien creó el pase (`reg_by`) o el `manager` pueden cancelarlo. |
| DEC-03 | ¿Qué nombre de evento usar en `activity_event` al cancelar un `guest_pass`? | A) `guest_pass_cancelled` / B) Evento genérico / C) Otra: ... | A | **A — `guest_pass_cancelled`.** |
| DEC-04 | ¿Cómo se actualiza el estado `expired` de un `guest_pass` vencido? | A) Evaluación perezosa + actualización al validar / B) Job programado / C) Ambas | A | **A — Evaluación perezosa al consultar o validar + actualización al intentar usarlo.** |
| DEC-05 | ¿Qué campos mínimos son obligatorios para registrar un invitado si no se conoce su documento? | A) `doc_num` opcional / B) `doc_num` obligatorio / C) Descripción física si falta documento | A | **C —** Si falta `doc_num`, se captura descripción física estructurada (género, edad en rangos, estatura, complexión) con texto autogenerado. Al completar `doc_num` en `entries`, si ya existe otro `contact`, se reasigna el pase y se desactiva el temporal (`is_active = false`, sin hard delete). |
