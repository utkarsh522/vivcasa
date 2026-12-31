"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Trash2, XCircle } from "lucide-react";
import { moderateReportAction } from "@/app/admin/actions";

interface AdminReportActionsProps {
  reportId: string;
  propertyId: string;
}

export function AdminReportActions({
  reportId,
  propertyId,
}: AdminReportActionsProps) {
  const [busy, setBusy] = useState(false);

  async function act(decision: "restore" | "remove" | "dismiss") {
    setBusy(true);
    await moderateReportAction(reportId, propertyId, decision);
    setBusy(false);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => void act("restore")}
        className="inline-flex items-center gap-1 rounded-lg border border-accent/40 bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent hover:bg-accent hover:text-white disabled:opacity-50"
      >
        <CheckCircle2 className="h-3.5 w-3.5" />
        Restore listing
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => void act("dismiss")}
        className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-muted disabled:opacity-50"
      >
        <XCircle className="h-3.5 w-3.5" />
        Dismiss report
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => void act("remove")}
        className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
      >
        {busy ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Trash2 className="h-3.5 w-3.5" />
        )}
        Remove listing
      </button>
    </div>
  );
}
