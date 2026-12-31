# Kashy

App de listas de compra offline-first con doble moneda (USD/VES). Producto y reglas de negocio: [docs/kashy_v1_prd.md](docs/kashy_v1_prd.md) (fuente de verdad).

## Monorepo (pnpm workspaces)

- `apps/mobile` (`@kashy/mobile`): React Native + Expo Router.
- `apps/api` (`@kashy/api`): NestJS + PostgreSQL.
- `packages/shared` (`@kashy/shared`): enums, tipos e interfaces de contrato.

## Comandos

`pnpm install` · `pnpm lint` · `pnpm typecheck` · `pnpm test` · `pnpm dev:mobile` · `pnpm dev:api`

Los scripts corren con `--if-present` / `--filter`: un workspace sin el script no hace nada.

## Reglas obligatorias

- Arquitectura modular por features. Tipos compartidos solo desde `@kashy/shared`.
- Enums en `UPPERCASE` en BD; textos de UI en español.
- Offline-first: `expo-sqlite` es la fuente local de verdad. Toda mutación local usa `id` UUID v4 (`expo-crypto`), `updated_at` en ISO 8601 y `sync_status = 'PENDING'`.
- En `apps/api`, toda consulta/escritura de usuario debe filtrarse por `firebase_id` del token verificado, y `POST /sync/push` debe ser idempotente.
- No dar por terminado un ticket sin correr `pnpm typecheck`, `pnpm lint` y los tests afectados.
- Una rama por issue (`<tipo>/issue-<n>-<slug>`) desde `main`; PR con `Closes #<n>`.
- Pedir aprobación del usuario **antes** de `git commit`, `git push` o abrir PR.
- Nunca subir `.env*` (salvo `.env.example`), credenciales ni `.claude/settings.local.json`.

## Sub-agentes (`.claude/agents/`)

| Agente      | Rol                                                  |
| ----------- | ---------------------------------------------------- |
| `explore`   | Localizar archivos y símbolos (solo lectura)         |
| `advisor`   | Arquitectura y trade-offs antes de implementar       |
| `coder`     | Implementar el alcance del ticket                    |
| `adversary` | Auditar código/PR: `APROBADO` o `CAMBIOS REQUERIDOS` |
| `e2e`       | Pruebas E2E de flujos críticos móviles               |

Flujo: `explore` → `advisor` (si hay decisión de diseño) → `coder` → `adversary` → `e2e` (si toca un flujo crítico). Máx. 2 vueltas `coder` ↔ `adversary`; después, escalar al usuario.

## Comandos de flujo (`.claude/commands/`)

- `/ticket <n>`: lee el issue, crea la rama, implementa con los sub-agentes, verifica scripts y audita con `@adversary` sin hacer commit/push/PR.
- `/review <n>`: audita el diff actual contra `main` (`git status`, `git diff main` y archivos nuevos) con `@adversary`.
- `/ship <n>`: tras tu aprobación, verifica `git status`, hace commit, push y abre/actualiza el PR con `Closes #<n>`.

Convenciones por área en `.claude/skills/`.
