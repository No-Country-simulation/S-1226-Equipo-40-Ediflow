# [Nombre del módulo]

* **Estado:** proposed | approved
* **Última actualización:** YYYY-MM-DD
* **Referencias:** `docs/decisions/...`, `docs/data-model/...`

## 1. Objetivo y alcance

Qué problema resuelve el módulo.

* **Incluye:** ...
* **No incluye:** ...

## 2. Actores y reglas clave

| Actor | Puede hacer | Restricciones |
| :--- | :--- | :--- |
|  |  |  |

* **BR-01:** ...

## 3. Flujos y estados

*Solo incluir si el módulo tiene estados o lógica no trivial.*

* **FL-01 — [Nombre]:** actor, pasos principales y resultado esperado.

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> active
```

## 4. Pantallas y rutas

| ID | Pantalla | Ruta | Acciones principales |
| :--- | :--- | :--- | :--- |
| SCR-01 |  | `/...` |  |

## 5. Eventos y validaciones

* **Eventos (`activity_event`):** qué acción se registra y sin datos personales sensibles (`doc_num`, `phone`, `email`).
* **Validaciones / excepciones:** límites, duplicados, permisos insuficientes y errores esperados.

## 6. Criterios de aceptación y tareas

* [ ] **AC-01:** ...
* [ ] **AC-02:** ...
* [ ] Tests del flujo principal y excepciones principales.
* [ ] Migración y políticas RLS (si aplica).
* [ ] Documentación actualizada (`docs/data-model/`, `README.md`, etc.).

## 7. Decisiones pendientes

*Resolver antes de pasar el estado a `approved`. El usuario puede elegir una alternativa o escribir su propia decisión.*

| ID | Tema / pregunta | Alternativas | Recomendada | Decisión |
| :--- | :--- | :--- | :--- | :--- |
| DEC-01 | *(Qué falta definir)* | A) ... / B) ... / C) Otra: ... | *(Opcional)* | *(Pendiente)* |
