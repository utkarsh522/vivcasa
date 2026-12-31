import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { properties } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/utils";

const ALLOWED_MIME_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

const signUploadSchema = z.object({
  propertyId: z.string().uuid(),
  contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  fileSize: z.number().int().positive().max(MAX_BYTES, "File must be 8 MB or smaller"),
});

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured yet." },
      { status: 503 },
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = signUploadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid upload request" },
      { status: 400 },
    );
  }

  // Verify the signed-in user owns the target property before issuing a signed URL
  const [property] = await db
    .select({ id: properties.id })
    .from(properties)
    .where(
      and(
        eq(properties.id, parsed.data.propertyId),
        eq(properties.ownerId, user.id),
      ),
    )
    .limit(1);

  if (!property) {
    return NextResponse.json(
      { error: "Property not found or access denied" },
      { status: 404 },
    );
  }

  const ext = ALLOWED_MIME_TYPES[parsed.data.contentType];
  // First path segment MUST equal auth.uid() to satisfy storage RLS policy
  const storagePath = `${user.id}/${property.id}/${crypto.randomUUID()}.${ext}`;

  const { data, error } = await supabase.storage
    .from("property-media")
    .createSignedUploadUrl(storagePath);

  if (error || !data) {
    console.error("[sign-upload] storage error:", error);
    return NextResponse.json(
      { error: error?.message ?? "Could not create signed upload URL" },
      { status: 500 },
    );
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("property-media").getPublicUrl(storagePath);

  return NextResponse.json({
    signedUrl: data.signedUrl,
    token: data.token,
    storagePath,
    publicUrl,
  });
}
