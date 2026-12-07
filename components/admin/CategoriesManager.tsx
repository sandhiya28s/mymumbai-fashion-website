
"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import ImageUpload from "@/components/admin/ImageUpload";
import MediaPicker from "@/components/admin/MediaPicker";
import type { MediaAsset } from "@/lib/media";
import {
  Search,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  Plus,
  Archive,
  ImageIcon,
  Settings,
  X,
} from "lucide-react";

type CategoryRecord = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  image: string | null;
  sortOrder: number;
  isActive: boolean;
};

type Draft = {
  name: string;
  slug: string;
  parentId: string;
  image: string;
  sortOrder: string;
  isActive: boolean;
};

type StatusFilter = "all" | "visible" | "archived";

const newDraft: Draft = {
  name: "",
  slug: "",
  parentId: "",
  image: "",
  sortOrder: "0",
  isActive: true,
};

function makeSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function getError(response: Response) {
  const body = await response.json().catch(() => ({})) as {
    error?: string;
  };

  return body.error ?? `Request failed (${response.status}).`;
}

export default function CategoriesManager({
  initialCategories,
}: {
  initialCategories: CategoryRecord[];
}) {
  const [categories, setCategories] = useState(initialCategories);
  const [draft, setDraft] = useState(newDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [expanded, setExpanded] = useState<Record<string, boolean>>(
    Object.fromEntries(
      initialCategories
        .filter((category) => category.parentId === null)
        .map((category) => [category.id, true]),
    ),
  );

  const roots = useMemo(
    () => categories.filter((category) => category.parentId === null),
    [categories],
  );

  const childrenByParent = useMemo(() => {
    const grouped: Record<string, CategoryRecord[]> = {};

    categories
      .filter((category) => category.parentId !== null)
      .forEach((category) => {
        const parentId = category.parentId!;

        if (!grouped[parentId]) grouped[parentId] = [];
        grouped[parentId].push(category);
      });

    Object.values(grouped).forEach((items) =>
      items.sort(
        (a, b) =>
          a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
      ),
    );

    return grouped;
  }, [categories]);

  const filteredGroups = useMemo(() => {
    const query = search.trim().toLowerCase();

    function matches(category: CategoryRecord) {
      const matchesSearch =
        !query ||
        category.name.toLowerCase().includes(query) ||
        category.slug.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "visible" && category.isActive) ||
        (statusFilter === "archived" && !category.isActive);

      return matchesSearch && matchesStatus;
    }

    return roots
      .map((root) => {
        const children = childrenByParent[root.id] ?? [];
        const rootMatches = matches(root);

        const visibleChildren = children.filter(matches);

        return {
          root,
          showRoot: rootMatches,
          children:
            rootMatches && !query
              ? children.filter(matches)
              : rootMatches && query
                ? children.filter(
                    (child) =>
                      matches(child) ||
                      root.name.toLowerCase().includes(query) ||
                      root.slug.toLowerCase().includes(query),
                  )
                : visibleChildren,
        };
      })
      .filter(
        (group) =>
          group.showRoot || group.children.length > 0,
      );
  }, [roots, childrenByParent, search, statusFilter]);

  const visibleCount = categories.filter(
    (category) => category.isActive,
  ).length;

  const archivedCount = categories.length - visibleCount;

  function selectMedia(asset: MediaAsset) {
    if (asset.resourceType === "image") {
      setDraft((current) => ({ ...current, image: asset.url }));
    }
  }

  function edit(category: CategoryRecord) {
    setEditingId(category.id);
    setDraft({
      name: category.name,
      slug: category.slug,
      parentId: category.parentId ?? "",
      image: category.image ?? "",
      sortOrder: String(category.sortOrder),
      isActive: category.isActive,
    });
    setError("");
    setNotice("");
  }

  function resetForm() {
    setEditingId(null);
    setDraft(newDraft);
    setError("");
    setNotice("");
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/categories", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingId
            ? {
                id: editingId,
                image: draft.image || null,
                sortOrder: Number(draft.sortOrder),
                isActive: draft.isActive,
              }
            : {
                name: draft.name,
                slug: draft.slug,
                parentId: draft.parentId || null,
                image: draft.image || null,
                sortOrder: Number(draft.sortOrder),
                isActive: draft.isActive,
              },
        ),
      });

      if (!response.ok) {
        throw new Error(await getError(response));
      }

      const saved = (await response.json()) as CategoryRecord;

      setCategories((current) =>
        editingId
          ? current.map((category) =>
              category.id === saved.id ? saved : category,
            )
          : [...current, saved],
      );

      setNotice(
        editingId
          ? "Category settings saved successfully."
          : "New category added successfully.",
      );

      if (!editingId) {
        setEditingId(saved.id);
        setDraft({
          name: saved.name,
          slug: saved.slug,
          parentId: saved.parentId ?? "",
          image: saved.image ?? "",
          sortOrder: String(saved.sortOrder),
          isActive: saved.isActive,
        });
      }
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Category could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function archive(category: CategoryRecord) {
    if (
      !window.confirm(
        `Archive "${category.name}"? This hides it from public category navigation but preserves its URL record.`,
      )
    ) {
      return;
    }

    setError("");

    try {
      const response = await fetch(
        `/api/admin/categories?id=${encodeURIComponent(category.id)}`,
        { method: "DELETE" },
      );

      if (!response.ok) {
        throw new Error(await getError(response));
      }

      setCategories((current) =>
        current.map((item) =>
          item.id === category.id
            ? { ...item, isActive: false }
            : item,
        ),
      );

      setDraft((current) => ({ ...current, isActive: false }));
      setNotice("Category archived successfully.");
    } catch (archiveError) {
      setError(
        archiveError instanceof Error
          ? archiveError.message
          : "Category could not be archived.",
      );
    }
  }

  const inputClass =
    "min-h-11 w-full rounded-lg border border-black/15 bg-white px-3 text-sm outline-none transition focus:border-[var(--maroon)] focus:ring-2 focus:ring-[var(--maroon)]/10";

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,.8fr)]">
      {/* CATEGORY LIST */}
      <section className="min-w-0 overflow-hidden rounded-xl border border-[var(--gold)]/40 bg-white shadow-sm">
        <div className="border-b border-black/10 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--maroon)]">
                Catalog management
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-[var(--maroon)]">
                Category Directory
              </h2>
              <p className="mt-1 text-sm text-black/55">
                Organize your store categories and subcategories.
              </p>
            </div>

            <button
              type="button"
              onClick={resetForm}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--maroon)] px-4 text-sm font-semibold text-white transition hover:opacity-90"
            >
              <Plus size={17} />
              Add Category
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-[var(--ivory)] p-3">
              <p className="text-xs text-black/55">Total categories</p>
              <p className="mt-1 text-2xl font-bold text-[var(--maroon)]">
                {categories.length}
              </p>
            </div>

            <div className="rounded-lg border border-green-700/15 bg-green-50 p-3">
              <p className="text-xs text-green-800">Visible</p>
              <p className="mt-1 text-2xl font-bold text-green-800">
                {visibleCount}
              </p>
            </div>

            <div className="col-span-2 rounded-lg border border-black/10 bg-gray-50 p-3 sm:col-span-1">
              <p className="text-xs text-black/55">Archived</p>
              <p className="mt-1 text-2xl font-bold text-black/70">
                {archivedCount}
              </p>
            </div>
          </div>

          {/* SEARCH */}
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search category name or URL slug..."
                className={`${inputClass} pl-10 pr-10`}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-black/45 hover:text-black"
                >
                  <X size={17} />
                </button>
              )}
            </div>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as StatusFilter)
              }
              className={`${inputClass} sm:w-44`}
              aria-label="Filter categories by status"
            >
              <option value="all">All categories</option>
              <option value="visible">Visible only</option>
              <option value="archived">Archived only</option>
            </select>
          </div>
        </div>

        {/* CATEGORY TREE */}
        <div className="p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-black/75">
              Category structure
            </h3>
            <span className="text-xs text-black/45">
              {filteredGroups.reduce(
                (total, group) =>
                  total +
                  (group.showRoot ? 1 : 0) +
                  group.children.length,
                0,
              )}{" "}
              results
            </span>
          </div>

          <div className="grid gap-3">
            {filteredGroups.map(({ root, showRoot, children }) => {
              const isExpanded = expanded[root.id] ?? true;

              return (
                <div
                  key={root.id}
                  className="overflow-hidden rounded-xl border border-black/10"
                >
                  {showRoot && (
                    <div className="flex items-center gap-2 bg-[var(--ivory)] p-3">
                      <button
                        type="button"
                        onClick={() =>
                          setExpanded((current) => ({
                            ...current,
                            [root.id]: !isExpanded,
                          }))
                        }
                        aria-label={
                          isExpanded
                            ? `Collapse ${root.name}`
                            : `Expand ${root.name}`
                        }
                        className="flex h-9 w-9 flex-none items-center justify-center rounded-lg border border-black/10 bg-white text-[var(--maroon)] hover:bg-white/80"
                      >
                        {isExpanded ? (
                          <ChevronDown size={18} />
                        ) : (
                          <ChevronRight size={18} />
                        )}
                      </button>

                      <div className="flex h-10 w-10 flex-none items-center justify-center overflow-hidden rounded-lg border border-black/10 bg-white">
                        {root.image ? (
                          <Image
                            src={root.image}
                            alt=""
                            width={40}
                            height={40}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <FolderOpen
                            size={19}
                            className="text-[var(--maroon)]"
                          />
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => edit(root)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <span className="block truncate text-sm font-bold text-[var(--maroon)]">
                          {root.name}
                        </span>
                        <span className="block truncate text-xs text-black/50">
                          /{root.slug} · {children.length} subcategories
                        </span>
                      </button>

                      <span
                        className={`hidden rounded-full px-2.5 py-1 text-[10px] font-semibold sm:inline-flex ${
                          root.isActive
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-200 text-gray-600"
                        }`}
                      >
                        {root.isActive ? "VISIBLE" : "ARCHIVED"}
                      </span>

                      <button
                        type="button"
                        onClick={() => edit(root)}
                        aria-label={`Settings for ${root.name}`}
                        className="flex h-9 w-9 flex-none items-center justify-center rounded-lg border border-black/10 bg-white text-black/65 hover:border-[var(--maroon)] hover:text-[var(--maroon)]"
                      >
                        <Settings size={16} />
                      </button>
                    </div>
                  )}

                  {showRoot && isExpanded && children.length > 0 && (
                    <div className="divide-y divide-black/5">
                      {children.map((child) => (
                        <div
                          key={child.id}
                          className="flex items-center gap-3 px-3 py-3 pl-6 transition hover:bg-[var(--ivory)]/60 sm:pl-14"
                        >
                          <div className="flex h-9 w-9 flex-none items-center justify-center overflow-hidden rounded-lg border border-black/10 bg-white">
                            {child.image ? (
                              <Image
                                src={child.image}
                                alt=""
                                width={36}
                                height={36}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Folder
                                size={17}
                                className="text-black/40"
                              />
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => edit(child)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <span className="block truncate text-sm font-medium text-black/80">
                              {child.name}
                            </span>
                            <span className="block truncate text-xs text-black/45">
                              /{child.slug}
                            </span>
                          </button>

                          <span
                            className={`hidden rounded-full px-2.5 py-1 text-[10px] font-semibold sm:inline-flex ${
                              child.isActive
                                ? "bg-green-100 text-green-800"
                                : "bg-gray-200 text-gray-600"
                            }`}
                          >
                            {child.isActive ? "VISIBLE" : "ARCHIVED"}
                          </span>

                          <button
                            type="button"
                            onClick={() => edit(child)}
                            className="flex min-h-9 flex-none items-center gap-1.5 rounded-lg border border-black/10 px-3 text-xs font-semibold text-[var(--maroon)] hover:bg-[var(--ivory)]"
                          >
                            <Settings size={14} />
                            <span className="hidden sm:inline">Settings</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {showRoot && isExpanded && children.length === 0 && (
                    <p className="px-5 py-4 text-xs text-black/45">
                      No matching subcategories.
                    </p>
                  )}

                  {!showRoot && children.length > 0 && (
                    <div className="divide-y divide-black/5">
                      {children.map((child) => (
                        <div
                          key={child.id}
                          className="flex items-center gap-3 bg-white px-3 py-3 sm:px-5"
                        >
                          <Folder size={17} className="text-black/40" />
                          <button
                            type="button"
                            onClick={() => edit(child)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <span className="block truncate text-sm font-semibold">
                              {child.name}
                            </span>
                            <span className="text-xs text-black/45">
                              /{child.slug}
                            </span>
                          </button>
                          <span className="text-[10px] font-semibold text-black/45">
                            {child.isActive ? "VISIBLE" : "ARCHIVED"}
                          </span>
                          <button
                            type="button"
                            onClick={() => edit(child)}
                            className="rounded-lg border border-black/10 p-2 text-[var(--maroon)]"
                          >
                            <Settings size={15} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {filteredGroups.length === 0 && (
              <div className="rounded-xl border border-dashed border-black/20 px-4 py-12 text-center">
                <Search
                  size={28}
                  className="mx-auto text-black/25"
                />
                <p className="mt-3 font-semibold text-black/70">
                  No categories found
                </p>
                <p className="mt-1 text-sm text-black/45">
                  Try another search or change the status filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("all");
                  }}
                  className="mt-4 text-sm font-semibold text-[var(--maroon)] hover:underline"
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ADD / EDIT FORM */}
      <form
        onSubmit={save}
        className="grid min-w-0 gap-4 rounded-xl border border-[var(--gold)]/40 bg-white p-4 shadow-sm sm:p-6"
      >
        <div className="flex items-start justify-between gap-3 border-b border-black/10 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.15em] text-[var(--maroon)]">
              {editingId ? "Category settings" : "Catalog setup"}
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[var(--maroon)]">
              {editingId ? "Edit Category" : "Add New Category"}
            </h2>
            <p className="mt-1 text-sm text-black/55">
              {editingId
                ? "Update image, visibility and display order."
                : "Create a new category for your store."}
            </p>
          </div>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              aria-label="Close category settings"
              className="flex h-9 w-9 flex-none items-center justify-center rounded-lg border border-black/10 hover:bg-[var(--ivory)]"
            >
              <X size={17} />
            </button>
          )}
        </div>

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

        <label className="grid gap-1.5 text-sm font-medium">
          Category name
          <input
            required
            disabled={Boolean(editingId)}
            value={draft.name}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                name: event.target.value,
                slug: makeSlug(event.target.value),
              }))
            }
            className={inputClass}
            placeholder="Enter category name"
          />
        </label>

        <label className="grid gap-1.5 text-sm font-medium">
          URL slug
          <input
            required
            disabled={Boolean(editingId)}
            value={draft.slug}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                slug: event.target.value,
              }))
            }
            className={inputClass}
            placeholder="category-url"
          />
          {editingId && (
            <span className="text-xs text-black/45">
              Existing category URLs cannot be changed.
            </span>
          )}
        </label>

        <label className="grid gap-1.5 text-sm font-medium">
          Parent category
          <select
            disabled={Boolean(editingId)}
            value={draft.parentId}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                parentId: event.target.value,
              }))
            }
            className={inputClass}
          >
            <option value="">Top-level category</option>
            {roots.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <div className="grid gap-2">
          <label className="text-sm font-medium">
            Category image
          </label>

          <input
            value={draft.image}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                image: event.target.value,
              }))
            }
            className={inputClass}
            placeholder="/images/categories/example.webp"
          />

          {draft.image ? (
            <div className="relative aspect-[16/9] overflow-hidden rounded-lg border border-black/10 bg-[var(--ivory)]">
              <Image
                src={draft.image}
                alt="Category preview"
                fill
                sizes="(max-width: 1280px) 100vw, 400px"
                className="object-contain"
              />
            </div>
          ) : (
            <div className="flex aspect-[16/9] items-center justify-center rounded-lg border border-dashed border-black/15 bg-[var(--ivory)]">
              <div className="text-center text-black/40">
                <ImageIcon size={28} className="mx-auto" />
                <p className="mt-2 text-xs">No category image selected</p>
              </div>
            </div>
          )}

          <ImageUpload
            onUploaded={(url) =>
              setDraft((current) => ({ ...current, image: url }))
            }
          />

          <MediaPicker
            onSelect={selectMedia}
            label="Choose from Media Library"
          />
        </div>

        <label className="grid gap-1.5 text-sm font-medium">
          Sort order
          <input
            type="number"
            min="0"
            value={draft.sortOrder}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                sortOrder: event.target.value,
              }))
            }
            className={inputClass}
          />
          <span className="text-xs text-black/45">
            Lower numbers appear first.
          </span>
        </label>

        <label className="flex min-h-12 items-center justify-between gap-3 rounded-lg border border-black/10 bg-[var(--ivory)]/60 px-3">
          <span>
            <span className="block text-sm font-semibold">
              Visible in public catalog
            </span>
            <span className="text-xs text-black/50">
              Show this category on your storefront.
            </span>
          </span>
          <input
            type="checkbox"
            checked={draft.isActive}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                isActive: event.target.checked,
              }))
            }
            className="h-5 w-5 accent-[var(--maroon)]"
          />
        </label>

        <div className="grid gap-2 border-t border-black/10 pt-4">
          <button
            disabled={saving}
            className="min-h-11 rounded-lg bg-[var(--maroon)] px-5 font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {saving
              ? "Saving..."
              : editingId
                ? "Update Category Settings"
                : "Save New Category"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={() => {
                const category = categories.find(
                  (item) => item.id === editingId,
                );
                if (category) void archive(category);
              }}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-red-200 px-4 text-sm font-semibold text-red-800 hover:bg-red-50"
            >
              <Archive size={16} />
              Archive Category
            </button>
          )}

          <button
            type="button"
            onClick={resetForm}
            className="min-h-10 rounded-lg border border-black/15 px-4 text-sm font-semibold text-black/65 hover:bg-[var(--ivory)]"
          >
            {editingId ? "Cancel Editing" : "Clear Form"}
          </button>
        </div>
      </form>
    </div>
  );
}
