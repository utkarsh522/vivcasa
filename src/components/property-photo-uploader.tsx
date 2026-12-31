"use client";

import { useState, type ChangeEvent } from "react";
import { Loader2, Star, Trash2, UploadCloud } from "lucide-react";
import {
  attachPropertyMediaAction,
  deletePropertyMediaAction,
  setCoverMediaAction,
} from "@/app/list-property/actions";

export interface UploadedMediaItem {
  id: string;
  storagePath: string;
  publicUrl: string;
  sortOrder: number;
  isCover: boolean;
}

interface PropertyPhotoUploaderProps {
  propertyId: string;
  initialMedia: UploadedMediaItem[];
  onMediaChange?: (media: UploadedMediaItem[]) => void;
}

const MAX_PHOTOS = 12;
const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function PropertyPhotoUploader({
  propertyId,
  initialMedia,
  onMediaChange,
}: PropertyPhotoUploaderProps) {
  const [media, setMedia] = useState<UploadedMediaItem[]>(initialMedia);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function sync(next: UploadedMediaItem[]) {
    setMedia(next);
    onMediaChange?.(next);
  }

  async function handleFiles(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    if (media.length + files.length > MAX_PHOTOS) {
      setError(`You can upload up to ${MAX_PHOTOS} photos per listing.`);
      return;
    }

    setUploading(true);
    setError(null);
    const updated = [...media];

    for (const file of files) {
      if (!ALLOWED_TYPES.has(file.type)) {
        setError(`"${file.name}" must be JPEG, PNG, or WebP.`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        setError(`"${file.name}" exceeds the 8 MB limit.`);
        continue;
      }

      // 1. Request signed upload URL
      const signRes = await fetch("/api/media/sign-upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          contentType: file.type,
          fileSize: file.size,
        }),
      });

      const signData = (await signRes.json()) as {
        signedUrl?: string;
        storagePath?: string;
        publicUrl?: string;
        error?: string;
      };

      if (!signRes.ok || !signData.signedUrl || !signData.storagePath || !signData.publicUrl) {
        setError(signData.error ?? `Failed to prepare upload for ${file.name}.`);
        continue;
      }

      // 2. Upload directly to Supabase Storage
      const uploadRes = await fetch(signData.signedUrl, {
        method: "PUT",
        headers: {
          "Content-Type": file.type,
        },
        body: file,
      });

      if (!uploadRes.ok) {
        setError(`Storage upload failed for "${file.name}".`);
        continue;
      }

      // 3. Register media metadata in Postgres
      const attachRes = await attachPropertyMediaAction({
        propertyId,
        storagePath: signData.storagePath,
        publicUrl: signData.publicUrl,
      });

      if (!attachRes.ok || !attachRes.data) {
        setError(attachRes.error ?? `Could not save "${file.name}".`);
        continue;
      }

      updated.push(attachRes.data);
      sync([...updated]);
    }

    setUploading(false);
  }

  async function handleSetCover(mediaId: string) {
    const res = await setCoverMediaAction(propertyId, mediaId);
    if (!res.ok) {
      setError(res.error ?? "Could not update cover photo.");
      return;
    }
    sync(media.map((m) => ({ ...m, isCover: m.id === mediaId })));
  }

  async function handleDelete(mediaId: string) {
    const res = await deletePropertyMediaAction(propertyId, mediaId);
    if (!res.ok) {
      setError(res.error ?? "Could not delete photo.");
      return;
    }
    const next = media.filter((m) => m.id !== mediaId);
    if (next.length > 0 && !next.some((m) => m.isCover)) {
      next[0] = { ...next[0], isCover: true };
    }
    sync(next);
  }

  return (
    <div className="space-y-4">
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-surface-muted/40 px-6 py-8 text-center transition hover:border-accent/50 hover:bg-surface-muted/70">
        {uploading ? (
          <Loader2 className="h-7 w-7 animate-spin text-accent" />
        ) : (
          <UploadCloud className="h-7 w-7 text-accent" />
        )}
        <span className="mt-2 text-sm font-semibold text-foreground">
          {uploading ? "Uploading photos..." : "Click to upload property photos"}
        </span>
        <span className="mt-1 text-xs text-muted-foreground">
          JPEG, PNG, or WebP · Max 8 MB each · Minimum 3 photos to publish (
          {media.length}/{MAX_PHOTOS})
        </span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={uploading || media.length >= MAX_PHOTOS}
          onChange={(e) => void handleFiles(e)}
          className="sr-only"
        />
      </label>

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {media.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {media.map((item) => (
            <div
              key={item.id}
              className="group relative overflow-hidden rounded-xl border border-border bg-surface"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.publicUrl}
                alt="Property upload"
                className="aspect-[4/3] w-full object-cover"
              />
              {item.isCover && (
                <span className="absolute left-2 top-2 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-white">
                  Cover
                </span>
              )}
              <div className="flex items-center justify-between gap-1 p-2">
                <button
                  type="button"
                  onClick={() => void handleSetCover(item.id)}
                  disabled={item.isCover}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-foreground transition hover:bg-surface-muted disabled:opacity-50"
                >
                  <Star className="h-3.5 w-3.5" />
                  <span>{item.isCover ? "Cover" : "Set cover"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(item.id)}
                  aria-label="Delete photo"
                  className="rounded-lg p-1 text-muted-foreground transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
