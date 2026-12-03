"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import ImageUpload from "@/components/admin/ImageUpload";
import type { MediaAsset } from "@/lib/media";

export default function MediaLibrary({ initialAssets }: { initialAssets: MediaAsset[] }) {
  const [assets, setAssets] = useState(initialAssets);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "image" | "pdf">("all");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const visibleAssets = useMemo(() => assets.filter((asset) => {
    const query = search.trim().toLowerCase();
    const searchMatches = `${asset.originalFilename} ${asset.publicId}`.toLowerCase().includes(query);
    const typeMatches = filter === "all" || (filter === "image" ? asset.resourceType === "image" : asset.format.toLowerCase() === "pdf");
    return searchMatches && typeMatches;
  }), [assets, filter, search]);

  function addUploadedAsset(asset?: MediaAsset) {
    if (!asset) return;
    setAssets((current) => current.some((item) => item.id === asset.id) ? current : [asset, ...current]);
    setNotice("File uploaded and added to the library.");
    setError("");
  }

  async function removeAsset(asset: MediaAsset) {
    if (!window.confirm(`Permanently delete “${asset.originalFilename}” from Cloudinary? This is only allowed when no page or product uses it.`)) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/media?id=${encodeURIComponent(asset.id)}`, { method: "DELETE" });
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(body?.error ?? `Media could not be deleted (${response.status}).`);
      }
      setAssets((current) => current.filter((item) => item.id !== asset.id));
      setNotice("Unused media permanently deleted.");
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Media could not be deleted.");
    }
  }

  return (
    <div className="grid gap-5">
      <section className="grid gap-4 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[var(--maroon)]">Upload to media library</h2>
          <p className="mt-1 text-sm leading-6 text-black/60">Images and PDFs are stored in Cloudinary. Image limit: 10 MB. PDF limit: 25 MB.</p>
        </div>
        <ImageUpload multiple allowPdf onUploaded={(_url, asset) => addUploadedAsset(asset)} />
        {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {notice && <p role="status" className="rounded bg-green-50 p-3 text-sm text-green-900">{notice}</p>}
      </section>

      <section className="grid gap-4 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[var(--maroon)]">Stored media</h2>
            <p className="mt-1 text-sm text-black/60">{assets.length} tracked Cloudinary files. Local images remain at their existing paths.</p>
          </div>
          <div className="grid w-full gap-2 sm:w-auto sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-medium">
              Search
              <input value={search} onChange={(event) => setSearch(event.target.value)} className="min-h-10 rounded border border-black/15 px-3 text-sm" placeholder="File name" />
            </label>
            <label className="grid gap-1 text-xs font-medium">
              File type
              <select value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)} className="min-h-10 rounded border border-black/15 bg-white px-3 text-sm">
                <option value="all">All media</option>
                <option value="image">Images</option>
                <option value="pdf">PDF documents</option>
              </select>
            </label>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visibleAssets.map((asset) => (
            <article key={asset.id} className="grid min-w-0 gap-3 rounded border border-black/10 p-3">
              {asset.resourceType === "image" ? (
                <div className="relative aspect-[4/3] overflow-hidden rounded bg-[var(--ivory)]">
                  <Image src={asset.url} alt={asset.originalFilename} fill sizes="(max-width: 640px) 100vw, 33vw" className="object-contain" />
                </div>
              ) : (
                <div className="grid aspect-[4/3] place-items-center rounded bg-[var(--ivory)]">
                  <a href={asset.url} target="_blank" rel="noreferrer" className="font-semibold text-[var(--maroon)] underline">Preview PDF</a>
                </div>
              )}
              <div className="min-w-0">
                <h3 className="truncate font-semibold" title={asset.originalFilename}>{asset.originalFilename}</h3>
                <p className="text-xs text-black/60">{asset.resourceType === "image" ? "Image" : "PDF"} · {asset.format.toUpperCase()} · {(asset.bytes / (1024 * 1024)).toFixed(1)} MB</p>
                <p className="text-xs text-black/55">{new Date(asset.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex min-w-0 items-center gap-2">
                <a href={asset.url} target="_blank" rel="noreferrer" className="min-h-9 flex-1 truncate rounded border border-[var(--maroon)] px-3 py-2 text-center text-xs font-medium text-[var(--maroon)]">Open file</a>
                <button type="button" onClick={() => void removeAsset(asset)} className="min-h-9 rounded border border-red-700 px-3 text-xs font-medium text-red-800">Delete</button>
              </div>
            </article>
          ))}
          {!visibleAssets.length && <p className="rounded bg-[var(--ivory)] p-5 text-sm text-black/60">No media matches these filters.</p>}
        </div>
      </section>
    </div>
  );
}
