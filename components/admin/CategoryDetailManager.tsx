"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import ImageUpload from "@/components/admin/ImageUpload";
import MediaPicker from "@/components/admin/MediaPicker";
import type { MediaAsset } from "@/lib/media";

type CategoryRecord = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  image: string | null;
  description: string;
  bannerImage: string | null;
  additionalImages: string[];
  isActive: boolean;
};

type Subcategory = Pick<CategoryRecord, "id" | "name" | "slug" | "isActive" | "image">;
type ProductRecord = {
  id: string;
  name: string;
  slug: string;
  price: string | null;
  salePrice: string | null;
  stock: number;
  isActive: boolean;
  images: string[];
};

export default function CategoryDetailManager({
  initialCategory,
  parent,
  subcategories,
  products,
}: {
  initialCategory: CategoryRecord;
  parent: Pick<CategoryRecord, "id" | "name" | "slug"> | null;
  subcategories: Subcategory[];
  products: ProductRecord[];
}) {
  const [category, setCategory] = useState(initialCategory);
  const [description, setDescription] = useState(category.description);
  const [bannerImage, setBannerImage] = useState(category.bannerImage ?? "");
  const [additionalImages, setAdditionalImages] = useState(category.additionalImages);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function selectMedia(asset: MediaAsset) {
    if (asset.resourceType === "image") setBannerImage(asset.url);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/categories", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: category.id,
          description,
          bannerImage: bannerImage || null,
          additionalImages,
        }),
      });
      const body = await response.json() as CategoryRecord & { error?: string };
      if (!response.ok) throw new Error(body.error ?? `Category could not be saved (${response.status}).`);
      setCategory(body);
      setNotice("Category page content saved. Its name, URL and products were unchanged.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Category page content could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  const inputClass = "min-h-11 w-full rounded border border-black/15 bg-white px-3 text-sm";

  return (
    <div className="grid items-start gap-5">
      <section className="flex flex-wrap items-start justify-between gap-4 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.15em] text-[var(--maroon)]">Category page</p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-[var(--maroon)]">{category.name}</h2>
          <p className="mt-1 text-sm text-black/60">/{category.slug}{parent ? ` · under ${parent.name}` : ""}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/${category.slug}`} target="_blank" className="inline-flex min-h-10 items-center rounded border border-[var(--maroon)] px-4 text-sm font-medium text-[var(--maroon)]">View public page</Link>
          <Link href={`/admin/products?categoryId=${category.id}`} className="inline-flex min-h-10 items-center rounded bg-[var(--maroon)] px-4 text-sm font-semibold text-white">Add product</Link>
          <Link href="/admin/media" className="inline-flex min-h-10 items-center rounded border border-black/20 px-4 text-sm">Media library</Link>
        </div>
      </section>

      <form onSubmit={save} className="grid gap-4 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
        <div>
          <h2 className="font-serif text-xl font-bold text-[var(--maroon)]">Category page content</h2>
          <p className="mt-1 text-sm text-black/60">Existing category names, product assignments and public URL are preserved.</p>
        </div>
        {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {notice && <p role="status" className="rounded bg-green-50 p-3 text-sm text-green-900">{notice}</p>}
        <label className="grid gap-1.5 text-sm font-medium">Category description
          <textarea rows={4} maxLength={5000} value={description} onChange={(event) => setDescription(event.target.value)} className="w-full rounded border border-black/15 px-3 py-2 text-sm" />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">Banner image path or Cloudinary URL
          <input value={bannerImage} onChange={(event) => setBannerImage(event.target.value)} className={inputClass} placeholder="/images/categories/example.webp" />
        </label>
        {bannerImage && <div className="relative aspect-[16/6] overflow-hidden rounded bg-[var(--ivory)]"><Image src={bannerImage} alt="" fill sizes="100vw" className="object-cover" /></div>}
        <div className="flex flex-wrap gap-2">
          <ImageUpload onUploaded={(url) => setBannerImage(url)} />
          <MediaPicker onSelect={selectMedia} />
        </div>
        <div className="grid gap-2">
          <p className="text-sm font-medium">Additional page images</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {additionalImages.map((image, index) => (
              <div key={`${image}-${index}`} className="relative aspect-[4/3] overflow-hidden rounded bg-[var(--ivory)]">
                <Image src={image} alt="" fill sizes="25vw" className="object-cover" />
                <button type="button" onClick={() => setAdditionalImages((current) => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Remove category image ${index + 1}`} className="absolute right-2 top-2 rounded bg-white px-2 py-1 text-xs text-red-800">Remove reference</button>
              </div>
            ))}
          </div>
          <ImageUpload multiple onUploaded={(url) => setAdditionalImages((current) => [...current, url])} />
          <MediaPicker onSelect={(asset) => {
            if (asset.resourceType === "image") setAdditionalImages((current) => [...current, asset.url]);
          }} />
        </div>
        <button type="submit" disabled={saving} className="min-h-11 w-fit rounded bg-[var(--maroon)] px-5 font-semibold text-white disabled:opacity-50">{saving ? "Saving…" : "Save category page"}</button>
      </form>

      <section className="grid gap-4 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-bold text-[var(--maroon)]">Products in this category</h2>
            <p className="mt-1 text-sm text-black/60">{products.length} records, including drafts and archived products.</p>
          </div>
          <Link href={`/admin/products?categoryId=${category.id}`} className="text-sm font-semibold text-[var(--maroon)] underline underline-offset-4">Manage all products</Link>
        </div>
        <div className="grid gap-2">
          {products.slice(0, 20).map((product) => (
            <div key={product.id} className="flex min-w-0 items-center gap-3 rounded border border-black/10 p-3">
              {product.images[0] && <span className="relative h-12 w-10 flex-none overflow-hidden rounded bg-[var(--ivory)]"><Image src={product.images[0]} alt="" fill sizes="40px" className="object-cover" /></span>}
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{product.name}</p>
                <p className="truncate text-xs text-black/55">/{product.slug} · {product.isActive ? "Published" : "Draft / archived"} · {product.stock} in stock</p>
              </div>
              <Link href={`/admin/products?categoryId=${category.id}&editId=${product.id}`} className="inline-flex min-h-9 flex-none items-center rounded border border-[var(--maroon)] px-3 text-sm text-[var(--maroon)]">Edit</Link>
            </div>
          ))}
          {products.length > 20 && <p className="text-sm text-black/55">Showing 20 of {products.length}. Open Manage all products to search or filter.</p>}
          {!products.length && <p className="rounded bg-[var(--ivory)] p-5 text-sm text-black/60">No products are assigned to this category yet.</p>}
        </div>
      </section>

      <section className="grid gap-3 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
        <h2 className="font-serif text-xl font-bold text-[var(--maroon)]">Subcategories</h2>
        {subcategories.length ? subcategories.map((subcategory) => (
          <Link key={subcategory.id} href={`/admin/categories/${subcategory.id}`} className="flex min-h-12 items-center justify-between gap-3 rounded border border-black/10 px-3 hover:bg-[var(--ivory)]">
            <span>{subcategory.name}</span><span className="text-xs text-black/55">/{subcategory.slug} →</span>
          </Link>
        )) : <p className="text-sm text-black/60">This category has no subcategories.</p>}
      </section>
    </div>
  );
}
