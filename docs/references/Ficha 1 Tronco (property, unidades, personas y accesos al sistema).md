# Ficha 1: Tronco

Property, unidades, personas y accesos al sistema

Versión 0.1 | 18 de diciembre de 2026 | Estado: propuesta

Los nombres de tablas, columnas y valores están en inglés. El detalle completo de columnas y valores clave está en el documento Ediflow: Design Decisions, secciones 4 y 5.

## Alcance

El tronco es la base común de todos los módulos. Permite que cualquier actividad (acceso, delivery, reserva, solicitud, incidente, mudanza) quede asociada a una property, una unidad y una persona. Cubre las tablas property, location, private\_unit, common\_area, contact, contact\_relationship, user\_role, config\_option y property\_config.

## 1. Actores y permisos

| Acción | manager | staff | owner | tenant | resident |
| --- | --- | --- | --- | --- | --- |
| Ver datos de la property y sus unidades | Todas | Todas | Sus unidades | Su unidad | Su unidad |
| Crear y editar property, locations, unidades y áreas comunes | Sí | No | No | No | No |
| Registrar contacts y sus vínculos | Todos los roles | Solo guest y provider | Resident de sus unidades no alquiladas | Resident de la unidad alquilada | No |
| Otorgar acceso al sistema | Cualquiera | No | Resident de sus unidades no alquiladas | Resident de la unidad alquilada | No |
| Solicitar acceso para otra persona | No aplica | No aplica | No aplica | No aplica | Sí |
| Aprobar o rechazar solicitudes de acceso | Todas | No | Las de sus unidades no alquiladas | Las de la unidad alquilada | No |
| Suspender o revocar acceso | Cualquiera | No | Los que otorgó | Los que otorgó | No |
| Configurar la property | Sí | No | No | No | No |

Guest y provider son contacts sin acceso al sistema. Staff opera a nivel de property y no tiene unidad asociada.

## 2. Flujo del proceso

### Flujo A. Configuración inicial de una property (manager)

1. Crea la property.
2. Define las locations (torres, pisos, zonas) en jerarquía.
3. Crea las private\_units, con location opcional.
4. Crea las common\_areas.
5. Registra los contacts: owners, staff y providers.
6. Crea los vínculos (contact\_relationship) con su rol y fecha de inicio.
7. Otorga acceso al sistema a quienes deban iniciar sesión.

### Flujo B. Otorgar acceso al sistema (manager, owner o tenant)

1. Selecciona la unidad.
2. Busca a la persona por doc\_num. Si existe, reutiliza el contact; si no, lo registra.
3. Se crea o confirma el vínculo vigente con el rol correspondiente.
4. El sistema verifica que quien otorga tenga permiso sobre la unidad y que no se supere unit\_user\_cap.
5. Se crea un user\_role en estado pending con granted\_by completo y se envía una invitación.
6. La persona acepta la invitación: se completa user\_id y el estado pasa a active.

### Flujo C. Solicitud de acceso hecha por un resident

1. El resident indica la persona y su unidad.
2. Se crea un user\_role en estado pending con granted\_by vacío. El solicitante queda en el evento access\_requested.
3. Quien puede aprobar (manager, owner o tenant de la unidad) ve la solicitud en su lista de pendientes.
4. Si aprueba, se completa granted\_by, se verifica unit\_user\_cap y se envía la invitación (continúa en el Flujo B, paso 6).
5. Si rechaza, el user\_role pasa a revoked y se registra access\_rejected.

### Flujo D. Llegada de un tenant

1. El manager registra el contact del tenant y su vínculo con rol tenant y valid\_from.
2. La unidad pasa a considerarse alquilada, porque hay un vínculo tenant vigente.
3. Los user\_role de resident otorgados por el owner pasan a suspended. El user\_role del owner sigue active.
4. Se registran los eventos relationship\_started y access\_suspended.
5. El tenant puede otorgar acceso a sus residents (Flujo B).

### Flujo E. Fin del vínculo del tenant

1. El manager registra valid\_to en el vínculo del tenant.
2. Los user\_role del tenant y de los residents que él otorgó pasan a revoked.
3. Los user\_role suspendidos del lado owner vuelven a active.
4. Se registran relationship\_ended, access\_revoked y access\_restored.

### Flujo F. Un owner deja de serlo

1. El manager registra valid\_to en el vínculo del owner.
2. El user\_role del owner pasa a revoked.
3. Los residents que él otorgó siguen active hasta que el manager decida o se asigne un nuevo owner.

## 3. Casos de uso

| ID | Actor | Caso de uso | Resultado |
| --- | --- | --- | --- |
| UC-01 | manager | Crear una property y su jerarquía de locations | Estructura base disponible. |
| UC-02 | manager | Registrar private\_units y common\_areas | Unidades y áreas disponibles para los módulos. |
| UC-03 | manager, staff | Registrar un contact (person o company) | Persona disponible; si el doc\_num ya existe, se reutiliza. |
| UC-04 | manager | Vincular un contact a una unidad o a la property con un rol | contact\_relationship vigente. |
| UC-05 | manager | Finalizar un vínculo registrando valid\_to | Vínculo cerrado y efectos sobre accesos aplicados. |
| UC-06 | manager | Otorgar acceso al sistema a cualquier persona | user\_role pending hasta aceptar la invitación. |
| UC-07 | owner | Otorgar acceso a un resident de su unidad no alquilada | user\_role pending, dentro del tope de usuarios. |
| UC-08 | tenant | Otorgar acceso a un resident de la unidad alquilada | user\_role pending, dentro del tope de usuarios. |
| UC-09 | resident | Solicitar acceso para otra persona | user\_role pending sin aprobación. |
| UC-10 | manager, owner, tenant | Aprobar o rechazar una solicitud pendiente | Invitación enviada o solicitud revocada. |
| UC-11 | manager, owner, tenant | Suspender o revocar un acceso | user\_role en suspended o revoked. |
| UC-12 | sistema | Suspender y restaurar accesos al iniciar o terminar un tenant | Un solo hogar activo por unidad. |
| UC-13 | manager | Configurar unit\_user\_cap y owner\_use\_rented | Configuración de la property actualizada. |
| UC-14 | persona invitada | Aceptar la invitación e iniciar sesión | user\_role active con user\_id. |
| UC-15 | cualquier usuario con acceso | Seleccionar property y unidad y consultar sus datos | Base de la Vista 360. |

## 4. Información que se guarda

| Entidad | Qué representa | Datos principales |
| --- | --- | --- |
| property | Edificio o condominio. | code, name, address |
| location | Zona jerárquica (torre, piso, zona). | code, name, parent\_id, sort\_order |
| private\_unit | Departamento. El name lo describe. | code, name, location\_id |
| common\_area | Espacio común. | code, name, location\_id |
| contact | Persona o empresa, sin importar su rol. | code, type, first\_name, last\_name, display\_name, doc\_type, doc\_num, phone, email |
| contact\_relationship | Vínculo de un contact con una unidad o con la property. | contact\_id, ref\_type, ref\_id, role, valid\_from, valid\_to |
| user\_role | Acceso al sistema de una persona a una property o unidad. | user\_id, contact\_id, unit\_id, role, status, granted\_by, granted\_at, revoked\_at |
| config\_option | Catálogo editable por property. | category, code, name, sort\_order |
| property\_config | Configuración de la property. | cfg\_key, cfg\_val, cfg\_type, description |

**Relaciones**

- Toda tabla, excepto property, pertenece a una property mediante property\_id.
- location se relaciona consigo misma mediante parent\_id.
- private\_unit y common\_area pueden pertenecer a una location.
- contact\_relationship une un contact con una private\_unit o con la property.
- user\_role une un login, un contact, una property y, para owner, tenant y resident, una private\_unit.
- Un contact puede tener varios vínculos y varios user\_role.

**Claves de configuración**

| Clave | Tipo | Valor por defecto |
| --- | --- | --- |
| unit\_user\_cap | int | 4 |
| owner\_use\_rented | bool | false |

## 5. Estados y reglas de negocio

### Estados de user\_role

| Desde | Hacia | Condición | Quién |
| --- | --- | --- | --- |
| (nuevo) | pending | Acceso otorgado o solicitud de un resident. Con granted\_by vacío espera aprobación; con granted\_by completo espera la aceptación de la invitación. | Quien otorga o solicita |
| pending | active | Solicitud aprobada e invitación aceptada. | Persona invitada |
| pending | revoked | Solicitud rechazada o invitación cancelada. | Manager, owner o tenant |
| active | suspended | Inicio de un tenant, para los residents otorgados por el owner. | Sistema |
| suspended | active | Fin del vínculo del tenant. | Sistema |
| active, suspended | revoked | Revocación manual o fin del vínculo que sostiene el acceso. | Autorizado o sistema |

revoked es un estado final. Volver a otorgar acceso crea un registro nuevo.

### Reglas de negocio

1. El manager controla todo: puede otorgar, suspender y revocar cualquier acceso.
2. El owner otorga acceso a residents en las unidades que posee mientras no estén alquiladas. El tenant lo hace mientras la unidad esté alquilada. Un resident no otorga acceso: solicita.
3. Una unidad está alquilada cuando tiene un vínculo con rol tenant vigente. El estado se deriva y no se guarda.
4. Un vínculo está vigente cuando valid\_from es menor o igual a la fecha actual y valid\_to está vacío o es mayor o igual a la fecha actual.
5. Los roles manager, staff y provider se vinculan a la property. Los roles owner, tenant, resident y guest se vinculan a una private\_unit.
6. Para activar un user\_role, la persona debe tener un vínculo vigente con el mismo rol en esa unidad o property. Guest y provider no tienen user\_role.
7. Al llegar un tenant, los user\_role de resident otorgados por el owner pasan a suspended. El acceso del owner continúa activo, con los servicios restringidos salvo que owner\_use\_rented sea true.
8. Al terminar el vínculo del tenant, sus accesos y los de los residents que otorgó pasan a revoked, y los suspendidos del lado owner vuelven a active.
9. Si un owner deja de serlo, los residents que otorgó siguen active hasta que el manager decida o se asigne un nuevo owner.
10. El número de user\_role activos por unidad no puede superar unit\_user\_cap. No se cuenta el del owner mientras haya un tenant vigente.
11. Antes de crear un contact se busca por doc\_num; si existe, se reutiliza.
12. No se eliminan registros: se desactivan con is\_active o se cierran con status o valid\_to.
13. Un contact con vínculos vigentes no puede desactivarse; primero se finalizan sus vínculos.
14. Una persona con acceso a más de una unidad tiene un user\_role por unidad y elige la unidad al entrar.

## 6. Historial y excepciones

### Eventos que produce el tronco

Todos se registran en activity\_event con property\_id, unit\_id (cuando aplica), actor\_id, event\_type, ref\_type, ref\_id y detail.

| event\_type | Cuándo se registra | ref\_type | Detalle |
| --- | --- | --- | --- |
| contact\_created | Se registra un contact. | contact | type, role inicial |
| relationship\_started | Se crea un vínculo. | contact\_relationship | contact\_id, role, valid\_from |
| relationship\_ended | Se registra valid\_to en un vínculo. | contact\_relationship | contact\_id, role, valid\_to |
| access\_requested | Un resident solicita acceso para otra persona. | user\_role | contact\_id, unit\_id |
| access\_granted | Se otorga o aprueba un acceso. | user\_role | role, granted\_by |
| access\_rejected | Se rechaza una solicitud. | user\_role | motivo opcional |
| access\_activated | La persona acepta la invitación. | user\_role | user\_id |
| access\_suspended | Un acceso pasa a suspended. | user\_role | motivo |
| access\_restored | Un acceso suspendido vuelve a active. | user\_role | motivo |
| access\_revoked | Un acceso pasa a revoked. | user\_role | motivo |
| config\_changed | Cambia un valor de property\_config. | property\_config | cfg\_key, valor anterior, valor nuevo |

### Excepciones

| Situación | Tratamiento |
| --- | --- |
| La persona ya existe como contact | Se reutiliza; no se crea un duplicado. |
| Otorgar acceso superaría unit\_user\_cap | Se rechaza la operación. Si era una solicitud, permanece pending. |
| La invitación no se acepta | El user\_role permanece pending hasta que se cancele (revoked). |
| Un owner deja de serlo | Sus residents siguen active (regla 9). |
| La unidad queda sin owner vigente | Se permite. El manager mantiene el control. |
| Una persona tiene acceso a varias unidades | Un user\_role por unidad; elige la unidad al entrar. |
| Se intenta desactivar un contact con vínculos vigentes | Se bloquea hasta finalizar los vínculos. |

## 7. Criterios de aceptación

1. El manager puede crear una property con locations, unidades, áreas comunes y contacts, y verlos organizados.
2. Un resident no puede otorgar acceso; su solicitud queda en pending con granted\_by vacío y genera access\_requested.
3. Un owner puede otorgar acceso a un resident en su unidad no alquilada y no puede hacerlo en una unidad ajena.
4. Al registrar un tenant vigente, los user\_role de resident otorgados por el owner pasan a suspended y el acceso del owner sigue active.
5. Al finalizar el vínculo del tenant, sus accesos pasan a revoked y los suspendidos vuelven a active.
6. Otorgar un acceso que supere unit\_user\_cap es rechazado.
7. Un owner, tenant o resident solo ve datos de sus propias unidades; manager y staff ven toda la property.
8. Registrar una persona con un doc\_num existente reutiliza el contact.
9. Guest y provider no pueden tener user\_role.
10. Cuando un owner deja de serlo, sus residents siguen active.
11. Cada acción de la sección 6 genera un registro en activity\_event con actor, unidad y detalle.
12. Cambiar unit\_user\_cap u owner\_use\_rented genera config\_changed con el valor anterior y el nuevo.
13. Al seleccionar una unidad se muestran sus datos, sus vínculos vigentes con rol y sus accesos.

## Puntos por validar

1. Quién puede editar los datos de contacto de un resident ya registrado.
2. Qué datos personales (doc\_num, phone, email) ve cada rol.
3. Si una persona puede tener más de un rol vigente en la misma unidad (por ejemplo owner y resident).
4. Si una invitación pendiente vence y en cuánto tiempo.
5. Si debe existir siempre al menos un manager activo por property.
6. Qué ocurre, al llegar un tenant, con los residents que otorgó el manager.
