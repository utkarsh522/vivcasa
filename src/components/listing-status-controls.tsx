"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Edit3, Loader2, Pause, Play, Trash2 } from "lucide-react";
import {
  deletePropertyAction,
  updateListingStatusAction,
} from "@/app/list-property/actions";

interface ListingStatusControlsProps {
  propertyId: string;
  purpose: "rent" | "sale";
  status: string;
}

export function ListingStatusControls({
  propertyId,
  purpose,
  status,
}: ListingStatusControlsProps) {
  const [busy, setBusy] = useState(false);

  async function changeStatus(next: "active" | "paused" | "rented" | "sold") {
    setBusy(true);
    await updateListingStatusAction(propertyId, next);
    setBusy(false);
  }

  async function handleDelete() {
    if (!window.confirm("Delete this listing and its photos permanently?")) {
      return;
    }
    setBusy(true);
    await deletePropertyAction(propertyId);
    setBusy(false);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href={`/list-property/${propertyId}`}
        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-muted"
      >
        <Edit3 className="h-3.5 w-3.5" />
        <span>Edit</span>
      </Link>

      {status === "active" && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void changeStatus("paused")}
          className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-muted disabled:opacity-50"
        >
          <Pause className="h-3.5 w-3.5" />
          <span>Pause</span>
        </button>
      )}

      {status === "paused" && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void changeStatus("active")}
          className="inline-flex items-center gap-1 rounded-lg border border-accent/40 bg-accent-soft px-2.5 py-1.5 text-xs font-medium text-accent transition hover:bg-accent hover:text-white disabled:opacity-50"
        >
          <Play className="h-3.5 w-3.5" />
          <span>Reactivate</span>
        </button>
      )}

      {(status === "active" || status === "paused") && (
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void changeStatus(purpose === "rent" ? "rented" : "sold")
          }
          className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-muted disabled:opacity-50"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Mark {purpose === "rent" ? "rented" : "sold"}</span>
        </button>
      )}

      <button
        type="button"
        disabled={busy}
        onClick={() => void handleDelete()}
        aria-label="Delete listing"
        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
      >
        {busy ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Trash2 className="h-3.5 w-3.5" />
        )}
      </button>
    </div>
  );
}
