import type { ListItem } from './list-item';
import type { ShoppingList } from './shopping-list';

/** `syncStatus` es local del cliente: no viaja por la red. */
export type SyncShoppingList = Omit<ShoppingList, 'syncStatus'>;
export type SyncListItem = Omit<ListItem, 'syncStatus'>;

/** Body de `POST /sync/push` */
export interface SyncPushPayload {
  lists: SyncShoppingList[];
  items: SyncListItem[];
}

/** Query de `GET /sync/pull` */
export interface SyncPullQuery {
  /** ISO 8601: el `serverUpdatedAt` de la respuesta anterior */
  since?: string;
}

/** Respuesta de `GET /sync/pull`; incluye tombstones (`deletedAt` no nulo). */
export interface SyncPullResponse {
  lists: SyncShoppingList[];
  items: SyncListItem[];
  /** Cursor del servidor (ISO 8601) a enviar como próximo `since` */
  serverUpdatedAt: string;
}
