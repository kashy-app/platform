export const CURRENCY = {
  USD: 'USD',
  VES: 'VES',
} as const;
export type Currency = (typeof CURRENCY)[keyof typeof CURRENCY];

export const EXCHANGE_RATE_SOURCE = {
  DOLARAPI: 'DOLARAPI',
  MANUAL: 'MANUAL',
} as const;

export type ExchangeRateSource =
  (typeof EXCHANGE_RATE_SOURCE)[keyof typeof EXCHANGE_RATE_SOURCE];
