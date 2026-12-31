import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Calendar, Inbox, Mail, Phone, Send } from "lucide-react";
import { db } from "@/db";
import { inquiries, properties } from "@/db/schema";
import { requireAuth } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/utils";
import { InquiryStatusSelect } from "@/components/inquiry-status-select";

const STATUS_STYLE: Record<string, string> = {
  new: "bg-accent-soft text-accent",
  replied: "bg-blue-50 text-blue-700",
  scheduled: "bg-emerald-50 text-emerald-700",
  closed: "bg-surface-muted text-muted-foreground",
};

export default async function InquiriesPage() {
  const user = await requireAuth("/dashboard/inquiries");
  const dbReady = isDatabaseConfigured();

  const [received, sent] = dbReady
    ? await Promise.all([
        db
          .select({
            id: inquiries.id,
            inquiryType: inquiries.inquiryType,
            message: inquiries.message,
            preferredVisitAt: inquiries.preferredVisitAt,
            contactEmail: inquiries.contactEmail,
            contactPhone: inquiries.contactPhone,
            status: inquiries.status,
            createdAt: inquiries.createdAt,
            propertyTitle: properties.title,
            propertySlug: properties.slug,
          })
          .from(inquiries)
          .innerJoin(properties, eq(inquiries.propertyId, properties.id))
          .where(eq(inquiries.recipientId, user.id))
          .orderBy(desc(inquiries.createdAt)),
        db
          .select({
            id: inquiries.id,
            inquiryType: inquiries.inquiryType,
            message: inquiries.message,
            preferredVisitAt: inquiries.preferredVisitAt,
            status: inquiries.status,
            createdAt: inquiries.createdAt,
            propertyTitle: properties.title,
            propertySlug: properties.slug,
          })
          .from(inquiries)
          .innerJoin(properties, eq(inquiries.propertyId, properties.id))
          .where(eq(inquiries.senderId, user.id))
          .orderBy(desc(inquiries.createdAt)),
      ])
    : [[], []];

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Inquiries &amp; tours
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track buyer/renter leads on your listings and tour requests you have
          sent.
        </p>
      </div>

      {!dbReady && (
        <div className="rounded-2xl border border-warm/30 bg-warm/10 p-4 text-sm text-foreground">
          Add your Supabase database password to <code>DATABASE_URL</code> in{" "}
          <code>.env.local</code> to load inquiries.
        </div>
      )}

      {/* Received */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <Inbox className="h-4 w-4 text-accent" />
          <span>Received ({received.length})</span>
        </h2>

        {received.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-muted-foreground">
            No inquiries received yet.
          </div>
        ) : (
          <div className="space-y-3">
            {received.map((inq) => (
              <div
                key={inq.id}
                className="rounded-2xl border border-border bg-surface p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          STATUS_STYLE[inq.status] ?? "bg-surface-muted text-foreground"
                        }`}
                      >
                        {inq.status}
                      </span>
                      <span className="text-xs font-medium uppercase text-muted-foreground">
                        {inq.inquiryType === "tour_request"
                          ? "Tour request"
                          : "Inquiry"}
                      </span>
                    </div>
                    <Link
                      href={`/listings/${inq.propertySlug}`}
                      className="mt-1.5 block text-base font-semibold text-foreground hover:text-accent"
                    >
                      {inq.propertyTitle}
                    </Link>
                  </div>

                  <InquiryStatusSelect
                    inquiryId={inq.id}
                    initialStatus={inq.status}
                  />
                </div>

                <p className="mt-3 whitespace-pre-line text-sm text-muted-foreground">
                  {inq.message}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-border/70 pt-3 text-xs text-muted-foreground">
                  {inq.preferredVisitAt && (
                    <span className="inline-flex items-center gap-1 font-medium text-accent">
                      <Calendar className="h-3.5 w-3.5" />
                      Visit:{" "}
                      {new Intl.DateTimeFormat("en-US", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(inq.preferredVisitAt)}
                    </span>
                  )}
                  {inq.contactEmail && (
                    <a
                      href={`mailto:${inq.contactEmail}`}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      {inq.contactEmail}
                    </a>
                  )}
                  {inq.contactPhone && (
                    <a
                      href={`tel:${inq.contactPhone}`}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      {inq.contactPhone}
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sent */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <Send className="h-4 w-4 text-accent" />
          <span>Sent ({sent.length})</span>
        </h2>

        {sent.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-muted-foreground">
            You haven&apos;t sent any inquiries yet.
          </div>
        ) : (
          <div className="space-y-3">
            {sent.map((inq) => (
              <div
                key={inq.id}
                className="rounded-2xl border border-border bg-surface p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link
                    href={`/listings/${inq.propertySlug}`}
                    className="text-base font-semibold text-foreground hover:text-accent"
                  >
                    {inq.propertyTitle}
                  </Link>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                      STATUS_STYLE[inq.status] ?? "bg-surface-muted text-foreground"
                    }`}
                  >
                    {inq.status}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">
                  {inq.message}
                </p>
                {inq.preferredVisitAt && (
                  <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-accent">
                    <Calendar className="h-3.5 w-3.5" />
                    Requested visit:{" "}
                    {new Intl.DateTimeFormat("en-US", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(inq.preferredVisitAt)}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
