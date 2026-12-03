"use client";

import Image from "next/image";
import { useState } from "react";
import ImageUpload from "@/components/admin/ImageUpload";
import MediaPicker from "@/components/admin/MediaPicker";
import type { MediaAsset } from "@/lib/media";

type BannerRecord = {
  id: string;
  title: string;
  subtitle: string;
  image: string | null;
  link: string | null;
  isActive: boolean;
  sortOrder: number;
};

type Draft = Omit<BannerRecord, "id">;
const emptyDraft: Draft = { title: "", subtitle: "", image: null, link: "/shop", isActive: true, sortOrder: 0 };

async function getError(response: Response) {
  const body = await response.json().catch(() => ({})) as { error?: string };
  return body.error ?? `Request failed (${response.status}).`;
}

export default function BannersManager({ initialBanners }: { initialBanners: BannerRecord[] }) {
  const [banners, setBanners] = useState(initialBanners);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function selectMedia(asset: MediaAsset) {
    if (asset.resourceType === "image") setDraft((current) => ({ ...current, image: asset.url }));
  }

  function edit(banner: BannerRecord) {
    setEditingId(banner.id);
    setDraft({ title: banner.title, subtitle: banner.subtitle, image: banner.image, link: banner.link, isActive: banner.isActive, sortOrder: banner.sortOrder });
    setError("");
    setNotice("");
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/banners", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? { ...draft, id: editingId } : draft),
      });
      if (!response.ok) throw new Error(await getError(response));
      const saved = await response.json() as BannerRecord;
      setBanners((current) => editingId
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [...current, saved]);
      setEditingId(saved.id);
      setDraft({ title: saved.title, subtitle: saved.subtitle, image: saved.image, link: saved.link, isActive: saved.isActive, sortOrder: saved.sortOrder });
      setNotice("Banner saved. Active banners are visible on the public homepage.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Banner could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function archive(banner: BannerRecord) {
    if (!window.confirm(`Hide “${banner.title}” from the public homepage?`)) return;
    setError("");
    try {
      const response = await fetch(`/api/admin/banners?id=${encodeURIComponent(banner.id)}`, { method: "DELETE" });
      if (!response.ok) throw new Error(await getError(response));
      setBanners((current) => current.map((item) => item.id === banner.id ? { ...item, isActive: false } : item));
      setDraft((current) => ({ ...current, isActive: false }));
      setNotice("Banner hidden. Its database record and image were preserved.");
    } catch (archiveError) {
      setError(archiveError instanceof Error ? archiveError.message : "Banner could not be hidden.");
    }
  }

  const inputClass = "min-h-11 w-full rounded border border-black/15 bg-white px-3 text-sm";

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,.85fr)]">
      <section className="rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
        <h2 className="font-serif text-2xl font-bold text-[var(--maroon)]">Homepage banners</h2>
        <p className="mt-1 text-sm text-black/60">Active entries feed the hero and promotional banner area. Images are never deleted when a banner is hidden.</p>
        <div className="mt-5 grid gap-3">
          {banners.map((banner) => (
            <article key={banner.id} className="flex items-center gap-3 rounded border border-black/10 p-3">
              {banner.image && <span className="relative h-16 w-24 flex-none overflow-hidden rounded bg-[var(--ivory)]"><Image src={banner.image} alt="" fill sizes="96px" className="object-cover" /></span>}
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-semibold">{banner.title}</h3>
                <p className="truncate text-xs text-black/60">{banner.subtitle || "No subtitle"} · {banner.isActive ? "Active" : "Hidden"}</p>
              </div>
              <button type="button" onClick={() => edit(banner)} className="min-h-9 rounded border border-[var(--maroon)] px-3 text-sm text-[var(--maroon)]">Edit</button>
            </article>
          ))}
          {!banners.length && <p className="rounded bg-[var(--ivory)] p-5 text-sm text-black/60">No banners configured yet.</p>}
        </div>
      </section>

      <form onSubmit={save} className="grid gap-4 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.15em] text-[var(--maroon)]">{editingId ? "Edit banner" : "New banner"}</p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-[var(--maroon)]">Banner content</h2>
        </div>
        {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {notice && <p role="status" className="rounded bg-green-50 p-3 text-sm text-green-900">{notice}</p>}
        <label className="grid gap-1.5 text-sm font-medium">Title
          <input required value={draft.title} maxLength={240} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} className={inputClass} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">Supporting text
          <textarea rows={3} value={draft.subtitle} maxLength={2000} onChange={(event) => setDraft((current) => ({ ...current, subtitle: event.target.value }))} className="w-full rounded border border-black/15 px-3 py-2 text-sm" />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">Image path or Cloudinary URL
          <input value={draft.image ?? ""} onChange={(event) => setDraft((current) => ({ ...current, image: event.target.value || null }))} className={inputClass} placeholder="/images/banner.webp" />
        </label>
        {draft.image && <div className="relative aspect-[16/7] overflow-hidden rounded bg-[var(--ivory)]"><Image src={draft.image} alt="" fill sizes="420px" className="object-cover" /></div>}
        <ImageUpload onUploaded={(url) => setDraft((current) => ({ ...current, image: url }))} />
        <MediaPicker onSelect={selectMedia} />
        <label className="grid gap-1.5 text-sm font-medium">Destination URL
          <input value={draft.link ?? ""} onChange={(event) => setDraft((current) => ({ ...current, link: event.target.value || null }))} className={inputClass} placeholder="/shop" />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">Sort order
          <input type="number" min="0" value={draft.sortOrder} onChange={(event) => setDraft((current) => ({ ...current, sortOrder: Number(event.target.value) }))} className={inputClass} />
        </label>
        <label className="flex min-h-8 items-center gap-2 text-sm"><input type="checkbox" checked={draft.isActive} onChange={(event) => setDraft((current) => ({ ...current, isActive: event.target.checked }))} /> Active on public homepage</label>
        <div className="flex flex-wrap gap-2 border-t border-black/10 pt-4">
          <button disabled={busy} className="min-h-11 rounded bg-[var(--maroon)] px-5 font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Save banner"}</button>
          {editingId && <button type="button" onClick={() => {
            const banner = banners.find((item) => item.id === editingId);
            if (banner) void archive(banner);
          }} className="min-h-11 rounded border border-red-700 px-4 text-sm text-red-800">Hide banner</button>}
          <button type="button" onClick={() => { setEditingId(null); setDraft(emptyDraft); setError(""); setNotice(""); }} className="min-h-11 rounded border border-black/20 px-4 text-sm">New banner</button>
        </div>
      </form>
    </div>
  );
}
