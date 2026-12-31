"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { agencies, properties, propertyReports } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";

export async function moderateReportAction(
  reportId: string,
  propertyId: string,
  decision: "restore" | "remove" | "dismiss",
) {
  const admin = await requireAdmin();

  if (decision === "restore") {
    await db
      .update(properties)
      .set({ status: "active", moderationReason: null, updatedAt: new Date() })
      .where(eq(properties.id, propertyId));

    await db
      .update(propertyReports)
      .set({ status: "dismissed", resolvedBy: admin.id, updatedAt: new Date() })
      .where(eq(propertyReports.propertyId, propertyId));
  } else if (decision === "remove") {
    await db
      .update(properties)
      .set({
        status: "removed",
        moderationReason: "Removed by moderation team after report review.",
        updatedAt: new Date(),
      })
      .where(eq(properties.id, propertyId));

    await db
      .update(propertyReports)
      .set({ status: "actioned", resolvedBy: admin.id, updatedAt: new Date() })
      .where(eq(propertyReports.propertyId, propertyId));
  } else {
    await db
      .update(propertyReports)
      .set({ status: "dismissed", resolvedBy: admin.id, updatedAt: new Date() })
      .where(eq(propertyReports.id, reportId));
  }

  revalidatePath("/admin");
  revalidatePath("/admin/reports");
  revalidatePath("/explore");
}

export async function updateAgencyVerificationAction(
  agencyId: string,
  status: "verified" | "rejected",
) {
  await requireAdmin();

  await db
    .update(agencies)
    .set({ verificationStatus: status, updatedAt: new Date() })
    .where(eq(agencies.id, agencyId));

  revalidatePath("/admin");
  revalidatePath("/admin/agencies");
}
