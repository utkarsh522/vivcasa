import { NextRequest, NextResponse } from "next/server";
import { getGeocoder } from "@/lib/providers/geocoder";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (query.length < 2 || query.length > 160) {
    return NextResponse.json(
      { results: [], error: query.length < 2 ? "Query too short" : "Query too long" },
      { status: 400 },
    );
  }

  try {
    const geocoder = getGeocoder();
    const results = await geocoder.search(query, 5);
    return NextResponse.json(
      { results },
      {
        headers: {
          "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
        },
      },
    );
  } catch (err) {
    console.error("[geocode] lookup failed:", err);
    return NextResponse.json(
      { results: [], error: "Geocoding lookup failed" },
      { status: 502 },
    );
  }
}
