---
description: Ejecuta un Issue de GitHub de principio a fin (rama, agentes, verificación y auditoría) sin hacer commit/push/PR.
---

Ejecuta el **Issue #$ARGUMENTS** siguiendo `AGENTS.md`, `CLAUDE.md`, las skills del área y `docs/` (`kashy_v1_prd.md`, `database-schema.md`, `api-contract.md`).

1. **Preparación:** ejecuta `gh issue view $ARGUMENTS` para leer criterios de aceptación. Verifica que no haya cambios sin guardar, cambia a `main` actualizado (`git pull`) y crea la rama `<tipo>/issue-$ARGUMENTS-<slug>`.
2. **Flujo de agentes:**
   - Usa `@explore` solo si necesitas ubicar archivos.
   - Usa `@advisor` solo si hay una decisión de diseño/arquitectura no resuelta en `docs/`.
   - Implementa con `@coder` respetando estrictamente el alcance del issue.
3. **Verificación real:** corre `pnpm typecheck`, `pnpm lint` y `pnpm test`, e indica exactamente qué scripts se ejecutaron (sin falsos verdes por `--if-present`).
4. **Auditoría automática:** llama a `@adversary` sobre `git status`, `git diff main` y los archivos nuevos sin seguimiento (no uses `main...HEAD` porque aún no hay commit).
   - Si devuelve `CAMBIOS REQUERIDOS`, corrige con `@coder` y vuelve a auditar (máx. 2 vueltas `coder` ↔ `adversary`; si persiste, detente y escálamelo).
   - Si el issue toca un flujo crítico móvil, ejecuta también `@e2e`.
   - No edites archivos fuera del alcance del issue.
5. **Parada obligatoria:** cuando `@adversary` devuelva `APROBADO`, detente y muéstrame:
   - Resumen de archivos tocados y resultado real de scripts.
   - Veredicto de `@adversary`.
   - Mensaje de commit propuesto y descripción del PR con `Closes #$ARGUMENTS`.
   - Espera mi confirmación antes de hacer `git commit`, `git push` o abrir el PR.
