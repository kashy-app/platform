import type { ExchangeRateSource } from '../enums/currency';

/** Tasa activa USD/VES */
export interface ExchangeRate {
  /** Bolívares por 1 USD */
  rate: number;
  source: ExchangeRateSource;
  /** ISO 8601 */
  updatedAt: string;
}
