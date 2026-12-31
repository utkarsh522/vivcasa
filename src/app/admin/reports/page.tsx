import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { ArrowLeft, Flag } from "lucide-react";
import { db } from "@/db";
import { properties, propertyReports } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";
import { AdminReportActions } from "@/components/admin-report-actions";

export default async function AdminReportsPage() {
  await requireAdmin();

  const rows = await db
    .select({
      reportId: propertyReports.id,
      reason: propertyReports.reason,
      details: propertyReports.details,
      reportStatus: propertyReports.status,
      createdAt: propertyReports.createdAt,
      propertyId: properties.id,
      propertyTitle: properties.title,
      propertySlug: properties.slug,
      propertyStatus: properties.status,
      city: properties.city,
      countryCode: properties.countryCode,
    })
    .from(propertyReports)
    .innerJoin(properties, eq(propertyReports.propertyId, properties.id))
    .where(eq(propertyReports.status, "open"))
    .orderBy(desc(propertyReports.createdAt));

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/admin"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Admin
      </Link>

      <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground">
        Open reports ({rows.length})
      </h1>

      {rows.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center">
          <Flag className="h-8 w-8 text-accent" />
          <p className="mt-3 text-base font-semibold text-foreground">
            Queue is clear
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            No open property reports right now.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {rows.map((row) => (
            <div
              key={row.reportId}
              className="rounded-2xl border border-border bg-surface p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-red-700">
                      {row.reason}
                    </span>
                    <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium capitalize text-muted-foreground">
                      Listing: {row.propertyStatus}
                    </span>
                  </div>
                  <Link
                    href={`/listings/${row.propertySlug}`}
                    className="mt-1.5 block text-base font-semibold text-foreground hover:text-accent"
                  >
                    {row.propertyTitle}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {row.city}, {row.countryCode.trim()}
                  </p>
                </div>

                <AdminReportActions
                  reportId={row.reportId}
                  propertyId={row.propertyId}
                />
              </div>

              {row.details && (
                <p className="mt-3 rounded-xl bg-background p-3 text-sm text-muted-foreground">
                  {row.details}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
