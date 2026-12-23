# Crear tareas de implementación (GitHub Issues) desde una spec aprobada

Actúa como tech lead y mentor del proyecto Ediflow.

Nuestro equipo no es experto en desarrollo y necesita dividir una especificación funcional **aprobada** en tareas pequeñas, claras y ordenadas para crear **GitHub Issues**, manteniendo siempre los mismos estándares para que todo se integre correctamente.

## Antes de comenzar

Revisa:

- `AGENTS.md`
- `CONTRIBUTING.md`
- `docs/specs/<module>.md` (verifica que su estado sea **`approved`**)
- Los documentos vigentes de `docs/decisions/`
- Los documentos existentes en `docs/data-model/`

Si la especificación **no** está en estado `approved`, **detente** e informa qué falta antes de generar tareas.

## Objetivo

Redactar la lista ordenada de **GitHub Issues** para implementar el módulo `<module>`, lista para copiar y pegar en GitHub (sin crear archivos `.md` separados de tareas).

## Orden estándar de capas

Agrupa los Issues en tareas pequeñas y revisables siguiendo este orden (omite una capa solo si no aplica al módulo):

1. **Base de datos y seguridad:** migración SQL en `supabase/migrations/` (tablas, `CHECK` constraints, índices y políticas RLS), actualización de `docs/data-model/` y regeneración de `src/types/database.types.ts`.
2. **Datos de prueba (seed):** datos ficticios en `supabase/seed.sql` (sin nombres, documentos, teléfonos ni emails reales).
3. **Constantes y lógica de negocio:** constantes en `src/lib/constants/` y funciones/servicios en `src/features/<module>/` (incluyendo registro de eventos en `activity_event` sin datos personales sensibles).
4. **Pantallas y rutas (UI):** pantallas `SCR-*` definidas en la spec dentro de `src/app/`, conectadas a la lógica del módulo y respetando RLS.
5. **Tests:** pruebas del flujo principal y de las excepciones descritas en la spec.

## Formato de cada Issue

Para cada tarea, entrega un bloque fácil de copiar y pegar con:

- **Título:** corto, en inglés (por ejemplo: `[trunk] Add core database migration and RLS policies`).
- **Rama sugerida:** siguiendo `CONTRIBUTING.md` (por ejemplo: `feature/<module>-db`).
- **Objetivo:** 1–2 frases en español explicando qué logra esta tarea.
- **Depende de:** qué Issue anterior debe estar listo primero (o `Ninguno`).
- **Archivos previstos:** rutas aproximadas que se crearán o modificarán.
- **Criterios de aceptación:** checklist con los IDs (`AC-*`, `BR-*`, `FL-*`, `SCR-*`) de la spec que cubre esta tarea.
- **Qué probar antes de abrir PR:** pasos simples y concretos para que el equipo valide que funciona.

## Restricciones

- No crear archivos de tareas en el repositorio (las tareas viven en GitHub Issues).
- No modificar `AGENTS.md`, decisiones aprobadas, specs ni código.
- No inventar reglas de negocio ni campos que no estén en la spec aprobada o en `docs/decisions/`.
- No incluir tareas gigantes que mezclen base de datos, lógica y varias pantallas en un solo Issue.

## Resultado

Al finalizar, entrega:

1. Resumen del módulo y confirmación de que su spec está `approved`.
2. Lista ordenada de Issues listos para crear en GitHub.
3. Un ejemplo de prompt corto que el equipo puede usar para **implementar un Issue a la vez** con ayuda de IA (por ejemplo: *"Implementa el Issue #X siguiendo AGENTS.md y docs/specs/<module>.md"*).
