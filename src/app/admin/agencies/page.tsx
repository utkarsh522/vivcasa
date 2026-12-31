import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { db } from "@/db";
import { agencies } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";
import { AdminAgencyActions } from "@/components/admin-agency-actions";

export default async function AdminAgenciesPage() {
  await requireAdmin();

  const rows = await db
    .select()
    .from(agencies)
    .where(eq(agencies.verificationStatus, "pending"))
    .orderBy(desc(agencies.createdAt));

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
        Pending agency verifications ({rows.length})
      </h1>

      {rows.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center">
          <ShieldCheck className="h-8 w-8 text-accent" />
          <p className="mt-3 text-base font-semibold text-foreground">
            All caught up
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            No pending agency applications right now.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {rows.map((agency) => (
            <div
              key={agency.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 sm:flex-row sm:items-center"
            >
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  {agency.name}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Country: {agency.countryCode.trim()}
                  {agency.licenseNumber ? ` · License: ${agency.licenseNumber}` : ""}
                </p>
                {agency.websiteUrl && (
                  <a
                    href={agency.websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block text-xs font-medium text-accent hover:underline"
                  >
                    {agency.websiteUrl}
                  </a>
                )}
              </div>

              <AdminAgencyActions agencyId={agency.id} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
