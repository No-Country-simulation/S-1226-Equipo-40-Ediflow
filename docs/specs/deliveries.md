# Deliveries (Recepción y entrega de paquetes)

* **Estado:** proposed
* **Última actualización:** 2026-12-31
* **Referencias:** `docs/project-brief.md`, `docs/specs/trunk.md`, `docs/specs/guests.md`, `docs/specs/entries.md`, `docs/decisions/core_foundation_design_decisions.md`, `docs/data-model/trunk.md`, `docs/templates/module-spec-template.md`

> Esta versión incorpora las decisiones funcionales confirmadas durante la conversación. El estado permanece en `proposed`: requiere revisión del equipo y resolución de los puntos que siguen pendientes antes de autorizar la implementación. La especificación funcional corresponde al issue #64; la implementación de base de datos y RLS corresponde al issue #65.

## 1. Objetivo y alcance

El módulo **Deliveries** centraliza el registro y seguimiento de los paquetes y la correspondencia que recibe la recepción de una propiedad. Debe permitir asociar cada paquete con una unidad y una persona destinataria, notificar la llegada y conservar la trazabilidad de la recepción y del retiro.

* **Incluye:**
  * Registrar la recepción de un paquete y asociarlo con una `property`, una `private_unit` y una persona destinataria.
  * Identificar al destinatario mediante los vínculos vigentes de `contact_relationship`, según las reglas de esta especificación.
  * Registrar una fotografía del paquete como requisito general, con una excepción solicitada por `staff` y autorizada por `manager`.
  * Registrar, cuando estén disponibles, la descripción, el remitente, la empresa de mensajería, el número de seguimiento y el nombre del repartidor que entrega físicamente el paquete en recepción.
  * Consultar los paquetes dentro del alcance de acceso aprobado para cada actor.
  * Notificar la llegada mediante una notificación interna de Ediflow y, cuando exista número válido y autorización del destinatario, mediante WhatsApp.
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
| `manager` | Consultar los paquetes de toda la propiedad y aprobar o rechazar solicitudes de excepción al requisito de fotografía. | No registra ni realiza la entrega ordinaria de paquetes. |
| `staff` | Consultar los paquetes de toda la propiedad; registrar recepciones, solicitar excepciones fotográficas y registrar la entrega o retiro. | No puede aprobar su propia solicitud de excepción. |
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
* **BR-05:** La selección debe considerar la vigencia de `contact_relationship`. La selección entre varios `tenant` vigentes o varios `resident` vigentes queda pendiente de definición. Si no existe una persona destinataria elegible, se bloquea el registro.
* **BR-06:** La fotografía del paquete es obligatoria para registrar la recepción. Solo se puede continuar sin fotografía cuando `manager` autoriza expresamente una excepción solicitada por `staff` y existe una justificación.
* **BR-07:** El remitente, la empresa de mensajería, el número de seguimiento, la descripción y el nombre del repartidor son datos opcionales. El repartidor es la persona que entrega físicamente el paquete en recepción y es distinto del remitente y de la empresa de mensajería.
* **BR-08:** `staff` registra la recepción e identifica al trabajador que recibe el paquete y la fecha/hora. `staff` también registra la entrega o retiro e identifica quién entrega desde recepción, quién recoge y la fecha/hora.
* **BR-09:** Los canales de notificación son la notificación interna de Ediflow y WhatsApp. La notificación interna se genera inmediatamente después de registrar la recepción. WhatsApp se utiliza solo si el destinatario tiene un número válido y ha autorizado ese canal.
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
* **BR-15:** Las acciones relevantes deben generar eventos en `activity_event`, que es append-only. Los eventos definidos son `delivery_received`, `delivery_photo_exception_authorized`, `delivery_notified` y `delivery_handed_over`; el detalle permitido para cada evento queda pendiente de definición.
* **BR-16:** Los eventos y logs no deben contener `doc_num`, `phone`, `email`, contenido de fotografías ni rutas privadas de almacenamiento. Tampoco deben incluir números completos de seguimiento si pudieran exponer información personal.
* **BR-17:** Las fotografías se almacenan en Supabase Storage privado. El acceso debe limitarse según las reglas de visibilidad de Deliveries; no se utilizarán enlaces públicos ni se modificarán las reglas generales de Trunk.

## 3. Flujos y estados

Los siguientes flujos reflejan las decisiones funcionales confirmadas. Los puntos expresamente pendientes se indican en la sección 7.

* **FL-01 — Registrar recepción de paquete:**
  1. `staff` inicia el registro de un paquete para una propiedad.
  2. Selecciona una `private_unit` de esa propiedad.
  3. El sistema consulta los `contact_relationship` vigentes y aplica las reglas de destinatario de BR-03 a BR-05.
  4. Si no existe una persona destinataria elegible, el sistema bloquea el registro. Si existen varios `tenant` o varios `resident` elegibles, la selección sigue pendiente de definición.
  5. `staff` adjunta la fotografía. Si no puede obtenerla, registra el motivo y envía una solicitud de excepción a `manager`.
  6. `manager` aprueba o rechaza la solicitud. Si la aprueba, `staff` puede continuar sin fotografía; si la rechaza, se requiere la fotografía para completar el registro.
  7. `staff` registra los datos opcionales disponibles: descripción, remitente, empresa de mensajería, número de seguimiento y nombre del repartidor.
  8. El sistema registra el paquete con estado `received` y conserva quién lo registró y la fecha/hora de recepción.
  9. Se genera la notificación interna y se intenta el envío por WhatsApp solo si se cumplen las condiciones de BR-08.
  * *Resultado esperado:* paquete registrado, asociado con la unidad y persona destinataria correspondientes, con estado `received`.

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
| SCR-02 | Registrar recepción | Modal o drawer desde SCR-01 | Seleccionar unidad y destinatario; adjuntar fotografía o solicitar excepción; registrar datos opcionales. |
| SCR-03 | Detalle del paquete | `/properties/[id]/deliveries/[deliveryId]` | Consultar destinatario, unidad, fotografía, datos registrados, estado, notificación e historial permitido. |
| SCR-04 | Autorizar recojo | Sección o modal desde SCR-03 | Ingresar el nombre de la persona autorizada para ese paquete y confirmar la autorización. |
| SCR-05 | Registrar entrega o retiro | Modal o drawer desde SCR-03 | Identificar al destinatario o consultar el nombre autorizado; registrar quién entrega y quién recoge. |

## 5. Eventos y validaciones

### Eventos (`activity_event`)

Los siguientes eventos funcionales quedan definidos para la trazabilidad del módulo. Su incorporación a las restricciones y al modelo de `activity_event` requiere la migración correspondiente. Los datos exactos permitidos en el detalle de cada evento quedan pendientes.

| Evento | Cuándo se registra | Datos operativos posibles |
| :--- | :--- | :--- |
| `delivery_received` | Al confirmar la recepción de un paquete. | Identificador del paquete, unidad y marca temporal. |
| `delivery_photo_exception_authorized` | Cuando `manager` aprueba la excepción de fotografía. | Identificador del paquete, identificador interno del autorizador y marca temporal. |
| `delivery_notified` | Al registrar el resultado del envío de la notificación. | Canal y resultado técnico, sin teléfono, email ni contenido sensible. |
| `delivery_handed_over` | Al confirmar la entrega o retiro. | Identificador del paquete, identificadores internos permitidos y marca temporal. |

* **Privacidad:** no incluir `doc_num`, `phone`, `email`, números completos de seguimiento si pudieran exponer información personal, contenido binario de fotografías ni rutas privadas de almacenamiento en `detail`.
* El registro de una notificación fallida debe distinguirse del envío exitoso. La política de reintentos y el tratamiento de fallos quedan pendientes de definición técnica/funcional.

### Validaciones y excepciones

| Situación | Tratamiento |
| :--- | :--- |
| La unidad pertenece a otra `property` | Rechazar el registro. |
| No existe una persona destinataria elegible conforme a las reglas de BR-03 a BR-05 | Bloquear el registro. |
| La unidad no está alquilada y la persona seleccionada no tiene vínculo `resident` vigente | Rechazar la selección. |
| La unidad está alquilada y la persona seleccionada no es el `tenant` vigente | Rechazar la selección. |
| Hay varios `tenant` o varios `resident` elegibles | La selección queda pendiente de definición; no inventar una prioridad. |
| Falta la fotografía | Bloquear el registro salvo excepción aprobada por `manager` y justificada. |
| `manager` rechaza la excepción de fotografía | No permitir registrar el paquete sin adjuntar la fotografía. |
| No se proporciona descripción o remitente | Permitir el registro; mostrar `No especificado` en el mensaje de notificación para el dato faltante. |
| No se proporciona courier, número de seguimiento o nombre del repartidor | Permitir el registro; los campos son opcionales. |
| Un usuario de unidad consulta paquetes de otra unidad | Rechazar la lectura mediante RLS. |
| Un `owner` consulta paquetes de una unidad alquilada | Rechazar la lectura en Deliveries, aunque tenga `user_role` activo; no modificar las reglas generales de Trunk. |
| Un `resident` de una unidad alquilada no tiene acceso activo otorgado por el `tenant` | Rechazar la lectura en Deliveries. |
| Un usuario autorizado de la unidad intenta autorizar a un recolector sin ser el destinatario del paquete | Rechazar la autorización. |
| Se intenta entregar un paquete que ya está en estado `delivered` | Rechazar la operación. |
| El destinatario no tiene número válido o no autorizó WhatsApp | Omitir WhatsApp y mantener la notificación interna. |
| WhatsApp no está disponible | Mantener el paquete en `received`; aplicar la política de fallos y reintentos que se defina. |
| La persona que se presenta no coincide con el nombre autorizado para ese paquete | No completar la entrega a esa persona. |

## 6. Criterios de aceptación y tareas

* [ ] **AC-01:** Cada paquete queda vinculado a una `property`, una `private_unit` de esa propiedad y una persona destinataria específica.
* [ ] **AC-02:** Si la unidad no está alquilada, el destinatario tiene vínculo `resident` vigente; si está alquilada, es el `tenant` vigente. El `owner` no se asigna automáticamente.
* [ ] **AC-03:** El registro se bloquea si no existe una persona destinataria elegible. La selección entre varios `tenant` o varios `resident` queda pendiente de definición.
* [ ] **AC-04:** La fotografía se exige para registrar la recepción, salvo excepción solicitada por `staff`, justificada y autorizada por `manager`.
* [ ] **AC-05:** El registro permite almacenar descripción, remitente, empresa de mensajería, número de seguimiento y nombre del repartidor como datos opcionales y diferenciados.
* [ ] **AC-06:** El sistema registra quién recibió el paquete en recepción y cuándo.
* [ ] **AC-07:** La notificación interna se genera inmediatamente después del registro.
* [ ] **AC-08:** WhatsApp se envía únicamente cuando existe un número válido y el destinatario autorizó ese canal. El registro del consentimiento queda pendiente de definición.
* [ ] **AC-09:** Si falta descripción o remitente, la notificación correspondiente muestra `No especificado`.
* [ ] **AC-10:** Solo el destinatario puede autorizar desde Ediflow a una persona para un paquete específico, ingresando únicamente su nombre y sin DNI.
* [ ] **AC-11:** La autorización de recojo no se extiende a otros paquetes ni es permanente.
* [ ] **AC-12:** El registro de entrega identifica quién entrega desde recepción, quién recoge y la fecha/hora.
* [ ] **AC-13:** Los estados del paquete son únicamente `received` y `delivered`; las notificaciones tienen trazabilidad independiente.
* [ ] **AC-14:** `manager` y `staff` pueden consultar paquetes de toda la propiedad según sus permisos.
* [ ] **AC-15:** Con acceso activo, `owner` y `resident` consultan todos los paquetes de una unidad no alquilada; `tenant` vigente y `resident` con acceso otorgado por ese `tenant` consultan todos los paquetes de una unidad alquilada.
* [ ] **AC-16:** `owner` no puede consultar paquetes de una unidad alquilada, aunque conserve `user_role` activo; ningún usuario de unidad puede consultar paquetes de otra unidad. Esta regla específica de Deliveries no modifica Trunk.
* [ ] **AC-17:** La visibilidad de las fotografías en Storage privado coincide con la visibilidad del paquete; no existen accesos públicos.
* [ ] **AC-18:** Las acciones relevantes generan `delivery_received`, `delivery_photo_exception_authorized`, `delivery_notified` y `delivery_handed_over` sin datos personales sensibles. El detalle permitido para cada evento queda pendiente.
* [ ] **AC-19:** Los flujos principales y las excepciones definidas cuentan con pruebas en `src/features/deliveries/__tests__/` y pruebas de RLS/Storage.
* [ ] La migración, políticas RLS, documentación del modelo de datos y tipos generados se implementan en tareas técnicas posteriores, una vez aprobada esta especificación.

## 7. Decisiones pendientes

Las decisiones siguientes fueron confirmadas funcionalmente durante la conversación y deberán validarse en la revisión del equipo. Los puntos expresamente abiertos deben resolverse antes de cambiar el estado a `approved`.

| ID | Tema | Decisión / estado |
| :--- | :--- | :--- |
| DEC-01 | Destinatario principal | **Confirmado:** unidad no alquilada: `resident` con vínculo vigente; unidad alquilada: `tenant` vigente. Si no existe destinatario elegible, se bloquea el registro; el `owner` no se asigna automáticamente. **Pendiente:** selección entre varios `resident` o varios `tenant` elegibles. |
| DEC-02 | Permisos por actor y visibilidad | **Confirmado:** `staff` registra recepciones y entregas; `manager` aprueba/rechaza excepciones fotográficas. `manager` y `staff` consultan toda la propiedad. Usuarios activos de unidad consultan los paquetes propios según BR-14; el `owner` no consulta paquetes cuando la unidad está alquilada. Esta regla específica de Deliveries no modifica Trunk. Solo el destinatario autoriza recojo. |
| DEC-03 | Estados | **Confirmado:** `received` → `delivered`; las notificaciones son eventos independientes. |
| DEC-04 | Excepción de fotografía | **Confirmado:** `staff` registra el motivo y solicita; `manager` aprueba o rechaza. Solo con aprobación se permite registrar sin fotografía. **Pendiente:** cómo persistir la solicitud y la aprobación antes de que exista el paquete completo. |
| DEC-05 | Momento y contenido de notificación | **Confirmado:** notificación interna inmediata después del registro; mostrar `No especificado` cuando falte descripción o remitente. **Pendiente:** ciclo de vida y persistencia de notificaciones internas. |
| DEC-06 | WhatsApp | **Confirmado:** usar solo con número válido y consentimiento del destinatario; la notificación interna se mantiene. **Pendiente:** registro del consentimiento, proveedor, plantilla y política de reintentos. |
| DEC-07 | Datos del paquete | **Confirmado:** fotografía obligatoria salvo excepción aprobada; descripción, remitente, empresa de mensajería, tracking y nombre del repartidor son opcionales. |
| DEC-08 | Persona autorizada para recoger | **Confirmado:** solo el destinatario autoriza desde Ediflow a una persona para un paquete específico; se registra solo el nombre, sin solicitar ni almacenar DNI. No existe autorización permanente. |
| DEC-09 | Eventos de auditoría | **Confirmado:** `delivery_received`, `delivery_photo_exception_authorized`, `delivery_notified` y `delivery_handed_over`. **Pendiente:** detalle de datos permitidos para cada evento. |
| DEC-10 | Almacenamiento de fotografías | **Confirmado:** Supabase Storage privado, con acceso según BR-14. **Pendiente:** plazo de conservación y política de eliminación lógica. |
| DEC-11 | Filtros, rutas y pruebas | **Confirmado:** filtros por estado, unidad y fecha; ruta bajo `/properties/[id]/deliveries`; pruebas en `src/features/deliveries/__tests__/`. |
