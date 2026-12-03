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

type CategoryOption = { id: string; name: string; slug: string; parentId: string | null; isActive: boolean };
type ProductOption = { id: string; name: string; slug: string; isActive: boolean; isFeatured: boolean };
type CollectionOption = { id: string; label: string };
type Props = {
  initialDraft: HomepageSection[];
  initialPublished: HomepageSection[];
  categories: CategoryOption[];
  products: ProductOption[];
  collections: CollectionOption[];
};

const typeLabels: Record<HomepageSectionType, string> = {
  hero: "Hero",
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
  const body = await response.json().catch(() => ({})) as { error?: string };
  return body.error ?? `Request failed (${response.status}).`;
}

function ordered(sections: HomepageSection[]) {
  return [...sections].sort((a, b) => a.sortOrder - b.sortOrder);
}

export default function HomepageManager({ initialDraft, initialPublished, categories, products, collections }: Props) {
  const [draft, setDraft] = useState(() => ordered(normalizeHomepageSections(initialDraft)));
  const [savedDraft, setSavedDraft] = useState(() => ordered(normalizeHomepageSections(initialDraft)));
  const [published, setPublished] = useState(() => ordered(normalizeHomepageSections(initialPublished)));
  const [newType, setNewType] = useState<HomepageSectionType>("products");
  const [productSearch, setProductSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function selectSectionImage(id: string, asset: MediaAsset) {
    if (asset.resourceType === "image") updateSection(id, "image", asset.url);
  }

  const draftChanged = useMemo(
    () => JSON.stringify(ordered(draft)) !== JSON.stringify(ordered(savedDraft)),
    [draft, savedDraft],
  );
  const hasUnpublishedChanges = useMemo(
    () => JSON.stringify(ordered(savedDraft)) !== JSON.stringify(ordered(published)),
    [savedDraft, published],
  );

  function updateSection<K extends keyof HomepageSection>(id: string, key: K, value: HomepageSection[K]) {
    setDraft((current) => current.map((section) => section.id === id ? { ...section, [key]: value } : section));
    setNotice("");
  }

  function moveSection(id: string, direction: -1 | 1) {
    setDraft((current) => {
      const currentOrdered = ordered(current);
      const index = currentOrdered.findIndex((section) => section.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= currentOrdered.length) return current;
      [currentOrdered[index], currentOrdered[target]] = [currentOrdered[target], currentOrdered[index]];
      return currentOrdered.map((section, sortOrder) => ({ ...section, sortOrder }));
    });
    setNotice("");
  }

  function addSection() {
    const section = createHomepageSection(newType, `section-${Date.now()}`);
    setDraft((current) => [...ordered(current), { ...section, sortOrder: current.length }]);
    setNotice("");
  }

  function removeSection(id: string) {
    setDraft((current) => ordered(current.filter((section) => section.id !== id))
      .map((section, sortOrder) => ({ ...section, sortOrder })));
    setNotice("");
  }

  async function saveDraft() {
    setBusy(true);
    setError("");
    setNotice("");
    const sections = ordered(draft).map((section, sortOrder) => ({ ...section, sortOrder }));
    try {
      const response = await fetch("/api/admin/homepage", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sections }),
      });
      if (!response.ok) throw new Error(await getError(response));
      setDraft(sections);
      setSavedDraft(sections);
      setNotice("Draft saved. The public homepage has not changed.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Homepage draft could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function publishDraft() {
    if (draftChanged) {
      setError("Save the draft before publishing it.");
      return;
    }
    if (!window.confirm("Publish the saved homepage draft? This will update the public homepage.")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/homepage/publish", { method: "POST" });
      if (!response.ok) throw new Error(await getError(response));
      const result = await response.json() as { publishedSections: HomepageSection[] };
      setPublished(ordered(normalizeHomepageSections(result.publishedSections)));
      setNotice("Homepage draft published.");
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : "Homepage draft could not be published.");
    } finally {
      setBusy(false);
    }
  }

  function revertToPublished() {
    if (!window.confirm("Replace the current draft with the published homepage?")) return;
    const nextDraft = ordered(published);
    setDraft(nextDraft);
    setSavedDraft(nextDraft);
    setError("");
    setNotice("Draft restored from the published version.");
  }

  const inputClass = "min-h-10 w-full rounded border border-black/15 bg-white px-3 text-sm";
  const textAreaClass = "w-full rounded border border-black/15 bg-white px-3 py-2 text-sm";
  const fieldClass = "grid gap-1.5 text-sm font-medium";

  return (
    <div className="grid gap-5">
      <section className="rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.15em] text-[var(--maroon)]">Homepage content</p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[var(--maroon)]">Draft and publish</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-black/65">
              Reorder, edit or hide supported homepage sections. Draft changes remain private until published.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link aria-disabled={draftChanged} href="/?preview=draft" target="_blank" className={`inline-flex min-h-10 items-center rounded border px-4 text-sm font-medium ${draftChanged ? "pointer-events-none border-black/15 text-black/35" : "border-[var(--maroon)] text-[var(--maroon)] hover:bg-[var(--ivory)]"}`}>
              Preview saved draft
            </Link>
            <button type="button" disabled={busy || draftChanged || !hasUnpublishedChanges} onClick={() => void publishDraft()} className="min-h-10 rounded bg-[var(--maroon)] px-4 text-sm font-semibold text-white disabled:opacity-45">
              {busy ? "Working..." : "Publish"}
            </button>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-black/10 pt-4 text-xs text-black/60">
          <span>{draftChanged ? "Unsaved editor changes" : "Draft saved"}</span>
          <span>{hasUnpublishedChanges ? "Draft differs from live homepage" : "Draft matches published homepage"}</span>
        </div>
        {error && <p role="alert" className="mt-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {notice && <p role="status" className="mt-4 rounded border border-green-200 bg-green-50 p-3 text-sm text-green-900">{notice}</p>}
      </section>

      <section className="flex flex-wrap items-end justify-between gap-3 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-5">
        <div>
          <h3 className="font-serif text-xl font-bold text-[var(--maroon)]">Add section</h3>
          <p className="mt-1 text-sm text-black/60">Choose a supported section template to add to the homepage.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Section type" value={newType} onChange={(event) => setNewType(event.target.value as HomepageSectionType)} className={`${inputClass} w-auto min-w-48`}>
            {homepageSectionTypes.map((type) => <option key={type} value={type}>{typeLabels[type]}</option>)}
          </select>
          <button type="button" onClick={addSection} className="min-h-10 rounded border border-[var(--maroon)] px-4 text-sm font-semibold text-[var(--maroon)] hover:bg-[var(--ivory)]">Add</button>
        </div>
      </section>

      <div className="grid gap-4">
        {ordered(draft).map((section, index, sections) => (
          <article key={section.id} className={`rounded border bg-white p-4 sm:p-5 ${section.enabled ? "border-[var(--gold)]/40" : "border-black/15 opacity-75"}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[.12em] text-[var(--maroon)]">{typeLabels[section.type]}</p>
                <h3 className="mt-1 font-serif text-xl font-bold text-[var(--charcoal)]">{section.title}</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={index === 0} onClick={() => moveSection(section.id, -1)} aria-label={`Move ${section.title} up`} className="min-h-9 rounded border border-black/15 px-3 text-sm disabled:opacity-35">Move up</button>
                <button type="button" disabled={index === sections.length - 1} onClick={() => moveSection(section.id, 1)} aria-label={`Move ${section.title} down`} className="min-h-9 rounded border border-black/15 px-3 text-sm disabled:opacity-35">Move down</button>
                <button type="button" onClick={() => removeSection(section.id)} className="min-h-9 rounded border border-red-700 px-3 text-sm text-red-800 hover:bg-red-50">Remove</button>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className={fieldClass}>Eyebrow
                <input value={section.eyebrow} maxLength={160} onChange={(event) => updateSection(section.id, "eyebrow", event.target.value)} className={inputClass} />
              </label>
              <label className={fieldClass}>Heading
                <input required value={section.title} maxLength={240} onChange={(event) => updateSection(section.id, "title", event.target.value)} className={inputClass} />
              </label>
              <label className={`${fieldClass} sm:col-span-2`}>Description
                <textarea rows={3} value={section.description} maxLength={3000} onChange={(event) => updateSection(section.id, "description", event.target.value)} className={textAreaClass} />
              </label>
              {section.type === "hero" && (
                <>
                  <label className={fieldClass}>Hero image path or URL
                    <input value={section.image ?? ""} onChange={(event) => updateSection(section.id, "image", event.target.value || null)} className={inputClass} placeholder="/images/banner.webp" />
                  </label>
                  <div className="grid gap-2">
                    <ImageUpload onUploaded={(url) => updateSection(section.id, "image", url)} />
                    <MediaPicker onSelect={(asset) => selectSectionImage(section.id, asset)} />
                  </div>
                </>
              )}
              {section.type === "products" && (
                <>
                  <label className={fieldClass}>Product source
                    <select value={section.productSource} onChange={(event) => updateSection(section.id, "productSource", event.target.value as HomepageSection["productSource"])} className={inputClass}>
                      <option value="latest">Latest active products</option>
                      <option value="category">Selected category and descendants</option>
                      <option value="featured">Featured products</option>
                      <option value="selected">Manually selected products</option>
                    </select>
                  </label>
                  {section.productSource === "category" && (
                    <label className={fieldClass}>Existing category
                      <select value={section.categorySlug} onChange={(event) => updateSection(section.id, "categorySlug", event.target.value)} className={inputClass}>
                        <option value="">Select category</option>
                        {categories.map((category) => <option key={category.id} value={category.slug} disabled={!category.isActive}>{category.parentId ? "— " : ""}{category.name}{category.isActive ? "" : " (archived)"}</option>)}
                      </select>
                    </label>
                  )}
                  {section.productSource === "selected" && (
                    <fieldset className="grid gap-2 sm:col-span-2">
                      <legend className="text-sm font-medium">Choose products (up to 24)</legend>
                      <input value={productSearch} onChange={(event) => setProductSearch(event.target.value)} className={inputClass} placeholder="Filter products by name" />
                      <div className="grid max-h-60 gap-1 overflow-y-auto rounded border border-black/10 p-2 sm:grid-cols-2">
                        {products.filter((product) => !productSearch.trim() || product.name.toLowerCase().includes(productSearch.trim().toLowerCase())).map((product) => {
                          const checked = (section.productIds ?? []).includes(product.id);
                          return (
                            <label key={product.id} className={`flex min-h-9 items-center gap-2 rounded px-2 text-xs ${product.isActive ? "hover:bg-[var(--ivory)]" : "text-black/45"}`}>
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={!product.isActive || (!checked && (section.productIds ?? []).length >= 24)}
                                onChange={(event) => updateSection(section.id, "productIds", event.target.checked
                                  ? [...(section.productIds ?? []), product.id]
                                  : (section.productIds ?? []).filter((id) => id !== product.id))}
                              />
                              <span className="truncate">{product.name}{product.isFeatured ? " · Featured" : ""}{product.isActive ? "" : " · Draft"}</span>
                            </label>
                          );
                        })}
                        {!products.length && <p className="p-2 text-xs text-black/55">No products available.</p>}
                      </div>
                      <p className="text-xs text-black/55">{(section.productIds ?? []).length} selected.</p>
                    </fieldset>
                  )}
                  <label className={fieldClass}>Number of products
                    <input type="number" min="1" max="12" value={section.productLimit} onChange={(event) => updateSection(section.id, "productLimit", Number(event.target.value))} className={inputClass} />
                  </label>
                </>
              )}
              {section.type === "collections" && (
                <fieldset className="grid gap-2 sm:col-span-2">
                  <legend className="text-sm font-medium">Featured collections</legend>
                  <p className="text-xs text-black/55">Choose specific collections or leave all unchecked to show every collection tile.</p>
                  <div className="grid max-h-48 gap-1 overflow-y-auto rounded border border-black/10 p-2 sm:grid-cols-2">
                    {collections.map((collection) => {
                      const checked = (section.collectionIds ?? []).includes(collection.id);
                      return (
                        <label key={collection.id} className="flex min-h-9 items-center gap-2 rounded px-2 text-xs hover:bg-[var(--ivory)]">
                          <input type="checkbox" checked={checked} onChange={(event) => updateSection(section.id, "collectionIds", event.target.checked
                            ? [...(section.collectionIds ?? []), collection.id]
                            : (section.collectionIds ?? []).filter((id) => id !== collection.id))} />
                          <span className="truncate">{collection.label}</span>
                        </label>
                      );
                    })}
                    {!collections.length && <p className="p-2 text-xs text-black/55">Add collections in Featured Collections first.</p>}
                  </div>
                </fieldset>
              )}
              {section.type !== "contact" && (
                <>
                  <label className={fieldClass}>Button or collection link
                    <input value={section.href} maxLength={2048} onChange={(event) => updateSection(section.id, "href", event.target.value)} className={inputClass} />
                  </label>
                  <label className={fieldClass}>Button label
                    <input value={section.buttonText} maxLength={100} onChange={(event) => updateSection(section.id, "buttonText", event.target.value)} className={inputClass} />
                  </label>
                </>
              )}
              <label className="flex min-h-10 items-center gap-2 text-sm font-medium sm:col-span-2">
                <input type="checkbox" checked={section.enabled} onChange={(event) => updateSection(section.id, "enabled", event.target.checked)} />
                Show on published homepage
              </label>
            </div>
          </article>
        ))}
        {!draft.length && (
          <div className="rounded border border-dashed border-black/20 bg-white p-10 text-center text-sm text-black/60">
            No homepage sections are configured. Add a section above to start a draft.
          </div>
        )}
      </div>

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--gold)]/50 bg-white/95 p-3 shadow-lg backdrop-blur">
        <p className="text-sm text-black/65">{draftChanged ? "You have unsaved section changes." : "Draft saved."}</p>
        <div className="flex gap-2">
          <button type="button" onClick={revertToPublished} disabled={busy} className="min-h-10 rounded border border-black/20 px-4 text-sm disabled:opacity-50">Restore published</button>
          <button type="button" onClick={() => void saveDraft()} disabled={busy || !draftChanged} className="min-h-10 rounded bg-[var(--maroon)] px-5 text-sm font-semibold text-white disabled:opacity-45">{busy ? "Saving..." : "Save draft"}</button>
        </div>
      </div>
    </div>
  );
}
