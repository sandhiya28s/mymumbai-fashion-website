
"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ImagePlus, Save, Trash2 } from "lucide-react";

import ImageUpload from "@/components/admin/ImageUpload";
import MediaPicker from "@/components/admin/MediaPicker";
import type { MediaAsset } from "@/lib/media";

type CategoryOption = {
  id: string;
  name: string;
  parentId: string | null;
  isActive: boolean;
};

export type TileRecord = {
  id: string;
  label: string;
  categoryId: string | null;
  image: string | null;
  sortOrder: number;
};

type TileDraft = {
  label: string;
  categoryId: string | null;
  image: string | null;
  sortOrder: number;
};

const emptyDraft: TileDraft = {
  label: "",
  categoryId: null,
  image: null,
  sortOrder: 0,
};

async function getError(response: Response) {
  const body = await response.json().catch(() => ({})) as {
    error?: string;
  };

  return body.error ?? `Request failed (${response.status}).`;
}

export default function TileEditor({
  categories,
  initialTile,
}: {
  categories: CategoryOption[];
  initialTile?: TileRecord | null;
}) {
  const router = useRouter();
  const isEditing = Boolean(initialTile);

  const [draft, setDraft] = useState<TileDraft>(
    initialTile
      ? {
          label: initialTile.label,
          categoryId: initialTile.categoryId,
          image: initialTile.image,
          sortOrder: initialTile.sortOrder,
        }
      : emptyDraft
  );

  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const inputClass =
    "min-h-11 w-full rounded-lg border border-black/15 bg-white px-3 text-sm outline-none transition focus:border-[var(--maroon)] focus:ring-2 focus:ring-[var(--maroon)]/10";

  function updateDraft<K extends keyof TileDraft>(
    key: K,
    value: TileDraft[K]
  ) {
    setDraft((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function selectMedia(asset: MediaAsset) {
    if (asset.resourceType === "image") {
      updateDraft("image", asset.url);
    }
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/tiles", {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          isEditing
            ? { ...draft, id: initialTile!.id }
            : draft
        ),
      });

      if (!response.ok) {
        throw new Error(await getError(response));
      }

      setNotice(
        isEditing
          ? "Featured collection updated successfully."
          : "Featured collection created successfully."
      );

      router.push("/admin/tiles");
      router.refresh();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Collection could not be saved."
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!initialTile) return;

    const confirmed = window.confirm(
      `Remove "${initialTile.label}" from featured collections? The image file will not be deleted.`
    );

    if (!confirmed) return;

    setDeleting(true);
    setError("");

    try {
      const response = await fetch(
        `/api/admin/tiles?id=${encodeURIComponent(initialTile.id)}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error(await getError(response));
      }

      router.push("/admin/tiles");
      router.refresh();
    } catch (removeError) {
      setError(
        removeError instanceof Error
          ? removeError.message
          : "Collection could not be removed."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin/tiles"
            className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-black/60 transition hover:text-[var(--maroon)]"
          >
            <ArrowLeft size={16} />
            Back to featured collections
          </Link>

          <p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--maroon)]">
            Homepage assets
          </p>

          <h1 className="mt-1 font-serif text-3xl font-bold text-[var(--maroon)] sm:text-4xl">
            {isEditing ? "Edit Collection" : "Add Collection"}
          </h1>

          <p className="mt-2 text-sm text-black/60">
            {isEditing
              ? "Update your featured collection details."
              : "Create a new featured collection for your homepage."}
          </p>
        </div>

        <span className="rounded-full bg-[var(--ivory)] px-4 py-2 text-xs font-semibold text-[var(--maroon)]">
          {isEditing ? "Editing" : "New entry"}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-900"
        >
          {notice}
        </div>
      )}

      {/* Two-column editor */}
      <div className="grid items-start gap-6 xl:grid-cols-2">
        {/* Left column */}
        <section className="space-y-5 rounded-xl border border-[var(--gold)]/40 bg-white p-4 shadow-sm sm:p-6">
          <div className="border-b border-black/10 pb-4">
            <h2 className="font-serif text-xl font-bold text-[var(--maroon)]">
              Collection details
            </h2>
            <p className="mt-1 text-sm text-black/55">
              Set the collection name and destination category.
            </p>
          </div>

          <label className="grid gap-2 text-sm font-semibold">
            Collection label
            <input
              required
              maxLength={160}
              value={draft.label}
              onChange={(event) =>
                updateDraft("label", event.target.value)
              }
              placeholder="Example: Women's Collection"
              className={inputClass}
            />
          </label>

          <label className="grid gap-2 text-sm font-semibold">
            Existing category URL
            <select
              value={draft.categoryId ?? ""}
              onChange={(event) =>
                updateDraft("categoryId", event.target.value || null)
              }
              className={inputClass}
            >
              <option value="">No category link</option>

              {categories.map((category) => (
                <option
                  key={category.id}
                  value={category.id}
                  disabled={!category.isActive}
                >
                  {category.parentId ? "— " : ""}
                  {category.name}
                  {!category.isActive ? " (archived)" : ""}
                </option>
              ))}
            </select>

            <span className="text-xs font-normal text-black/50">
              Selecting a category uses its existing storefront URL.
            </span>
          </label>

          <label className="grid gap-2 text-sm font-semibold">
            Sort order
            <input
              type="number"
              min="0"
              value={draft.sortOrder}
              onChange={(event) =>
                updateDraft("sortOrder", Math.max(0, Number(event.target.value)))
              }
              className={inputClass}
            />
            <span className="text-xs font-normal text-black/50">
              Lower numbers appear first.
            </span>
          </label>
        </section>

        {/* Right column */}
        <section className="space-y-5 rounded-xl border border-[var(--gold)]/40 bg-white p-4 shadow-sm sm:p-6">
          <div className="border-b border-black/10 pb-4">
            <h2 className="font-serif text-xl font-bold text-[var(--maroon)]">
              Collection image
            </h2>
            <p className="mt-1 text-sm text-black/55">
              Upload a new image or choose one from your media library.
            </p>
          </div>

          <div className="relative flex min-h-64 items-center justify-center overflow-hidden rounded-xl border border-dashed border-black/20 bg-[var(--ivory)]">
            {draft.image ? (
              <Image
                src={draft.image}
                alt={draft.label || "Collection preview"}
                fill
                sizes="(max-width: 1280px) 100vw, 50vw"
                className="object-contain p-2"
              />
            ) : (
              <div className="flex flex-col items-center gap-3 p-6 text-center text-black/40">
                <ImagePlus size={42} strokeWidth={1.3} />
                <p className="text-sm">No image selected</p>
              </div>
            )}
          </div>

          <label className="grid gap-2 text-sm font-semibold">
            Image path or Cloudinary URL
            <input
              value={draft.image ?? ""}
              onChange={(event) =>
                updateDraft("image", event.target.value || null)
              }
              placeholder="/images/tiles/example.webp"
              className={inputClass}
            />
          </label>

          <div className="grid gap-4 rounded-lg border border-black/10 p-4">
            <div>
              <h3 className="text-sm font-semibold text-[var(--maroon)]">
                Upload image
              </h3>
              <p className="mt-1 text-xs text-black/50">
                Upload an image directly to your media storage.
              </p>
            </div>

            <ImageUpload
              onUploaded={(url) => updateDraft("image", url)}
            />
          </div>

          <div className="grid gap-4 rounded-lg border border-black/10 p-4">
            <div>
              <h3 className="text-sm font-semibold text-[var(--maroon)]">
                Choose from media library
              </h3>
              <p className="mt-1 text-xs text-black/50">
                Select an existing image.
              </p>
            </div>

            <MediaPicker onSelect={selectMedia} />
          </div>

          {draft.image && (
            <button
              type="button"
              onClick={() => updateDraft("image", null)}
              className="text-sm font-medium text-red-700 hover:underline"
            >
              Remove selected image
            </button>
          )}
        </section>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--gold)]/40 bg-white p-4 shadow-sm">
        <div>
          {isEditing && (
            <button
              type="button"
              onClick={remove}
              disabled={deleting || busy}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-red-200 px-4 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 size={16} />
              {deleting ? "Removing..." : "Remove collection"}
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/tiles"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-black/15 px-5 text-sm font-semibold transition hover:bg-black/5"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={busy || deleting}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--maroon)] px-6 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save size={16} />
            {busy
              ? "Saving..."
              : isEditing
                ? "Update collection"
                : "Create collection"}
          </button>
        </div>
      </div>
    </form>
  );
}
