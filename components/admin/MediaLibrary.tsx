
"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import {
  Search,
  X,
  Grid2X2,
  List,
  FileText,
  Image as ImageIcon,
  ExternalLink,
  Trash2,
  Upload,
  FolderOpen,
} from "lucide-react";

import ImageUpload from "@/components/admin/ImageUpload";
import type { MediaAsset } from "@/lib/media";

type FilterType = "all" | "image" | "pdf";
type ViewType = "grid" | "list";

export default function MediaLibrary({
  initialAssets,
}: {
  initialAssets: MediaAsset[];
}) {
  const [assets, setAssets] = useState(initialAssets);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [view, setView] = useState<ViewType>("grid");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const imageCount = assets.filter(
    (asset) => asset.resourceType === "image"
  ).length;

  const pdfCount = assets.filter(
    (asset) => asset.format.toLowerCase() === "pdf"
  ).length;

  const visibleAssets = useMemo(() => {
    return assets.filter((asset) => {
      const query = search.trim().toLowerCase();

      const searchMatches = `${asset.originalFilename} ${asset.publicId}`
        .toLowerCase()
        .includes(query);

      const typeMatches =
        filter === "all" ||
        (filter === "image" && asset.resourceType === "image") ||
        (filter === "pdf" && asset.format.toLowerCase() === "pdf");

      return searchMatches && typeMatches;
    });
  }, [assets, filter, search]);

  function addUploadedAsset(asset?: MediaAsset) {
    if (!asset) return;

    setAssets((current) =>
      current.some((item) => item.id === asset.id)
        ? current
        : [asset, ...current]
    );

    setNotice("File uploaded successfully.");
    setError("");
  }

  async function removeAsset(asset: MediaAsset) {
    const confirmed = window.confirm(
      `Permanently delete "${asset.originalFilename}" from Cloudinary? This is only allowed when no page or product uses it.`
    );

    if (!confirmed) return;

    setDeletingId(asset.id);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/admin/media?id=${encodeURIComponent(asset.id)}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;

        throw new Error(
          body?.error ?? `Media could not be deleted (${response.status}).`
        );
      }

      setAssets((current) =>
        current.filter((item) => item.id !== asset.id)
      );

      setNotice("Unused media permanently deleted.");
    } catch (removeError) {
      setError(
        removeError instanceof Error
          ? removeError.message
          : "Media could not be deleted."
      );
    } finally {
      setDeletingId(null);
    }
  }

  function formatSize(bytes: number) {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(0)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <div className="space-y-6">

      {/* Upload section */}
      <section className="overflow-hidden rounded-xl border border-[var(--gold)]/40 bg-white shadow-sm">
        <div className="border-b border-black/5 bg-[var(--ivory)]/70 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-lg bg-[var(--maroon)] text-white">
              <Upload size={20} />
            </div>

            <div>
              <h2 className="font-serif text-xl font-bold text-[var(--maroon)]">
                Upload media
              </h2>
              <p className="text-xs text-black/55">
                Add images and PDF documents to your library
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-black/10 bg-[#faf9f6] p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-black/50">
                Image limit
              </p>
              <p className="mt-1 font-semibold text-[var(--maroon)]">
                10 MB per image
              </p>
            </div>

            <div className="rounded-lg border border-black/10 bg-[#faf9f6] p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-black/50">
                PDF limit
              </p>
              <p className="mt-1 font-semibold text-[var(--maroon)]">
                25 MB per document
              </p>
            </div>
          </div>

          <ImageUpload
            multiple
            allowPdf
            onUploaded={(_url, asset) => addUploadedAsset(asset)}
          />
        </div>

        {error && (
          <div
            role="alert"
            className="mx-5 mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 sm:mx-6"
          >
            {error}
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="mx-5 mb-5 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900 sm:mx-6"
          >
            {notice}
          </div>
        )}
      </section>

      {/* Media library */}
      <section className="overflow-hidden rounded-xl border border-[var(--gold)]/40 bg-white shadow-sm">

        {/* Header */}
        <div className="border-b border-black/5 px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl font-bold text-[var(--maroon)]">
                Media library
              </h2>
              <p className="mt-1 text-sm text-black/55">
                Manage your uploaded images and documents.
              </p>
            </div>

            <div className="rounded-lg bg-[var(--ivory)] px-4 py-2">
              <p className="text-xs text-black/50">Total assets</p>
              <p className="text-xl font-bold text-[var(--maroon)]">
                {assets.length}
              </p>
            </div>
          </div>

          {/* Statistics */}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`rounded-lg border p-3 text-left transition ${
                filter === "all"
                  ? "border-[var(--maroon)] bg-[var(--ivory)]"
                  : "border-black/10 hover:bg-[#faf9f6]"
              }`}
            >
              <FolderOpen size={19} className="text-[var(--maroon)]" />
              <p className="mt-2 text-xl font-bold text-[var(--maroon)]">
                {assets.length}
              </p>
              <p className="text-xs text-black/55">All files</p>
            </button>

            <button
              type="button"
              onClick={() => setFilter("image")}
              className={`rounded-lg border p-3 text-left transition ${
                filter === "image"
                  ? "border-[var(--maroon)] bg-[var(--ivory)]"
                  : "border-black/10 hover:bg-[#faf9f6]"
              }`}
            >
              <ImageIcon size={19} className="text-[var(--maroon)]" />
              <p className="mt-2 text-xl font-bold text-[var(--maroon)]">
                {imageCount}
              </p>
              <p className="text-xs text-black/55">Images</p>
            </button>

            <button
              type="button"
              onClick={() => setFilter("pdf")}
              className={`col-span-2 rounded-lg border p-3 text-left transition sm:col-span-1 ${
                filter === "pdf"
                  ? "border-[var(--maroon)] bg-[var(--ivory)]"
                  : "border-black/10 hover:bg-[#faf9f6]"
              }`}
            >
              <FileText size={19} className="text-[var(--maroon)]" />
              <p className="mt-2 text-xl font-bold text-[var(--maroon)]">
                {pdfCount}
              </p>
              <p className="text-xs text-black/55">PDF documents</p>
            </button>
          </div>
        </div>

        {/* Search and controls */}
        <div className="flex flex-col gap-3 border-b border-black/5 bg-[#faf9f6] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">

          <div className="relative w-full sm:max-w-md">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search filename or public ID..."
              className="min-h-11 w-full rounded-lg border border-black/15 bg-white pl-10 pr-10 text-sm outline-none transition focus:border-[var(--maroon)] focus:ring-2 focus:ring-[var(--maroon)]/10"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-black/40 hover:text-black"
              >
                <X size={17} />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <p className="text-xs text-black/50">
              {visibleAssets.length} results
            </p>

            <div className="flex rounded-lg border border-black/10 bg-white p-1">
              <button
                type="button"
                onClick={() => setView("grid")}
                aria-label="Grid view"
                aria-pressed={view === "grid"}
                className={`rounded-md p-2 ${
                  view === "grid"
                    ? "bg-[var(--maroon)] text-white"
                    : "text-black/50 hover:bg-black/5"
                }`}
              >
                <Grid2X2 size={17} />
              </button>

              <button
                type="button"
                onClick={() => setView("list")}
                aria-label="List view"
                aria-pressed={view === "list"}
                className={`rounded-md p-2 ${
                  view === "list"
                    ? "bg-[var(--maroon)] text-white"
                    : "text-black/50 hover:bg-black/5"
                }`}
              >
                <List size={17} />
              </button>
            </div>
          </div>
        </div>

        {/* Assets */}
        <div className="p-4 sm:p-6">
          {visibleAssets.length > 0 ? (
            <div
              className={
                view === "grid"
                  ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                  : "space-y-3"
              }
            >
              {visibleAssets.map((asset) => (
                <article
                  key={asset.id}
                  className={
                    view === "grid"
                      ? "group min-w-0 overflow-hidden rounded-xl border border-black/10 bg-white transition hover:-translate-y-0.5 hover:border-[var(--gold)] hover:shadow-md"
                      : "flex min-w-0 flex-col gap-3 rounded-xl border border-black/10 p-3 transition hover:border-[var(--gold)] sm:flex-row sm:items-center"
                  }
                >
                  {/* Preview */}
                  <div
                    className={
                      view === "grid"
                        ? "relative aspect-[4/3] overflow-hidden bg-[var(--ivory)]"
                        : "relative aspect-square w-full shrink-0 overflow-hidden rounded-lg bg-[var(--ivory)] sm:size-20"
                    }
                  >
                    {asset.resourceType === "image" ? (
                      <Image
                        src={asset.url}
                        alt={asset.originalFilename}
                        fill
                        sizes={
                          view === "grid"
                            ? "(max-width: 640px) 100vw, 25vw"
                            : "80px"
                        }
                        className="object-contain p-2 transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="grid h-full place-items-center">
                        <FileText
                          size={view === "grid" ? 48 : 30}
                          className="text-[var(--maroon)]"
                        />
                        <span className="text-xs font-bold text-[var(--maroon)]">
                          PDF
                        </span>
                      </div>
                    )}

                    <span className="absolute left-2 top-2 rounded-md bg-white/90 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-[var(--maroon)] shadow-sm">
                      {asset.format}
                    </span>
                  </div>

                  {/* Details */}
                  <div className="min-w-0 flex-1 p-3">
                    <h3
                      className="truncate text-sm font-semibold text-[var(--maroon)]"
                      title={asset.originalFilename}
                    >
                      {asset.originalFilename}
                    </h3>

                    <p className="mt-1 text-xs text-black/50">
                      {asset.resourceType === "image" ? "Image" : "Document"}
                      {" · "}
                      {formatSize(asset.bytes)}
                    </p>

                    <p className="mt-1 text-xs text-black/45">
                      Uploaded {formatDate(asset.createdAt)}
                    </p>

                    <div className="mt-3 flex items-center gap-2">
                      <a
                        href={asset.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--maroon)] px-2 text-xs font-semibold text-[var(--maroon)] transition hover:bg-[var(--maroon)] hover:text-white"
                      >
                        Open <ExternalLink size={13} />
                      </a>

                      <button
                        type="button"
                        onClick={() => void removeAsset(asset)}
                        disabled={deletingId !== null}
                        aria-label={`Delete ${asset.originalFilename}`}
                        className="grid size-9 shrink-0 place-items-center rounded-lg border border-red-200 text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {deletingId === asset.id ? (
                          <span className="size-4 animate-spin rounded-full border-2 border-red-700 border-t-transparent" />
                        ) : (
                          <Trash2 size={15} />
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="grid min-h-64 place-items-center rounded-xl border border-dashed border-black/15 bg-[#faf9f6] p-8 text-center">
              <div>
                <div className="mx-auto grid size-14 place-items-center rounded-full bg-[var(--ivory)]">
                  <FolderOpen size={26} className="text-[var(--maroon)]" />
                </div>

                <h3 className="mt-4 font-serif text-lg font-bold text-[var(--maroon)]">
                  No media found
                </h3>

                <p className="mt-1 text-sm text-black/50">
                  {search
                    ? "Try another search term or clear your filters."
                    : "Upload your first image or PDF to get started."}
                </p>

                {(search || filter !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setFilter("all");
                    }}
                    className="mt-4 rounded-lg bg-[var(--maroon)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
