# Entries (Ingresos y control en portería)

* **Estado:** approved
* **Última actualización:** 2026-12-28
* **Referencias:** `docs/project-brief.md`, `docs/decisions/core_foundation_design_decisions.md`, `docs/specs/trunk.md`, `docs/specs/guests.md`

## 1. Objetivo y alcance

El módulo **Entries** permite registrar en portería el ingreso (y opcionalmente egreso) de personas a una `property` mediante `entry_log`, ya sea validando un `guest_pass` por QR o mediante un ingreso manual de excepción cuando no hay QR o este falla. Garantiza trazabilidad completa de quién registró el invitado (`reg_by`), quién aprobó el ingreso (`appr_by`) y quién lo validó/registró en recepción (`rec_by`).

* **Incluye:**
  * Validación de `guest_pass` por `qr_code` (estado `active`, vigencia `valid_from`..`valid_to`, y tipo `single_use` o `recurring`).
  * Actualización automática del estado del pase (`single_use → used`, o `expired` si ya superó `valid_to`).
  * Conciliación de `doc_num` al ingresar cuando el invitado fue registrado sin documento en `guests` (actualización del `contact` o reasignación + desactivación `is_active = false` del temporal, sin hard delete).
  * Registro de **ingreso manual** de excepción (sin QR o QR inválido/fallido), con `rec_by` y `appr_by` obligatorios.
  * Registro opcional de hora de salida (`out_at`).
  * Vista optimizada para escaneo QR desde dispositivo móvil.
  * Registro de eventos del módulo en `activity_event`.
* **No incluye:**
  * Creación, edición o cancelación de `guest_pass` (cubierto en `docs/specs/guests.md`).
  * Restricciones de servicio `unit_service` (solo se gestionan en su módulo/admin).
  * Notificaciones push nativas o aplicación móvil independiente (se plantea como vista web responsive/PWA).
  * Implementación técnica, migraciones SQL o políticas RLS detalladas.

**Dependencias:**
* Depende de **Trunk** (`property`, `private_unit`, `contact`, `contact_relationship`, `user_role`, `activity_event`) y de **Guests** (`guest_pass`).

## 2. Actores y reglas clave

| Actor | Puede hacer | Restricciones |
| :--- | :--- | :--- |
| `manager` | Ver todos los `entry_log` de la `property`; validar QR, registrar ingresos manuales y registrar salidas (`out_at`). | Ninguna dentro de su `property`. |
| `staff` | Ver los `entry_log` de la `property`; validar QR, completar `doc_num` faltante al ingresar, registrar ingresos manuales y registrar salidas (`out_at`). | En ingresos manuales debe registrar obligatoriamente `appr_by` (quien aprobó el ingreso). No puede crear ni cancelar `guest_pass`. |
| `owner` | Ver los `entry_log` de sus unidades. | Solo lectura sobre sus unidades. |
| `tenant` | Ver los `entry_log` de su unidad alquilada. | Solo lectura sobre su unidad vigente. |
| `resident` | Ver los `entry_log` de su unidad. | Solo lectura sobre su unidad. |
| `guest` | Sin inicio de sesión. | Presenta el QR o sus datos en portería. |
| `provider` | Sin inicio de sesión. | Si ingresa con control en portería, se registra según `DEC-02`. |

### Reglas de negocio

* **BR-01:** Todo registro en `entry_log` debe incluir `property_id`, `unit_id`, `guest_id`, `entry_type` (`qr` o `manual`), `in_at`, `appr_by` y `rec_by`.
* **BR-02:** En ingresos por QR (`entry_type = 'qr'`), `pass_id` es obligatorio y `appr_by` se completa automáticamente con `guest_pass.reg_by`.
* **BR-03:** En ingresos por QR, si el pase ya superó `valid_to` y sigue `active`, se marca como `expired` y se rechaza el ingreso (evaluación perezosa alineada con `guests` DEC-04).
* **BR-04:** Si el pase es válido (`status = 'active'` y dentro de vigencia):
  * Para `pass_type = 'single_use'`, tras registrar el ingreso el pase pasa a `status = 'used'`.
  * Para `pass_type = 'recurring'`, el pase permanece `status = 'active'`.
* **BR-05:** Si el `contact` del `guest_pass` no tiene `doc_num`, el `staff` debe completarlo al validar el ingreso:
  * Si el `doc_num` **no existe** en la `property`, se actualiza el `contact`.
  * Si el `doc_num` **ya existe**, se reasigna el `guest_pass` (y el `contact_relationship` si falta) al `contact` existente y se **desactiva** el contacto temporal (`is_active = false`), **sin hard delete**.
  * **Excepción:** si no es posible obtener el `doc_num` (porque el residente/manager autorizó el ingreso sin documento o la persona ingresó sin autorización), se permite registrar el ingreso con una `note` obligatoria explicando qué ocurrió y quién autorizó (si aplica).
* **BR-06:** El ingreso manual (`entry_type = 'manual'`) es una excepción para cuando no hay QR o falla. Requiere `rec_by` (quien registra en portería) y `appr_by` (quien aprobó el ingreso), y crea el `contact` del invitado si aún no existe.
* **BR-07:** Los usuarios de una unidad (`owner`, `tenant`, `resident`) solo pueden ver los `entry_log` de su propia unidad. `manager` y `staff` ven toda la `property`.
* **BR-08:** No se eliminan registros de `entry_log`.

### Entidades reutilizadas y propias

De `docs/decisions/core_foundation_design_decisions.md`:

* **Reutilizadas:** `property`, `private_unit`, `contact`, `contact_relationship`, `user_role`, `guest_pass`, `activity_event`.
* **Principal del módulo:** `entry_log` (`unit_id`, `guest_id`, `pass_id`, `entry_type`, `in_at`, `out_at`, `appr_by`, `rec_by`, `note`).

## 3. Flujos y estados

* **FL-01 — Ingreso por QR (`staff`, `manager`):**
  1. Escanea o ingresa el `qr_code` en la vista de portería (`SCR-02`).
  2. El sistema valida que el pase exista en la `property`, esté `active` y dentro de `valid_from`..`valid_to`.
  3. Si venció, actualiza `guest_pass.status = 'expired'` y muestra rechazo claro.
  4. Si el `contact` asociado no tiene `doc_num`, solicita al `staff` capturarlo (aplica conciliación de BR-05).
  5. Registra el `entry_log` (`entry_type = 'qr'`, `pass_id`, `appr_by = guest_pass.reg_by`, `rec_by = actor`).
  6. Si `pass_type = 'single_use'`, cambia `guest_pass.status` a `used`.
  7. Registra `entry_recorded` en `activity_event`.
  * *Resultado:* ingreso trazado y pase actualizado.

* **FL-02 — Ingreso manual de excepción (`staff`, `manager`):**
  1. El `staff` abre el formulario de ingreso manual (`SCR-03`).
  2. Selecciona la `private_unit`.
  3. Busca a la persona por `doc_num` (reutiliza si existe) o registra un nuevo `contact`.
  4. Selecciona quién aprobó el ingreso (`appr_by`) y agrega `note` opcional con el motivo.
  5. Registra el `entry_log` (`entry_type = 'manual'`, `pass_id = null`, `rec_by = actor`, `appr_by`).
  6. Registra `entry_recorded` en `activity_event`.
  * *Resultado:* ingreso excepcional registrado con aprobación trazable.

* **FL-03 — Registrar salida (`staff`, `manager`):**
  1. Desde la lista de ingresos activos (`SCR-01`), selecciona un registro con `out_at` vacío.
  2. Confirma la salida; se registra `out_at` con la fecha/hora actual.
  * *Resultado:* registro de entrada/salida completo.

## 4. Pantallas y rutas

| ID | Pantalla | Ruta | Acciones principales |
| :--- | :--- | :--- | :--- |
| SCR-01 | Bitácora de ingresos | `/properties/[code]/entries` | Listar `entry_log` (filtros por fecha, unidad, tipo `qr`/`manual`), registrar salida (`out_at`). |
| SCR-02 | Escáner QR de portería (móvil/web) | `/properties/[code]/entries/scan` | Escanear QR con cámara o ingreso manual de código, ver estado del pase, completar `doc_num` si falta y confirmar ingreso. |
| SCR-03 | Ingreso manual | Modal en `SCR-01` / acceso directo desde `SCR-02` | Buscar/crear `contact`, elegir unidad, seleccionar `appr_by`, agregar `note` y registrar ingreso manual. |

## 5. Eventos y validaciones

* **Eventos (`activity_event`):**
  * `entry_recorded`: al registrar un ingreso (QR o manual), con referencia a `entry_log`, `unit_id` y `actor_id = rec_by`. En `detail` se puede incluir `entry_type` (`qr` o `manual`).
  * *Privacidad:* nunca escribir `doc_num`, `phone`, `email` ni rasgos físicos en `detail` ni en logs.
* **Validaciones / excepciones:**
  * Rechazar QR inexistente, de otra `property`, `cancelled`, `used` o `expired`.
  * En QR con `doc_num` faltante, no permitir confirmar el ingreso sin completar el documento (según `DEC-01`).
  * En ingreso manual, rechazar si falta `unit_id`, `guest_id` o `appr_by`.
  * En consulta, bloquear lectura de `entry_log` de otras unidades para `owner`, `tenant` y `resident`.

## 6. Criterios de aceptación y tareas

* [ ] **AC-01:** Escanear un `guest_pass` `active` y vigente registra un `entry_log` con `entry_type = 'qr'`, `appr_by = guest_pass.reg_by` y `rec_by` del usuario de portería.
* [ ] **AC-02:** Un pase `single_use` pasa a `used` al registrarse el ingreso; un pase `recurring` permanece `active`.
* [ ] **AC-03:** Un pase vencido se marca `expired` y se rechaza el ingreso.
* [ ] **AC-04:** Al completar `doc_num` faltante durante el ingreso, si ya existe otro `contact` con ese documento se reasigna el pase y se desactiva el temporal (`is_active = false`, sin hard delete).
* [ ] **AC-05:** El ingreso manual exige `appr_by` y `rec_by`, y queda registrado con `entry_type = 'manual'` y `pass_id = null`.
* [ ] **AC-06:** Los usuarios de la unidad A no pueden ver `entry_log` de la unidad B.
* [ ] **AC-07:** Cada ingreso escribe `entry_recorded` en `activity_event` sin datos personales sensibles.
* [ ] Tests del flujo principal y excepciones principales.
* [ ] Migración SQL de `entry_log` (constraints, índices y políticas RLS).
* [ ] Documentación actualizada (`docs/data-model/`, tipos regenerados).

## 7. Decisiones pendientes

*Todas las decisiones fueron resueltas el 2026-12-28. Estado de la especificación: `approved`.*

| ID | Tema / pregunta | Alternativas | Recomendada | Decisión |
| :--- | :--- | :--- | :--- | :--- |
| DEC-01 | Cuando un `guest_pass` llega sin `doc_num`, ¿es **obligatorio** que el `staff` lo ingrese para confirmar el ingreso o puede omitirlo con una nota? | A) Obligatorio / B) Opcional con nota / C) Obligatorio con excepción documentada | A | **C —** Obligatorio por defecto, con opción de excepción cuando el residente/propietario/manager autoriza sin documento o la persona ingresa sin autorización (`note` obligatoria explicando lo ocurrido). |
| DEC-02 | En un ingreso manual, ¿quién puede figurar en `appr_by`? | A) `manager`, `owner`, `tenant` o `resident` vigente de la unidad / B) Solo `manager` / C) Otra: ... | A | **A —** El `owner`, `tenant` o `resident` de la unidad, o el `manager` si coordinó y avisó al `staff`. |
| DEC-03 | Al registrar salida (`out_at`), ¿se debe escribir un evento en `activity_event`? | A) No en MVP / B) `exit_recorded` / C) Otra: ... | A | **A —** No en MVP (solo `entry_recorded` al entrar; `out_at` queda opcional). |
