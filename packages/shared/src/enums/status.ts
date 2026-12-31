export const LIST_STATUS = {
  DRAFT: 'DRAFT',
  ACTIVE: 'ACTIVE',
  COMPLETED: 'COMPLETED',
} as const;
export type ListStatus = (typeof LIST_STATUS)[keyof typeof LIST_STATUS];

export const ITEM_STATUS = {
  PENDING: 'PENDING',
  PURCHASED: 'PURCHASED',
  UNAVAILABLE: 'UNAVAILABLE',
  DEFERRED: 'DEFERRED',
} as const;
export type ItemStatus = (typeof ITEM_STATUS)[keyof typeof ITEM_STATUS];

export const SYNC_STATUS = {
  PENDING: 'PENDING',
  SYNCED: 'SYNCED',
  FAILED: 'FAILED',
} as const;
export type SyncStatus = (typeof SYNC_STATUS)[keyof typeof SYNC_STATUS];
