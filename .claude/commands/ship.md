---
description: Hace commit, push y abre el PR del Issue actual tras mi aprobación explícita.
---

El usuario aprobó cerrar el **Issue #$ARGUMENTS**.

1. Verifica que **no** estés en la rama `main`, revisa `git status` y confirma que no haya secretos, `.env*` (salvo `.env.example`) ni `.claude/settings.local.json`.
2. Haz `git add` selectivo, `git commit` con conventional commit acorde al cambio y `git push -u origin HEAD`.
3. Si no existe un PR abierto para la rama, ábrelo contra `main` con `gh pr create` incluyendo `Closes #$ARGUMENTS` y un resumen breve de cambios y verificaciones reales; si ya existe, solo actualiza con el push.
4. Devuélveme la URL del PR.
