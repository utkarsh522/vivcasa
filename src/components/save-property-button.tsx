"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toggleSavePropertyAction } from "@/app/dashboard/saved/actions";

interface SavePropertyButtonProps {
  propertyId: string;
  initialSaved: boolean;
  variant?: "icon" | "pill";
}

export function SavePropertyButton({
  propertyId,
  initialSaved,
  variant = "icon",
}: SavePropertyButtonProps) {
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [pending, setPending] = useState(false);

  async function handleToggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (pending) return;

    const prev = saved;
    setSaved(!prev);
    setPending(true);

    const res = await toggleSavePropertyAction(propertyId);
    setPending(false);

    if (res.requiresAuth) {
      setSaved(prev);
      router.push(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }

    if (!res.ok) {
      setSaved(prev);
      return;
    }

    if (typeof res.saved === "boolean") {
      setSaved(res.saved);
    }
  }

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={(e) => void handleToggle(e)}
        disabled={pending}
        className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition ${
          saved
            ? "border-red-200 bg-red-50 text-red-600"
            : "border-border bg-surface text-foreground hover:bg-surface-muted"
        }`}
      >
        <Heart className={`h-4 w-4 ${saved ? "fill-red-500 text-red-500" : ""}`} />
        <span>{saved ? "Saved" : "Save"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => void handleToggle(e)}
      disabled={pending}
      aria-label={saved ? "Remove from saved" : "Save property"}
      className="flex h-8 w-8 items-center justify-center rounded-full bg-surface/90 text-foreground shadow-sm backdrop-blur transition hover:scale-105 hover:bg-surface"
    >
      <Heart
        className={`h-4 w-4 ${
          saved ? "fill-red-500 text-red-500" : "text-foreground"
        }`}
      />
    </button>
  );
}
