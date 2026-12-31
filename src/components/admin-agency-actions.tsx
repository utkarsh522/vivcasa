"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { updateAgencyVerificationAction } from "@/app/admin/actions";

interface AdminAgencyActionsProps {
  agencyId: string;
}

export function AdminAgencyActions({ agencyId }: AdminAgencyActionsProps) {
  const [busy, setBusy] = useState(false);

  async function act(status: "verified" | "rejected") {
    setBusy(true);
    await updateAgencyVerificationAction(agencyId, status);
    setBusy(false);
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => void act("verified")}
        className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
      >
        {busy ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <CheckCircle2 className="h-3.5 w-3.5" />
        )}
        Verify
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => void act("rejected")}
        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
      >
        <XCircle className="h-3.5 w-3.5" />
        Reject
      </button>
    </div>
  );
}
