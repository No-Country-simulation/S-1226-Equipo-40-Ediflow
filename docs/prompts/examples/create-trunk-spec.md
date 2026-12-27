# Ejecución: crear especificación funcional de Tronco

Utiliza el procedimiento definido en `docs/prompts/create-module-spec.md`.

Crea la especificación funcional del módulo **Trunk** de Ediflow.

## Propósito del módulo

El módulo Trunk constituye la base común de Ediflow. Debe proporcionar la estructura fundamental para representar edificios o condominios, sus unidades y áreas comunes, las personas relacionadas con ellos y los accesos de los usuarios al sistema.

Esta información será utilizada transversalmente por los demás módulos.

## Fuente de referencia

Utiliza como insumo principal:

- `docs/references/Ficha 1 Tronco (property, unidades, personas y accesos al sistema).md`

Contrasta su contenido con `docs/project-brief.md` y `docs/decisions/`: conserva las reglas que no entren en conflicto y registra cualquier contradicción o vacío en la sección **Decisiones pendientes** con alternativas.

## Alcance funcional esperado

Analiza la documentación existente y determina cómo debe cubrirse:

- Administración de properties.
- Organización jerárquica de locations.
- Administración de private units y common areas.
- Registro y administración de contacts.
- Relaciones de las personas con properties y unidades.
- Roles y accesos de usuarios al sistema.
- Configuraciones propias de cada property.
- Reglas de acceso, vigencia y administración de relaciones.
- Dependencias con otros módulos.

Utiliza las decisiones aprobadas y el modelo de datos para determinar los detalles que estén definidos.

No asumas que todos los puntos tienen reglas completamente resueltas.

## Resultado esperado

Crear:

`docs/specs/trunk.md`

La ficha debe quedar en estado `proposed`.

No proporciones una implementación técnica ni modifiques código.

Al terminar, informa qué aspectos del alcance quedaron documentados, cuáles no pudieron determinarse con la información del repositorio y qué contradicciones o preguntas requieren revisión.