# Kashy V1 — Product Requirements Document (PRD)

**Versión:** 1.0 (MVP)  
**Repositorio:** `kashy-app/platform` (monorepo con `pnpm` workspaces)  
**Enfoque:** Offline-first · Doble moneda (`USD` / `VES`) · Historial y control de presupuesto

---

## 1. Objetivo del MVP (V1)

Permitir que cualquier usuario planifique su lista de compras en casa, controle el gasto real en el comercio en **dólares (`$`) o bolívares (`Bs`)** sin depender de conexión a internet, y conserve el historial de sus compras (incluyendo productos faltantes y el local donde compró).

---

## 2. Arquitectura y Stack Técnico

- **Monorepo (`pnpm` workspaces):**
  - `apps/mobile`: React Native + Expo Router + TanStack Query + `expo-sqlite` + `expo-crypto` (`UUID v4`).
  - `apps/api`: Node.js + TypeScript + NestJS + PostgreSQL + Firebase Admin SDK.
  - `packages/shared`: Enums en `UPPERCASE`, `CATEGORY_LABELS` en español, tipos e interfaces de contrato compartidos.
- **Autenticación:** Firebase Auth (email/password). El acceso como invitado funciona offline sin bloquear el uso principal.
- **Tasa de cambio:** DolarApi (`USD/VES`) con caché local en `expo-sqlite` y fallback/edición manual.
- **Identificadores:** Todas las entidades sincronizables usan `UUID v4` generado en cliente y `updated_at` en formato ISO 8601, además de `deleted_at` (ISO 8601, `nullable`) para borrado lógico.

---

## 3. Enums y Estados (`UPPERCASE` en BD / español en UI)

### Estado de lista (`LIST_STATUS`)

- `DRAFT` (**Borrador**): Lista recién creada o clonada; ningún ítem ha salido de `PENDING`.
- `ACTIVE` (**Activa**): El primer ítem ya fue resuelto (`PURCHASED`, `UNAVAILABLE` o `DEFERRED`).
- `COMPLETED` (**Completada**): Cierre automático cuando no quedan ítems en `PENDING`. Congela `completed_at` y `exchange_rate_snapshot`.

### Estado de ítem (`ITEM_STATUS`)

- `PENDING` (**Pendiente**): Por revisar en el comercio.
- `PURCHASED` (**Comprado**): Agregado al carrito / comprado.
- `UNAVAILABLE` (**"No hay"**): No se encontró o no estaba disponible en el local.
- `DEFERRED` (**"No alcanzó"**): Se dejó para después por presupuesto o decisión.

### Estado de sincronización (`SYNC_STATUS`)

- `PENDING`: Creado o modificado localmente, pendiente de enviar a la API.
- `SYNCED`: Confirmado por el servidor.
- `FAILED`: Error al sincronizar; conserva el cambio para reintento.

---

## 4. Pantallas del MVP (6 pantallas)

1. **`01_Lista_Actual` (`apps/mobile/app/index.tsx`)**
   - Barra fija **`Precio x $`**: tasa activa `USD/VES`, origen (`DolarApi` / `Manual`), fecha de actualización, botón refrescar y edición manual (`> 0`).
   - Presupuesto opcional y editable (`USD` o `VES`) con barra de progreso y alertas visuales al **80%** (advertencia) y **> 100%** (exceso).
   - Listado de ítems agrupados/etiquetados por categoría (`CATEGORY_LABELS`), mostrando cantidad, estado y precio (con moneda original + equivalente convertido).
   - Acción/indicador de **guardar borrador (`DRAFT`)** y campo opcional de comercio (`store_name`) antes de ir al local.
   - Modal/Bottom Sheet para agregar y editar ítems.
   - Bottom Sheet de **cambio de estado del ítem** (`Comprado`, `No hay`, `No alcanzó`, `Pendiente`).
   - Bottom Sheet único de **lista completada** (se dispara al pasar a `COMPLETED`).

2. **`02_Mis_Listas` (`apps/mobile/app/lists.tsx`)**
   - Pestañas **Activas** (`DRAFT` / `ACTIVE`) y **Completadas** (`COMPLETED`).
   - Tarjeta de lista `COMPLETED`: nombre, fecha, `store_name` y `store_address` (si existen), total congelado (`USD`/`VES` con `exchange_rate_snapshot`) y conteo rápido (ej. _8 comprados · 1 no hay · 1 no alcanzó_).
   - Acciones en listas completadas: **Duplicar lista** y **Rescatar faltantes** (condicional).
   - Gestión general: crear, abrir, renombrar y eliminar con confirmación.
   - Aviso/bloqueo de **límite de 3 listas `COMPLETED` para usuarios invitados** con CTA hacia Login/Registro (ver §5.5).

3. **`03_Login` (`apps/mobile/app/(auth)/login.tsx`)**
   - Inicio de sesión con correo y contraseña, enlace a registro, enlace a recuperar contraseña y opción de continuar como invitado.

4. **`04_Registro` (`apps/mobile/app/(auth)/register.tsx`)**
   - Creación de cuenta con validaciones claras en español y retorno a login/app.

5. **`05_Recuperar_Contrasena` (`apps/mobile/app/(auth)/forgot-password.tsx`)**
   - Envío de correo de restablecimiento vía Firebase Auth con confirmación.

6. **`06_Perfil` (`apps/mobile/app/profile.tsx`)**
   - **Variante Invitado:** beneficios de crear cuenta, resumen del límite de 3 listas `COMPLETED` y CTA a Login/Registro.
   - **Variante Autenticado:** datos de perfil (`GET /me`), moneda preferida (`PATCH /me`), estado de última sincronización + cambios `PENDING`, botón manual de sincronizar y cierre de sesión (sin borrar datos locales salvo confirmación explícita).

---

## 5. Reglas de Negocio Clave

### 5.1 Doble moneda por ítem (`USD` / `VES`)

- Al agregar o editar el precio de un ítem (campo opcional), el usuario elige la moneda con un selector compacto: **`$` (`USD`)** o **`Bs` (`VES`)**.
- `original_amount` es el precio **por unidad**; el total de línea es `original_amount × quantity`.
- Se persisten solo `original_amount` y `original_currency`. El monto convertido **no se persiste**: se calcula al vuelo con la tasa activa mientras la lista está abierta y, en `COMPLETED`, con `exchange_rate_snapshot` (queda congelado). Si el snapshot es `null`, se muestran solo subtotales por moneda original, sin equivalente.
- Debajo del input se muestra la **vista previa de conversión en vivo** usando la tasa activa:
  - Input en `$` → `≈ Bs. X.XXX,XX`
  - Input en `Bs` → `≈ $X,XX`
- En la tarjeta del ítem se destaca el precio en su **moneda original** y como texto secundario su equivalente en la otra moneda.

### 5.2 Tasa de cambio y presupuesto

- Al abrir la app con conexión se consulta **DolarApi** con timeout controlado y se guarda en `expo-sqlite`.
- Sin conexión o ante error, se usa la última tasa guardada sin bloquear la UI.
- El usuario puede sobrescribir la tasa manualmente. En V1 hay **una sola tasa activa global**; la manual se mantiene hasta que el usuario pulse refrescar (la consulta automática a DolarApi no la pisa).
- El presupuesto es opcional; si no se define, se muestra únicamente el total sin barra ni alertas.
- Totales y presupuesto suman los ítems `PURCHASED` y `PENDING` con precio; excluyen `UNAVAILABLE`, `DEFERRED` y borrados.

### 5.3 Ciclo de vida automático y datos del comercio

- **No existe un botón obligatorio para "finalizar".**
- `DRAFT` → `ACTIVE`: ocurre cuando el primer ítem cambia fuera de `PENDING`.
- `ACTIVE` → `COMPLETED`: ocurre automáticamente cuando quedan **0 ítems en `PENDING`**, guardando `completed_at` y congelando `exchange_rate_snapshot`. Requiere **mínimo 1 ítem** (una lista vacía no se autocompleta); si nunca hubo tasa registrada, `exchange_rate_snapshot` queda en `null`.
- `ACTIVE` → `DRAFT`: ocurre cuando todos los ítems vuelven a `PENDING`, venga o no la lista de `COMPLETED`.
- Si se agrega un ítem nuevo o uno vuelve a `PENDING`, la lista `COMPLETED` pasa a `ACTIVE` (o a `DRAFT` si no queda ningún ítem resuelto) y se limpian `completed_at = null` y `exchange_rate_snapshot = null`.
- **Comercio (`store_name` y `store_address`, ambos `nullable`):**
  - En `DRAFT`, el usuario puede indicar opcionalmente `store_name` (dónde planea comprar).
  - Al pasar a `COMPLETED`, se abre **un solo Bottom Sheet de cierre** con:
    - Resumen (`USD`/`VES`, `exchange_rate_snapshot`, conteo de ítems).
    - Input `Nombre del local` (**precargado** con `store_name` si se escribió en `DRAFT`).
    - Input `Dirección / Ubicación` (`store_address`, opcional).
    - Botón primario: **`Guardar local`**.
    - Botón secundario: **`Omitir por ahora`**.
    - Botón condicional (solo si hay ítems `UNAVAILABLE` o `DEFERRED`): **`Rescatar faltantes`**.
    - Acceso a `02_Mis_Listas`.

### 5.4 Clonado y rescate de faltantes

- **`Duplicar lista`**: crea una nueva lista en `DRAFT` con **todos** los ítems reseteados a `PENDING` y nuevos `UUID v4`.
- **`Rescatar faltantes`**: visible solo cuando existen ítems `UNAVAILABLE` o `DEFERRED`. Crea una nueva lista en `DRAFT` únicamente con esos ítems reiniciados a `PENDING`.
- En ambos casos, la lista original `COMPLETED` permanece intacta.

### 5.5 Invitado, Auth y Migración

- Invitado: uso completo de Pantallas 1 y 2 offline, con tope de **3 listas `COMPLETED`**. Al alcanzarlo, no puede crear, duplicar ni rescatar listas hasta iniciar sesión o registrarse (se muestra el CTA de Login/Registro). Las listas en curso se pueden seguir resolviendo y cierran automáticamente. Eliminar o reabrir una lista `COMPLETED` libera cupo.
- Autenticado: límite desbloqueado. Al iniciar sesión por primera vez desde invitado, las listas e ítems locales se asocian al `firebase_id` y se encolan para `POST /sync/push`.

---

## 6. Offline-First y Sincronización

- La app lee y escribe primero en **`expo-sqlite`**. Cada mutación marca `sync_status = 'PENDING'` y actualiza `updated_at`.
- **`POST /sync/push`**: idempotente por `UUID v4`, valida el token de Firebase y ejecuta _upsert_ transaccional validando pertenencia por `firebase_id`.
- **`GET /sync/pull?since=<ISO>`**: retorna únicamente registros del usuario modificados después de `since`, incluidos los que tienen `deleted_at` (_tombstones_) para propagar borrados. El filtro usa la marca de tiempo del **servidor** (`server_updated_at`, asignada en el push), no el reloj del cliente, para no perder cambios offline subidos tarde.
- **Borrado lógico**: eliminar asigna `deleted_at`, actualiza `updated_at` y marca `sync_status = 'PENDING'`; la UI oculta esos registros.
- **Conflictos**: _last-write-wins_ por `updated_at`, sin sobrescribir cambios locales `PENDING` más recientes.
- **Disparadores**: apertura de app con conexión, regreso de segundo plano y botón manual en Perfil.

---

## 7. Fuera de Alcance V1 (Backlog V2)

- Generación automática de menús y listas de compra según tienda, cantidad de personas y presupuesto usando precios aportados por usuarios.
- Mapas interactivos o geolocalización GPS obligatoria.
- Múltiples tasas de cambio por ítem dentro de una misma lista.
- Analíticas o gráficas históricas avanzadas.
