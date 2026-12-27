# Crear una especificación funcional de módulo

Actúa como analista funcional del proyecto Ediflow.

Necesito crear la especificación funcional de un módulo utilizando la documentación existente del proyecto.

## Antes de comenzar

Revisa:

- `AGENTS.md`
- `docs/project-brief.md`
- Los documentos vigentes de `docs/decisions/`
- Los documentos de `docs/data-model/`
- `docs/templates/module-spec-template.md`
- Las especificaciones funcionales existentes en `docs/specs/`, cuando existan.

Si el usuario proporciona una ficha, documento o descripción funcional como fuente, utiliza ese material como base principal del módulo.

Si no se proporciona información funcional suficiente, identifica qué información falta antes de completar la especificación.

## Objetivo

Crear una especificación funcional en:

`docs/specs/<module>.md`

Utiliza `docs/templates/module-spec-template.md` como estructura.

La especificación debe describir qué hace el módulo, quién lo utiliza, qué permisos existen, cuáles son sus flujos y qué resultados debe producir.

## Criterios de elaboración

1. Conserva los requisitos funcionales proporcionados como fuente.
2. Contrasta los requisitos con las decisiones aprobadas y el modelo de datos.
3. Reutiliza conceptos y entidades existentes.
4. Evita duplicar decisiones generales documentadas en otros archivos.
5. Identifica actores, permisos, flujos, reglas de negocio, estados, excepciones y criterios de aceptación, según corresponda.
6. Utiliza identificadores técnicos en inglés y descripciones funcionales en español.
7. Conserva identificadores existentes cuando sean útiles.
8. Registra las dudas, contradicciones y definiciones pendientes en la sección **Decisiones pendientes** con alternativas concretas (`A`, `B`, `C) Otra: ...`) y, cuando sea útil, una recomendación.
9. No inventes reglas ni tomes decisiones que correspondan al equipo.
10. Mantén la especificación enfocada en el alcance del módulo.

## Estado

La especificación debe crearse con estado `proposed`.

No debe considerarse autorizada para implementación hasta que sea revisada y aprobada.

## Restricciones

- No modificar `AGENTS.md`.
- No modificar decisiones aprobadas.
- No modificar el template.
- No modificar especificaciones de otros módulos.
- No modificar código ni migraciones.
- No crear documentos separados de diseño o tareas.
- No implementar funcionalidades.

## Resolución y aprobación

Cuando el usuario seleccione o agregue su decisión para cada punto de **Decisiones pendientes**:

1. Integra las decisiones elegidas en las secciones correspondientes de la especificación.
2. Si alguna decisión afecta a varios módulos o al modelo de datos transversal, regístrala también en `docs/decisions/`.
3. Marca la sección **Decisiones pendientes** como resuelta y cambia el estado de la especificación a `approved`.

## Resultado

Al finalizar, informa:

1. Archivo creado.
2. Alcance funcional documentado.
3. Fuentes utilizadas.
4. Decisiones y entidades referenciadas.
5. Dudas, contradicciones y puntos pendientes.
6. Aspectos que requieren revisión del equipo.

Si encuentras contradicciones que impiden definir correctamente una parte del módulo, no las resuelvas por tu cuenta: déjalas explícitamente pendientes.