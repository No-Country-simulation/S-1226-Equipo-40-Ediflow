# Implementar un grupo de Issues de un módulo

Implementa el siguiente grupo de GitHub Issues del módulo `<module>`:

- **Grupo / capa:** `<ej. Base de datos, RLS y seed | Constantes y lógica | Pantallas (UI) | Tests>`
- **Issues a implementar (en orden):** `<#N1, #N2, ...>`
- **Rama a crear desde `dev`:** `feature/<module>-<capa>`

## Antes de comenzar

Revisa:

- `AGENTS.md`
- `CONTRIBUTING.md`
- `docs/specs/<module>.md` (verifica que su estado sea **`approved`**)
- Los documentos vigentes de `docs/decisions/`
- Los documentos existentes en `docs/data-model/`
- El contenido y los criterios de aceptación de cada Issue en GitHub (`gh issue view <N>`)

Si la spec **no** está en `approved` o hay ambigüedades, **detente** y pregunta antes de escribir código.

## Ejecución

1. Crea la rama `feature/<module>-<capa>` desde `dev` actualizado (`git switch -c ... dev`).
2. Implementa **cada Issue en el orden indicado**, respetando `AGENTS.md` (TypeScript `strict`, cabeceras, JSDoc, RLS, constantes en `src/lib/constants/`, sin datos personales en `activity_event`).
3. Haz **un commit por cada Issue** siguiendo el formato de `CONTRIBUTING.md` e incluyendo `Refs #<N>` en el pie (y `Docs: <path>` si actualizaste documentación).
4. Ejecuta las validaciones y tests que correspondan al grupo antes de subir.
5. Si el grupo incluye migraciones, actualiza `docs/data-model/` y regenera `src/types/database.types.ts`.

## Cierre del grupo

1. Haz `git push -u origin feature/<module>-<capa>`.
2. Abre **un solo Pull Request hacia `dev`** con el resumen del grupo, la lista de Issues (`Refs #N1, #N2, ...`) y las pruebas realizadas. **No hagas merge.**
3. En cada Issue implementado, agrega un comentario breve con `gh issue comment <N>` indicando el PR, el commit y qué quedó listo.
4. No modifiques decisiones aprobadas, specs ni archivos fuera del alcance del grupo.
