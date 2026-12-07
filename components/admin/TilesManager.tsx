
"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ImagePlus,
  ArrowUpDown,
  FolderOpen,
} from "lucide-react";

type CategoryOption = {
  id: string;
  name: string;
  parentId: string | null;
  isActive: boolean;
};

type TileRecord = {
  id: string;
  label: string;
  categoryId: string | null;
  image: string | null;
  sortOrder: number;
};

async function getError(response: Response) {
  const body = await response.json().catch(() => ({})) as {
    error?: string;
  };

  return body.error ?? `Request failed (${response.status}).`;
}

export default function TilesManager({
  initialTiles,
  categories,
}: {
  initialTiles: TileRecord[];
  categories: CategoryOption[];
}) {
  const [tiles, setTiles] = useState(
    [...initialTiles].sort((a, b) => a.sortOrder - b.sortOrder),
  );

  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const inputClass =
    "min-h-11 w-full rounded-lg border border-black/15 bg-white px-3 text-sm outline-none transition focus:border-[var(--maroon)] focus:ring-2 focus:ring-[var(--maroon)]/10";

  const filteredTiles = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...tiles]
      .filter((tile) => tile.label.toLowerCase().includes(query))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [tiles, search]);

  function getCategoryName(categoryId: string | null) {
    if (!categoryId) return "No category linked";

    return (
      categories.find((category) => category.id === categoryId)?.name ??
      "Category unavailable"
    );
  }

  async function remove(tile: TileRecord) {
    const confirmed = window.confirm(
      `Remove "${tile.label}" from featured collections? The image file will not be deleted.`,
    );

    if (!confirmed) return;

    setBusyId(tile.id);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/admin/tiles?id=${encodeURIComponent(tile.id)}`,
        { method: "DELETE" },
      );

      if (!response.ok) {
        throw new Error(await getError(response));
      }

      setTiles((current) =>
        current.filter((item) => item.id !== tile.id),
      );

      setNotice(
        "Collection removed. Its referenced image was preserved.",
      );
    } catch (removeError) {
      setError(
        removeError instanceof Error
          ? removeError.message
          : "Collection could not be removed.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <section className="overflow-hidden rounded-2xl border border-[var(--gold)]/40 bg-white shadow-sm">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[var(--maroon)]">
              Storefront management
            </p>

            <h2 className="mt-1 font-serif text-2xl font-bold text-[var(--maroon)]">
              Featured collections
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-black/60">
              Manage the collection tiles displayed on your public
              homepage. Select a category, upload an image and arrange
              the display order.
            </p>
          </div>

          <Link
            href="/admin/tiles/new"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--maroon)] px-5 text-sm font-bold text-white transition hover:opacity-90"
          >
            <Plus size={17} />
            Add collection
          </Link>
        </div>

        <div className="grid gap-3 border-t border-black/10 bg-[var(--ivory)]/50 p-4 sm:grid-cols-3">
          <div className="rounded-xl border border-black/5 bg-white p-3">
            <p className="text-xs text-black/50">Total collections</p>
            <p className="mt-1 text-xl font-bold text-[var(--maroon)]">
              {tiles.length}
            </p>
          </div>

          <div className="rounded-xl border border-black/5 bg-white p-3">
            <p className="text-xs text-black/50">With images</p>
            <p className="mt-1 text-xl font-bold text-green-700">
              {tiles.filter((tile) => Boolean(tile.image)).length}
            </p>
          </div>

          <div className="rounded-xl border border-black/5 bg-white p-3">
            <p className="text-xs text-black/50">Category linked</p>
            <p className="mt-1 text-xl font-bold text-[var(--maroon)]">
              {tiles.filter((tile) => Boolean(tile.categoryId)).length}
            </p>
          </div>
        </div>

        {(error || notice) && (
          <div className="space-y-2 px-5 pb-5 sm:px-6">
            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
              >
                {error}
              </p>
            )}

            {notice && (
              <p
                role="status"
                className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900"
              >
                {notice}
              </p>
            )}
          </div>
        )}
      </section>

      {/* COLLECTION LIST */}
      <section className="overflow-hidden rounded-2xl border border-[var(--gold)]/40 bg-white shadow-sm">
        <div className="border-b border-black/10 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-xl font-bold text-[var(--maroon)]">
                Collection list
              </h3>

              <p className="mt-1 text-xs text-black/50">
                Edit or remove your homepage collections.
              </p>
            </div>

            <span className="rounded-full bg-[var(--ivory)] px-3 py-1 text-xs font-bold text-[var(--maroon)]">
              {tiles.length} items
            </span>
          </div>

          <div className="relative mt-4">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search collections..."
              className={`${inputClass} pl-10`}
            />
          </div>
        </div>

        <div className="grid gap-3 p-4 sm:p-5 lg:grid-cols-2">
          {filteredTiles.map((tile, index) => (
            <article
              key={tile.id}
              className="overflow-hidden rounded-xl border border-black/10 transition hover:border-[var(--gold)] hover:shadow-sm"
            >
              <div className="grid gap-3 p-3 sm:grid-cols-[130px_minmax(0,1fr)]">
                <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-[var(--ivory)]">
                  {tile.image ? (
                    <Image
                      src={tile.image}
                      alt={tile.label}
                      fill
                      sizes="(max-width: 640px) 100vw, 130px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-black/30">
                      <ImagePlus size={30} />
                    </div>
                  )}

                  <span className="absolute left-2 top-2 rounded-md bg-black/65 px-2 py-1 text-[10px] font-bold text-white">
                    #{index + 1}
                  </span>
                </div>

                <div className="flex min-w-0 flex-col justify-between gap-3">
                  <div>
                    <h4 className="truncate text-sm font-bold text-[var(--charcoal)]">
                      {tile.label || "Untitled collection"}
                    </h4>

                    <p className="mt-1 flex items-center gap-1 text-xs text-black/55">
                      <FolderOpen size={13} />
                      <span className="truncate">
                        {getCategoryName(tile.categoryId)}
                      </span>
                    </p>

                    <p className="mt-2 text-[11px] text-black/40">
                      <ArrowUpDown size={12} className="mr-1 inline" />
                      Display order: {tile.sortOrder}
                    </p>
                  </div>

                  <div className="flex justify-end gap-2 border-t border-black/10 pt-2">
                    <Link
                      href={`/admin/tiles/${encodeURIComponent(tile.id)}/edit`}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--maroon)] px-3 text-xs font-semibold text-[var(--maroon)] transition hover:bg-[var(--ivory)]"
                    >
                      <Pencil size={13} />
                      Edit
                    </Link>

                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => void remove(tile)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-black/10 px-3 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-40"
                    >
                      <Trash2 size={13} />
                      {busyId === tile.id ? "Removing..." : "Remove"}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}

          {!filteredTiles.length && (
            <div className="rounded-xl border border-dashed border-black/20 p-8 text-center lg:col-span-2">
              <FolderOpen
                size={32}
                className="mx-auto text-black/25"
              />

              <p className="mt-3 text-sm font-bold text-black/60">
                No collections found
              </p>

              <p className="mt-1 text-xs text-black/40">
                Try a different search or create a new collection.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
