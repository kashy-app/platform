import type { Currency } from '../enums/currency';
import type { ListStatus, SyncStatus } from '../enums/status';

export interface ShoppingList {
  /** UUID v4 */
  id: string;
  name: string;
  status: ListStatus;
  storeName: string | null;
  storeAddress: string | null;
  budgetAmount: number | null;
  budgetCurrency: Currency | null;
  exchangeRateSnapshot: number | null;
  /** ISO 8601 */
  completedAt: string | null;
  /** ISO 8601 */
  createdAt: string;
  /** ISO 8601 */
  updatedAt: string;
  /** ISO 8601 */
  deletedAt: string | null;
  syncStatus: SyncStatus;
}
