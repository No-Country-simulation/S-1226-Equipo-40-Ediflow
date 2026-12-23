# Ejemplo: Generar tareas de implementación para el módulo `trunk`

Usa este prompt como referencia para generar las tareas (GitHub Issues) del módulo `trunk` o adáptalo para otros módulos (`guests`, `entries`, `deliveries`, `reservations`, `requests`, `moves`).

```text
Sigue las instrucciones de docs/prompts/create-module-issues.md para el módulo `trunk`.

Usa como fuente principal:
- docs/specs/trunk.md (ya está en estado approved)
- docs/decisions/core_foundation_design_decisions.md
- AGENTS.md y CONTRIBUTING.md

Genera los Issues ordenados por capa (BD + RLS, seed, constantes/lógica, pantallas SCR-01 a SCR-05 y tests), listos para copiar y pegar en GitHub.
```

## Cómo implementarlos más rápido

En lugar de abrir un chat distinto para cada detalle, puedes usar una de estas opciones:

1. **Por capa (recomendado para revisar fácil):** pide a la IA: *"Implementa los Issues #1 y #2 de `trunk`, ejecuta las pruebas y avísame qué revisar antes de seguir."*
2. **Con checklist:** si ya creaste los Issues en GitHub (o tienes la lista en el chat), dile a la IA: *"Toma el siguiente ítem pendiente de la lista de `trunk`, impleméntalo siguiendo `AGENTS.md`, muéstrame qué archivos cambiaron y espera mi confirmación para el siguiente."*
