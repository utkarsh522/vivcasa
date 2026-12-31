import Link from "next/link";
import { count, eq } from "drizzle-orm";
import { Building2, Flag, MessageSquare, ShieldCheck } from "lucide-react";
import { db } from "@/db";
import { agencies, inquiries, properties, propertyReports } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";

export default async function AdminOverviewPage() {
  await requireAdmin();

  const [activeListings, flaggedListings, openReports, pendingAgencies, totalInquiries] =
    await Promise.all([
      db.select({ value: count() }).from(properties).where(eq(properties.status, "active")),
      db.select({ value: count() }).from(properties).where(eq(properties.status, "flagged")),
      db.select({ value: count() }).from(propertyReports).where(eq(propertyReports.status, "open")),
      db.select({ value: count() }).from(agencies).where(eq(agencies.verificationStatus, "pending")),
      db.select({ value: count() }).from(inquiries),
    ]);

  const cards = [
    { label: "Active listings", value: Number(activeListings[0]?.value ?? 0), icon: Building2 },
    { label: "Flagged listings", value: Number(flaggedListings[0]?.value ?? 0), icon: Flag },
    { label: "Open reports", value: Number(openReports[0]?.value ?? 0), icon: Flag },
    { label: "Pending agencies", value: Number(pendingAgencies[0]?.value ?? 0), icon: ShieldCheck },
    { label: "Total inquiries", value: Number(totalInquiries[0]?.value ?? 0), icon: MessageSquare },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight text-foreground">
        Admin moderation
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Platform overview, flagged listing reports, and agency verification.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-border bg-surface p-5"
          >
            <card.icon className="h-4 w-4 text-accent" />
            <p className="mt-3 text-2xl font-bold text-foreground">
              {card.value}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link
          href="/admin/reports"
          className="rounded-2xl border border-border bg-surface p-6 transition hover:border-accent/40 hover:shadow-sm"
        >
          <h2 className="text-lg font-semibold text-foreground">
            Reports moderation queue →
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Review flagged listings, restore legitimate homes, or remove fraud.
          </p>
        </Link>

        <Link
          href="/admin/agencies"
          className="rounded-2xl border border-border bg-surface p-6 transition hover:border-accent/40 hover:shadow-sm"
        >
          <h2 className="text-lg font-semibold text-foreground">
            Agency verification queue →
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Verify or reject real estate agencies requesting verified badges.
          </p>
        </Link>
      </div>
    </div>
  );
}
