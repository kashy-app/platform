import type { ItemCategory } from '../enums/category';
import type { Currency } from '../enums/currency';
import type { ItemStatus, SyncStatus } from '../enums/status';

export interface ListItem {
  /** UUID v4 */
  id: string;
  listId: string;
  name: string;
  quantity: number;
  category: ItemCategory;
  status: ItemStatus;
  originalAmount: number | null;
  originalCurrency: Currency | null;
  /** ISO 8601 */
  createdAt: string;
  /** ISO 8601 */
  updatedAt: string;
  /** ISO 8601 */
  deletedAt: string | null;
  syncStatus: SyncStatus;
}
