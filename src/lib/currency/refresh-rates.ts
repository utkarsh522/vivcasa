import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { exchangeRates, properties } from "@/db/schema";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";

interface ExchangeRateApiResponse {
  result?: string;
  rates?: Record<string, number>;
}

export async function refreshExchangeRates(): Promise<{
  updatedCurrencies: number;
  updatedProperties: boolean;
}> {
  const res = await fetch("https://open.er-api.com/v6/latest/USD", {
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Exchange rate feed failed (${res.status})`);
  }

  const payload = (await res.json()) as ExchangeRateApiResponse;
  if (payload.result !== "success" || !payload.rates) {
    throw new Error("Unexpected exchange rate response format");
  }

  let updatedCurrencies = 0;
  for (const code of SUPPORTED_CURRENCIES) {
    const rate = code === "USD" ? 1 : payload.rates[code];
    if (!rate || !Number.isFinite(rate) || rate <= 0) continue;

    await db
      .insert(exchangeRates)
      .values({
        baseCurrency: "USD",
        targetCurrency: code,
        rate: rate.toFixed(8),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [exchangeRates.baseCurrency, exchangeRates.targetCurrency],
        set: {
          rate: rate.toFixed(8),
          updatedAt: new Date(),
        },
      });
    updatedCurrencies += 1;
  }

  // Refresh USD price snapshots on active properties for accurate cross-currency sorting
  await db.execute(sql`
    update public.properties p
    set price_usd_snapshot = round(
      (
        p.price_minor::numeric
        / power(10, case when p.currency_code = 'JPY' then 0 else 2 end)
      ) / er.rate * 100
    )::bigint
    from public.exchange_rates er
    where er.base_currency = 'USD'
      and er.target_currency = p.currency_code
      and er.rate > 0
      and p.status = 'active'
  `);

  // Ensure properties priced directly in USD are exact
  await db
    .update(properties)
    .set({ priceUsdSnapshot: sql`${properties.priceMinor}` })
    .where(eq(properties.currencyCode, "USD"));

  return { updatedCurrencies, updatedProperties: true };
}
