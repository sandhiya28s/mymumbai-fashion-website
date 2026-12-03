"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import ImageUpload from "@/components/admin/ImageUpload";
import MediaPicker from "@/components/admin/MediaPicker";
import type { MediaAsset } from "@/lib/media";
import type { WebsitePageContent, WebsitePageSection, WebsitePageSectionType, WebsitePageSlug } from "@/lib/website-pages";

type ManagedPage = {
  slug: WebsitePageSlug;
  label: string;
  draftContent: WebsitePageContent;
  publishedContent: WebsitePageContent | null;
  updatedAt: string | null;
};

const sectionTypes: { value: WebsitePageSectionType; label: string }[] = [
  { value: "text", label: "Text section" },
  { value: "image", label: "Image section" },
  { value: "gallery", label: "Image gallery" },
  { value: "cta", label: "Call to action" },
  { value: "download", label: "PDF download" },
];

function makeSection(type: WebsitePageSectionType, sortOrder: number): WebsitePageSection {
  return {
    id: `page-section-${Date.now()}`,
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
  const body = await response.json().catch(() => null) as { error?: string; issues?: Array<{ message?: string; path?: Array<string | number> }> } | null;
  const issue = body?.issues?.find((item) => item.message);
  return [body?.error, issue?.message].filter(Boolean).join(" ") || `Request failed (${response.status}).`;
}

export default function WebsitePagesManager({ initialPages }: { initialPages: ManagedPage[] }) {
  const [pages, setPages] = useState(initialPages);
  const [slug, setSlug] = useState(initialPages[0]?.slug ?? "additional-service");
  const [newSectionType, setNewSectionType] = useState<WebsitePageSectionType>("text");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const selectedPage = pages.find((page) => page.slug === slug);
  const draft = selectedPage?.draftContent;
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(selectedPage?.draftContent));
  const draftSnapshot = JSON.stringify(draft);
  const draftChanged = draftSnapshot !== savedSnapshot;

  function updatePage<K extends keyof WebsitePageContent>(key: K, value: WebsitePageContent[K]) {
    setPages((current) => current.map((page) => page.slug === slug && page.draftContent
      ? { ...page, draftContent: { ...page.draftContent, [key]: value } }
      : page));
    setNotice("");
  }

  function updateSection<K extends keyof WebsitePageSection>(id: string, key: K, value: WebsitePageSection[K]) {
    if (!draft) return;
    updatePage("sections", draft.sections.map((section) => section.id === id ? { ...section, [key]: value } : section));
  }

  function addSection() {
    if (!draft) return;
    updatePage("sections", [...ordered(draft.sections), makeSection(newSectionType, draft.sections.length)]);
  }

  function removeSection(id: string) {
    if (!draft) return;
    updatePage("sections", ordered(draft.sections.filter((section) => section.id !== id))
      .map((section, sortOrder) => ({ ...section, sortOrder })));
  }

  function moveSection(id: string, direction: -1 | 1) {
    if (!draft) return;
    const sections = ordered(draft.sections);
    const index = sections.findIndex((section) => section.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= sections.length) return;
    [sections[index], sections[target]] = [sections[target], sections[index]];
    updatePage("sections", sections.map((section, sortOrder) => ({ ...section, sortOrder })));
  }

  function selectMedia(asset: MediaAsset) {
    if (asset.resourceType !== "image") return;
    updatePage("bannerImage", asset.url);
  }

  async function saveDraft() {
    if (!draft) return;
    setBusy(true);
    setError("");
    setNotice("");
    const content = { ...draft, sections: ordered(draft.sections).map((section, sortOrder) => ({ ...section, sortOrder })) };
    try {
      const response = await fetch("/api/admin/pages", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, content }),
      });
      if (!response.ok) throw new Error(await responseError(response));
      setPages((current) => current.map((page) => page.slug === slug ? { ...page, draftContent: content, updatedAt: new Date().toISOString() } : page));
      setSavedSnapshot(JSON.stringify(content));
      setNotice("Draft saved. The public page has not changed.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Page draft could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function publishDraft() {
    if (draftChanged) {
      setError("Save the draft before publishing it.");
      return;
    }
    if (!window.confirm(`Publish the saved ${selectedPage?.label ?? "page"} draft?`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/pages/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      if (!response.ok) throw new Error(await responseError(response));
      const result = await response.json() as { publishedContent: WebsitePageContent };
      setPages((current) => current.map((page) => page.slug === slug ? { ...page, publishedContent: result.publishedContent } : page));
      setNotice("Page draft published.");
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : "Page draft could not be published.");
    } finally {
      setBusy(false);
    }
  }

  function restorePublished() {
    if (!selectedPage?.publishedContent) return;
    if (!window.confirm("Replace the current draft with the published page?")) return;
    const content = selectedPage.publishedContent;
    setPages((current) => current.map((page) => page.slug === slug ? { ...page, draftContent: content } : page));
    setSavedSnapshot(JSON.stringify(content));
    setError("");
    setNotice("Draft restored from the published version.");
  }

  const inputClass = "min-h-10 w-full rounded border border-black/15 bg-white px-3 text-sm";
  const fieldClass = "grid gap-1.5 text-sm font-medium";

  if (!selectedPage || !draft) return <p role="status">No website pages are configured.</p>;

  return (
    <div className="grid gap-5">
      <section className="grid gap-4 rounded border border-[var(--gold)]/40 bg-white p-4 sm:grid-cols-[minmax(240px,.8fr)_1fr] sm:items-end sm:p-6">
        <label className={fieldClass}>Select existing page
          <select value={slug} onChange={(event) => {
            const nextSlug = event.target.value as WebsitePageSlug;
            const page = pages.find((item) => item.slug === nextSlug);
            setSlug(nextSlug);
            setSavedSnapshot(JSON.stringify(page?.draftContent));
            setError("");
            setNotice("");
          }} className={inputClass}>
            {pages.map((page) => <option key={page.slug} value={page.slug}>{page.label} · {page.publishedContent ? "Published" : "Unpublished"}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-2 sm:justify-end">
          <Link
            href={`/${slug}?preview=draft`}
            target="_blank"
            aria-disabled={draftChanged}
            className={`inline-flex min-h-10 items-center rounded border px-4 text-sm ${draftChanged ? "pointer-events-none border-black/15 text-black/35" : "border-[var(--maroon)] text-[var(--maroon)]"}`}
          >
            Preview saved draft
          </Link>
          <button type="button" disabled={busy || draftChanged} onClick={() => void publishDraft()} className="min-h-10 rounded bg-[var(--maroon)] px-4 text-sm font-semibold text-white disabled:opacity-45">
            {busy ? "Working…" : "Publish"}
          </button>
        </div>
        <div className="text-xs text-black/60 sm:col-span-2">
          {draftChanged ? "Unsaved editor changes" : "Draft saved"} · {selectedPage.publishedContent ? "A published version is live" : "No CMS version is published; the existing page remains unchanged"}
        </div>
        {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-800 sm:col-span-2">{error}</p>}
        {notice && <p role="status" className="rounded bg-green-50 p-3 text-sm text-green-900 sm:col-span-2">{notice}</p>}
      </section>

      <section className="grid gap-3 rounded border border-[var(--gold)]/40 bg-white p-4 sm:grid-cols-2 sm:p-6">
        <label className={fieldClass}>Page title
          <input required value={draft.title} maxLength={240} onChange={(event) => updatePage("title", event.target.value)} className={inputClass} />
        </label>
        <label className={fieldClass}>Page description
          <textarea rows={3} value={draft.description} maxLength={5000} onChange={(event) => updatePage("description", event.target.value)} className="w-full rounded border border-black/15 bg-white px-3 py-2 text-sm sm:col-span-2" />
        </label>
        <label className={`${fieldClass} sm:col-span-2`}>Banner image path or URL
          <input value={draft.bannerImage ?? ""} onChange={(event) => updatePage("bannerImage", event.target.value || null)} className={inputClass} placeholder="/images/banner.webp" />
        </label>
        {draft.bannerImage && (
          <div className="relative aspect-[16/6] overflow-hidden rounded bg-[var(--ivory)] sm:col-span-2">
            <Image src={draft.bannerImage} alt="" fill sizes="100vw" className="object-cover" />
          </div>
        )}
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <ImageUpload onUploaded={(url) => updatePage("bannerImage", url)} />
          <MediaPicker onSelect={selectMedia} />
        </div>
      </section>

      <section className="flex flex-wrap items-end justify-between gap-3 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-5">
        <div>
          <h2 className="font-serif text-xl font-bold text-[var(--maroon)]">Content sections</h2>
          <p className="mt-1 text-sm text-black/60">Add text, images, galleries, calls to action or PDF downloads.</p>
        </div>
        <div className="flex gap-2">
          <select aria-label="Section type" value={newSectionType} onChange={(event) => setNewSectionType(event.target.value as WebsitePageSectionType)} className="min-h-10 rounded border border-black/15 bg-white px-3 text-sm">
            {sectionTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
          </select>
          <button type="button" onClick={addSection} className="min-h-10 rounded border border-[var(--maroon)] px-4 text-sm font-semibold text-[var(--maroon)]">Add section</button>
        </div>
      </section>

      {ordered(draft.sections).map((section, index, sections) => (
        <article key={section.id} className="grid gap-3 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-[var(--maroon)]">{sectionTypes.find((type) => type.value === section.type)?.label}</h3>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={index === 0} onClick={() => moveSection(section.id, -1)} className="min-h-9 rounded border border-black/15 px-3 text-xs disabled:opacity-40">Move up</button>
              <button type="button" disabled={index === sections.length - 1} onClick={() => moveSection(section.id, 1)} className="min-h-9 rounded border border-black/15 px-3 text-xs disabled:opacity-40">Move down</button>
              <button type="button" onClick={() => removeSection(section.id)} className="min-h-9 rounded border border-red-700 px-3 text-xs text-red-800">Remove section</button>
            </div>
          </div>
          <label className={fieldClass}>Section heading
            <input value={section.heading} maxLength={240} onChange={(event) => updateSection(section.id, "heading", event.target.value)} className={inputClass} />
          </label>
          <label className={fieldClass}>Description
            <textarea rows={3} value={section.body} maxLength={5000} onChange={(event) => updateSection(section.id, "body", event.target.value)} className="w-full rounded border border-black/15 bg-white px-3 py-2 text-sm" />
          </label>
          {(section.type === "image" || section.type === "gallery") && (
            <div className="grid gap-3">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {section.images.map((image, imageIndex) => (
                  <div key={`${image}-${imageIndex}`} className="relative aspect-[4/3] overflow-hidden rounded bg-[var(--ivory)]">
                    <Image src={image} alt="" fill sizes="33vw" className="object-cover" />
                    <button type="button" onClick={() => updateSection(section.id, "images", section.images.filter((_, itemIndex) => itemIndex !== imageIndex))} aria-label={`Remove image ${imageIndex + 1}`} className="absolute right-2 top-2 rounded bg-white px-2 py-1 text-xs text-red-800">Remove</button>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <ImageUpload multiple onUploaded={(url) => updateSection(section.id, "images", [...section.images, url])} />
                <MediaPicker onSelect={(asset) => {
                  if (asset.resourceType === "image") updateSection(section.id, "images", [...section.images, asset.url]);
                }} />
              </div>
            </div>
          )}
          {section.type === "cta" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={fieldClass}>Button label
                <input value={section.buttonText} maxLength={100} onChange={(event) => updateSection(section.id, "buttonText", event.target.value)} className={inputClass} />
              </label>
              <label className={fieldClass}>Destination URL
                <input value={section.href} maxLength={2048} onChange={(event) => updateSection(section.id, "href", event.target.value)} className={inputClass} placeholder="/shop" />
              </label>
            </div>
          )}
          {section.type === "download" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={fieldClass}>Download label
                <input value={section.documentLabel} maxLength={160} onChange={(event) => updateSection(section.id, "documentLabel", event.target.value)} className={inputClass} placeholder="Download document" />
              </label>
              <label className={fieldClass}>PDF URL
                <input value={section.documentUrl} maxLength={2048} onChange={(event) => updateSection(section.id, "documentUrl", event.target.value)} className={inputClass} />
              </label>
              <div className="grid gap-2 sm:col-span-2">
                <ImageUpload allowPdf onUploaded={(url) => updateSection(section.id, "documentUrl", url)} />
                <MediaPicker accept="pdf" label="Choose PDF from media library" onSelect={(asset) => updateSection(section.id, "documentUrl", asset.url)} />
              </div>
            </div>
          )}
          <label className="flex min-h-9 items-center gap-2 text-sm">
            <input type="checkbox" checked={section.enabled} onChange={(event) => updateSection(section.id, "enabled", event.target.checked)} />
            Show when this page is published
          </label>
        </article>
      ))}
      {!draft.sections.length && <p className="rounded border border-dashed border-black/20 bg-white p-7 text-center text-sm text-black/60">No content sections yet. Add one above.</p>}

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--gold)]/50 bg-white/95 p-3 shadow-lg backdrop-blur">
        <button type="button" onClick={restorePublished} disabled={busy || !selectedPage.publishedContent} className="min-h-10 rounded border border-black/20 px-4 text-sm disabled:opacity-45">
          Restore published
        </button>
        <button type="button" onClick={() => void saveDraft()} disabled={busy || !draftChanged} className="min-h-10 rounded bg-[var(--maroon)] px-5 text-sm font-semibold text-white disabled:opacity-45">
          {busy ? "Saving…" : "Save draft"}
        </button>
      </div>
    </div>
  );
}
