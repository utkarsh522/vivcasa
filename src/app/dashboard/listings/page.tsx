import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import { Building2, Eye, MessageSquare, Plus } from "lucide-react";
import { db } from "@/db";
import { properties, propertyMedia } from "@/db/schema";
import { getCurrentProfile, requireAuth } from "@/lib/auth/session";
import { formatMoney } from "@/lib/currency";
import { formatArea } from "@/lib/units";
import { isDatabaseConfigured } from "@/lib/utils";
import { ListingStatusControls } from "@/components/listing-status-controls";

interface ListingsDashboardProps {
  searchParams: Promise<{ published?: string }>;
}

const STATUS_STYLES: Record<string, string> = {
  active: "bg-accent-soft text-accent",
  draft: "bg-surface-muted text-muted-foreground",
  paused: "bg-amber-50 text-amber-800",
  rented: "bg-blue-50 text-blue-700",
  sold: "bg-blue-50 text-blue-700",
  flagged: "bg-red-50 text-red-700",
  removed: "bg-red-100 text-red-800",
};

export default async function MyListingsPage({
  searchParams,
}: ListingsDashboardProps) {
  const user = await requireAuth("/dashboard/listings");
  const params = await searchParams;
  const dbReady = isDatabaseConfigured();
  const profile = dbReady ? await getCurrentProfile() : null;
  const preferredUnit = profile?.preferredAreaUnit ?? "sqft";

  const rows = dbReady
    ? await db
        .select()
        .from(properties)
        .where(eq(properties.ownerId, user.id))
        .orderBy(desc(properties.updatedAt))
    : [];

  const coverMap = new Map<string, string>();
  if (rows.length > 0) {
    const mediaRows = await db
      .select({
        propertyId: propertyMedia.propertyId,
        publicUrl: propertyMedia.publicUrl,
        isCover: propertyMedia.isCover,
      })
      .from(propertyMedia)
      .where(
        inArray(
          propertyMedia.propertyId,
          rows.map((r) => r.id),
        ),
      );

    for (const m of mediaRows) {
      if (m.isCover || !coverMap.has(m.propertyId)) {
        coverMap.set(m.propertyId, m.publicUrl);
      }
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            My listings
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage drafts, live properties, and completed rentals or sales.
          </p>
        </div>
        <Link
          href="/list-property"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover"
        >
          <Plus className="h-4 w-4" />
          <span>New listing</span>
        </Link>
      </div>

      {params.published === "1" && (
        <div className="mt-6 rounded-2xl border border-accent/30 bg-accent-soft p-4 text-sm font-medium text-accent">
          Your property is now live!
        </div>
      )}

      {!dbReady && (
        <div className="mt-6 rounded-2xl border border-warm/30 bg-warm/10 p-4 text-sm text-foreground">
          Add your Supabase database password to <code>DATABASE_URL</code> in{" "}
          <code>.env.local</code> to load your listings.
        </div>
      )}

      {rows.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center">
          <Building2 className="h-9 w-9 text-accent" />
          <p className="mt-3 text-base font-semibold text-foreground">
            No listings yet
          </p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Create your first residential rent or sale listing in a few guided
            steps.
          </p>
          <Link
            href="/list-property"
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            <Plus className="h-4 w-4" />
            <span>Create listing</span>
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-4">
          {rows.map((p) => {
            const cover = coverMap.get(p.id);
            const currency = p.currencyCode.trim();
            return (
              <div
                key={p.id}
                className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center"
              >
                <div className="h-28 w-full shrink-0 overflow-hidden rounded-xl bg-surface-muted sm:w-40">
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cover}
                      alt={p.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                      <Building2 className="h-6 w-6" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        STATUS_STYLES[p.status] ?? "bg-surface-muted text-foreground"
                      }`}
                    >
                      {p.status}
                    </span>
                    <span className="text-xs font-medium uppercase text-muted-foreground">
                      For {p.purpose} · {p.propertyType}
                    </span>
                  </div>

                  <h2 className="mt-1.5 truncate text-base font-semibold text-foreground">
                    {p.title}
                  </h2>

                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {p.locality}, {p.city}, {p.countryCode.trim()}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      {formatMoney(p.priceMinor, currency)}
                      {p.pricePeriod === "monthly"
                        ? "/mo"
                        : p.pricePeriod === "yearly"
                          ? "/yr"
                          : ""}
                    </span>
                    <span>
                      {p.bedrooms} bd · {Number(p.bathrooms)} ba ·{" "}
                      {formatArea(p.areaSqm, preferredUnit)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      {p.viewCount}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5" />
                      {p.inquiryCount}
                    </span>
                  </div>
                </div>

                <div className="sm:self-end">
                  <ListingStatusControls
                    propertyId={p.id}
                    purpose={p.purpose}
                    status={p.status}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
