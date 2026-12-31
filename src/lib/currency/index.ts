export const SUPPORTED_CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "INR",
  "AED",
  "CAD",
  "AUD",
  "SGD",
  "JPY",
] as const;

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number];

const CURRENCY_DECIMALS: Record<CurrencyCode, number> = {
  USD: 2,
  EUR: 2,
  GBP: 2,
  INR: 2,
  AED: 2,
  CAD: 2,
  AUD: 2,
  SGD: 2,
  JPY: 0,
};

export function getCurrencyDecimals(code: string): number {
  return CURRENCY_DECIMALS[code as CurrencyCode] ?? 2;
}

export function toMinorUnits(majorAmount: number, currencyCode: string): bigint {
  const decimals = getCurrencyDecimals(currencyCode);
  return BigInt(Math.round(majorAmount * 10 ** decimals));
}

export function fromMinorUnits(minorAmount: bigint | number, currencyCode: string): number {
  const decimals = getCurrencyDecimals(currencyCode);
  return Number(minorAmount) / 10 ** decimals;
}

export function formatMoney(
  minorAmount: bigint | number,
  currencyCode: string,
  locale = "en-US",
): string {
  const major = fromMinorUnits(minorAmount, currencyCode);
  const decimals = getCurrencyDecimals(currencyCode);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currencyCode,
    maximumFractionDigits: decimals === 0 ? 0 : major % 1 === 0 ? 0 : decimals,
  }).format(major);
}

/**
 * Converts a minor-unit amount between currencies using USD-based exchange rates.
 * `ratesFromUsd` maps target currency code -> units of target per 1 USD.
 */
export function convertCurrencyMinor(
  minorAmount: bigint | number,
  fromCurrency: string,
  toCurrency: string,
  ratesFromUsd: Record<string, number>,
): bigint {
  if (fromCurrency === toCurrency) return BigInt(minorAmount);
  const fromRate = ratesFromUsd[fromCurrency];
  const toRate = ratesFromUsd[toCurrency];
  if (!fromRate || !toRate) {
    throw new Error(`Missing exchange rate for ${fromCurrency} -> ${toCurrency}`);
  }
  const majorFrom = fromMinorUnits(minorAmount, fromCurrency);
  const majorUsd = majorFrom / fromRate;
  const majorTo = majorUsd * toRate;
  return toMinorUnits(majorTo, toCurrency);
}
