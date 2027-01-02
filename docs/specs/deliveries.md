# Deliveries (Recepción y entrega de paquetes)

* **Estado:** proposed
* **Última actualización:** 2027-01-01
* **Referencias:** `docs/project-brief.md`, `docs/specs/trunk.md`, `docs/specs/guests.md`, `docs/specs/entries.md`, `docs/decisions/core_foundation_design_decisions.md`, `docs/data-model/trunk.md`, `docs/templates/module-spec-template.md`

> Esta versión incorpora las decisiones funcionales confirmadas durante la conversación. El estado permanece en `proposed`: requiere revisión del equipo y resolución de los puntos que siguen pendientes antes de autorizar la implementación. La especificación funcional corresponde al issue #64; la implementación de base de datos y RLS corresponde al issue #65.

## 1. Objetivo y alcance

El módulo **Deliveries** centraliza el registro y seguimiento de los paquetes y la correspondencia que recibe la recepción de una propiedad. Debe permitir asociar cada paquete con una unidad y una persona destinataria, notificar la llegada y conservar la trazabilidad de la recepción y del retiro.

* **Incluye:**
  * Registrar la recepción de un paquete y asociarlo con una `property`, una `private_unit` y una persona destinataria.
  * Identificar al destinatario mediante los vínculos vigentes de `contact_relationship`, según las reglas de esta especificación.
  * Registrar una fotografía del paquete como requisito general, con una excepción registrada directamente por `staff` mediante un motivo obligatorio.
  * Registrar, cuando estén disponibles, la descripción, el remitente, la empresa de mensajería, el número de seguimiento y el nombre del repartidor que entrega físicamente el paquete en recepción.
  * Consultar los paquetes dentro del alcance de acceso aprobado para cada actor.
  * Notificar la llegada mediante una notificación interna de Ediflow y, cuando exista número válido y opt-in vigente del destinatario desde su perfil, mediante WhatsApp.
  * Permitir que el destinatario autorice desde Ediflow a otra persona para recoger un paquete específico.
  * Registrar la entrega o retiro, identificando a la persona que entrega desde recepción y a la persona que recoge.
  * Registrar las acciones relevantes en `activity_event`, sin incluir datos personales sensibles.
* **No incluye:**
  * La gestión de invitados, pases QR o control de ingreso de personas, que corresponden a `guests` y `entries`.
  * La administración de contactos, unidades, roles o vigencia de relaciones, que corresponde a `trunk`.
  * La implementación técnica, migraciones SQL, políticas RLS detalladas o configuración de un proveedor externo.
  * La elección de un proveedor de WhatsApp, sus credenciales, costos o plantillas definitivas.

**Dependencias:**
* Depende de **Trunk** para `property`, `private_unit`, `contact`, `contact_relationship`, `user_role` y `activity_event`.
* La aplicación debe respetar el aislamiento por propiedad y unidad definido en `docs/decisions/core_foundation_design_decisions.md` y `docs/specs/trunk.md`.
* No se define en esta especificación una nueva relación de residentes ni se modifica la vigencia de las relaciones existentes.

## 2. Actores y reglas clave

| Actor | Puede hacer | Restricciones |
| :--- | :--- | :--- |
| `manager` | Consultar los paquetes de toda la propiedad y auditar posteriormente las excepciones fotográficas. | No registra ni realiza la entrega ordinaria de paquetes. |
| `staff` | Consultar los paquetes de toda la propiedad; registrar recepciones con fotografía o con una excepción obligatoriamente justificada; registrar la entrega o retiro. | No requiere aprobación previa de `manager` para completar una recepción sin fotografía. |
| `tenant` | Si tiene vínculo vigente y acceso activo a la unidad alquilada, consultar todos los paquetes de esa unidad; si es el destinatario, autorizar a una persona para recoger un paquete específico. | No puede consultar paquetes de otras unidades. La autorización es individual por paquete y no es permanente. |
| `owner` | Si la unidad no está alquilada y su acceso está activo, consultar todos los paquetes de esa unidad. | Cuando la unidad está alquilada no puede consultar sus paquetes, aunque conserve `user_role` activo. No se asigna automáticamente como destinatario. |
| `resident` | Con acceso activo, consultar todos los paquetes de su unidad; si es el destinatario, autorizar a una persona para recoger un paquete específico. | En una unidad alquilada, su acceso debe haber sido otorgado por el `tenant` vigente. No puede consultar paquetes de otras unidades. No se considera destinatario principal si la unidad está alquilada. |
| `guest` | Fuera del alcance del módulo. | No tiene inicio de sesión. |
| `provider` | Puede aparecer como empresa de mensajería o remitente si se registra ese dato. | No tiene permisos de operación en el módulo. |

### Reglas de negocio

* **BR-01:** Cada paquete registrado debe quedar asociado a una propiedad (`property`) y a una unidad privada (`private_unit`) de esa misma propiedad.
* **BR-02:** Cada paquete debe tener una persona destinataria específica; no basta con registrar únicamente la unidad como destinataria.
* **BR-03:** Cuando la unidad tenga un vínculo `tenant` vigente, el destinatario principal será el inquilino vigente. El propietario no se asignará automáticamente como destinatario por el hecho de ser dueño de la unidad.
* **BR-04:** Cuando la unidad no tenga un vínculo `tenant` vigente, el destinatario debe tener un vínculo `resident` vigente con esa unidad. Cuando la unidad sí tenga un `tenant` vigente, el destinatario principal es el `tenant` vigente.
* **BR-05:** La selección debe considerar la vigencia de `contact_relationship` y el estado de alquiler derivado de la unidad. Si existen varios destinatarios elegibles, `staff` debe seleccionar manualmente a una persona de la lista de contactos elegibles; no debe asignarse automáticamente una prioridad. Si no existe una persona destinataria elegible, se bloquea el registro.
* **BR-06:** La fotografía del paquete es obligatoria como registro normal de recepción. Si no puede obtenerse, `staff` puede registrar inmediatamente el paquete sin fotografía, pero debe ingresar obligatoriamente `photo_exception_reason`. No se requiere aprobación previa de `manager`; el paquete queda en `received`, se notifica inmediatamente y la excepción queda disponible para auditoría posterior.
* **BR-07:** El remitente, la empresa de mensajería, el número de seguimiento, la descripción y el nombre del repartidor son datos opcionales. El repartidor es la persona que entrega físicamente el paquete en recepción y es distinto del remitente y de la empresa de mensajería.
* **BR-08:** `staff` registra la recepción e identifica al trabajador que recibe el paquete y la fecha/hora. `staff` también registra la entrega o retiro e identifica quién entrega desde recepción, quién recoge y la fecha/hora.
* **BR-09:** Los canales de notificación son la notificación interna de Ediflow y WhatsApp. La notificación interna se genera inmediatamente después de registrar la recepción y permanece activa aun si WhatsApp falla. WhatsApp se utiliza solo si el destinatario tiene un número válido y ha aceptado el opt-in desde su perfil en Ediflow, con una fecha de aceptación almacenada.
* **BR-10:** Si no se dispone de descripción o remitente, la notificación muestra `No especificado` en el campo correspondiente.
* **BR-11:** Solo el destinatario puede autorizar desde Ediflow a otra persona para recoger un paquete específico. Debe ingresar el nombre de la persona autorizada y confirmar la autorización. No se solicita ni almacena DNI; la autorización no se extiende a otros paquetes ni es permanente.
* **BR-12:** Para el recojo por un tercero, `staff` comprueba que el nombre de la persona que se presenta coincida con el nombre autorizado para ese paquete. Si no coincide, no completa la entrega.
* **BR-13:** Los estados del paquete son `received` y `delivered`. La notificación es independiente y no constituye un estado del paquete.
* **BR-14:** La visibilidad de paquetes respeta las siguientes reglas específicas de Deliveries:
  * `manager` y `staff` pueden consultar los paquetes de toda la propiedad según sus permisos.
  * En una unidad no alquilada, `owner` y `resident` con acceso activo pueden consultar todos los paquetes de esa unidad.
  * En una unidad alquilada, el `tenant` vigente con acceso activo y los `resident` con acceso activo otorgado por ese `tenant` pueden consultar todos los paquetes de esa unidad.
  * En una unidad alquilada, el `owner` no puede consultar los paquetes de esa unidad, aunque conserve `user_role` activo.
  * Ningún usuario de unidad puede consultar paquetes de otras unidades. Estas reglas se aplican también a las fotografías de Deliveries y no modifican las reglas generales de Trunk.
* **BR-15:** Las acciones relevantes deben generar eventos en `activity_event`, que es append-only. Los eventos definidos son `delivery_received`, `delivery_photo_exception_recorded`, `delivery_notified` y `delivery_handed_over`. Sus payloads candidatos están definidos en la sección 5 y no incluyen datos personales innecesarios.
* **BR-16:** Los eventos y logs no deben contener `doc_num`, `phone`, `email`, contenido de fotografías ni rutas privadas de almacenamiento. Tampoco deben incluir números completos de seguimiento si pudieran exponer información personal.
* **BR-17:** Las fotografías se almacenan en Supabase Storage privado mientras el paquete esté en `received` y el acceso se limita según las reglas de visibilidad de Deliveries. Después de `delivered`, se conservan entre 30 y 90 días y luego se marca su eliminación lógica mediante `photo_deleted_at`, seguida de la purga del archivo físico. La eliminación de la fotografía no desactiva ni elimina el registro del paquete.

## 3. Flujos y estados

Los siguientes flujos reflejan las decisiones funcionales confirmadas. Los puntos expresamente pendientes se indican en la sección 7.

* **FL-01 — Registrar recepción de paquete:**
  1. `staff` inicia el registro de un paquete para una propiedad.
  2. Selecciona una `private_unit` de esa propiedad.
  3. El sistema consulta los `contact_relationship` vigentes y aplica las reglas de destinatario de BR-03 a BR-05.
  4. Si no existe una persona destinataria elegible, el sistema bloquea el registro. Si existen varios destinatarios elegibles, `staff` selecciona manualmente uno de la lista según el estado de alquiler de la unidad.
  5. `staff` adjunta la fotografía cuando pueda obtenerla.
  6. Si no puede obtenerla, `staff` registra obligatoriamente `photo_exception_reason` y continúa el registro sin fotografía; no espera aprobación previa de `manager`.
  7. `staff` registra los datos opcionales disponibles: descripción, remitente, empresa de mensajería, número de seguimiento y nombre del repartidor.
  8. El sistema registra el paquete con estado `received`, conserva quién lo registró y la fecha/hora de recepción, y registra la excepción fotográfica si corresponde.
  9. Se genera inmediatamente la notificación interna en Ediflow conforme a BR-09. Si existe opt-in válido de WhatsApp, se realiza un intento automático; si falla, se registra el resultado en `delivery_notified` y la notificación interna permanece activa.
  * *Resultado esperado:* paquete registrado, asociado con la unidad y persona destinataria correspondientes, con estado `received` y trazabilidad disponible para auditoría.

* **FL-02 — Autorizar a otra persona para recoger un paquete:**
  1. El destinatario ingresa a Ediflow y abre el paquete específico. Otros usuarios autorizados de la misma unidad pueden consultar el paquete, pero no autorizar a otra persona para recogerlo.
  2. Ingresa el nombre de la persona que recogerá ese paquete.
  3. Confirma la autorización.
  4. El sistema conserva la autorización asociada únicamente a ese paquete.
  * *Resultado esperado:* queda registrada una autorización individual para el paquete seleccionado.

* **FL-03 — Entregar o registrar retiro del paquete:**
  1. `staff` localiza el paquete con estado `received`.
  2. Si recoge el destinatario, se registra al destinatario como la persona que recibe el paquete.
  3. Si recoge un tercero, `staff` consulta el nombre autorizado para ese paquete y comprueba que coincida con el nombre de la persona que se presenta.
  4. `staff` registra la operación, incluyendo quién entrega desde recepción, quién recoge y la fecha/hora.
  5. El sistema cambia el estado del paquete a `delivered` y registra el evento de auditoría correspondiente.
  * *Resultado esperado:* entrega trazable y paquete con estado `delivered`.

**Estados del paquete:**

| Estado | Significado |
| :--- | :--- |
| `received` | El paquete fue recibido en recepción y está pendiente de recojo. |
| `delivered` | El paquete fue entregado al destinatario o a la persona autorizada. |

La notificación no modifica el estado del paquete. Si WhatsApp no se puede enviar, el paquete permanece en `received` hasta que se registre la entrega.

## 4. Pantallas y rutas

La ruta sigue la estructura actual del App Router, que utiliza el segmento dinámico `[id]` para la propiedad. La resolución de propiedad puede aceptar el identificador o código según el helper existente.

| ID | Pantalla | Ruta | Acciones principales |
| :--- | :--- | :--- | :--- |
| SCR-01 | Lista de paquetes | `/properties/[id]/deliveries` | Consultar paquetes dentro del alcance permitido; filtrar por estado, unidad y fecha. |
| SCR-02 | Registrar recepción | Modal o drawer desde SCR-01 | Seleccionar unidad y destinatario; adjuntar fotografía o registrar una excepción obligatoriamente justificada; registrar datos opcionales. |
| SCR-03 | Detalle del paquete | `/properties/[id]/deliveries/[deliveryId]` | Consultar destinatario, unidad, fotografía, datos registrados, estado, notificación e historial permitido. |
| SCR-04 | Autorizar recojo | Sección o modal desde SCR-03 | Ingresar el nombre de la persona autorizada para ese paquete y confirmar la autorización. |
| SCR-05 | Registrar entrega o retiro | Modal o drawer desde SCR-03 | Identificar al destinatario o consultar el nombre autorizado; registrar quién entrega y quién recoge. |

## 5. Eventos y validaciones

### Eventos (`activity_event`)

Los siguientes eventos funcionales quedan definidos para la trazabilidad del módulo. Sus payloads son candidatos operativos y deben respetar las restricciones de privacidad de este documento.

| Evento | Cuándo se registra | Payload candidato |
| :--- | :--- | :--- |
| `delivery_received` | Al confirmar la recepción de un paquete. | `delivery_id`, `unit_id`, `received_by`, `has_photo`. |
| `delivery_photo_exception_recorded` | Cuando `staff` registra la recepción sin fotografía. | `delivery_id`, `unit_id`, `photo_exception_recorded` (`true`); el motivo libre se conserva en el registro `delivery` y no se incluye en el evento. |
| `delivery_notified` | Al registrar el resultado de una notificación interna o de WhatsApp. | `delivery_id`, `unit_id`, `channel`, `status`; `error_code` opcional. |
| `delivery_handed_over` | Al confirmar la entrega o retiro. | `delivery_id`, `unit_id`, `handed_by`, `pickup_type` (`recipient` o `authorized_third_party`). |

* **Privacidad:** no incluir `doc_num`, `phone`, `email`, nombres personales innecesarios, contenido de imágenes ni rutas privadas de almacenamiento en el payload. Los datos operativos deben mantenerse en sus entidades correspondientes.
* `delivery_notified.status` distingue éxito o fallo. Un fallo de WhatsApp no elimina la notificación interna ni cambia el estado del paquete.
* La política de reintentos de WhatsApp, el proveedor y las plantillas quedan fuera de esta especificación y se resolverán en una tarea técnica aparte.

### Bandeja interna mínima

Para soportar la bandeja interna y el estado leído/no leído se propone la tabla mínima `notification`, sin ampliar su alcance con datos personales:

| Campo | Finalidad |
| :--- | :--- |
| `recipient_contact_id` | Identifica al destinatario interno de la notificación. |
| `ref_type` | Tipo funcional referenciado, por ejemplo `delivery`. |
| `ref_id` | Identificador del registro referenciado. |
| `channel` | Canal usado o destinado, por ejemplo `in_app` o `whatsapp`. |
| `status` | Resultado del envío o intento de notificación. Se distingue de la lectura y sus valores definitivos permanecen pendientes. |
| `read_at` | Marca temporal de lectura; vacío significa no leído. No representa el resultado del envío. |

Además de los campos funcionales, la propuesta debe incluir `id` UUID, `property_id`, `created_at` y `updated_at`. Debe usar nombres `snake_case`, restricciones `CHECK` para valores fijos acordados y RLS obligatoria. Los valores definitivos de `channel` y `status` permanecen pendientes; tampoco se inventan aquí. A continuación quedan pendientes las decisiones de modelo: índices, retención o eliminación lógica, regla de unicidad, relación formal con `delivery` y políticas RLS por propiedad/unidad.

### Validaciones y excepciones

| Situación | Tratamiento |
| :--- | :--- |
| La unidad pertenece a otra `property` | Rechazar el registro. |
| No existe una persona destinataria elegible conforme a las reglas de BR-03 a BR-05 | Bloquear el registro. |
| La unidad no está alquilada y la persona seleccionada no tiene vínculo `resident` vigente | Rechazar la selección. |
| La unidad está alquilada y la persona seleccionada no es el `tenant` vigente | Rechazar la selección. |
| Hay varios destinatarios elegibles | `staff` debe seleccionar manualmente uno de la lista; no inventar una prioridad automática. |
| Falta la fotografía | Permitir el registro inmediato solo si `staff` ingresa obligatoriamente `photo_exception_reason`; registrar la excepción para auditoría del `manager`. |
| No se proporciona descripción o remitente | Permitir el registro; mostrar `No especificado` en el mensaje de notificación para el dato faltante. |
| No se proporciona courier, número de seguimiento o nombre del repartidor | Permitir el registro; los campos son opcionales. |
| Un usuario de unidad consulta paquetes de otra unidad | Rechazar la lectura mediante RLS. |
| Un `owner` consulta paquetes de una unidad alquilada | Rechazar la lectura en Deliveries, aunque tenga `user_role` activo; no modificar las reglas generales de Trunk. |
| Un `resident` de una unidad alquilada no tiene acceso activo otorgado por el `tenant` | Rechazar la lectura en Deliveries. |
| Un usuario autorizado de la unidad intenta autorizar a un recolector sin ser el destinatario del paquete | Rechazar la autorización. |
| Se registra una excepción fotográfica sin motivo | Rechazar el registro sin fotografía. |
| Se solicita la conservación o eliminación de una fotografía | Mientras el paquete esté `received`, mantener el acceso privado; después de `delivered`, conservarla entre 30 y 90 días y después establecer `photo_deleted_at` antes de purgar el archivo físico. La eliminación no desactiva ni elimina el registro del paquete. |
| Se intenta entregar un paquete que ya está en estado `delivered` | Rechazar la operación. |
| El destinatario no tiene número válido o no aceptó el opt-in de WhatsApp | Omitir el intento de WhatsApp y mantener la notificación interna. |
| WhatsApp falla | Registrar el resultado en `delivery_notified`, mantener la notificación interna activa y conservar el paquete en `received`; proveedor y reintentos quedan fuera de esta especificación. |
| La persona que se presenta no coincide con el nombre autorizado para ese paquete | No completar la entrega a esa persona. |

## 6. Criterios de aceptación y tareas

* [ ] **AC-01:** Cada paquete queda vinculado a una `property`, una `private_unit` de esa propiedad y una persona destinataria específica.
* [ ] **AC-02:** Si la unidad no está alquilada, el destinatario tiene vínculo `resident` vigente; si está alquilada, es el `tenant` vigente. El `owner` no se asigna automáticamente.
* [ ] **AC-03:** El registro se bloquea si no existe una persona destinataria elegible. Si existen varios destinatarios elegibles, `staff` selecciona manualmente uno de la lista aplicando el estado de alquiler de la unidad.
* [ ] **AC-04:** La fotografía se exige como registro normal. Si falta, `staff` debe ingresar obligatoriamente `photo_exception_reason` y puede registrar el paquete inmediatamente sin aprobación previa de `manager`.
* [ ] **AC-05:** El registro permite almacenar descripción, remitente, empresa de mensajería, número de seguimiento y nombre del repartidor como datos opcionales y diferenciados.
* [ ] **AC-06:** El sistema registra quién recibió el paquete en recepción y cuándo.
* [ ] **AC-07:** La notificación interna se genera inmediatamente después del registro.
* [ ] **AC-08:** WhatsApp se intenta únicamente cuando existe un número válido y el destinatario aceptó el opt-in desde su perfil, con una fecha de aceptación almacenada. Si falla, se registra el resultado y la notificación interna permanece activa.
* [ ] **AC-09:** Si falta descripción o remitente, la notificación correspondiente muestra `No especificado`.
* [ ] **AC-10:** Solo el destinatario puede autorizar desde Ediflow a una persona para un paquete específico, ingresando únicamente su nombre y sin DNI.
* [ ] **AC-11:** La autorización de recojo no se extiende a otros paquetes ni es permanente.
* [ ] **AC-12:** El registro de entrega identifica quién entrega desde recepción, quién recoge y la fecha/hora.
* [ ] **AC-13:** Los estados del paquete son únicamente `received` y `delivered`; las notificaciones tienen trazabilidad independiente.
* [ ] **AC-14:** `manager` y `staff` pueden consultar paquetes de toda la propiedad según sus permisos.
* [ ] **AC-15:** Con acceso activo, `owner` y `resident` consultan todos los paquetes de una unidad no alquilada; `tenant` vigente y `resident` con acceso otorgado por ese `tenant` consultan todos los paquetes de una unidad alquilada.
* [ ] **AC-16:** `owner` no puede consultar paquetes de una unidad alquilada, aunque conserve `user_role` activo; ningún usuario de unidad puede consultar paquetes de otra unidad. Esta regla específica de Deliveries no modifica Trunk.
* [ ] **AC-17:** La visibilidad de las fotografías en Storage privado coincide con la visibilidad del paquete; no existen accesos públicos. Las fotografías se conservan mientras el paquete esté `received` y después del estado `delivered` se retienen entre 30 y 90 días antes de establecer `photo_deleted_at` y purgar el archivo físico. El registro del paquete no se desactiva ni se elimina.
* [ ] **AC-18:** Las acciones relevantes generan `delivery_received`, `delivery_photo_exception_recorded`, `delivery_notified` y `delivery_handed_over` con los payloads candidatos de la sección 5 y sin datos personales innecesarios.
* [ ] **AC-19:** Los flujos principales y las excepciones definidas cuentan con pruebas en `src/features/deliveries/__tests__/`, incluyendo selección manual, excepción sin fotografía, opt-in y fallo de WhatsApp, bandeja interna y retención/purga de fotografías.
* [ ] **AC-20:** Existe una bandeja interna basada en `notification` con `id` UUID, `property_id`, `recipient_contact_id`, `ref_type`, `ref_id`, `channel`, `status`, `read_at`, `created_at` y `updated_at`. `status` representa el resultado del envío y `read_at` representa lectura; no se inventan valores definitivos de `channel` o `status`.
* [ ] La migración, políticas RLS, documentación del modelo de datos y tipos generados se implementan en tareas técnicas posteriores, una vez aprobada esta especificación.

## 7. Decisiones pendientes

Las decisiones siguientes fueron confirmadas funcionalmente durante la conversación y deberán validarse en la revisión del equipo. Los puntos expresamente abiertos deben resolverse antes de cambiar el estado a `approved`.

| ID | Tema | Decisión / estado |
| :--- | :--- | :--- |
| DEC-01 | Destinatario principal | **Confirmado:** unidad no alquilada: `resident` con vínculo vigente; unidad alquilada: `tenant` vigente. Si no existe destinatario elegible, se bloquea el registro; el `owner` no se asigna automáticamente. Cuando existen varios destinatarios elegibles, `staff` selecciona manualmente uno de la lista según el estado de alquiler de la unidad. |
| DEC-02 | Permisos por actor y visibilidad | **Confirmado:** `staff` registra recepciones y entregas; `manager` audita excepciones después del registro y no requiere aprobación previa. `manager` y `staff` consultan toda la propiedad. Usuarios activos de unidad consultan los paquetes propios según BR-14; el `owner` no consulta paquetes cuando la unidad está alquilada. Esta regla específica de Deliveries no modifica Trunk. Solo el destinatario autoriza recojo. |
| DEC-03 | Estados | **Confirmado:** `received` → `delivered`; las notificaciones son eventos independientes. |
| DEC-04 | Excepción de fotografía | **Confirmado:** `staff` puede registrar inmediatamente sin fotografía, pero `photo_exception_reason` es obligatorio. El paquete queda `received`, se notifica y la excepción queda disponible para auditoría posterior del `manager`. Elimina aprobación previa y cualquier flujo `pending/approved` de excepción. |
| DEC-05 | Momento y persistencia de notificaciones | **Confirmado:** notificación interna inmediata después del registro; mostrar `No especificado` cuando falte descripción o remitente. Se define la tabla mínima `notification` con `id` UUID, `property_id`, `recipient_contact_id`, `ref_type`, `ref_id`, `channel`, `status`, `read_at`, `created_at` y `updated_at`. `status` diferencia el resultado del envío y `read_at` diferencia la lectura. Los valores definitivos de `channel` y `status` permanecen pendientes, junto con índices, regla de unicidad, retención, relación formal con `delivery` y RLS. |
| DEC-06 | WhatsApp y consentimiento | **Confirmado:** el consentimiento se gestiona mediante un opt-in del usuario desde su perfil en Ediflow y se almacena su fecha de aceptación. Se realiza un intento automático solo con número válido y opt-in vigente; si falla, se registra en `delivery_notified` y la notificación interna sigue activa. **Pendientes técnicos:** proveedor, credenciales, plantillas y política de reintentos. |
| DEC-07 | Datos del paquete | **Confirmado:** fotografía obligatoria como registro normal; sin fotografía, requiere excepción justificada de `staff`. Descripción, remitente, empresa de mensajería, tracking y nombre del repartidor son opcionales. |
| DEC-08 | Persona autorizada para recoger | **Confirmado:** solo el destinatario autoriza desde Ediflow a una persona para un paquete específico; se registra solo el nombre, sin solicitar ni almacenar DNI. No existe autorización permanente. |
| DEC-09 | Eventos de auditoría | **Confirmado:** payloads candidatos `delivery_received`, `delivery_photo_exception_recorded`, `delivery_notified` y `delivery_handed_over`, según la sección 5. No se incluyen teléfonos, emails, DNI, contenido de imágenes, rutas privadas ni nombres personales innecesarios. |
| DEC-10 | Almacenamiento de fotografías | **Confirmado:** Supabase Storage privado mientras el paquete esté `received`. Después de `delivered`, conservación entre 30 y 90 días; luego establecer `photo_deleted_at` y purgar el archivo físico. La eliminación de la fotografía no desactiva ni elimina el registro del paquete. El mecanismo exacto se implementará dentro del intervalo, sin fijar un plazo adicional. |
| DEC-11 | Filtros, rutas y pruebas | **Confirmado:** filtros por estado, unidad y fecha; ruta bajo `/properties/[id]/deliveries`; pruebas en `src/features/deliveries/__tests__/`. |
