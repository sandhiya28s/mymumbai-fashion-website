"use client";

import Image from "next/image";
import { useState } from "react";
import type { MediaAsset } from "@/lib/media";

type Props = {
  onSelect: (asset: MediaAsset) => void;
  accept?: "image" | "pdf" | "all";
  label?: string;
};

export default function MediaPicker({ onSelect, accept = "image", label = "Choose from media library" }: Props) {
  const [open, setOpen] = useState(false);
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadAssets() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/media", { cache: "no-store" });
      if (!response.ok) throw new Error(`Media library request failed (${response.status}).`);
      setAssets(await response.json() as MediaAsset[]);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "The media library could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  const visibleAssets = assets.filter((asset) => {
    const typeMatches = accept === "all" || (accept === "image" ? asset.resourceType === "image" : asset.format.toLowerCase() === "pdf");
    const searchMatches = `${asset.originalFilename} ${asset.publicId}`.toLowerCase().includes(query.trim().toLowerCase());
    return typeMatches && searchMatches;
  });

  return (
    <div className="grid gap-2">
      <button
        type="button"
        onClick={() => {
          const nextOpen = !open;
          setOpen(nextOpen);
          if (nextOpen) void loadAssets();
        }}
        className="min-h-10 w-fit rounded border border-black/20 px-3 text-sm font-medium hover:bg-[var(--ivory)]"
        aria-expanded={open}
      >
        {open ? "Close media library" : label}
      </button>
      {open && (
        <div className="grid gap-3 rounded border border-black/10 bg-[var(--ivory)] p-3">
          <label className="grid gap-1 text-xs font-medium">
            Search uploaded files
            <input value={query} onChange={(event) => setQuery(event.target.value)} className="min-h-10 rounded border border-black/15 bg-white px-3 text-sm" />
          </label>
          {loading && <p role="status" className="text-sm text-black/60">Loading media…</p>}
          {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
          {!loading && !error && (
            <div className="grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2">
              {visibleAssets.map((asset) => (
                <button
                  type="button"
                  key={asset.id}
                  onClick={() => onSelect(asset)}
                  className="flex min-w-0 items-center gap-2 rounded border border-black/10 bg-white p-2 text-left hover:border-[var(--maroon)]"
                >
                  {asset.resourceType === "image" ? (
                    <span className="relative h-12 w-12 flex-none overflow-hidden rounded bg-[var(--ivory)]">
                      <Image src={asset.url} alt="" fill sizes="48px" className="object-cover" />
                    </span>
                  ) : (
                    <span className="grid h-12 w-12 flex-none place-items-center rounded bg-[var(--ivory)] text-xs font-bold text-[var(--maroon)]">PDF</span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold">{asset.originalFilename}</span>
                    <span className="block text-xs text-black/55">{asset.format.toUpperCase()} · {(asset.bytes / (1024 * 1024)).toFixed(1)} MB</span>
                  </span>
                </button>
              ))}
              {!visibleAssets.length && <p className="text-sm text-black/60">No matching media. Upload a file in Media Library first.</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
