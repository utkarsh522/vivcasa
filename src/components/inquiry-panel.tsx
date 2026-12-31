"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, Loader2, MessageCircle, PhoneCall, Send } from "lucide-react";
import { submitInquiryAction } from "@/app/listings/actions";

interface InquiryPanelProps {
  propertyId: string;
  isOwner: boolean;
  isSignedIn: boolean;
  isPhoneVerified: boolean;
  whatsappEnabled: boolean;
  defaultEmail?: string;
  defaultPhone?: string;
}

export function InquiryPanel({
  propertyId,
  isOwner,
  isSignedIn,
  isPhoneVerified,
  whatsappEnabled,
  defaultEmail = "",
  defaultPhone = "",
}: InquiryPanelProps) {
  const router = useRouter();
  const [inquiryType, setInquiryType] = useState<"general" | "tour_request">("general");
  const [message, setMessage] = useState("");
  const [preferredVisitAt, setPreferredVisitAt] = useState("");
  const [contactEmail, setContactEmail] = useState(defaultEmail);
  const [contactPhone, setContactPhone] = useState(defaultPhone);
  const [submitting, setSubmitting] = useState(false);
  const [revealing, setRevealing] = useState<"phone" | "whatsapp" | null>(null);
  const [revealedPhone, setRevealedPhone] = useState<string | null>(null);
  const [whatsappUrl, setWhatsappUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (isOwner) {
    return (
      <div className="rounded-xl border border-border bg-background p-4 text-sm text-muted-foreground">
        This is your listing. Manage edits and status in{" "}
        <Link href="/dashboard/listings" className="font-semibold text-accent hover:underline">
          My Listings
        </Link>
        .
      </div>
    );
  }

  async function handleReveal(channel: "phone" | "whatsapp") {
    setError(null);
    if (!isSignedIn) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    setRevealing(channel);
    const res = await fetch("/api/contact-reveal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ propertyId, channel }),
    });
    const data = (await res.json()) as {
      phoneE164?: string;
      whatsappUrl?: string | null;
      error?: string;
      requiresAuth?: boolean;
      requiresPhoneVerification?: boolean;
    };
    setRevealing(null);

    if (data.requiresAuth) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    if (!res.ok) {
      setError(data.error ?? "Could not reveal contact details.");
      return;
    }

    if (data.phoneE164) setRevealedPhone(data.phoneE164);
    if (data.whatsappUrl) setWhatsappUrl(data.whatsappUrl);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!isSignedIn) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    setSubmitting(true);
    const res = await submitInquiryAction({
      propertyId,
      inquiryType,
      message,
      preferredVisitAt: inquiryType === "tour_request" ? preferredVisitAt : null,
      contactEmail,
      contactPhone,
    });
    setSubmitting(false);

    if (res.requiresAuth) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    if (!res.ok) {
      setError(res.error ?? "Could not send inquiry.");
      return;
    }

    setMessage("");
    setPreferredVisitAt("");
    setSuccess(res.message ?? "Inquiry sent!");
  }

  return (
    <div className="space-y-4">
      {/* Direct contact reveal */}
      <div className="grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => void handleReveal("phone")}
          disabled={revealing !== null}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2.5 text-xs font-semibold text-foreground transition hover:bg-surface-muted disabled:opacity-60"
        >
          {revealing === "phone" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <PhoneCall className="h-3.5 w-3.5 text-accent" />
          )}
          <span>{revealedPhone ?? "Show phone"}</span>
        </button>

        {whatsappEnabled && (
          <button
            type="button"
            onClick={() => {
              if (whatsappUrl) {
                window.open(whatsappUrl, "_blank", "noopener,noreferrer");
                return;
              }
              void handleReveal("whatsapp");
            }}
            disabled={revealing !== null}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-accent/30 bg-accent-soft px-3 py-2.5 text-xs font-semibold text-accent transition hover:bg-accent hover:text-white disabled:opacity-60"
          >
            {revealing === "whatsapp" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <MessageCircle className="h-3.5 w-3.5" />
            )}
            <span>{whatsappUrl ? "Open WhatsApp" : "WhatsApp"}</span>
          </button>
        )}
      </div>

      {revealedPhone && (
        <a
          href={`tel:${revealedPhone}`}
          className="block rounded-xl bg-accent-soft px-3 py-2 text-center text-sm font-semibold text-accent"
        >
          Call {revealedPhone}
        </a>
      )}

      {/* Structured inquiry form */}
      <div className="border-t border-border pt-4">
        <div className="grid grid-cols-2 rounded-lg bg-surface-muted p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => setInquiryType("general")}
            className={`rounded-md py-1.5 transition ${
              inquiryType === "general"
                ? "bg-surface text-foreground shadow-sm"
                : "text-muted-foreground"
            }`}
          >
            Send Inquiry
          </button>
          <button
            type="button"
            onClick={() => setInquiryType("tour_request")}
            className={`inline-flex items-center justify-center gap-1 rounded-md py-1.5 transition ${
              inquiryType === "tour_request"
                ? "bg-surface text-foreground shadow-sm"
                : "text-muted-foreground"
            }`}
          >
            <Calendar className="h-3 w-3" />
            Request Tour
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-3 space-y-3">
          {inquiryType === "tour_request" && (
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Preferred date &amp; time
              </label>
              <input
                type="datetime-local"
                value={preferredVisitAt}
                onChange={(e) => setPreferredVisitAt(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </div>
          )}

          <textarea
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={
              inquiryType === "tour_request"
                ? "Hi, I'd love to schedule a tour of this home..."
                : "Ask about move-in dates, lease terms, or availability..."
            }
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
          />

          {isSignedIn && (
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="Your email"
                className="rounded-xl border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
              />
              <input
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="Phone (optional)"
                className="rounded-xl border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
              />
            </div>
          )}

          {isSignedIn && !isPhoneVerified && (
            <p className="rounded-lg bg-warm/10 px-3 py-2 text-xs text-foreground">
              <Link
                href="/dashboard/settings?verifyPhone=1"
                className="font-semibold text-warm underline"
              >
                Verify your phone
              </Link>{" "}
              to unlock direct inquiries and phone reveal.
            </p>
          )}

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}
          {success && (
            <p className="rounded-lg bg-accent-soft px-3 py-2 text-xs text-accent">
              {success}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span>
              {inquiryType === "tour_request" ? "Request tour" : "Send inquiry"}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
