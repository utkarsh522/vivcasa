"use client";

import { useState } from "react";
import { updateInquiryStatusAction } from "@/app/listings/actions";

interface InquiryStatusSelectProps {
  inquiryId: string;
  initialStatus: "new" | "replied" | "scheduled" | "closed";
}

export function InquiryStatusSelect({
  inquiryId,
  initialStatus,
}: InquiryStatusSelectProps) {
  const [status, setStatus] = useState(initialStatus);
  const [saving, setSaving] = useState(false);

  async function handleChange(next: "replied" | "scheduled" | "closed") {
    setStatus(next);
    setSaving(true);
    await updateInquiryStatusAction(inquiryId, next);
    setSaving(false);
  }

  return (
    <select
      value={status}
      disabled={saving}
      onChange={(e) =>
        void handleChange(e.target.value as "replied" | "scheduled" | "closed")
      }
      className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground outline-none focus:border-accent disabled:opacity-60"
    >
      <option value="new" disabled>
        New
      </option>
      <option value="replied">Replied</option>
      <option value="scheduled">Tour scheduled</option>
      <option value="closed">Closed</option>
    </select>
  );
}
