"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import ImageUpload from "@/components/admin/ImageUpload";
import MediaPicker from "@/components/admin/MediaPicker";
import type { MediaAsset } from "@/lib/media";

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

const newDraft: Draft = { name: "", slug: "", parentId: "", image: "", sortOrder: "0", isActive: true };

function makeSlug(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

async function getError(response: Response) {
  const body = await response.json().catch(() => ({})) as { error?: string };
  return body.error ?? `Request failed (${response.status}).`;
}

export default function CategoriesManager({ initialCategories }: { initialCategories: CategoryRecord[] }) {
  const [categories, setCategories] = useState(initialCategories);
  const [draft, setDraft] = useState(newDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  function selectMedia(asset: MediaAsset) {
    if (asset.resourceType === "image") setDraft((current) => ({ ...current, image: asset.url }));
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

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/categories", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId
          ? { id: editingId, image: draft.image || null, sortOrder: Number(draft.sortOrder), isActive: draft.isActive }
          : { name: draft.name, slug: draft.slug, parentId: draft.parentId || null, image: draft.image || null, sortOrder: Number(draft.sortOrder), isActive: draft.isActive }),
      });
      if (!response.ok) throw new Error(await getError(response));
      const saved = await response.json() as CategoryRecord;
      setCategories((current) => editingId
        ? current.map((category) => category.id === saved.id ? saved : category)
        : [...current, saved]);
      setNotice(editingId ? "Category details saved. Its name and URL were left unchanged." : "Category added.");
      if (!editingId) {
        setEditingId(saved.id);
        setDraft({ name: saved.name, slug: saved.slug, parentId: saved.parentId ?? "", image: saved.image ?? "", sortOrder: String(saved.sortOrder), isActive: saved.isActive });
      }
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Category could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function archive(category: CategoryRecord) {
    if (!window.confirm(`Archive “${category.name}”? This hides it from public category navigation but preserves its URL record.`)) return;
    setError("");
    try {
      const response = await fetch(`/api/admin/categories?id=${encodeURIComponent(category.id)}`, { method: "DELETE" });
      if (!response.ok) throw new Error(await getError(response));
      setCategories((current) => current.map((item) => item.id === category.id ? { ...item, isActive: false } : item));
      setDraft((current) => ({ ...current, isActive: false }));
      setNotice("Category archived; its name, slug and record were preserved.");
    } catch (archiveError) {
      setError(archiveError instanceof Error ? archiveError.message : "Category could not be archived.");
    }
  }

  const inputClass = "min-h-11 w-full rounded border border-black/15 bg-white px-3 text-sm";

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,.8fr)]">
      <section className="min-w-0 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
        <h2 className="font-serif text-2xl font-bold text-[var(--maroon)]">Existing category tree</h2>
        <p className="mt-1 text-sm text-black/60">Names, slugs and parent relationships are protected to preserve current routes.</p>
        <div className="mt-5 grid gap-2">
          {categories.map((category) => (
            <article key={category.id} className="flex items-center justify-between gap-3 rounded border border-black/10 p-3">
              <div className="flex min-w-0 items-center gap-3">
                {category.image && <span className="relative h-12 w-10 flex-none overflow-hidden rounded bg-[var(--ivory)]"><Image src={category.image} alt="" fill sizes="40px" className="object-cover" /></span>}
                <div className="min-w-0">
                  <p className="truncate font-semibold">{category.parentId ? "↳ " : ""}{category.name}</p>
                  <p className="truncate text-xs text-black/55">/{category.slug} · {category.isActive ? "Visible" : "Archived"}</p>
                </div>
              </div>
              <div className="flex flex-none gap-2">
                <Link href={`/admin/categories/${category.id}`} className="inline-flex min-h-9 items-center rounded border border-[var(--maroon)] px-3 text-sm text-[var(--maroon)] hover:bg-[var(--ivory)]">Manage</Link>
                <button type="button" onClick={() => edit(category)} className="min-h-9 rounded border border-black/20 px-3 text-sm hover:bg-[var(--ivory)]">Settings</button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <form onSubmit={save} className="grid gap-4 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.15em] text-[var(--maroon)]">{editingId ? "Existing category" : "New category"}</p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-[var(--maroon)]">{editingId ? "Category settings" : "Add category"}</h2>
        </div>
        {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {notice && <p role="status" className="rounded bg-green-50 p-3 text-sm text-green-900">{notice}</p>}
        <label className="grid gap-1.5 text-sm font-medium">Name
          <input required disabled={Boolean(editingId)} value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value, slug: makeSlug(event.target.value) }))} className={inputClass} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">URL slug
          <input required disabled={Boolean(editingId)} value={draft.slug} onChange={(event) => setDraft((current) => ({ ...current, slug: event.target.value }))} className={inputClass} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">Parent category
          <select disabled={Boolean(editingId)} value={draft.parentId} onChange={(event) => setDraft((current) => ({ ...current, parentId: event.target.value }))} className={inputClass}>
            <option value="">Top-level category</option>
            {categories.filter((category) => category.parentId === null).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">Image path or Cloudinary URL
          <input value={draft.image} onChange={(event) => setDraft((current) => ({ ...current, image: event.target.value }))} className={inputClass} placeholder="/images/categories/example.webp" />
        </label>
        {draft.image && <div className="relative aspect-[3/2] overflow-hidden rounded border border-black/10"><Image src={draft.image} alt="" fill sizes="360px" className="object-cover" /></div>}
        <ImageUpload onUploaded={(url) => setDraft((current) => ({ ...current, image: url }))} />
        <MediaPicker onSelect={selectMedia} />
        <label className="grid gap-1.5 text-sm font-medium">Sort order
          <input type="number" min="0" value={draft.sortOrder} onChange={(event) => setDraft((current) => ({ ...current, sortOrder: event.target.value }))} className={inputClass} />
        </label>
        <label className="flex min-h-8 items-center gap-2 text-sm"><input type="checkbox" checked={draft.isActive} onChange={(event) => setDraft((current) => ({ ...current, isActive: event.target.checked }))} /> Visible in public catalog</label>
        <div className="flex flex-wrap gap-2 border-t border-black/10 pt-4">
          <button disabled={saving} className="min-h-11 rounded bg-[var(--maroon)] px-5 font-semibold text-white disabled:opacity-50">{saving ? "Saving..." : "Save category"}</button>
          {editingId && <button type="button" onClick={() => {
            const category = categories.find((item) => item.id === editingId);
            if (category) void archive(category);
          }} className="min-h-11 rounded border border-red-700 px-4 text-sm text-red-800">Archive</button>}
          <button type="button" onClick={() => { setEditingId(null); setDraft(newDraft); setError(""); setNotice(""); }} className="min-h-11 rounded border border-black/20 px-4 text-sm">New</button>
        </div>
      </form>
    </div>
  );
}
