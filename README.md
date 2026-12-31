# Kashy

App de listas de compra **offline-first** con doble moneda (**USD/VES**), diseñada para funcionar sin conexión en el supermercado y sincronizar cambios cuando vuelve la señal.

## Estructura del monorepo

Gestionado con `pnpm` workspaces:

- `apps/mobile` (`@kashy/mobile`): App móvil en React Native + Expo Router (`expo-sqlite` como fuente local de verdad).
- `apps/api` (`@kashy/api`): Backend REST en NestJS + TypeORM + PostgreSQL con Arquitectura Hexagonal y autenticación vía Firebase ID Token.
- `packages/shared` (`@kashy/shared`): Contratos puros en TypeScript (enums en `UPPERCASE`, `CATEGORY_LABELS`, tipos de dominio y sync), sin dependencias de NestJS ni React Native.
- `docs/`: PRD (`kashy_v1_prd.md`), esquema SQL (`database-schema.md`) y contrato de API (`api-contract.md`).
- `.claude/`: Reglas, skills, sub-agentes y comandos de flujo de desarrollo.

## Principios técnicos

- **Offline-first:** toda mutación se guarda primero en `expo-sqlite` con `id` en `UUID v4` (`expo-crypto`), `updated_at` en ISO 8601 y `sync_status = 'PENDING'`.
- **Sincronización idempotente:** `POST /sync/push` idempotente por `UUID v4` y `GET /sync/pull?since=<cursor>` basado en `server_updated_at`.
- **Soft deletes:** borrados lógicos mediante `deleted_at` para propagarlos entre dispositivos.
- **Aislamiento por usuario:** en `apps/api`, toda consulta y escritura se filtra por el `firebase_id` extraído del token verificado.

## Requisitos

- Node.js (LTS)
- `pnpm`
- PostgreSQL (para desarrollo de `apps/api`)

## Comandos principales

```bash
pnpm install       # Instalar dependencias del monorepo
pnpm dev:mobile    # Levantar app móvil (Expo)
pnpm dev:api       # Levantar API (NestJS)
pnpm typecheck     # Verificación de tipos
pnpm lint          # Linter
pnpm test          # Tests
