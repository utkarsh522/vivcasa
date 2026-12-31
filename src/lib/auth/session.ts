import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { profiles, type Profile } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/utils";

export async function getCurrentUser() {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  try {
    const [profile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, user.id))
      .limit(1);

    return profile ?? null;
  } catch (err) {
    console.error("[auth] failed to load profile from DB:", err);
    return null;
  }
}

export async function requireAuth(nextPath = "/dashboard/settings") {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return user;
}

export async function requireVerifiedPhone(nextPath = "/dashboard/settings") {
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  if (!profile.phoneVerifiedAt) {
    redirect(
      `/dashboard/settings?verifyPhone=1&next=${encodeURIComponent(nextPath)}`,
    );
  }
  return profile;
}

export async function requireAdmin() {
  const profile = await getCurrentProfile();
  if (!profile || !profile.isAdmin) {
    redirect("/");
  }
  return profile;
}
