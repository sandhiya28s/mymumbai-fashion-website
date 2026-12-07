
"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import ImageUpload from "@/components/admin/ImageUpload";
import MediaPicker from "@/components/admin/MediaPicker";
import type { MediaAsset } from "@/lib/media";
import {
  createHomepageSection,
  homepageSectionTypes,
  normalizeHomepageSections,
  type HomepageSection,
  type HomepageSectionType,
} from "@/lib/homepage-sections";

type CategoryOption = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  isActive: boolean;
};

type ProductOption = {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  isFeatured: boolean;
};

type CollectionOption = {
  id: string;
  label: string;
};

type Props = {
  initialDraft: HomepageSection[];
  initialPublished: HomepageSection[];
  categories: CategoryOption[];
  products: ProductOption[];
  collections: CollectionOption[];
};

const typeLabels: Record<HomepageSectionType, string> = {
  hero: "Hero banner",
  reasons: "Why choose us",
  story: "Store story",
  categories: "Category grid",
  products: "Product collection",
  collections: "Featured collections",
  promotions: "Promotional banners",
  gallery: "Fashion gallery",
  contact: "Contact form",
};

async function getError(response: Response) {
  const body = await response.json().catch(() => ({})) as {
    error?: string;
  };

  return body.error ?? `Request failed (${response.status}).`;
}

function ordered(sections: HomepageSection[]) {
  return [...sections].sort((a, b) => a.sortOrder - b.sortOrder);
}

export default function HomepageManager({
  initialDraft,
  initialPublished,
  categories,
  products,
  collections,
}: Props) {
  const initialSections = ordered(
    normalizeHomepageSections(initialDraft),
  );

  const [draft, setDraft] = useState(initialSections);
  const [savedDraft, setSavedDraft] = useState(initialSections);
  const [published, setPublished] = useState(() =>
    ordered(normalizeHomepageSections(initialPublished)),
  );

  const [activeSectionId, setActiveSectionId] = useState(
    initialSections[0]?.id ?? "",
  );

  const [newType, setNewType] =
    useState<HomepageSectionType>("products");

  const [sectionSearch, setSectionSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const activeSection = draft.find(
    (section) => section.id === activeSectionId,
  );

  const draftChanged = useMemo(
    () =>
      JSON.stringify(ordered(draft)) !==
      JSON.stringify(ordered(savedDraft)),
    [draft, savedDraft],
  );

  const hasUnpublishedChanges = useMemo(
    () =>
      JSON.stringify(ordered(savedDraft)) !==
      JSON.stringify(ordered(published)),
    [savedDraft, published],
  );

  const filteredSections = useMemo(() => {
    const search = sectionSearch.trim().toLowerCase();

    if (!search) return ordered(draft);

    return ordered(draft).filter((section) =>
      [
        section.title,
        section.eyebrow,
        typeLabels[section.type],
      ]
        .join(" ")
        .toLowerCase()
        .includes(search),
    );
  }, [draft, sectionSearch]);

  const inputClass =
    "min-h-11 w-full rounded-lg border border-black/15 bg-white px-3 text-sm text-[var(--charcoal)] outline-none transition focus:border-[var(--maroon)] focus:ring-2 focus:ring-[var(--maroon)]/10";

  const textAreaClass =
    "w-full rounded-lg border border-black/15 bg-white px-3 py-2.5 text-sm text-[var(--charcoal)] outline-none transition focus:border-[var(--maroon)] focus:ring-2 focus:ring-[var(--maroon)]/10";

  const fieldClass = "grid gap-2 text-sm font-semibold text-[var(--charcoal)]";

  function updateSection<K extends keyof HomepageSection>(
    id: string,
    key: K,
    value: HomepageSection[K],
  ) {
    setDraft((current) =>
      current.map((section) =>
        section.id === id
          ? { ...section, [key]: value }
          : section,
      ),
    );

    setNotice("");
  }

  function moveSection(id: string, direction: -1 | 1) {
    setDraft((current) => {
      const sections = ordered(current);
      const index = sections.findIndex(
        (section) => section.id === id,
      );

      const target = index + direction;

      if (
        index < 0 ||
        target < 0 ||
        target >= sections.length
      ) {
        return current;
      }

      [sections[index], sections[target]] = [
        sections[target],
        sections[index],
      ];

      return sections.map((section, sortOrder) => ({
        ...section,
        sortOrder,
      }));
    });

    setNotice("");
  }

  function addSection() {
    const section = createHomepageSection(
      newType,
      `section-${Date.now()}`,
    );

    setDraft((current) => [
      ...ordered(current),
      {
        ...section,
        sortOrder: current.length,
      },
    ]);

    setActiveSectionId(section.id);
    setSectionSearch("");
    setProductSearch("");
    setError("");
    setNotice("New section added. Save your draft when finished.");
  }

  function removeSection(id: string) {
    if (
      !window.confirm(
        "Remove this section from the homepage draft?",
      )
    ) {
      return;
    }

    const currentSections = ordered(draft);
    const removedIndex = currentSections.findIndex(
      (section) => section.id === id,
    );

    const nextSections = currentSections
      .filter((section) => section.id !== id)
      .map((section, sortOrder) => ({
        ...section,
        sortOrder,
      }));

    setDraft(nextSections);

    if (activeSectionId === id) {
      const nextActive =
        nextSections[Math.min(removedIndex, nextSections.length - 1)];

      setActiveSectionId(nextActive?.id ?? "");
    }

    setError("");
    setNotice("Section removed from the draft.");
  }

  function selectSectionImage(id: string, asset: MediaAsset) {
    if (asset.resourceType === "image") {
      updateSection(id, "image", asset.url);
    }
  }

  async function saveDraft() {
    setBusy(true);
    setError("");
    setNotice("");

    const sections = ordered(draft).map(
      (section, sortOrder) => ({
        ...section,
        sortOrder,
      }),
    );

    try {
      const response = await fetch("/api/admin/homepage", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sections }),
      });

      if (!response.ok) {
        throw new Error(await getError(response));
      }

      setDraft(sections);
      setSavedDraft(sections);

      setNotice(
        "Draft saved successfully. Your public homepage has not changed yet.",
      );
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Homepage draft could not be saved.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function publishDraft() {
    if (draftChanged) {
      setError("Please save your draft before publishing.");
      return;
    }

    if (!hasUnpublishedChanges) {
      setError("Your draft already matches the published homepage.");
      return;
    }

    if (
      !window.confirm(
        "Publish the saved homepage draft? This will update the public website.",
      )
    ) {
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        "/api/admin/homepage/publish",
        {
          method: "POST",
        },
      );

      if (!response.ok) {
        throw new Error(await getError(response));
      }

      const result = await response.json() as {
        publishedSections: HomepageSection[];
      };

      const nextPublished = ordered(
        normalizeHomepageSections(result.publishedSections),
      );

      setPublished(nextPublished);
      setNotice("Homepage published successfully.");
    } catch (publishError) {
      setError(
        publishError instanceof Error
          ? publishError.message
          : "Homepage draft could not be published.",
      );
    } finally {
      setBusy(false);
    }
  }

  function revertToPublished() {
    if (
      !window.confirm(
        "Replace your current draft with the published homepage? Unsaved changes will be lost.",
      )
    ) {
      return;
    }

    const nextDraft = ordered(published);

    setDraft(nextDraft);
    setSavedDraft(nextDraft);
    setActiveSectionId(nextDraft[0]?.id ?? "");
    setError("");
    setNotice("Draft restored from the published homepage.");
  }

  return (
    <div className="space-y-5 pb-24">

      {/* TOP STATUS PANEL */}

      <section className="overflow-hidden rounded-2xl border border-[var(--gold)]/40 bg-white shadow-sm">

        <div className="flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">

          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[var(--maroon)]">
              Storefront management
            </p>

            <h2 className="mt-1 font-serif text-2xl font-bold text-[var(--maroon)]">
              Homepage editor
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-black/60">
              Manage homepage sections, update content, control visibility
              and arrange the order of your storefront.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">

            <Link
              href="/"
              target="_blank"
              className="inline-flex min-h-10 items-center justify-center rounded-lg border border-black/15 px-4 text-sm font-semibold text-black/70 transition hover:bg-[var(--ivory)]"
            >
              View live website ↗
            </Link>

            <Link
              href="/?preview=draft"
              target="_blank"
              aria-disabled={draftChanged}
              className={`inline-flex min-h-10 items-center justify-center rounded-lg border px-4 text-sm font-semibold transition ${
                draftChanged
                  ? "pointer-events-none border-black/10 text-black/30"
                  : "border-[var(--maroon)] text-[var(--maroon)] hover:bg-[var(--ivory)]"
              }`}
            >
              Preview draft ↗
            </Link>

            <button
              type="button"
              disabled={
                busy ||
                draftChanged ||
                !hasUnpublishedChanges
              }
              onClick={() => void publishDraft()}
              className="min-h-10 rounded-lg bg-[var(--maroon)] px-5 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy ? "Working..." : "Publish homepage"}
            </button>

          </div>
        </div>

        <div className="grid gap-3 border-t border-black/10 bg-[var(--ivory)]/50 p-4 sm:grid-cols-3">

          <div className="rounded-xl border border-black/5 bg-white p-3">
            <p className="text-xs text-black/50">Total sections</p>
            <p className="mt-1 text-xl font-bold text-[var(--maroon)]">
              {draft.length}
            </p>
          </div>

          <div className="rounded-xl border border-black/5 bg-white p-3">
            <p className="text-xs text-black/50">Visible sections</p>
            <p className="mt-1 text-xl font-bold text-green-700">
              {draft.filter((section) => section.enabled).length}
            </p>
          </div>

          <div className="rounded-xl border border-black/5 bg-white p-3">
            <p className="text-xs text-black/50">Draft status</p>
            <p className="mt-1 text-sm font-bold text-[var(--maroon)]">
              {draftChanged
                ? "Unsaved changes"
                : hasUnpublishedChanges
                  ? "Ready to publish"
                  : "Published version"}
            </p>
          </div>

        </div>

        {(error || notice) && (
          <div className="px-5 pb-5 sm:px-6">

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

      {/* ADD SECTION */}

      <section className="flex flex-col gap-3 rounded-2xl border border-[var(--gold)]/40 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">

        <div>
          <h3 className="font-serif text-xl font-bold text-[var(--maroon)]">
            Add homepage section
          </h3>

          <p className="mt-1 text-sm text-black/55">
            Add a new content block to your homepage.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">

          <select
            aria-label="New section type"
            value={newType}
            onChange={(event) =>
              setNewType(event.target.value as HomepageSectionType)
            }
            className={`${inputClass} sm:min-w-52`}
          >
            {homepageSectionTypes.map((type) => (
              <option key={type} value={type}>
                {typeLabels[type]}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={addSection}
            className="min-h-11 rounded-lg bg-[var(--maroon)] px-5 text-sm font-bold text-white transition hover:opacity-90"
          >
            + Add section
          </button>

        </div>
      </section>

      {/* TWO COLUMN EDITOR */}

      <div className="grid items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">

        {/* LEFT SECTION NAVIGATION */}

        <aside className="overflow-hidden rounded-2xl border border-[var(--gold)]/40 bg-white shadow-sm lg:sticky lg:top-4">

          <div className="border-b border-black/10 p-4">

            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-[var(--maroon)]">
                Homepage sections
              </h3>

              <span className="rounded-full bg-[var(--ivory)] px-2.5 py-1 text-xs font-bold text-[var(--maroon)]">
                {draft.length}
              </span>
            </div>

            <div className="relative mt-3">
              <input
                value={sectionSearch}
                onChange={(event) =>
                  setSectionSearch(event.target.value)
                }
                placeholder="Search sections..."
                className={inputClass}
              />
            </div>

            <p className="mt-2 text-xs text-black/45">
              Select a section to edit its content.
            </p>

          </div>

          <div className="max-h-[65vh] space-y-2 overflow-y-auto p-3">

            {filteredSections.map((section) => {
              const index = draft.findIndex(
                (item) => item.id === section.id,
              );

              const active = section.id === activeSectionId;

              return (
                <div
                  key={section.id}
                  className={`rounded-xl border p-3 transition ${
                    active
                      ? "border-[var(--maroon)] bg-[var(--ivory)] shadow-sm"
                      : "border-black/10 bg-white hover:border-[var(--gold)] hover:bg-[var(--ivory)]/50"
                  }`}
                >

                  <button
                    type="button"
                    onClick={() => {
                      setActiveSectionId(section.id);
                      setProductSearch("");
                    }}
                    className="w-full text-left"
                  >

                    <div className="flex items-start justify-between gap-2">

                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--maroon)]">
                          {String(index + 1).padStart(2, "0")} · {typeLabels[section.type]}
                        </p>

                        <p className="mt-1 truncate text-sm font-bold text-[var(--charcoal)]">
                          {section.title || "Untitled section"}
                        </p>
                      </div>

                      <span
                        className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                          section.enabled
                            ? "bg-green-500"
                            : "bg-black/20"
                        }`}
                        title={section.enabled ? "Visible" : "Hidden"}
                      />

                    </div>

                    <p className="mt-2 text-[11px] text-black/45">
                      {section.enabled ? "Visible on homepage" : "Hidden from homepage"}
                    </p>

                  </button>

                  <div className="mt-3 flex items-center gap-1 border-t border-black/10 pt-2">

                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveSection(section.id, -1)}
                      className="flex-1 rounded-md px-2 py-1.5 text-xs font-semibold text-black/60 hover:bg-white disabled:opacity-25"
                    >
                      ↑ Up
                    </button>

                    <button
                      type="button"
                      disabled={index === draft.length - 1}
                      onClick={() => moveSection(section.id, 1)}
                      className="flex-1 rounded-md px-2 py-1.5 text-xs font-semibold text-black/60 hover:bg-white disabled:opacity-25"
                    >
                      ↓ Down
                    </button>

                  </div>

                </div>
              );
            })}

            {!filteredSections.length && (
              <div className="rounded-xl border border-dashed border-black/20 p-6 text-center">
                <p className="text-sm font-semibold text-black/60">
                  No sections found
                </p>
                <p className="mt-1 text-xs text-black/40">
                  Try another search.
                </p>
              </div>
            )}

          </div>

        </aside>

        {/* RIGHT SECTION EDITOR */}

        <main className="min-w-0">

          {!activeSection ? (
            <div className="rounded-2xl border border-dashed border-black/20 bg-white p-12 text-center">
              <h3 className="font-serif text-xl font-bold text-[var(--maroon)]">
                Select a homepage section
              </h3>
              <p className="mt-2 text-sm text-black/55">
                Choose a section from the left panel or add a new section.
              </p>
            </div>
          ) : (

            <section className="overflow-hidden rounded-2xl border border-[var(--gold)]/40 bg-white shadow-sm">

              {/* EDITOR HEADER */}

              <div className="border-b border-black/10 bg-[var(--ivory)]/50 p-5 sm:p-6">

                <div className="flex flex-wrap items-start justify-between gap-3">

                  <div>
                    <p className="text-xs font-bold uppercase tracking-[.16em] text-[var(--maroon)]">
                      Editing · {typeLabels[activeSection.type]}
                    </p>

                    <h2 className="mt-1 font-serif text-2xl font-bold text-[var(--maroon)]">
                      {activeSection.title || "Untitled section"}
                    </h2>

                    <p className="mt-1 text-xs text-black/45">
                      Section ID: {activeSection.id}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeSection(activeSection.id)}
                    className="min-h-10 rounded-lg border border-red-200 px-4 text-sm font-semibold text-red-700 transition hover:bg-red-50"
                  >
                    Remove section
                  </button>

                </div>

              </div>

              {/* EDITOR CONTENT */}

              <div className="space-y-6 p-5 sm:p-6">

                {/* BASIC CONTENT */}

                <div>
                  <h3 className="text-sm font-bold text-[var(--maroon)]">
                    Section content
                  </h3>

                  <p className="mt-1 text-xs text-black/50">
                    Update the text displayed on your storefront.
                  </p>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">

                    <label className={fieldClass}>
                      Small heading / Eyebrow

                      <input
                        value={activeSection.eyebrow}
                        maxLength={160}
                        onChange={(event) =>
                          updateSection(
                            activeSection.id,
                            "eyebrow",
                            event.target.value,
                          )
                        }
                        className={inputClass}
                        placeholder="Example: Discover MyMumbai"
                      />
                    </label>

                    <label className={fieldClass}>
                      Main heading

                      <input
                        value={activeSection.title}
                        maxLength={240}
                        onChange={(event) =>
                          updateSection(
                            activeSection.id,
                            "title",
                            event.target.value,
                          )
                        }
                        className={inputClass}
                        placeholder="Enter section heading"
                      />
                    </label>

                    <label className={`${fieldClass} sm:col-span-2`}>
                      Description

                      <textarea
                        rows={4}
                        value={activeSection.description}
                        maxLength={3000}
                        onChange={(event) =>
                          updateSection(
                            activeSection.id,
                            "description",
                            event.target.value,
                          )
                        }
                        className={textAreaClass}
                        placeholder="Write your section description..."
                      />
                    </label>

                  </div>
                </div>

                <div className="border-t border-black/10" />

                {/* HERO IMAGE */}

                {activeSection.type === "hero" && (
                  <div className="space-y-4">

                    <div>
                      <h3 className="text-sm font-bold text-[var(--maroon)]">
                        Hero banner image
                      </h3>

                      <p className="mt-1 text-xs text-black/50">
                        Upload a banner or select an existing image from your media library.
                      </p>
                    </div>

                    <label className={fieldClass}>
                      Image URL or image path

                      <input
                        value={activeSection.image ?? ""}
                        onChange={(event) =>
                          updateSection(
                            activeSection.id,
                            "image",
                            event.target.value || null,
                          )
                        }
                        className={inputClass}
                        placeholder="/images/homepage-banner.webp"
                      />
                    </label>

                    {activeSection.image && (
                      <div className="overflow-hidden rounded-xl border border-black/10 bg-[var(--ivory)] p-2">
                        <p className="mb-2 text-xs font-semibold text-black/55">
                          Current image preview
                        </p>

                        <img
                          src={activeSection.image}
                          alt="Homepage hero preview"
                          className="max-h-64 w-full rounded-lg object-contain"
                        />
                      </div>
                    )}

                    <div className="grid gap-4 rounded-xl border border-black/10 p-4 sm:grid-cols-2">

                      <div>
                        <p className="mb-3 text-sm font-semibold">
                          Upload new image
                        </p>

                        <ImageUpload
                          onUploaded={(url) =>
                            updateSection(
                              activeSection.id,
                              "image",
                              url,
                            )
                          }
                        />
                      </div>

                      <div>
                        <p className="mb-3 text-sm font-semibold">
                          Choose from media library
                        </p>

                        <MediaPicker
                          onSelect={(asset) =>
                            selectSectionImage(
                              activeSection.id,
                              asset,
                            )
                          }
                        />
                      </div>

                    </div>

                  </div>
                )}

                {/* PRODUCT SETTINGS */}

                {activeSection.type === "products" && (
                  <div className="space-y-4">

                    <div>
                      <h3 className="text-sm font-bold text-[var(--maroon)]">
                        Product display settings
                      </h3>

                      <p className="mt-1 text-xs text-black/50">
                        Choose which products should appear in this section.
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">

                      <label className={fieldClass}>
                        Product source

                        <select
                          value={activeSection.productSource}
                          onChange={(event) =>
                            updateSection(
                              activeSection.id,
                              "productSource",
                              event.target.value as HomepageSection["productSource"],
                            )
                          }
                          className={inputClass}
                        >
                          <option value="latest">
                            Latest active products
                          </option>
                          <option value="category">
                            Products from category
                          </option>
                          <option value="featured">
                            Featured products
                          </option>
                          <option value="selected">
                            Manually selected products
                          </option>
                        </select>
                      </label>

                      <label className={fieldClass}>
                        Number of products

                        <input
                          type="number"
                          min="1"
                          max="12"
                          value={activeSection.productLimit}
                          onChange={(event) =>
                            updateSection(
                              activeSection.id,
                              "productLimit",
                              Math.min(
                                12,
                                Math.max(1, Number(event.target.value) || 1),
                              ),
                            )
                          }
                          className={inputClass}
                        />
                      </label>

                    </div>

                    {activeSection.productSource === "category" && (
                      <label className={fieldClass}>
                        Select category

                        <select
                          value={activeSection.categorySlug}
                          onChange={(event) =>
                            updateSection(
                              activeSection.id,
                              "categorySlug",
                              event.target.value,
                            )
                          }
                          className={inputClass}
                        >
                          <option value="">Choose a category</option>

                          {categories.map((category) => (
                            <option
                              key={category.id}
                              value={category.slug}
                              disabled={!category.isActive}
                            >
                              {category.parentId ? "— " : ""}
                              {category.name}
                              {!category.isActive ? " (Archived)" : ""}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}

                    {activeSection.productSource === "selected" && (
                      <div className="space-y-3">

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-sm font-bold">
                            Select products
                          </h4>

                          <span className="rounded-full bg-[var(--ivory)] px-3 py-1 text-xs font-bold text-[var(--maroon)]">
                            {(activeSection.productIds ?? []).length} / 24 selected
                          </span>
                        </div>

                        <input
                          value={productSearch}
                          onChange={(event) =>
                            setProductSearch(event.target.value)
                          }
                          placeholder="Search products by name..."
                          className={inputClass}
                        />

                        <div className="max-h-80 overflow-y-auto rounded-xl border border-black/10">

                          {products
                            .filter((product) => {
                              const search = productSearch
                                .trim()
                                .toLowerCase();

                              return (
                                !search ||
                                product.name.toLowerCase().includes(search)
                              );
                            })
                            .map((product) => {
                              const checked = (
                                activeSection.productIds ?? []
                              ).includes(product.id);

                              return (
                                <label
                                  key={product.id}
                                  className={`flex min-h-12 items-center gap-3 border-b border-black/5 px-3 py-2 text-sm last:border-0 ${
                                    product.isActive
                                      ? "cursor-pointer hover:bg-[var(--ivory)]/70"
                                      : "text-black/40"
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    disabled={
                                      !product.isActive ||
                                      (!checked &&
                                        (activeSection.productIds ?? []).length >= 24)
                                    }
                                    onChange={(event) =>
                                      updateSection(
                                        activeSection.id,
                                        "productIds",
                                        event.target.checked
                                          ? [
                                              ...(activeSection.productIds ?? []),
                                              product.id,
                                            ]
                                          : (
                                              activeSection.productIds ?? []
                                            ).filter(
                                              (id) => id !== product.id,
                                            ),
                                      )
                                    }
                                    className="h-4 w-4 accent-[var(--maroon)]"
                                  />

                                  <span className="min-w-0 flex-1 truncate font-medium">
                                    {product.name}
                                  </span>

                                  {product.isFeatured && (
                                    <span className="rounded bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-700">
                                      Featured
                                    </span>
                                  )}

                                  {!product.isActive && (
                                    <span className="text-xs">
                                      Archived
                                    </span>
                                  )}
                                </label>
                              );
                            })}

                          {!products.length && (
                            <p className="p-5 text-center text-sm text-black/50">
                              No products available.
                            </p>
                          )}

                        </div>

                      </div>
                    )}

                  </div>
                )}

                {/* COLLECTION SETTINGS */}

                {activeSection.type === "collections" && (
                  <div className="space-y-3">

                    <div>
                      <h3 className="text-sm font-bold text-[var(--maroon)]">
                        Featured collections
                      </h3>

                      <p className="mt-1 text-xs text-black/50">
                        Choose which collection tiles should appear. Leave all unchecked to show every collection.
                      </p>
                    </div>

                    <div className="grid gap-2 rounded-xl border border-black/10 p-3 sm:grid-cols-2">

                      {collections.map((collection) => {
                        const checked = (
                          activeSection.collectionIds ?? []
                        ).includes(collection.id);

                        return (
                          <label
                            key={collection.id}
                            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm hover:bg-[var(--ivory)]"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(event) =>
                                updateSection(
                                  activeSection.id,
                                  "collectionIds",
                                  event.target.checked
                                    ? [
                                        ...(activeSection.collectionIds ?? []),
                                        collection.id,
                                      ]
                                    : (
                                        activeSection.collectionIds ?? []
                                      ).filter(
                                        (id) => id !== collection.id,
                                      ),
                                )
                              }
                              className="h-4 w-4 accent-[var(--maroon)]"
                            />

                            <span className="font-medium">
                              {collection.label}
                            </span>
                          </label>
                        );
                      })}

                      {!collections.length && (
                        <p className="p-3 text-sm text-black/50 sm:col-span-2">
                          Add collections in Featured Collections first.
                        </p>
                      )}

                    </div>

                  </div>
                )}

                {/* BUTTON SETTINGS */}

                {activeSection.type !== "contact" && (
                  <>
                    <div className="border-t border-black/10" />

                    <div>
                      <h3 className="text-sm font-bold text-[var(--maroon)]">
                        Button and link settings
                      </h3>

                      <div className="mt-4 grid gap-4 sm:grid-cols-2">

                        <label className={fieldClass}>
                          Button label

                          <input
                            value={activeSection.buttonText}
                            maxLength={100}
                            onChange={(event) =>
                              updateSection(
                                activeSection.id,
                                "buttonText",
                                event.target.value,
                              )
                            }
                            className={inputClass}
                            placeholder="Shop now"
                          />
                        </label>

                        <label className={fieldClass}>
                          Destination URL

                          <input
                            value={activeSection.href}
                            maxLength={2048}
                            onChange={(event) =>
                              updateSection(
                                activeSection.id,
                                "href",
                                event.target.value,
                              )
                            }
                            className={inputClass}
                            placeholder="/women-wear"
                          />
                        </label>

                      </div>
                    </div>
                  </>
                )}

                <div className="border-t border-black/10" />

                {/* VISIBILITY */}

                <div className="rounded-xl border border-[var(--gold)]/40 bg-[var(--ivory)]/50 p-4">

                  <div className="flex flex-wrap items-center justify-between gap-4">

                    <div>
                      <h3 className="text-sm font-bold text-[var(--maroon)]">
                        Section visibility
                      </h3>

                      <p className="mt-1 text-xs text-black/55">
                        Control whether this section appears on the published homepage.
                      </p>
                    </div>

                    <label className="flex cursor-pointer items-center gap-3">

                      <span className="text-sm font-semibold">
                        {activeSection.enabled ? "Visible" : "Hidden"}
                      </span>

                      <input
                        type="checkbox"
                        checked={activeSection.enabled}
                        onChange={(event) =>
                          updateSection(
                            activeSection.id,
                            "enabled",
                            event.target.checked,
                          )
                        }
                        className="h-5 w-5 accent-[var(--maroon)]"
                      />

                    </label>

                  </div>

                </div>

              </div>

              {/* EDITOR FOOTER */}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/10 bg-[var(--ivory)]/40 p-4">

                <div className="flex gap-2">

                  <button
                    type="button"
                    disabled={
                      draft.findIndex(
                        (section) => section.id === activeSection.id,
                      ) === 0
                    }
                    onClick={() => moveSection(activeSection.id, -1)}
                    className="min-h-9 rounded-lg border border-black/15 px-3 text-xs font-semibold disabled:opacity-30"
                  >
                    ↑ Move up
                  </button>

                  <button
                    type="button"
                    disabled={
                      draft.findIndex(
                        (section) => section.id === activeSection.id,
                      ) === draft.length - 1
                    }
                    onClick={() => moveSection(activeSection.id, 1)}
                    className="min-h-9 rounded-lg border border-black/15 px-3 text-xs font-semibold disabled:opacity-30"
                  >
                    ↓ Move down
                  </button>

                </div>

                <span className="text-xs text-black/45">
                  Changes are not public until published.
                </span>

              </div>

            </section>
          )}

        </main>

      </div>

      {/* STICKY SAVE BAR */}

      <div className="relative z-10 mt-5 flex flex-col gap-3 rounded-2xl border border-[var(--gold)]/50 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-5">

        <div>
          <p className="text-sm font-bold text-[var(--maroon)]">
            {draftChanged
              ? "You have unsaved changes"
              : "All changes saved"}
          </p>

          <p className="mt-0.5 text-xs text-black/50">
            {hasUnpublishedChanges
              ? "Your saved draft is different from the live homepage."
              : "Your saved draft matches the live homepage."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">

          <button
            type="button"
            onClick={revertToPublished}
            disabled={busy}
            className="min-h-10 rounded-lg border border-black/15 px-3 text-xs font-semibold text-black/70 transition hover:bg-[var(--ivory)] disabled:opacity-40"
          >
            Restore published
          </button>

          <button
            type="button"
            onClick={() => void saveDraft()}
            disabled={busy || !draftChanged}
            className="min-h-10 rounded-lg bg-[var(--maroon)] px-5 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? "Saving..." : "Save draft"}
          </button>

        </div>

      </div>

    </div>
  );
}
