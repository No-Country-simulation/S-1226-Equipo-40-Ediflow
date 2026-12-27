# Decisiones de base de diseño (UI) y multilenguaje (i18n)

- **Estado:** `proposed`
- **Alcance:** Transversal a todos los módulos de Ediflow.

## Contexto

Las primeras pantallas del módulo **Trunk** se crearon como esqueletos técnicos con estilos mínimos y etiquetas internas visibles (`SCR-01`, nombres de tablas). Sin una base común de diseño e idioma, cada módulo futuro podría desarrollarse con criterios distintos y generar retrabajo.

## Decisiones propuestas

### 1. Multilenguaje (i18n)
- **Idioma por defecto:** Español (`es`).
- **Idioma secundario:** Inglés (`en`).
- **Implementación:** Diccionarios tipados propios en `src/lib/i18n/` sin dependencias externas pesadas.
- **Regla:** Ningún texto visible al usuario debe estar hardcodeado en JSX; toda pantalla consume claves de traducción desde `getDictionary(locale)`.

### 2. Sistema de diseño (paleta y tokens)
- **Dirección visual:** Profesional / corporativo — azul índigo (`#3730a3` / `#4f46e5`) + escala pizarra (`slate`) neutra y clara, con bordes suaves.
- **Tokens:** Definidos en `src/app/globals.css` mediante variables CSS y `@theme inline` de Tailwind v4.
- **Estados semánticos:** `success` (esmeralda), `warning` (ámbar), `danger` (rojo) e `info` (índigo/azul).

### 3. Componentes base de UI
- **Enfoque:** Componentes propios livianos en `src/components/ui/` construidos con Tailwind CSS.
- **Regla de nomenclatura en UI:** Prohibido mostrar referencias internas (`SCR-01`, nombres de tablas como `user_role` o `property_config`, ni mensajes técnicos de migraciones) en la interfaz visible al usuario. Esas referencias solo viven en comentarios de código, documentación e issues.

### 4. Convención Next.js 16 (`cacheComponents: true`)
- Con `cacheComponents: true` en `next.config.ts`, toda lectura dinámica de la petición (`cookies()`, `headers()`, `params`, `searchParams`, incluyendo `getServerLocale()`) **debe ejecutarse dentro de un componente envuelto en `<Suspense>`**.
- Antes de hacer merge, validar con `npm run build` / `pnpm build`, ya que `tsc --noEmit` no detecta errores o warnings de renderizado de Next.js.

### 5. Navegación y estructura de pantallas (sin menús duplicados)
- **Menú lateral único y colapsable:** dentro de `/properties/[id]/*`, la navegación principal vive en un único sidebar izquierdo:
  - **Expandido:** ícono + etiqueta de texto y submenús desplegables por grupo (*Estructura*, *Personas*, y posteriormente *Operación*).
  - **Colapsado:** solo íconos (con `title`/tooltip accesible).
  - En móvil se muestra como panel deslizable (drawer).
- **Barra superior mínima:** sin links de navegación duplicados (solo contexto/logo, selector `ES/EN`, tema y cerrar sesión).
- **Páginas limpias y cortas:** cada vista muestra únicamente el encabezado, buscador/filtro, un botón primario (**"+ Nuevo..."**) que abre un **modal o drawer**, la tabla/lista de registros y paginación al pie. Los formularios de creación no van desplegados de forma fija sobre la tabla.
- **Dashboard inicial (`/properties/[id]`):** resumen ejecutivo alineado con el criterio de éxito (indicadores clave, selector rápido de unidad y actividad reciente de `activity_event`).

## Próximos pasos tras aprobación
1. Adoptar los componentes de `src/components/ui/` y el diccionario `src/lib/i18n/` en todas las pantallas nuevas.
2. Migrar las pantallas existentes de Trunk usando `/select-property` como referencia.
3. Agregar estas convenciones a `AGENTS.md`.
