# Kashy V1 — Esquema de base de datos

Fuente de verdad del producto: [kashy_v1_prd.md](kashy_v1_prd.md). Contrato HTTP y reglas de sincronización: [api-contract.md](api-contract.md).

## 1. Convenciones

| Tema                | SQLite (`apps/mobile`)                                            | PostgreSQL (`apps/api`)                       |
| ------------------- | ----------------------------------------------------------------- | --------------------------------------------- |
| PK                  | `TEXT`, UUID v4 generado en cliente                               | `UUID`                                        |
| Enums               | `TEXT` + `CHECK`, en `UPPERCASE`                                  | igual                                         |
| Fechas              | `TEXT` ISO 8601 UTC con milisegundos (`2026-03-01T14:05:09.123Z`) | `TIMESTAMPTZ(3)`                              |
| Borrado             | `deleted_at` nullable (soft delete)                               | igual                                         |
| Dueño               | `firebase_id` nullable en la lista (`NULL` = invitado)            | `firebase_id NOT NULL` en listas e ítems      |
| Estado de envío     | `sync_status` (solo local, no viaja por la red)                   | no existe                                     |
| Marca de sync       | no existe                                                         | `server_updated_at`, asignada por el servidor |
| Cantidades y montos | `REAL`; el cliente redondea antes de guardar                      | `NUMERIC`; el mapper los convierte a `number` |

Escala de los números: `quantity` 3 decimales; montos y presupuesto 2; tasa 8.

El formato de fecha es obligatorio: SQLite compara estas columnas como texto (es el que produce `new Date().toISOString()`).

Un registro aceptado en local no debe fallar en el servidor, porque atascaría la sincronización. Los `CHECK` cubren en ambas bases enums, nulos, coherencia entre campos y rangos numéricos:

| Columna                            | Mínimo       | Máximo            |
| ---------------------------------- | ------------ | ----------------- |
| `quantity`                         | `0.001`      | `999999999.999`   |
| `original_amount`                  | `0`          | `999999999999.99` |
| `budget_amount` (o `NULL`)         | `0.01`       | `999999999999.99` |
| `exchange_rate_snapshot`, `rate`   | `0.00000001` | `999999999`       |

SQLite no comprueba el formato de fecha, la cantidad de decimales, los espacios distintos de `' '` ni el carácter `\u0000`: eso lo garantiza el cliente antes de guardar (incluido `trim()` en `name`). Tampoco valida el formato UUID v4 de los `id`: la app los genera con `expo-crypto`.

Longitud máxima de texto, en caracteres (con `CHECK` en ambas bases): `name` de lista e ítem 120, `store_name` 120, `store_address` 250.

**Máximo 500 ítems por lista**, contando los borrados lógicamente. Es regla de cliente y garantiza que una lista con todos sus ítems quepa en un push (ver [api-contract.md](api-contract.md) §5.6).

## 2. Monto convertido

`original_amount` es el precio **por unidad**; el total de línea es `original_amount * quantity`.

El monto convertido **no se persiste** en ninguna base. Solo se guardan `original_amount` y `original_currency`.

| Estado de la lista | Tasa usada para convertir                    |
| ------------------ | -------------------------------------------- |
| `DRAFT` / `ACTIVE` | La tasa activa (tabla local `exchange_rate`) |
| `COMPLETED`        | `exchange_rate_snapshot` de la lista         |

- `USD` → `VES`: `monto * tasa`. `VES` → `USD`: `monto / tasa`. Se redondea a 2 decimales solo al mostrar.
- Como el snapshot no cambia mientras la lista siga `COMPLETED`, el equivalente queda congelado.
- **Totales y presupuesto** suman los ítems `PURCHASED` y `PENDING` con precio y `deleted_at IS NULL`. No suman `UNAVAILABLE`, `DEFERRED` ni borrados.
- Si la tasa aplicable no existe (`exchange_rate_snapshot` es `NULL`, o no hay tasa activa): se muestran **solo subtotales por moneda original** (uno en `USD` y otro en `VES`), sin equivalente ni total combinado. La barra de presupuesto compara solo los ítems en `budget_currency` y, si hay montos en la otra moneda, avisa que quedan sin convertir. Una lista `COMPLETED` **nunca** se convierte con la tasa actual.
- **Tasa activa:** una sola, global. Una tasa `MANUAL` se mantiene hasta que el usuario pulse refrescar; la consulta automática a DolarApi no la pisa.
- **Tasa obsoleta:** si `updated_at` de la tasa activa tiene más de 24 h (`DOLARAPI` o `MANUAL`), la UI lo advierte junto a la fecha. Se sigue usando para convertir; no bloquea nada.

## 3. DDL SQLite

`PRAGMA foreign_keys` se activa en cada conexión. Los cambios de esquema van por migraciones versionadas (`PRAGMA user_version`).

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE shopping_lists (
  id                     TEXT PRIMARY KEY NOT NULL,
  firebase_id            TEXT,
  name                   TEXT NOT NULL CHECK (length(trim(name)) > 0 AND length(name) <= 120),
  status                 TEXT NOT NULL DEFAULT 'DRAFT'
                         CHECK (status IN ('DRAFT', 'ACTIVE', 'COMPLETED')),
  store_name             TEXT CHECK (length(store_name) <= 120),
  store_address          TEXT CHECK (length(store_address) <= 250),
  budget_amount          REAL CHECK (budget_amount > 0 AND budget_amount <= 999999999999.99),
  budget_currency        TEXT CHECK (budget_currency IN ('USD', 'VES')),
  exchange_rate_snapshot REAL CHECK (exchange_rate_snapshot BETWEEN 0.00000001 AND 999999999),
  completed_at           TEXT,
  created_at             TEXT NOT NULL,
  updated_at             TEXT NOT NULL,
  deleted_at             TEXT,
  sync_status            TEXT NOT NULL DEFAULT 'PENDING'
                         CHECK (sync_status IN ('PENDING', 'SYNCED', 'FAILED')),
  CHECK ((budget_amount IS NULL) = (budget_currency IS NULL)),
  CHECK ((status = 'COMPLETED') = (completed_at IS NOT NULL)),
  CHECK (status = 'COMPLETED' OR exchange_rate_snapshot IS NULL)
);

CREATE TABLE list_items (
  id                TEXT PRIMARY KEY NOT NULL,
  list_id           TEXT NOT NULL REFERENCES shopping_lists (id) ON DELETE CASCADE,
  name              TEXT NOT NULL CHECK (length(trim(name)) > 0 AND length(name) <= 120),
  quantity          REAL NOT NULL CHECK (quantity BETWEEN 0.001 AND 999999999.999),
  category          TEXT NOT NULL
                    CHECK (category IN ('MARKETS', 'BUTCHER', 'PRODUCE', 'CLEANING',
                                        'PHARMACY', 'AUTO_PARTS', 'CLOTHING', 'OTHER')),
  status            TEXT NOT NULL DEFAULT 'PENDING'
                    CHECK (status IN ('PENDING', 'PURCHASED', 'UNAVAILABLE', 'DEFERRED')),
  original_amount   REAL CHECK (original_amount BETWEEN 0 AND 999999999999.99),
  original_currency TEXT CHECK (original_currency IN ('USD', 'VES')),
  created_at        TEXT NOT NULL,
  updated_at        TEXT NOT NULL,
  deleted_at        TEXT,
  sync_status       TEXT NOT NULL DEFAULT 'PENDING'
                    CHECK (sync_status IN ('PENDING', 'SYNCED', 'FAILED')),
  CHECK ((original_amount IS NULL) = (original_currency IS NULL))
);

CREATE INDEX idx_shopping_lists_owner ON shopping_lists (firebase_id, status);
CREATE INDEX idx_list_items_list ON list_items (list_id);

-- Tasa activa USD/VES: una sola fila. No se sincroniza.
CREATE TABLE exchange_rate (
  id         INTEGER PRIMARY KEY CHECK (id = 1),
  rate       REAL NOT NULL CHECK (rate BETWEEN 0.00000001 AND 999999999),
  source     TEXT NOT NULL CHECK (source IN ('DOLARAPI', 'MANUAL')),
  updated_at TEXT NOT NULL
);

-- Cursor de pull por cuenta. No se sincroniza.
CREATE TABLE sync_state (
  firebase_id    TEXT PRIMARY KEY NOT NULL,
  cursor         TEXT,
  last_synced_at TEXT
);
```

`exchange_rate` y `sync_state` no son entidades sincronizables, por eso no usan UUID.

### Reglas locales

- **Toda mutación** asigna `sync_status = 'PENDING'` y `updated_at = max(ahora, updated_at anterior + 1 ms)`. Así un reloj atrasado no produce ediciones que el servidor descarte como viejas.
- **Aislamiento local:** toda lectura y escritura filtra por el `firebase_id` de la sesión (`firebase_id IS NULL` como invitado); los ítems, a través de su lista. Única excepción: la asignación de listas de invitado al iniciar sesión.
- **Borrar los datos locales de una cuenta** borra su fila de `sync_state` en la misma transacción.
- **`list_id` es inmutable:** un ítem no se mueve de lista.
- **Borrado:** asigna `deleted_at`. Borrar una lista borra lógicamente, en la misma transacción, todos sus ítems. La UI filtra `deleted_at IS NULL`.
- **Invitado:** las listas se crean con `firebase_id = NULL`. Al iniciar sesión, se les asigna el `firebase_id` y, junto con sus ítems, quedan `PENDING`. Las listas que ya tienen otro `firebase_id` no se tocan ni se envían.
- **Ítems:** no tienen `firebase_id` local; el dueño es el de su lista.
- **Límite de invitado (regla de cliente):** máximo 3 listas con `firebase_id IS NULL AND status = 'COMPLETED' AND deleted_at IS NULL`. El servidor no lo valida.
- **Mínimo 1 ítem:** una lista pasa a `COMPLETED` solo si tiene al menos 1 ítem no borrado y ninguno en `PENDING`.
- **Lista sin ítems:** si una lista `ACTIVE` o `COMPLETED` se queda sin ítems no borrados, pasa a `DRAFT` y se limpian `completed_at` y `exchange_rate_snapshot`.

## 4. DDL PostgreSQL

Se aplica por migraciones (`synchronize: false`). Requiere PostgreSQL 13 o superior (`gen_random_uuid()`).

```sql
CREATE TABLE users (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firebase_id            TEXT NOT NULL UNIQUE,
  preferred_currency     TEXT NOT NULL DEFAULT 'USD'
                         CHECK (preferred_currency IN ('USD', 'VES')),
  -- Último server_updated_at entregado a esta cuenta (cursor de sync).
  last_server_updated_at TIMESTAMPTZ(3) NOT NULL DEFAULT '1970-01-01T00:00:00Z',
  created_at             TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  updated_at             TIMESTAMPTZ(3) NOT NULL DEFAULT now()
);

CREATE TABLE shopping_lists (
  id                     UUID PRIMARY KEY,
  firebase_id            TEXT NOT NULL REFERENCES users (firebase_id) ON DELETE CASCADE,
  name                   TEXT NOT NULL CHECK (length(trim(name)) > 0 AND length(name) <= 120),
  status                 TEXT NOT NULL
                         CHECK (status IN ('DRAFT', 'ACTIVE', 'COMPLETED')),
  store_name             TEXT CHECK (length(store_name) <= 120),
  store_address          TEXT CHECK (length(store_address) <= 250),
  budget_amount          NUMERIC(18, 2) CHECK (budget_amount > 0 AND budget_amount <= 999999999999.99),
  budget_currency        TEXT CHECK (budget_currency IN ('USD', 'VES')),
  exchange_rate_snapshot NUMERIC(18, 8) CHECK (exchange_rate_snapshot BETWEEN 0.00000001 AND 999999999),
  completed_at           TIMESTAMPTZ(3),
  created_at             TIMESTAMPTZ(3) NOT NULL,
  updated_at             TIMESTAMPTZ(3) NOT NULL,
  deleted_at             TIMESTAMPTZ(3),
  server_updated_at      TIMESTAMPTZ(3) NOT NULL,
  UNIQUE (id, firebase_id),
  CHECK ((budget_amount IS NULL) = (budget_currency IS NULL)),
  CHECK ((status = 'COMPLETED') = (completed_at IS NOT NULL)),
  CHECK (status = 'COMPLETED' OR exchange_rate_snapshot IS NULL)
);

CREATE TABLE list_items (
  id                UUID PRIMARY KEY,
  firebase_id       TEXT NOT NULL,
  list_id           UUID NOT NULL,
  name              TEXT NOT NULL CHECK (length(trim(name)) > 0 AND length(name) <= 120),
  quantity          NUMERIC(12, 3) NOT NULL CHECK (quantity BETWEEN 0.001 AND 999999999.999),
  category          TEXT NOT NULL
                    CHECK (category IN ('MARKETS', 'BUTCHER', 'PRODUCE', 'CLEANING',
                                        'PHARMACY', 'AUTO_PARTS', 'CLOTHING', 'OTHER')),
  status            TEXT NOT NULL
                    CHECK (status IN ('PENDING', 'PURCHASED', 'UNAVAILABLE', 'DEFERRED')),
  original_amount   NUMERIC(18, 2) CHECK (original_amount BETWEEN 0 AND 999999999999.99),
  original_currency TEXT CHECK (original_currency IN ('USD', 'VES')),
  created_at        TIMESTAMPTZ(3) NOT NULL,
  updated_at        TIMESTAMPTZ(3) NOT NULL,
  deleted_at        TIMESTAMPTZ(3),
  server_updated_at TIMESTAMPTZ(3) NOT NULL,
  -- Impide que un ítem cuelgue de una lista de otra cuenta.
  FOREIGN KEY (list_id, firebase_id)
    REFERENCES shopping_lists (id, firebase_id) ON DELETE CASCADE,
  CHECK ((original_amount IS NULL) = (original_currency IS NULL))
);

CREATE INDEX idx_shopping_lists_pull ON shopping_lists (firebase_id, server_updated_at);
CREATE INDEX idx_list_items_pull ON list_items (firebase_id, server_updated_at);
CREATE INDEX idx_list_items_list ON list_items (list_id);
```

Toda consulta y escritura de usuario filtra por el `firebase_id` del token verificado. `server_updated_at` y `firebase_id` nunca se aceptan del cliente.
