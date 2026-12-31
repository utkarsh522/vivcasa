import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/utils";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "vivcasa",
    phase: 1,
    supabaseConfigured: isSupabaseConfigured(),
    timestamp: new Date().toISOString(),
  });
}
