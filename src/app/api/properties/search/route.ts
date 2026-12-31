import { NextRequest, NextResponse } from "next/server";
import { parseBbox, searchProperties } from "@/lib/properties/search";

const VALID_PURPOSES = new Set(["rent", "sale"]);
const VALID_TYPES = new Set(["apartment", "house", "villa", "studio"]);
const VALID_FURNISHING = new Set(["unfurnished", "semi_furnished", "furnished"]);
const VALID_SORTS = new Set(["newest", "price_asc", "price_desc"]);

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;

  const purpose = sp.get("purpose");
  const propertyType = sp.get("type");
  const furnishing = sp.get("furnishing");
  const sort = sp.get("sort");
  const bedsRaw = sp.get("beds");
  const minRaw = sp.get("minPrice");
  const maxRaw = sp.get("maxPrice");

  try {
    const result = await searchProperties({
      purpose: purpose && VALID_PURPOSES.has(purpose) ? (purpose as "rent" | "sale") : undefined,
      q: sp.get("q") ?? undefined,
      country: sp.get("country") ?? undefined,
      city: sp.get("city") ?? undefined,
      propertyType:
        propertyType && VALID_TYPES.has(propertyType)
          ? (propertyType as "apartment" | "house" | "villa" | "studio")
          : undefined,
      furnishing:
        furnishing && VALID_FURNISHING.has(furnishing)
          ? (furnishing as "unfurnished" | "semi_furnished" | "furnished")
          : undefined,
      bedrooms: bedsRaw ? Number(bedsRaw) : undefined,
      minPrice: minRaw ? Number(minRaw) : undefined,
      maxPrice: maxRaw ? Number(maxRaw) : undefined,
      sort:
        sort && VALID_SORTS.has(sort)
          ? (sort as "newest" | "price_asc" | "price_desc")
          : "newest",
      bbox: parseBbox(sp.get("bbox")),
      limit: sp.get("limit") ? Number(sp.get("limit")) : 30,
      offset: sp.get("offset") ? Number(sp.get("offset")) : 0,
    });

    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "public, max-age=15, stale-while-revalidate=60",
      },
    });
  } catch (err) {
    console.error("[properties/search] error:", err);
    return NextResponse.json(
      { items: [], total: 0, error: "Search failed" },
      { status: 500 },
    );
  }
}
