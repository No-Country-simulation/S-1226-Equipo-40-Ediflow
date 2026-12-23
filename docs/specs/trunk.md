# Trunk (Tronco)

* **Estado:** approved
* **Última actualización:** 2026-12-22
* **Referencias:** `docs/project-brief.md`, `docs/decisions/core_foundation_design_decisions.md`, `docs/references/Ficha 1 Tronco (property, unidades, personas y accesos al sistema).md`

## 1. Objetivo y alcance

El módulo **Trunk** constituye la base común de Ediflow. Permite representar edificios o condominios (`property`), su estructura física (`location`, `private_unit`, `common_area`), las personas y empresas relacionadas (`contact`, `contact_relationship`) y los accesos de usuarios al sistema (`user_role`), de modo que cualquier actividad posterior (accesos de visitas, deliveries, reservas, solicitudes, incidentes, mudanzas) quede asociada de forma centralizada y trazable.

* **Incluye:**
  * Administración de `property`.
  * Organización jerárquica de `location` (torres, pisos, zonas).
  * Administración de `private_unit` y `common_area`.
  * Registro y administración de `contact` (`person` o `company`).
  * Vínculos de personas/empresas con una `property` o `private_unit` (`contact_relationship`) con vigencia (`valid_from`, `valid_to`).
  * Gestión de roles y accesos de usuarios al sistema (`user_role`): otorgamiento, solicitud, aprobación, rechazo, activación, suspensión, restauración y revocación.
  * Catálogos editables por propiedad (`config_option`) y configuraciones por propiedad (`property_config`: `unit_user_cap`, `owner_use_rented`).
  * Registro de eventos del módulo en `activity_event`.
* **No incluye:**
  * Restricciones de servicios por unidad (`unit_service`).
  * Pases de visita (`guest_pass`) y registros de ingreso (`entry_log`).
  * Deliveries, reservas, solicitudes, incidentes y mudanzas.
  * Implementación técnica, migraciones SQL o políticas RLS detalladas.

**Dependencias con otros módulos:** todos los módulos operativos (`guests`, `entries`, `deliveries`, `reservations`, `requests`, `moves`, `activity`) dependen de las entidades de Trunk (`property`, `private_unit`, `common_area`, `contact`, `contact_relationship`, `user_role`, `config_option`, `property_config`).

## 2. Actores y reglas clave

| Actor | Puede hacer | Restricciones |
| :--- | :--- | :--- |
| `manager` | Ver toda la `property` y sus unidades; crear y editar `property`, `location`, `private_unit` y `common_area`; registrar `contact` y `contact_relationship` de todos los roles; otorgar, aprobar, rechazar, suspender o revocar cualquier `user_role`; configurar `property_config` y `config_option`. | Ninguna dentro de su `property`. |
| `staff` | Ver toda la `property` y sus unidades; registrar `contact` y `contact_relationship` solo para `guest` y `provider`. | Opera a nivel de `property` sin unidad asociada. No puede crear ni editar estructura, ni gestionar `user_role`, ni configurar la `property`. |
| `owner` | Ver sus unidades; registrar `contact` y `contact_relationship` con rol `resident` en sus unidades no alquiladas; otorgar, aprobar, rechazar, suspender o revocar `user_role` de `resident` que él otorgó en sus unidades no alquiladas. | Solo sobre sus unidades. Mientras la unidad esté alquilada, no puede otorgar ni gestionar accesos de `resident`, y sus servicios quedan restringidos salvo que `owner_use_rented` sea `true`. |
| `tenant` | Ver su unidad alquilada; registrar `contact` y `contact_relationship` con rol `resident` en la unidad alquilada; otorgar, aprobar, rechazar, suspender o revocar `user_role` de `resident` que él otorgó en la unidad alquilada. | Solo sobre la unidad donde tiene un vínculo `tenant` vigente. |
| `resident` | Ver su unidad; solicitar acceso (`user_role` en estado `pending`) para otra persona en su unidad. | No puede otorgar, aprobar, rechazar, suspender ni revocar `user_role`, ni registrar vínculos directamente. |
| `guest` | Sin inicio de sesión. | `contact` vinculado a una o más `private_unit`. No puede tener `user_role`. |
| `provider` | Sin inicio de sesión. | `contact` vinculado a la `property`. No puede tener `user_role`. |

### Reglas de negocio

* **BR-01:** El `manager` tiene control total sobre la `property`: puede otorgar, suspender y revocar cualquier acceso.
* **BR-02:** El `owner` otorga acceso a `resident` en las unidades que posee mientras no estén alquiladas. El `tenant` lo hace mientras la unidad esté alquilada. Un `resident` no otorga acceso: solo lo solicita.
* **BR-03:** Una unidad está alquilada cuando tiene un vínculo (`contact_relationship`) con rol `tenant` vigente. Este estado es derivado y no se almacena.
* **BR-04:** Un vínculo está vigente cuando `valid_from` es menor o igual a la fecha actual y `valid_to` está vacío o es mayor o igual a la fecha actual.
* **BR-05:** Los roles `manager`, `staff` y `provider` se vinculan a la `property` (`ref_type = 'property'`). Los roles `owner`, `tenant`, `resident` y `guest` se vinculan a una `private_unit` (`ref_type = 'private_unit'`).
* **BR-06:** Para activar un `user_role`, la persona debe tener un vínculo vigente con el mismo rol en esa unidad o `property`. `guest` y `provider` no tienen `user_role`.
* **BR-07:** Al iniciar un vínculo `tenant`, los `user_role` de `resident` otorgados por el `owner` pasan a `suspended`. El acceso del `owner` continúa `active`, con los servicios restringidos salvo que `owner_use_rented` sea `true`.
* **BR-08:** Al finalizar el vínculo `tenant` (registrando `valid_to`), sus accesos y los de los `resident` que otorgó pasan a `revoked`, y los `user_role` suspendidos del lado `owner` vuelven a `active`.
* **BR-09:** Si un `owner` deja de serlo (se registra `valid_to` en su vínculo), su `user_role` pasa a `revoked`, pero los `resident` que otorgó siguen `active` hasta que el `manager` decida o se asigne un nuevo `owner`.
* **BR-10:** El número de `user_role` activos por unidad no puede superar `unit_user_cap` (por defecto `4`). No se cuenta el del `owner` mientras haya un `tenant` vigente.
* **BR-11:** Antes de crear un `contact` se busca por `doc_num`; si ya existe, se reutiliza y no se duplica.
* **BR-12:** No se eliminan registros: se desactivan con `is_active` o se cierran con `status` o `valid_to`.
* **BR-13:** Un `contact` con vínculos vigentes no puede desactivarse; primero deben finalizarse sus vínculos.
* **BR-14:** Una persona con acceso a más de una unidad tiene un `user_role` por unidad y elige la unidad al entrar.

### Entidades y claves de configuración

Se reutilizan las entidades definidas en `docs/decisions/core_foundation_design_decisions.md` (sección 4): `property`, `location`, `private_unit`, `common_area`, `contact`, `contact_relationship`, `user_role`, `config_option` y `property_config`.

| Clave (`property_config.cfg_key`) | Tipo | Valor por defecto | Significado |
| :--- | :--- | :--- | :--- |
| `unit_user_cap` | `int` | `4` | Máximo de `user_role` activos por unidad. |
| `owner_use_rented` | `bool` | `false` | Permite al `owner` usar áreas comunes y registrar invitados mientras la unidad está alquilada. |

## 3. Flujos y estados

* **FL-01 — Configuración inicial de una property (`manager`):**
  1. Crea la `property`.
  2. Define las `location` (torres, pisos, zonas) en jerarquía mediante `parent_id`.
  3. Crea las `private_unit`, con `location_id` opcional.
  4. Crea las `common_area`, con `location_id` opcional.
  5. Registra los `contact`: `owner`, `staff` y `provider`.
  6. Crea los vínculos (`contact_relationship`) con su `role` y `valid_from`.
  7. Otorga acceso al sistema (`user_role`) a quienes deban iniciar sesión.
  * *Resultado:* estructura base de la `property` disponible para todos los módulos.

* **FL-02 — Otorgar acceso al sistema (`manager`, `owner` o `tenant`):**
  1. Selecciona la unidad.
  2. Busca a la persona por `doc_num`. Si existe, reutiliza el `contact`; si no, lo registra.
  3. Crea o confirma el vínculo (`contact_relationship`) vigente con el rol correspondiente.
  4. El sistema verifica permiso sobre la unidad y que no se supere `unit_user_cap`.
  5. Se crea un `user_role` en estado `pending` con `granted_by` completo y se envía una invitación.
  6. La persona acepta la invitación: se completa `user_id` y el estado pasa a `active`.
  * *Resultado:* `user_role` activo vinculado al login y al `contact`.

* **FL-03 — Solicitud de acceso hecha por un resident (`resident`):**
  1. El `resident` indica la persona y su unidad.
  2. Se crea un `user_role` en estado `pending` con `granted_by` vacío. El solicitante queda en el evento `access_requested`.
  3. Quien puede aprobar (`manager`, `owner` o `tenant` de la unidad) ve la solicitud en su lista de pendientes.
  4. Si aprueba, se completa `granted_by`, se verifica `unit_user_cap` y se envía la invitación (continúa en FL-02, paso 6).
  5. Si rechaza, el `user_role` pasa a `revoked` y se registra `access_rejected`.

* **FL-04 — Llegada de un tenant (`manager`):**
  1. Registra el `contact` del `tenant` y su `contact_relationship` con rol `tenant` y `valid_from`.
  2. La unidad pasa a considerarse alquilada (derivado).
  3. Los `user_role` de `resident` otorgados por el `owner` pasan a `suspended`. El `user_role` del `owner` sigue `active`.
  4. Se registran los eventos correspondientes (ver DEC-01).
  5. El `tenant` puede otorgar acceso a sus `resident` (FL-02).

* **FL-05 — Fin del vínculo del tenant (`manager`):**
  1. Registra `valid_to` en el `contact_relationship` del `tenant`.
  2. Los `user_role` del `tenant` y de los `resident` que él otorgó pasan a `revoked`.
  3. Los `user_role` suspendidos del lado `owner` vuelven a `active`.
  4. Se registran los eventos correspondientes (ver DEC-01).

* **FL-06 — Un owner deja de serlo (`manager`):**
  1. Registra `valid_to` en el `contact_relationship` del `owner`.
  2. El `user_role` del `owner` pasa a `revoked`.
  3. Los `resident` que él otorgó siguen `active` hasta que el `manager` decida o se asigne un nuevo `owner`.

### Transiciones de estado de `user_role`

`revoked` es un estado final. Volver a otorgar acceso crea un registro nuevo.

```mermaid
stateDiagram-v2
    [*] --> pending : Acceso otorgado o solicitud de resident
    pending --> active : Aprobado e invitación aceptada
    pending --> revoked : Solicitud rechazada o invitación cancelada
    active --> suspended : Inicio de tenant (residents del owner)
    suspended --> active : Fin del vínculo del tenant
    active --> revoked : Revocación manual o fin de vínculo
    suspended --> revoked : Revocación manual o fin de vínculo
    revoked --> [*]
```

## 4. Pantallas y rutas

*Nota: las rutas quedan confirmadas como base inicial en `kebab-case` (pueden ajustarse más adelante sin afectar el diseño de UI).*

| ID | Pantalla | Ruta (propuesta) | Acciones principales |
| :--- | :--- | :--- | :--- |
| SCR-01 | Selección de property y unidad | `/select-property` | Elegir `property` y `private_unit` para consultar datos y acceder a la Vista 360. |
| SCR-02 | Configuración de property | `/properties/[id]/settings` | Editar `property`, `property_config` (`unit_user_cap`, `owner_use_rented`) y `config_option`. |
| SCR-03 | Estructura física | `/properties/[id]/locations` | Crear y editar `location` (jerarquía), `private_unit` y `common_area`. |
| SCR-04 | Directorio de contacts | `/properties/[id]/contacts` | Buscar por `doc_num`, registrar, editar y desactivar `contact` y gestionar `contact_relationship`. |
| SCR-05 | Accesos y solicitudes | `/properties/[id]/user-roles` | Otorgar acceso, ver solicitudes `pending`, aprobar/rechazar, suspender y revocar `user_role`. |

## 5. Eventos y validaciones

### Eventos (`activity_event`)

Ningún evento debe incluir datos personales sensibles (`doc_num`, `phone`, `email`).

| `event_type` | Cuándo se registra | `ref_type` | Detalle |
| :--- | :--- | :--- | :--- |
| `contact_created` | Se registra un `contact`. | `contact` | `type`, rol inicial. |
| `relationship_started` *(ver DEC-01)* | Se crea un vínculo (`contact_relationship`). | `contact_relationship` | `contact_id`, `role`, `valid_from`. |
| `relationship_ended` *(ver DEC-01)* | Se registra `valid_to` en un vínculo. | `contact_relationship` | `contact_id`, `role`, `valid_to`. |
| `access_requested` | Un `resident` solicita acceso para otra persona. | `user_role` | `contact_id`, `unit_id`. |
| `access_granted` | Se otorga o aprueba un acceso. | `user_role` | `role`, `granted_by`. |
| `access_rejected` | Se rechaza una solicitud. | `user_role` | motivo opcional. |
| `access_activated` | La persona acepta la invitación. | `user_role` | `user_id`. |
| `access_suspended` | Un acceso pasa a `suspended`. | `user_role` | motivo. |
| `access_restored` | Un acceso suspendido vuelve a `active`. | `user_role` | motivo. |
| `access_revoked` | Un acceso pasa a `revoked`. | `user_role` | motivo. |
| `config_changed` | Cambia un valor de `property_config`. | `property_config` | `cfg_key`, valor anterior, valor nuevo. |

### Validaciones / excepciones

| Situación | Tratamiento |
| :--- | :--- |
| La persona ya existe como `contact` (`doc_num`) | Se reutiliza; no se crea un duplicado. |
| Otorgar o aprobar acceso superaría `unit_user_cap` | Se rechaza la operación. Si era una solicitud, permanece `pending`. |
| La invitación no se acepta | El `user_role` permanece `pending` hasta que se cancele (`revoked`). |
| Un `owner` deja de serlo | Sus `resident` siguen `active` (BR-09). |
| La unidad queda sin `owner` vigente | Se permite. El `manager` mantiene el control. |
| Una persona tiene acceso a varias unidades | Un `user_role` por unidad; elige la unidad al entrar (BR-14). |
| Se intenta desactivar un `contact` con vínculos vigentes | Se bloquea hasta finalizar los vínculos (BR-13). |
| `guest` o `provider` intenta recibir `user_role` | Se rechaza la operación (BR-06). |

## 6. Criterios de aceptación y tareas

* [ ] **AC-01:** El `manager` puede crear una `property` con `location`, `private_unit`, `common_area` y `contact`, y verlos organizados.
* [ ] **AC-02:** Un `resident` no puede otorgar acceso; su solicitud queda en `pending` con `granted_by` vacío y genera `access_requested`.
* [ ] **AC-03:** Un `owner` puede otorgar acceso a un `resident` en su unidad no alquilada y no puede hacerlo en una unidad ajena.
* [ ] **AC-04:** Al registrar un `tenant` vigente, los `user_role` de `resident` otorgados por el `owner` pasan a `suspended` y el acceso del `owner` sigue `active`.
* [ ] **AC-05:** Al finalizar el vínculo del `tenant`, sus accesos y los de sus `resident` pasan a `revoked` y los suspendidos del lado `owner` vuelven a `active`.
* [ ] **AC-06:** Otorgar un acceso que supere `unit_user_cap` es rechazado.
* [ ] **AC-07:** Un `owner`, `tenant` o `resident` solo ve datos de sus propias unidades; `manager` y `staff` ven toda la `property`.
* [ ] **AC-08:** Registrar una persona con un `doc_num` existente reutiliza el `contact`.
* [ ] **AC-09:** `guest` y `provider` no pueden tener `user_role`.
* [ ] **AC-10:** Cuando un `owner` deja de serlo, sus `resident` siguen `active`.
* [ ] **AC-11:** Cada acción de la sección 5 genera un registro en `activity_event` con actor, unidad y detalle (sin datos personales sensibles).
* [ ] **AC-12:** Cambiar `unit_user_cap` u `owner_use_rented` genera `config_changed` con el valor anterior y el nuevo.
* [ ] **AC-13:** Al seleccionar una unidad se muestran sus datos, sus vínculos vigentes con rol y sus accesos.
* [ ] Tests del flujo principal y excepciones principales.
* [ ] Migración y políticas RLS (si aplica).
* [ ] Documentación actualizada (`docs/data-model/`, `README.md`, etc.).

## 7. Decisiones pendientes

*Todas las decisiones fueron resueltas el 2026-12-22 y la spec quedó en estado `approved`.*

| ID | Tema / pregunta | Alternativas | Recomendada | Decisión |
| :--- | :--- | :--- | :--- | :--- |
| DEC-01 | **Contradicción en nombres de `activity_event.event_type`:** `docs/decisions/core_foundation_design_decisions.md` define `tenant_started` y `tenant_ended`, mientras que `Ficha 1` propone `relationship_started` y `relationship_ended`, además de agregar `contact_created`, `access_requested`, `access_rejected`, `access_activated` y `config_changed`. | A) Adoptar los nombres de `Ficha 1` (`relationship_started`/`relationship_ended` + nuevos eventos) actualizando las decisiones aprobadas / B) Mantener `tenant_started`/`tenant_ended` y agregar solo los eventos faltantes / C) Otra: ... | A) Unifica la trazabilidad de todos los vínculos en un par genérico. | **A)** Adoptar `relationship_started`/`relationship_ended` + los 5 eventos nuevos. Actualizar `core_foundation_design_decisions.md`. |
| DEC-02 | Quién puede editar los datos de contacto (`phone`, `email`, etc.) de un `resident` ya registrado. | A) Solo `manager` / B) `manager` y quien otorgó el acceso (`owner`/`tenant`) / C) El propio `resident` y `manager` / D) Otra: ... | B) O C) según política de soporte del edificio. | **C)** El propio `resident` puede editar sus datos y el `manager` también. |
| DEC-03 | Qué datos personales (`doc_num`, `phone`, `email`) puede ver cada rol. | A) `manager` y `staff` ven todo; `owner`/`tenant`/`resident` ven solo su unidad / B) `staff` no ve `doc_num` ni `email` completo (solo nombre y teléfono de contacto) / C) Otra: ... | B) Minimiza exposición de datos personales en recepción. | **C)** `manager` ve todo en la propiedad; `owner`/`tenant`/`resident` ven solo su unidad; `staff` no ve `doc_num`, `email` ni `phone` de los contactos guardados (solo nombre, unidad y tipo de relación), y solo ve `doc_num` al validar un ingreso/registro (p. ej. QR). |
| DEC-04 | Si una persona puede tener más de un rol vigente en la misma unidad (por ejemplo, `owner` y `resident`). | A) Sí, permitir múltiples `contact_relationship` y/o `user_role` vigentes / B) No, solo un rol vigente por unidad por `contact` / C) Otra: ... | A) Para `contact_relationship`, con un solo `user_role` efectivo de mayor privilegio. | **A)** Permitir múltiples `contact_relationship` vigentes, con un solo `user_role` efectivo de mayor privilegio. |
| DEC-05 | Si una invitación pendiente (`user_role.status = 'pending'`) vence y en cuánto tiempo. | A) No vence hasta cancelarse manualmente / B) Vence automáticamente (p. ej., 7 días) / C) Otra: ... | B) 7 días, con opción de reenviar. | **B)** Vence automáticamente a los 7 días, con opción de reenviar. |
| DEC-06 | Si debe existir siempre al menos un `manager` activo por `property`. | A) Sí, impedir revocar o finalizar el vínculo del último `manager` activo / B) No, permitir quedar sin `manager` temporalmente / C) Otra: ... | A) Evita propiedades sin administración. | **A)** Impedir revocar o finalizar el vínculo del último `manager` activo. *(El rol `admin` global queda reservado para una posible evolución futura.)* |
| DEC-07 | Qué ocurre, al llegar un `tenant`, con los `resident` que otorgó el `manager` (no el `owner`). | A) Siguen `active` hasta que el `manager` decida / B) Se suspenden igual que los otorgados por el `owner` / C) Otra: ... | A) El `manager` conserva control sobre los accesos que otorgó. | **A)** Siguen `active` hasta que el `manager` decida. |
| DEC-08 | **Nulabilidad de `user_role.granted_by`:** `Ficha 1` indica que en solicitudes de `resident` (FL-03) `granted_by` queda vacío hasta aprobar, mientras que `core_foundation_design_decisions.md` no lo marca explícitamente como opcional. | A) Confirmar que `user_role.granted_by` es nullable en BD / B) Mantener `granted_by` obligatorio y crear una tabla/columna separada para solicitudes / C) Otra: ... | A) Simplifica el modelo y coincide con `Ficha 1`. | **A)** `user_role.granted_by` es nullable hasta que se apruebe la solicitud. |
