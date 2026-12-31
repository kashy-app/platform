# Kashy V1 — Contrato de API REST

Fuente de verdad del producto: [kashy_v1_prd.md](kashy_v1_prd.md). Tablas: [database-schema.md](database-schema.md). Tipos: `@kashy/shared`; las clases DTO decoradas que los implementan viven en `apps/api`.

## 1. Generalidades

- JSON en `UTF-8`, propiedades en `camelCase`, enums en `UPPERCASE`.
- Fechas ISO 8601. La API responde en UTC con milisegundos (`2026-03-01T14:05:09.123Z`) y en el body acepta fecha y hora completas con zona (`Z` o `±HH:mm`) y hasta 3 decimales.
- Toda ruta, salvo `GET /health`, exige:

  ```http
  Authorization: Bearer <Firebase ID Token>
  ```

- El `firebase_id` sale siempre del token verificado, nunca del body, query o ruta.
- `ValidationPipe` con `whitelist` y `forbidNonWhitelisted`: una propiedad desconocida (por ejemplo `syncStatus` o `firebaseId`) produce `400`.

| Método  | Ruta         | Auth | Éxito |
| ------- | ------------ | ---- | ----- |
| `GET`   | `/health`    | No   | `200` |
| `GET`   | `/me`        | Sí   | `200` |
| `PATCH` | `/me`        | Sí   | `200` |
| `POST`  | `/sync/push` | Sí   | `204` |
| `GET`   | `/sync/pull` | Sí   | `200` |

Las listas e ítems se crean, editan y borran solo a través de sync; no hay CRUD REST. La API no calcula totales ni conversiones.

## 2. Errores

Formato estándar de NestJS. `message` es texto o arreglo de textos.

```json
{
  "statusCode": 400,
  "message": ["lists.0.name should not be empty"],
  "error": "Bad Request"
}
```

| Código | Cuándo                                                                |
| ------ | --------------------------------------------------------------------- |
| `400`  | Payload o query inválidos, o `id` repetido dentro de un mismo arreglo |
| `401`  | Token ausente, inválido o vencido                                     |
| `409`  | Push con un `id` o `listId` que no está disponible para la cuenta     |
| `413`  | Body mayor al límite                                                  |
| `500`  | Error interno                                                         |

## 3. `GET /health`

Público.

```json
{ "status": "ok" }
```

## 4. Perfil

`@kashy/shared` todavía no tiene tipos de perfil. Este es el payload propuesto; los tipos se añadirán en un issue posterior.

```ts
interface UserProfile {
  firebaseId: string;
  email: string | null; // del token; no se guarda en la BD
  preferredCurrency: Currency;
}

interface UpdateProfilePayload {
  preferredCurrency: Currency;
}
```

- `GET /me` → `200 UserProfile`. Si la cuenta no tiene fila en `users`, se crea con `preferredCurrency: "USD"`.
- `PATCH /me` con `UpdateProfilePayload` → `200 UserProfile`.

```json
{
  "firebaseId": "a1B2c3",
  "email": "ana@example.com",
  "preferredCurrency": "VES"
}
```

El estado de la última sincronización y el conteo de cambios `PENDING` son datos locales del cliente.

## 5. `POST /sync/push`

Body: `SyncPushPayload`. Todos los campos son obligatorios; los que admiten nulo se envían como `null`. Los arreglos pueden estar vacíos y el envío puede ser parcial (solo lo modificado).

```json
{
  "lists": [
    {
      "id": "7b0c3c9e-5a1d-4f6e-9b7a-2f4d8c1e6a90",
      "name": "Mercado semanal",
      "status": "ACTIVE",
      "storeName": null,
      "storeAddress": null,
      "budgetAmount": 50,
      "budgetCurrency": "USD",
      "exchangeRateSnapshot": null,
      "completedAt": null,
      "createdAt": "2026-03-01T14:00:00.000Z",
      "updatedAt": "2026-03-01T14:05:09.123Z",
      "deletedAt": null
    }
  ],
  "items": [
    {
      "id": "c2a9f5d4-8e3b-4a71-bf0d-91c6e4a7b325",
      "listId": "7b0c3c9e-5a1d-4f6e-9b7a-2f4d8c1e6a90",
      "name": "Harina",
      "quantity": 2,
      "category": "MARKETS",
      "status": "PURCHASED",
      "originalAmount": 1.2,
      "originalCurrency": "USD",
      "createdAt": "2026-03-01T14:01:00.000Z",
      "updatedAt": "2026-03-01T14:05:09.123Z",
      "deletedAt": null
    }
  ]
}
```

Respuesta: `204` sin cuerpo.

### 5.1 Validación

Los DTO no pueden ser más débiles que los `CHECK` de la BD:

- UUID v4 y enums de `@kashy/shared`.
- `name`: no vacío después de `trim`, máximo 120 caracteres.
- `storeName`: máximo 120 caracteres. `storeAddress`: máximo 250.
- `budgetAmount`: `null` o mayor que `0`.
- Ningún texto admite el carácter `\u0000`.
- Fechas ISO 8601 completas con zona.
- Números dentro de los mínimos y máximos de [database-schema.md](database-schema.md) §1, con máximo 3 decimales en `quantity`, 2 en montos y 8 en la tasa.
- Monto y moneda ambos nulos o ambos presentes.
- `completedAt` presente si y solo si `status = COMPLETED`; `exchangeRateSnapshot` nulo si no está `COMPLETED`.

### 5.2 Transacción

Todo el push ocurre en **una transacción**:

1. **Bloqueo y marca del servidor**, en una sola sentencia. Deja bloqueada la fila de la cuenta (los push quedan en serie) y devuelve una marca estrictamente creciente, única para todo el push:

   ```sql
   INSERT INTO users (firebase_id, last_server_updated_at)
   VALUES ($1, date_trunc('milliseconds', clock_timestamp()))
   ON CONFLICT (firebase_id) DO UPDATE
   SET last_server_updated_at = GREATEST(
     date_trunc('milliseconds', clock_timestamp()),
     users.last_server_updated_at + interval '1 millisecond')
   RETURNING last_server_updated_at;
   ```

2. **Upsert de `lists`** por `id`. Cada fila escrita recibe la marca en `server_updated_at`.

   ```sql
   -- La cláusula WHERE es la misma para list_items.
   INSERT INTO shopping_lists (...) VALUES (...)
   ON CONFLICT (id) DO UPDATE SET ...
   WHERE shopping_lists.firebase_id = EXCLUDED.firebase_id
     AND EXCLUDED.updated_at > shopping_lists.updated_at;
   ```

3. **Listas propias.** Con los `id` de `lists` y los `listId` de `items`:

   ```sql
   SELECT id FROM shopping_lists WHERE firebase_id = $1 AND id = ANY($2);
   ```

   Se rechazan las listas del payload que no aparezcan y los ítems cuyo `listId` no aparezca.

4. **Upsert de `items`**, solo los que tienen un `listId` válido.
5. **Ítems propios:** el mismo `SELECT` sobre `list_items` con los `id` enviados en el paso 4; se rechazan los que no aparezcan.
6. Si hay algún rechazo: `ROLLBACK` y `409` (sección 5.4).
7. **Corrección de estado** (sección 5.5).

`createdAt` y `listId` son **inmutables**: una actualización no los cambia.

### 5.3 Idempotencia y conflictos (last-write-wins)

- Un registro entrante con `updatedAt` **menor o igual** al guardado se ignora sin error y no cambia `server_updated_at`. La respuesta sigue siendo `204`.
- Reenviar el mismo payload no altera los datos.
- El cliente que envió un registro viejo recibe la versión ganadora en su siguiente pull.
- Un registro viejo (propio) responde `204`; uno ajeno, `409`. Los pasos 3 y 5 los distinguen consultando solo filas de la cuenta, y evitan que la FK produzca un `500`.
- **Limitación aceptada:** con last-write-wins, una edición posterior hecha en otro dispositivo (con `deletedAt: null`) puede revivir una lista borrada.

### 5.4 Registros ajenos

Si un `id` ya pertenece a otra cuenta, o el `listId` de un ítem no es una lista de la cuenta (ni viene en el mismo push), **se revierte todo el push** con `409`. El registro ajeno no se lee ni se modifica.

`message` identifica cada registro rechazado:

```json
{
  "statusCode": 409,
  "message": ["items.c2a9f5d4-8e3b-4a71-bf0d-91c6e4a7b325"],
  "error": "Conflict"
}
```

Los ítems de una lista rechazada se reportan también. Reintento del cliente: sección 7.1.

### 5.5 Estado `COMPLETED`

El payload puede ser parcial, así que el servidor valida **después** de los upserts, contra lo que quedó en la BD. Revisa las listas tocadas por el push (por la lista o por sus ítems) con `status = 'COMPLETED'` y `deleted_at IS NULL`.

Si una no tiene ítems vivos (`deleted_at IS NULL`) o alguno está en `PENDING`, **no se rechaza**, se corrige:

- `status` = `ACTIVE` si hay algún ítem vivo resuelto; si no, `DRAFT`.
- `completed_at` y `exchange_rate_snapshot` = `null`.
- `server_updated_at` = la marca del mismo push (`updated_at` no cambia).

Las listas borradas (_tombstones_) no se tocan. El cliente recibe la corrección en el siguiente pull.

### 5.6 Tamaño

El límite de body es de 1 MB. Si hay más cambios, el cliente los divide en varios push, sin separar una lista de sus ítems pendientes. Una lista con todos sus ítems siempre cabe: el texto tiene longitud máxima (§5) y el cliente admite hasta 500 ítems por lista, incluidos los borrados. Cada push es idempotente y atómico por separado.

## 6. `GET /sync/pull?since=<cursor>`

Query: `SyncPullQuery`. `since` es el `serverUpdatedAt` de la respuesta anterior; si se omite, se devuelve todo. Exige el formato completo `YYYY-MM-DDTHH:mm:ss.sssZ`; cualquier otro produce `400`.

Respuesta `200`: `SyncPullResponse`, con la misma forma de `lists` e `items` del push. Sin paginación.

```json
{
  "lists": [],
  "items": [],
  "serverUpdatedAt": "2026-03-01T14:05:10.000Z"
}
```

### 6.1 Cursor

En una transacción `REPEATABLE READ` de solo lectura:

- `serverUpdatedAt` = `users.last_server_updated_at` de la cuenta (`1970-01-01T00:00:00.000Z` si no hay fila).
- `lists` e `items` = filas de la cuenta con `server_updated_at > since` (estricto), incluidos los _tombstones_.

No se pierden filas: el bloqueo del push hace que el orden de commit de una cuenta coincida con el de sus marcas, y la lectura usa una sola foto. Todo lo que no esté en esa foto tendrá una marca mayor que el cursor devuelto. La precisión es de milisegundos en la BD y en el cursor, por lo que `>` es exacto.

## 7. Ciclo de sincronización del cliente

Disparadores: PRD §6. Solo corre un ciclo a la vez, y solo con sesión iniciada.

Toda lectura y escritura local filtra por el `firebase_id` de la sesión ([database-schema.md](database-schema.md) §3).

1. **Push** de las listas de la cuenta (y sus ítems) con `sync_status` `PENDING` o `FAILED`. `syncStatus` y `firebaseId` no se envían.
2. Tras `204`, marcar `SYNCED` **solo si el registro no cambió durante el vuelo**:

   ```sql
   UPDATE list_items SET sync_status = 'SYNCED'
   WHERE id = ? AND updated_at = ? -- updated_at enviado
     AND list_id IN (SELECT id FROM shopping_lists WHERE firebase_id = ?);
   ```

   Si cambió, sigue `PENDING` y va en el siguiente ciclo.

3. **Pull** con el cursor guardado. En una transacción local, aplicar `lists` antes que `items`:
   - Registro inexistente o `SYNCED`: se guarda el del servidor y queda `SYNCED`.
   - Registro `PENDING` o `FAILED` con `updatedAt` local mayor: se conserva el local.
   - Registro `PENDING` o `FAILED` con `updatedAt` local menor o igual: gana el servidor y queda `SYNCED`.
   - Se escribe con `INSERT ... ON CONFLICT (id) DO UPDATE`. **Prohibido `INSERT OR REPLACE`**: borra la fila y, por el `ON DELETE CASCADE`, los ítems de la lista.
   - Las listas recibidas se guardan con el `firebase_id` de la sesión.
4. Guardar el nuevo cursor y `last_synced_at` en la misma transacción.
5. **Reevaluar el ciclo de vida** (PRD §5.3) de las listas afectadas no borradas; por ejemplo, una `ACTIVE` que quedó sin ítems `PENDING` pasa a `COMPLETED`. Cada cambio es una mutación local normal (`PENDING`, nuevo `updated_at`).

### 7.1 Fallas del push

| Falla      | Cliente                                                    |
| ---------- | ---------------------------------------------------------- |
| Red, `5xx` | Deja todo como está y reintenta en el siguiente disparador |
| `401`      | Renueva el token y reintenta una vez                       |
| `400`, `409` | Aísla los rechazados y reenvía el resto (ver abajo)      |
| `413`      | Divide el envío (sección 5.6)                              |

- `message` identifica los rechazados: `lists.<uuid>` / `items.<uuid>` en el `409`; el índice en el arreglo enviado (`lists.0.…`) en el `400`.
- Los rechazados quedan `FAILED`.
- En ese ciclo, si se rechaza un ítem se retienen también su lista y todos los ítems de ella; si se rechaza una lista, se retienen sus ítems. Los retenidos que no fueron rechazados siguen `PENDING`.
- El resto se reenvía en el mismo ciclo. Así un registro inválido no bloquea las demás listas.
- Si `message` no identifica ningún registro, se marca `FAILED` todo lo enviado y el ciclo termina el push.
