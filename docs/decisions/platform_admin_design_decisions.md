# Decisiones de diseño: `platform_admin` y asignación de `manager`

* **Estado:** proposed
* **Fecha:** 2026-12-30
* **Referencias:** `docs/specs/trunk.md`, `docs/decisions/core_foundation_design_decisions.md`

---

## 1. Contexto

El modelo de `trunk` vincula cada `contact` y cada `user_role` a un único `property_id`. Esto genera dos necesidades a nivel de plataforma:

1. Permitir crear nuevas propiedades (`property`) y editar su ficha básica (`name`, `code`, `address`, `image_url`) desde `/select-property`.
2. Permitir asignar un `manager` a una propiedad (incluida una propiedad recién creada sin contactos previos), reutilizando un `manager` que ya administra otra propiedad sin otorgar permisos sobre otros roles.

## 2. Decisiones propuestas

### PA-01 — Rol global separado (`public.platform_admin`)
* Se mantiene `user_role` sin cambios (siempre ligado a `property_id` y `contact_id`).
* El administrador global vive en `public.platform_admin` (`user_id`, `is_active`) y se valida mediante la función `public.is_platform_admin()`.

### PA-02 — Alcance del `platform_admin`
* El `platform_admin` **solo**:
  * Ve todas las propiedades en `/select-property`.
  * Crea propiedades nuevas y edita su ficha básica (`name`, `code`, `address`, `image_url`).
  * Asigna usuarios con rol `manager` a una propiedad (`role = 'manager'` enforced por RLS).
* La operación interna de cada edificio (unidades, áreas, contactos, accesos de otros roles, invitados, ingresos, configuración) permanece en manos del `manager`.
* Si un `platform_admin` necesita operar un edificio, se asigna a sí mismo como `manager` de esa propiedad.

### PA-03 — Reutilización de `manager` entre propiedades
* **Dentro de una misma `property`:** un solo `contact` por persona (`doc_num`, `BR-11`), que puede tener múltiples vínculos/roles en distintas unidades.
* **Entre propiedades distintas:** cada `property` mantiene su propio registro en `public.contact` (`property_id NOT NULL`) para preservar el aislamiento por RLS.
* Un mismo login (`user_id`) puede ser `manager` en varias propiedades.
* Al asignar un `manager` en `/select-property`:
  * El desplegable **solo lista `manager`s existentes** (filtrando `user_role` con `role = 'manager'` en cualquier propiedad, deduplicados por `user_id` o `email`).
  * No se mezclan `owner`, `tenant`, `resident`, `staff`, `guest` ni `provider`.
  * Si el `manager` elegido no tiene aún `contact` en la propiedad destino, el sistema crea/reutiliza su `contact`, su `contact_relationship` (`role = 'manager'`) y su `user_role` (`role = 'manager'`) en esa propiedad.

### PA-04 — Datos mínimos al crear un nuevo `manager`
* Desde `/select-property`, el `platform_admin` solo ingresa **nombre** y **correo electrónico** (lo mínimo necesario para identificar y otorgar acceso).
* El propio `manager` completa teléfono, documento y demás datos dentro de la propiedad (alineado con `DEC-02` de `trunk.md`).

### PA-05 — Vocabulario en la UI de propiedades y asignación
* En `/select-property` y en el modal **Asignar**, no se usa la palabra *"contacto"*.
* Se utiliza **"manager" / "usuario"** (por ejemplo: *Manager existente*, *Nuevo manager*, *Seleccionar manager*).

## 3. Alternativas descartadas

* **Agregar `admin` global a `user_role`:** obligaría a permitir `property_id = NULL` y `contact_id = NULL`, alterando restricciones y políticas RLS existentes.
* **Cascada de `manager`s:** agrega jerarquías innecesarias a `user_role` y complica todas las políticas RLS.
* **Compartir `contact` entre propiedades:** rompería el aislamiento por `property_id` y obligaría a reescribir el modelo y RLS de `trunk`.

## 4. Pendiente de implementar (próximo paso)

* **Invitación y creación automática de logins (Supabase Auth):** actualmente, asignar un `manager` u otorgar un `user_role` crea el registro en estado `pending`, pero **no envía correos de invitación ni crea la cuenta en `auth.users`**.
* **Para el MVP:** los usuarios con login se crean manualmente en el Dashboard de Supabase (`Authentication → Users`) y su `UID` se vincula en `public.user_role` o `public.platform_admin`.
