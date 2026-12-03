"use client";

import Image from "next/image";
import { useState } from "react";
import ImageUpload from "@/components/admin/ImageUpload";
import MediaPicker from "@/components/admin/MediaPicker";
import type { MediaAsset } from "@/lib/media";

type CategoryOption = { id: string; name: string; parentId: string | null; isActive: boolean };
type TileRecord = { id: string; label: string; categoryId: string | null; image: string | null; sortOrder: number };
type Draft = Omit<TileRecord, "id">;
const emptyDraft: Draft = { label: "", categoryId: null, image: null, sortOrder: 0 };

async function getError(response: Response) {
  const body = await response.json().catch(() => ({})) as { error?: string };
  return body.error ?? `Request failed (${response.status}).`;
}

export default function TilesManager({ initialTiles, categories }: { initialTiles: TileRecord[]; categories: CategoryOption[] }) {
  const [tiles, setTiles] = useState(initialTiles);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function selectMedia(asset: MediaAsset) {
    if (asset.resourceType === "image") setDraft((current) => ({ ...current, image: asset.url }));
  }

  function edit(tile: TileRecord) {
    setEditingId(tile.id);
    setDraft({ label: tile.label, categoryId: tile.categoryId, image: tile.image, sortOrder: tile.sortOrder });
    setError("");
    setNotice("");
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/tiles", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? { ...draft, id: editingId } : draft),
      });
      if (!response.ok) throw new Error(await getError(response));
      const saved = await response.json() as TileRecord;
      setTiles((current) => editingId
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [...current, saved]);
      setEditingId(saved.id);
      setDraft({ label: saved.label, categoryId: saved.categoryId, image: saved.image, sortOrder: saved.sortOrder });
      setNotice("Featured collection saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Collection could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(tile: TileRecord) {
    if (!window.confirm(`Remove “${tile.label}” from featured collections? The image file will not be deleted.`)) return;
    setError("");
    try {
      const response = await fetch(`/api/admin/tiles?id=${encodeURIComponent(tile.id)}`, { method: "DELETE" });
      if (!response.ok) throw new Error(await getError(response));
      setTiles((current) => current.filter((item) => item.id !== tile.id));
      if (editingId === tile.id) { setEditingId(null); setDraft(emptyDraft); }
      setNotice("Collection entry removed. The referenced image was preserved.");
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Collection could not be removed.");
    }
  }

  const inputClass = "min-h-11 w-full rounded border border-black/15 bg-white px-3 text-sm";

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,.85fr)]">
      <section className="rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
        <h2 className="font-serif text-2xl font-bold text-[var(--maroon)]">Featured collections</h2>
        <p className="mt-1 text-sm text-black/60">Collection links use the selected category&apos;s existing URL.</p>
        <div className="mt-5 grid gap-3">
          {tiles.map((tile) => (
            <article key={tile.id} className="flex items-center gap-3 rounded border border-black/10 p-3">
              {tile.image && <span className="relative h-16 w-14 flex-none overflow-hidden rounded bg-[var(--ivory)]"><Image src={tile.image} alt="" fill sizes="56px" className="object-cover" /></span>}
              <div className="min-w-0 flex-1"><h3 className="truncate font-semibold">{tile.label}</h3><p className="text-xs text-black/55">Order {tile.sortOrder}</p></div>
              <button type="button" onClick={() => edit(tile)} className="min-h-9 rounded border border-[var(--maroon)] px-3 text-sm text-[var(--maroon)]">Edit</button>
            </article>
          ))}
          {!tiles.length && <p className="rounded bg-[var(--ivory)] p-5 text-sm text-black/60">No collection tiles configured yet.</p>}
        </div>
      </section>

      <form onSubmit={save} className="grid gap-4 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
        <div><p className="text-xs font-semibold uppercase tracking-[.15em] text-[var(--maroon)]">{editingId ? "Edit collection" : "New collection"}</p><h2 className="mt-1 font-serif text-2xl font-bold text-[var(--maroon)]">Collection details</h2></div>
        {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {notice && <p role="status" className="rounded bg-green-50 p-3 text-sm text-green-900">{notice}</p>}
        <label className="grid gap-1.5 text-sm font-medium">Label
          <input required value={draft.label} maxLength={160} onChange={(event) => setDraft((current) => ({ ...current, label: event.target.value }))} className={inputClass} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">Existing category URL
          <select value={draft.categoryId ?? ""} onChange={(event) => setDraft((current) => ({ ...current, categoryId: event.target.value || null }))} className={inputClass}>
            <option value="">No category link</option>
            {categories.map((category) => <option key={category.id} value={category.id} disabled={!category.isActive}>{category.parentId ? "— " : ""}{category.name}{category.isActive ? "" : " (archived)"}</option>)}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">Image path or Cloudinary URL
          <input value={draft.image ?? ""} onChange={(event) => setDraft((current) => ({ ...current, image: event.target.value || null }))} className={inputClass} placeholder="/images/tiles/example.webp" />
        </label>
        {draft.image && <div className="relative aspect-[4/3] overflow-hidden rounded bg-[var(--ivory)]"><Image src={draft.image} alt="" fill sizes="420px" className="object-cover" /></div>}
        <ImageUpload onUploaded={(url) => setDraft((current) => ({ ...current, image: url }))} />
        <MediaPicker onSelect={selectMedia} />
        <label className="grid gap-1.5 text-sm font-medium">Sort order
          <input type="number" min="0" value={draft.sortOrder} onChange={(event) => setDraft((current) => ({ ...current, sortOrder: Number(event.target.value) }))} className={inputClass} />
        </label>
        <div className="flex flex-wrap gap-2 border-t border-black/10 pt-4">
          <button disabled={busy} className="min-h-11 rounded bg-[var(--maroon)] px-5 font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Save collection"}</button>
          {editingId && <button type="button" onClick={() => {
            const tile = tiles.find((item) => item.id === editingId);
            if (tile) void remove(tile);
          }} className="min-h-11 rounded border border-red-700 px-4 text-sm text-red-800">Remove</button>}
          <button type="button" onClick={() => { setEditingId(null); setDraft(emptyDraft); setError(""); setNotice(""); }} className="min-h-11 rounded border border-black/20 px-4 text-sm">New</button>
        </div>
      </form>
    </div>
  );
}
