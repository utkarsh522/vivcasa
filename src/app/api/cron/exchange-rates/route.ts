import { NextRequest, NextResponse } from "next/server";
import { refreshExchangeRates } from "@/lib/currency/refresh-rates";
import { isDatabaseConfigured } from "@/lib/utils";

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret === "replace-with-random-secret") return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

async function handle(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database not configured" },
      { status: 503 },
    );
  }

  try {
    const result = await refreshExchangeRates();
    return NextResponse.json({
      ok: true,
      ...result,
      refreshedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[cron/exchange-rates] error:", err);
    return NextResponse.json(
      { error: "Failed to refresh exchange rates" },
      { status: 502 },
    );
  }
}

export async function POST(request: NextRequest) {
  return handle(request);
}

export async function GET(request: NextRequest) {
  return handle(request);
}
