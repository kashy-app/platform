---
description: Audita el diff actual contra main con @adversary y el Issue indicado.
---

Usa `@adversary` para auditar todos los cambios actuales contra `main` (`git status`, `git diff main` y archivos nuevos sin seguimiento) frente a los criterios del **Issue #$ARGUMENTS** (`gh issue view $ARGUMENTS`), `AGENTS.md` y `docs/`. No edites archivos.

Revisa alcance limpio, consistencia con las skills del área, validación real de scripts (sin falsos verdes por `--if-present`) y seguridad (cero secretos, `.env*` salvo `.env.example`, rutas locales ni `.claude/settings.local.json`).

Termina con `APROBADO` o `CAMBIOS REQUERIDOS` + lista `archivo:línea — problema`.
