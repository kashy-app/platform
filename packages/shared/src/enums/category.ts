export const ITEM_CATEGORY = {
  MARKETS: 'MARKETS',
  BUTCHER: 'BUTCHER',
  PRODUCE: 'PRODUCE',
  CLEANING: 'CLEANING',
  PHARMACY: 'PHARMACY',
  AUTO_PARTS: 'AUTO_PARTS',
  CLOTHING: 'CLOTHING',
  OTHER: 'OTHER',
} as const;

export type ItemCategory = (typeof ITEM_CATEGORY)[keyof typeof ITEM_CATEGORY];

export const CATEGORY_LABELS: Record<ItemCategory, string> = {
  MARKETS: 'Supermercado',
  BUTCHER: 'Carnicería',
  PRODUCE: 'Frutas y verduras',
  CLEANING: 'Limpieza',
  PHARMACY: 'Farmacia',
  AUTO_PARTS: 'Repuestos',
  CLOTHING: 'Ropa',
  OTHER: 'Otros',
};
