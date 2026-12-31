export type AreaUnit = "sqft" | "sqm";

const SQFT_PER_SQM = 10.7639104167;

export function toSqm(value: number, fromUnit: AreaUnit): number {
  return fromUnit === "sqm" ? value : value / SQFT_PER_SQM;
}

export function fromSqm(sqm: number, toUnit: AreaUnit): number {
  return toUnit === "sqm" ? sqm : sqm * SQFT_PER_SQM;
}

export function formatArea(
  sqm: number | string,
  unit: AreaUnit,
  locale = "en-US",
): string {
  const numericSqm = typeof sqm === "string" ? Number(sqm) : sqm;
  const converted = fromSqm(numericSqm, unit);
  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  }).format(converted);
  return `${formatted} ${unit === "sqm" ? "m²" : "sq ft"}`;
}
