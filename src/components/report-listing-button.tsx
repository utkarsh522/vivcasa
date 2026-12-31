"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Flag, Loader2, X } from "lucide-react";
import { reportPropertyAction } from "@/app/listings/actions";

interface ReportListingButtonProps {
  propertyId: string;
}

const REASONS = [
  { value: "fraud", label: "Suspected fraud / scam" },
  { value: "inaccurate", label: "Inaccurate price or details" },
  { value: "sold", label: "Already rented or sold" },
  { value: "spam", label: "Spam or duplicate" },
  { value: "offensive", label: "Offensive content" },
  { value: "other", label: "Other issue" },
] as const;

export function ReportListingButton({ propertyId }: ReportListingButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<(typeof REASONS)[number]["value"]>("inaccurate");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setMessage(null);

    const res = await reportPropertyAction({
      propertyId,
      reason,
      details,
    });
    setSubmitting(false);

    if (res.requiresAuth) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    if (!res.ok) {
      setError(res.error ?? "Could not submit report.");
      return;
    }

    setMessage(res.message ?? "Report submitted.");
    setDetails("");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium text-muted-foreground transition hover:bg-surface-muted hover:text-foreground"
      >
        <Flag className="h-3.5 w-3.5" />
        <span>Report this listing</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">
                Report listing
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="rounded-lg p-1 text-muted-foreground hover:bg-surface-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Listings flagged by multiple users are hidden automatically pending
              admin review.
            </p>

            <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium">Reason</label>
                <select
                  value={reason}
                  onChange={(e) =>
                    setReason(e.target.value as (typeof REASONS)[number]["value"])
                  }
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
                >
                  {REASONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  Additional details (optional)
                </label>
                <textarea
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Tell us what looks wrong..."
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
                />
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </p>
              )}
              {message && (
                <p className="rounded-lg bg-accent-soft px-3 py-2 text-xs text-accent">
                  {message}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-xl border border-border px-4 py-2 text-xs font-medium text-foreground hover:bg-surface-muted"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Submit report</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
