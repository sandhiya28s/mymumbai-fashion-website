
"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Search,
  FileText,
  Image as ImageIcon,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  Save,
  Send,
  RotateCcw,
  X,
  Layers,
  Eye,
  CheckCircle2,
  Clock,
} from "lucide-react";

import ImageUpload from "@/components/admin/ImageUpload";
import MediaPicker from "@/components/admin/MediaPicker";
import type { MediaAsset } from "@/lib/media";
import type {
  WebsitePageContent,
  WebsitePageSection,
  WebsitePageSectionType,
  WebsitePageSlug,
} from "@/lib/website-pages";

type ManagedPage = {
  slug: WebsitePageSlug;
  label: string;
  draftContent: WebsitePageContent;
  publishedContent: WebsitePageContent | null;
  updatedAt: string | null;
};

const sectionTypes: {
  value: WebsitePageSectionType;
  label: string;
}[] = [
  { value: "text", label: "Text section" },
  { value: "image", label: "Image section" },
  { value: "gallery", label: "Image gallery" },
  { value: "cta", label: "Call to action" },
  { value: "download", label: "PDF download" },
];

function makeSection(
  type: WebsitePageSectionType,
  sortOrder: number
): WebsitePageSection {
  return {
    id: `page-section-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 9)}`,
    type,
    heading: "",
    body: "",
    images: [],
    buttonText: "",
    href: "",
    documentUrl: "",
    documentLabel: "",
    enabled: true,
    sortOrder,
  };
}

function ordered(sections: WebsitePageSection[]) {
  return [...sections].sort((a, b) => a.sortOrder - b.sortOrder);
}

async function responseError(response: Response) {
  const body = (await response.json().catch(() => null)) as {
    error?: string;
    issues?: Array<{
      message?: string;
      path?: Array<string | number>;
    }>;
  } | null;

  const issue = body?.issues?.find((item) => item.message);

  return (
    [body?.error, issue?.message].filter(Boolean).join(" ") ||
    `Request failed (${response.status}).`
  );
}

export default function WebsitePagesManager({
  initialPages,
}: {
  initialPages: ManagedPage[];
}) {
  const [pages, setPages] = useState(initialPages);
  const [slug, setSlug] = useState(
    initialPages[0]?.slug ?? "additional-service"
  );

  const [pageSearch, setPageSearch] = useState("");
  const [newSectionType, setNewSectionType] =
    useState<WebsitePageSectionType>("text");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const selectedPage = pages.find((page) => page.slug === slug);
  const draft = selectedPage?.draftContent;

  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify(initialPages[0]?.draftContent)
  );

  const draftSnapshot = JSON.stringify(draft);
  const draftChanged = draftSnapshot !== savedSnapshot;

  const filteredPages = useMemo(() => {
    const query = pageSearch.trim().toLowerCase();

    return pages.filter(
      (page) =>
        page.label.toLowerCase().includes(query) ||
        page.slug.toLowerCase().includes(query)
    );
  }, [pages, pageSearch]);

  const inputClass =
    "min-h-11 w-full rounded-lg border border-black/15 bg-white px-3 text-sm outline-none transition focus:border-[var(--maroon)] focus:ring-2 focus:ring-[var(--maroon)]/10";

  const textareaClass =
    "w-full rounded-lg border border-black/15 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[var(--maroon)] focus:ring-2 focus:ring-[var(--maroon)]/10";

  const fieldClass = "grid gap-1.5 text-sm font-medium text-black/75";

  function updatePage<K extends keyof WebsitePageContent>(
    key: K,
    value: WebsitePageContent[K]
  ) {
    setPages((current) =>
      current.map((page) =>
        page.slug === slug
          ? {
              ...page,
              draftContent: {
                ...page.draftContent,
                [key]: value,
              },
            }
          : page
      )
    );

    setNotice("");
  }

  function updateSection<K extends keyof WebsitePageSection>(
    id: string,
    key: K,
    value: WebsitePageSection[K]
  ) {
    if (!draft) return;

    updatePage(
      "sections",
      draft.sections.map((section) =>
        section.id === id
          ? {
              ...section,
              [key]: value,
            }
          : section
      )
    );
  }

  function addSection() {
    if (!draft) return;

    updatePage("sections", [
      ...ordered(draft.sections),
      makeSection(newSectionType, draft.sections.length),
    ]);
  }

  function removeSection(id: string) {
    if (!draft) return;

    updatePage(
      "sections",
      ordered(draft.sections.filter((section) => section.id !== id)).map(
        (section, sortOrder) => ({
          ...section,
          sortOrder,
        })
      )
    );
  }

  function moveSection(id: string, direction: -1 | 1) {
    if (!draft) return;

    const sections = ordered(draft.sections);
    const index = sections.findIndex((section) => section.id === id);
    const target = index + direction;

    if (index < 0 || target < 0 || target >= sections.length) return;

    [sections[index], sections[target]] = [
      sections[target],
      sections[index],
    ];

    updatePage(
      "sections",
      sections.map((section, sortOrder) => ({
        ...section,
        sortOrder,
      }))
    );
  }

  function selectMedia(asset: MediaAsset) {
    if (asset.resourceType !== "image") return;
    updatePage("bannerImage", asset.url);
  }

  function selectPage(nextSlug: WebsitePageSlug) {
    const page = pages.find((item) => item.slug === nextSlug);

    setSlug(nextSlug);
    setSavedSnapshot(JSON.stringify(page?.draftContent));
    setError("");
    setNotice("");
  }

  async function saveDraft() {
    if (!draft || busy) return;

    setBusy(true);
    setError("");
    setNotice("");

    const content = {
      ...draft,
      sections: ordered(draft.sections).map((section, sortOrder) => ({
        ...section,
        sortOrder,
      })),
    };

    try {
      const response = await fetch("/api/admin/pages", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          slug,
          content,
        }),
      });

      if (!response.ok) {
        throw new Error(await responseError(response));
      }

      setPages((current) =>
        current.map((page) =>
          page.slug === slug
            ? {
                ...page,
                draftContent: content,
                updatedAt: new Date().toISOString(),
              }
            : page
        )
      );

      setSavedSnapshot(JSON.stringify(content));
      setNotice("Draft saved successfully. The public page has not changed.");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Page draft could not be saved."
      );
    } finally {
      setBusy(false);
    }
  }

  async function publishDraft() {
    if (!selectedPage || busy) return;

    if (draftChanged) {
      setError("Save the draft before publishing it.");
      return;
    }

    if (
      !window.confirm(
        `Publish the saved "${selectedPage.label}" draft?`
      )
    ) {
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/pages/publish", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ slug }),
      });

      if (!response.ok) {
        throw new Error(await responseError(response));
      }

      const result = (await response.json()) as {
        publishedContent: WebsitePageContent;
      };

      setPages((current) =>
        current.map((page) =>
          page.slug === slug
            ? {
                ...page,
                publishedContent: result.publishedContent,
              }
            : page
        )
      );

      setNotice("Page published successfully.");
    } catch (publishError) {
      setError(
        publishError instanceof Error
          ? publishError.message
          : "Page draft could not be published."
      );
    } finally {
      setBusy(false);
    }
  }

  function restorePublished() {
    if (!selectedPage?.publishedContent || busy) return;

    if (
      !window.confirm(
        "Replace the current draft with the published page?"
      )
    ) {
      return;
    }

    const content = selectedPage.publishedContent;

    setPages((current) =>
      current.map((page) =>
        page.slug === slug
          ? {
              ...page,
              draftContent: content,
            }
          : page
      )
    );

    setSavedSnapshot(JSON.stringify(content));
    setError("");
    setNotice("Draft restored from the published version.");
  }

  if (!selectedPage || !draft) {
    return (
      <div className="rounded-xl border border-dashed border-black/20 bg-white p-10 text-center">
        <FileText
          size={36}
          className="mx-auto text-[var(--maroon)]"
        />
        <p className="mt-3 font-semibold text-[var(--maroon)]">
          No website pages are configured.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Page selector */}
      <section className="overflow-hidden rounded-xl border border-[var(--gold)]/40 bg-white shadow-sm">
        <div className="border-b border-black/5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-bold text-[var(--maroon)]">
                Website pages
              </h2>
              <p className="mt-1 text-sm text-black/55">
                Select a page to manage its content.
              </p>
            </div>

            <span className="rounded-full bg-[var(--ivory)] px-3 py-1.5 text-xs font-semibold text-[var(--maroon)]">
              {pages.length} pages available
            </span>
          </div>

          <div className="relative mt-5">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40"
            />

            <input
              value={pageSearch}
              onChange={(event) => setPageSearch(event.target.value)}
              placeholder="Search page name or URL..."
              className={`${inputClass} pl-10 pr-10`}
            />

            {pageSearch && (
              <button
                type="button"
                onClick={() => setPageSearch("")}
                aria-label="Clear page search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-black/40 hover:text-black"
              >
                <X size={17} />
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
          {filteredPages.map((page) => {
            const active = page.slug === slug;

            return (
              <button
                key={page.slug}
                type="button"
                onClick={() => selectPage(page.slug)}
                className={`rounded-xl border p-4 text-left transition ${
                  active
                    ? "border-[var(--maroon)] bg-[var(--ivory)] ring-1 ring-[var(--maroon)]/20"
                    : "border-black/10 hover:border-[var(--gold)] hover:bg-[#faf9f6]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <FileText
                      size={18}
                      className="shrink-0 text-[var(--maroon)]"
                    />
                    <span className="truncate text-sm font-semibold text-[var(--maroon)]">
                      {page.label}
                    </span>
                  </div>

                  {page.publishedContent ? (
                    <CheckCircle2
                      size={17}
                      className="shrink-0 text-green-700"
                    />
                  ) : (
                    <Clock
                      size={17}
                      className="shrink-0 text-amber-600"
                    />
                  )}
                </div>

                <p className="mt-3 truncate text-xs text-black/50">
                  /{page.slug}
                </p>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-xs text-black/55">
                    {page.draftContent.sections.length} sections
                  </span>

                  <span
                    className={`rounded-full px-2 py-1 text-[10px] font-semibold ${
                      page.publishedContent
                        ? "bg-green-100 text-green-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {page.publishedContent
                      ? "Published"
                      : "Unpublished"}
                  </span>
                </div>
              </button>
            );
          })}

          {!filteredPages.length && (
            <p className="rounded-lg bg-[var(--ivory)] p-5 text-sm text-black/55 sm:col-span-2 lg:col-span-3">
              No pages match your search.
            </p>
          )}
        </div>
      </section>

      {/* Editor toolbar */}
      <section className="rounded-xl border border-[var(--gold)]/40 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-black/45">
              Currently editing
            </p>

            <h2 className="mt-1 truncate font-serif text-2xl font-bold text-[var(--maroon)]">
              {selectedPage.label}
            </h2>

            <p className="mt-1 truncate text-xs text-black/50">
              /{slug}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href={`/${slug}?preview=draft`}
              target="_blank"
              aria-disabled={draftChanged}
              className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold transition ${
                draftChanged
                  ? "pointer-events-none border-black/10 text-black/30"
                  : "border-[var(--maroon)] text-[var(--maroon)] hover:bg-[var(--ivory)]"
              }`}
            >
              <Eye size={15} />
              Preview saved draft
              <ExternalLink size={13} />
            </Link>

            <button
              type="button"
              disabled={busy || draftChanged}
              onClick={() => void publishDraft()}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[var(--maroon)] px-4 text-xs font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send size={15} />
              {busy ? "Working..." : "Publish"}
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-black/5 pt-4 text-xs">
          <span
            className={`rounded-full px-3 py-1.5 font-semibold ${
              draftChanged
                ? "bg-amber-100 text-amber-800"
                : "bg-green-100 text-green-800"
            }`}
          >
            {draftChanged ? "Unsaved changes" : "Draft saved"}
          </span>

          <span className="text-black/50">
            {selectedPage.publishedContent
              ? "A published version is live"
              : "No CMS version is published"}
          </span>

          {selectedPage.updatedAt && (
            <span className="text-black/45">
              Last updated:{" "}
              {new Date(selectedPage.updatedAt).toLocaleString()}
            </span>
          )}
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          >
            {error}
          </p>
        )}

        {notice && (
          <p
            role="status"
            className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900"
          >
            {notice}
          </p>
        )}
      </section>

      {/* Main editor: two columns */}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.5fr)]">

        {/* Left column: Page settings */}
        <section className="space-y-5 rounded-xl border border-[var(--gold)]/40 bg-white p-4 shadow-sm sm:p-6">
          <div className="border-b border-black/5 pb-4">
            <div className="flex items-center gap-2">
              <ImageIcon
                size={19}
                className="text-[var(--maroon)]"
              />
              <h2 className="font-serif text-xl font-bold text-[var(--maroon)]">
                Page settings
              </h2>
            </div>

            <p className="mt-1 text-xs text-black/50">
              Edit the title, description and banner image.
            </p>
          </div>

          <label className={fieldClass}>
            Page title
            <input
              required
              value={draft.title}
              maxLength={240}
              onChange={(event) =>
                updatePage("title", event.target.value)
              }
              className={inputClass}
            />
          </label>

          <label className={fieldClass}>
            Page description
            <textarea
              rows={5}
              value={draft.description}
              maxLength={5000}
              onChange={(event) =>
                updatePage("description", event.target.value)
              }
              className={textareaClass}
            />
          </label>

          <div className="space-y-3">
            <label className={fieldClass}>
              Banner image path or URL
              <input
                value={draft.bannerImage ?? ""}
                onChange={(event) =>
                  updatePage(
                    "bannerImage",
                    event.target.value || null
                  )
                }
                className={inputClass}
                placeholder="/images/banner.webp"
              />
            </label>

            {draft.bannerImage && (
              <div className="relative aspect-[16/9] overflow-hidden rounded-lg bg-[var(--ivory)]">
                <Image
                  src={draft.bannerImage}
                  alt="Page banner preview"
                  fill
                  sizes="(max-width: 1280px) 100vw, 400px"
                  className="object-cover"
                />
              </div>
            )}

            <div className="grid gap-2">
              <ImageUpload
                onUploaded={(url) =>
                  updatePage("bannerImage", url)
                }
              />

              <MediaPicker
                onSelect={selectMedia}
                label="Choose banner from media library"
              />
            </div>
          </div>

          <div className="rounded-lg bg-[var(--ivory)] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-black/50">
              Page information
            </p>

            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-black/55">URL</span>
                <span className="max-w-[65%] truncate font-medium text-[var(--maroon)]">
                  /{slug}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-black/55">Sections</span>
                <span className="font-semibold text-[var(--maroon)]">
                  {draft.sections.length}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-black/55">Enabled sections</span>
                <span className="font-semibold text-[var(--maroon)]">
                  {draft.sections.filter((section) => section.enabled).length}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Right column: Content sections */}
        <section className="space-y-5">
          <div className="rounded-xl border border-[var(--gold)]/40 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Layers
                    size={19}
                    className="text-[var(--maroon)]"
                  />
                  <h2 className="font-serif text-xl font-bold text-[var(--maroon)]">
                    Content sections
                  </h2>
                </div>

                <p className="mt-1 text-xs text-black/50">
                  Add, edit and reorder your page sections.
                </p>
              </div>

              <span className="w-fit rounded-full bg-[var(--ivory)] px-3 py-1.5 text-xs font-semibold text-[var(--maroon)]">
                {draft.sections.length} sections
              </span>
            </div>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <select
                aria-label="Section type"
                value={newSectionType}
                onChange={(event) =>
                  setNewSectionType(
                    event.target.value as WebsitePageSectionType
                  )
                }
                className={inputClass}
              >
                {sectionTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={addSection}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--maroon)] px-5 text-sm font-semibold text-white transition hover:opacity-90"
              >
                <Plus size={17} />
                Add section
              </button>
            </div>
          </div>

          {ordered(draft.sections).map((section, index, sections) => (
            <article
              key={section.id}
              className="overflow-hidden rounded-xl border border-[var(--gold)]/40 bg-white shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 bg-[var(--ivory)]/60 p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--maroon)] text-sm font-bold text-white">
                    {index + 1}
                  </span>

                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-[var(--maroon)]">
                      {sectionTypes.find(
                        (type) => type.value === section.type
                      )?.label ?? "Content section"}
                    </h3>

                    <p className="text-xs text-black/45">
                      {section.enabled ? "Visible" : "Hidden"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveSection(section.id, -1)}
                    aria-label="Move section up"
                    className="grid size-9 place-items-center rounded-lg border border-black/10 bg-white text-black/60 hover:bg-[var(--ivory)] disabled:opacity-30"
                  >
                    <ArrowUp size={15} />
                  </button>

                  <button
                    type="button"
                    disabled={index === sections.length - 1}
                    onClick={() => moveSection(section.id, 1)}
                    aria-label="Move section down"
                    className="grid size-9 place-items-center rounded-lg border border-black/10 bg-white text-black/60 hover:bg-[var(--ivory)] disabled:opacity-30"
                  >
                    <ArrowDown size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={() => removeSection(section.id)}
                    aria-label="Remove section"
                    className="grid size-9 place-items-center rounded-lg border border-red-200 bg-white text-red-700 hover:bg-red-50"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="space-y-4 p-4 sm:p-5">
                <label className={fieldClass}>
                  Section heading
                  <input
                    value={section.heading}
                    maxLength={240}
                    onChange={(event) =>
                      updateSection(
                        section.id,
                        "heading",
                        event.target.value
                      )
                    }
                    className={inputClass}
                    placeholder="Enter section heading"
                  />
                </label>

                <label className={fieldClass}>
                  Description
                  <textarea
                    rows={4}
                    value={section.body}
                    maxLength={5000}
                    onChange={(event) =>
                      updateSection(
                        section.id,
                        "body",
                        event.target.value
                      )
                    }
                    className={textareaClass}
                    placeholder="Write your section content..."
                  />
                </label>

                {(section.type === "image" ||
                  section.type === "gallery") && (
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-black/75">
                      Section images
                    </p>

                    {section.images.length > 0 && (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {section.images.map((image, imageIndex) => (
                          <div
                            key={`${image}-${imageIndex}`}
                            className="relative aspect-[4/3] overflow-hidden rounded-lg bg-[var(--ivory)]"
                          >
                            <Image
                              src={image}
                              alt={`Section image ${imageIndex + 1}`}
                              fill
                              sizes="(max-width: 640px) 50vw, 200px"
                              className="object-cover"
                            />

                            <button
                              type="button"
                              onClick={() =>
                                updateSection(
                                  section.id,
                                  "images",
                                  section.images.filter(
                                    (_, itemIndex) =>
                                      itemIndex !== imageIndex
                                  )
                                )
                              }
                              aria-label="Remove image"
                              className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-white text-red-700 shadow hover:bg-red-50"
                            >
                              <X size={15} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <ImageUpload
                      multiple
                      onUploaded={(url) =>
                        updateSection(section.id, "images", [
                          ...section.images,
                          url,
                        ])
                      }
                    />

                    <MediaPicker
                      label="Choose images from media library"
                      onSelect={(asset) => {
                        if (asset.resourceType !== "image") return;

                        updateSection(section.id, "images", [
                          ...section.images,
                          asset.url,
                        ]);
                      }}
                    />
                  </div>
                )}

                {section.type === "cta" && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className={fieldClass}>
                      Button label
                      <input
                        value={section.buttonText}
                        maxLength={100}
                        onChange={(event) =>
                          updateSection(
                            section.id,
                            "buttonText",
                            event.target.value
                          )
                        }
                        className={inputClass}
                        placeholder="Shop now"
                      />
                    </label>

                    <label className={fieldClass}>
                      Destination URL
                      <input
                        value={section.href}
                        maxLength={2048}
                        onChange={(event) =>
                          updateSection(
                            section.id,
                            "href",
                            event.target.value
                          )
                        }
                        className={inputClass}
                        placeholder="/shop"
                      />
                    </label>
                  </div>
                )}

                {section.type === "download" && (
                  <div className="space-y-4">
                    <label className={fieldClass}>
                      Download label
                      <input
                        value={section.documentLabel}
                        maxLength={160}
                        onChange={(event) =>
                          updateSection(
                            section.id,
                            "documentLabel",
                            event.target.value
                          )
                        }
                        className={inputClass}
                        placeholder="Download document"
                      />
                    </label>

                    <label className={fieldClass}>
                      PDF URL
                      <input
                        value={section.documentUrl}
                        maxLength={2048}
                        onChange={(event) =>
                          updateSection(
                            section.id,
                            "documentUrl",
                            event.target.value
                          )
                        }
                        className={inputClass}
                        placeholder="PDF document URL"
                      />
                    </label>

                    <ImageUpload
                      allowPdf
                      onUploaded={(url) =>
                        updateSection(
                          section.id,
                          "documentUrl",
                          url
                        )
                      }
                    />

                    <MediaPicker
                      accept="pdf"
                      label="Choose PDF from media library"
                      onSelect={(asset) =>
                        updateSection(
                          section.id,
                          "documentUrl",
                          asset.url
                        )
                      }
                    />
                  </div>
                )}

                <label className="flex cursor-pointer items-center gap-3 rounded-lg bg-[#faf9f6] p-3 text-sm">
                  <input
                    type="checkbox"
                    checked={section.enabled}
                    onChange={(event) =>
                      updateSection(
                        section.id,
                        "enabled",
                        event.target.checked
                      )
                    }
                    className="size-4 accent-[var(--maroon)]"
                  />

                  <span>
                    <span className="block font-semibold text-[var(--maroon)]">
                      Show this section
                    </span>
                    <span className="text-xs text-black/50">
                      Display this section when the page is published.
                    </span>
                  </span>
                </label>
              </div>
            </article>
          ))}

          {!draft.sections.length && (
            <div className="rounded-xl border border-dashed border-black/20 bg-white p-10 text-center">
              <Layers
                size={35}
                className="mx-auto text-[var(--maroon)]"
              />

              <h3 className="mt-3 font-serif text-lg font-bold text-[var(--maroon)]">
                No content sections yet
              </h3>

              <p className="mt-1 text-sm text-black/50">
                Add a section to start building this page.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Bottom action bar */}
      <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--gold)]/50 bg-white/95 p-3 shadow-xl backdrop-blur-md sm:p-4">
        <button
          type="button"
          onClick={restorePublished}
          disabled={busy || !selectedPage.publishedContent}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-black/15 px-3 text-xs font-semibold text-black/65 transition hover:bg-[var(--ivory)] disabled:cursor-not-allowed disabled:opacity-40 sm:px-4 sm:text-sm"
        >
          <RotateCcw size={15} />
          Restore published
        </button>

        <button
          type="button"
          onClick={() => void saveDraft()}
          disabled={busy || !draftChanged}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[var(--maroon)] px-5 text-xs font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
        >
          <Save size={16} />
          {busy ? "Saving..." : "Save draft"}
        </button>
      </div>
    </div>
  );
}
