"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import ImageUpload from "@/components/admin/ImageUpload";
import MediaPicker from "@/components/admin/MediaPicker";
import type { MediaAsset } from "@/lib/media";

type CategoryRecord = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  isActive: boolean;
};

type ProductRecord = {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  sizes: string[];
  categoryId: string;
  description: string;
  price: string | null;
  salePrice: string | null;
  images: string[];
  ribbon: string | null;
  sortOrder: number;
  stock: number;
  isFeatured: boolean;
  isActive: boolean;
};

type ProductDraft = {
  name: string;
  slug: string;
  sku: string;
  sizes: string;
  categoryId: string;
  description: string;
  price: string;
  salePrice: string;
  images: string;
  ribbon: string;
  sortOrder: string;
  stock: string;
  isFeatured: boolean;
  isActive: boolean;
};

const emptyDraft: ProductDraft = {
  name: "",
  slug: "",
  sku: "",
  sizes: "",
  categoryId: "",
  description: "",
  price: "",
  salePrice: "",
  images: "",
  ribbon: "",
  sortOrder: "0",
  stock: "0",
  isFeatured: false,
  isActive: true,
};

function toDraft(product: ProductRecord): ProductDraft {
  return {
    name: product.name,
    slug: product.slug,
    sku: product.sku ?? "",
    sizes: (product.sizes ?? []).join(", "),
    categoryId: product.categoryId,
    description: product.description,
    price: product.price ?? "",
    salePrice: product.salePrice ?? "",
    images: product.images.join("\n"),
    ribbon: product.ribbon ?? "",
    sortOrder: String(product.sortOrder),
    stock: String(product.stock),
    isFeatured: product.isFeatured,
    isActive: product.isActive,
  };
}

function slugFromName(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function sizeList(value: string) {
  return Array.from(new Set(value.split(",").map((size) => size.trim()).filter(Boolean)));
}

function imagePaths(value: string) {
  return value.split(/\r?\n/).map((image) => image.trim()).filter(Boolean);
}

async function responseError(response: Response) {
  const body = await response.json().catch(() => null) as {
    error?: string;
    issues?: Array<{ message?: string; path?: Array<string | number> }>;
  } | null;
  if (!body) return `Request failed (${response.status}).`;
  const issue = body.issues?.find((item) => item.message);
  const detail = issue
    ? `${issue.path?.length ? `${issue.path.join(".")}: ` : ""}${issue.message}`
    : "";
  return [body.error, detail].filter(Boolean).join(" ");
}

export default function ProductsManager({
  initialProducts,
  categories,
  initialCategoryId,
  initialEditId,
}: {
  initialProducts: ProductRecord[];
  categories: CategoryRecord[];
  initialCategoryId?: string;
  initialEditId?: string;
}) {
  const initialProduct = initialEditId ? initialProducts.find((product) => product.id === initialEditId) : undefined;
  const initialEditCategory = categories.find((category) => category.id === initialProduct?.categoryId);
  const initialCategory = categories.find((category) => category.id === initialCategoryId);
  const [products, setProducts] = useState(initialProducts);
  const [draft, setDraft] = useState(() => initialProduct
    ? toDraft(initialProduct)
    : initialCategoryId ? { ...emptyDraft, categoryId: initialCategoryId } : emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(initialProduct?.id ?? null);
  const [parentCategoryId, setParentCategoryId] = useState(
    initialEditCategory?.parentId ?? initialEditCategory?.id ?? initialCategory?.parentId ?? initialCategory?.id ?? "",
  );
  const [formOpen, setFormOpen] = useState(Boolean(initialProduct || initialCategoryId));
  const [focusRequest, setFocusRequest] = useState(initialProduct || initialCategoryId ? 1 : 0);
  const [search, setSearch] = useState("");
  const [filterParentId, setFilterParentId] = useState(initialCategory?.parentId ?? initialCategory?.id ?? "");
  const [filterSubcategoryId, setFilterSubcategoryId] = useState(initialCategory?.parentId ? initialCategory.id : "");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const categoryIds = filterSubcategoryId
      ? new Set([filterSubcategoryId])
      : filterParentId
        ? new Set(categories.filter((category) => category.id === filterParentId || category.parentId === filterParentId).map((category) => category.id))
        : null;
    return products.filter((product) => {
      const matchesSearch = !query || product.name.toLowerCase().includes(query) || product.slug.toLowerCase().includes(query);
      const matchesCategory = !categoryIds || categoryIds.has(product.categoryId);
      const matchesStatus = statusFilter === "all" || (statusFilter === "published" ? product.isActive : !product.isActive);
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [categories, filterParentId, filterSubcategoryId, products, search, statusFilter]);
  const rootCategories = useMemo(() => categories.filter((category) => category.parentId === null), [categories]);
  const subcategories = useMemo(
    () => categories.filter((category) => category.parentId === parentCategoryId),
    [categories, parentCategoryId],
  );
  const selectedCategory = categories.find((category) => category.id === draft.categoryId);
  const currentPrice = Number(draft.price);
  const currentSalePrice = Number(draft.salePrice);
  const salePriceError = draft.salePrice.trim() !== ""
    && (!Number.isFinite(currentSalePrice)
      || !Number.isFinite(currentPrice)
      || currentPrice <= 0
      || currentSalePrice < 0
      || currentSalePrice >= currentPrice);
  const currentImages = imagePaths(draft.images);
  const pageSize = 25;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, pageCount);
  const visibleProducts = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  useEffect(() => {
    if (!formOpen || !focusRequest) return;
    const frame = window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      nameInputRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [focusRequest, formOpen]);

  function update<K extends keyof ProductDraft>(key: K, value: ProductDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function startNew() {
    setEditingId(null);
    const category = categories.find((item) => item.id === initialCategoryId);
    setParentCategoryId(category?.parentId ?? category?.id ?? "");
    setDraft(initialCategoryId ? { ...emptyDraft, categoryId: initialCategoryId } : emptyDraft);
    setError("");
    setNotice("");
    setFormOpen(true);
    setFocusRequest((current) => current + 1);
  }

  function startEdit(product: ProductRecord) {
    const category = categories.find((item) => item.id === product.categoryId);
    setEditingId(product.id);
    setParentCategoryId(category?.parentId ?? category?.id ?? "");
    setDraft(toDraft(product));
    setError("");
    setNotice("");
    setFormOpen(true);
    setFocusRequest((current) => current + 1);
  }

  function selectParentCategory(id: string) {
    setParentCategoryId(id);
    const children = categories.filter((category) => category.parentId === id);
    setDraft((current) => ({
      ...current,
      categoryId: children.length ? "" : id,
    }));
  }

  function moveImageToPrimary(index: number) {
    if (index <= 0) return;
    const images = currentImages;
    const [selected] = images.splice(index, 1);
    images.unshift(selected);
    update("images", images.join("\n"));
  }

  function removeImage(index: number) {
    update("images", currentImages.filter((_, imageIndex) => imageIndex !== index).join("\n"));
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setNotice("");
    const payload = {
      name: draft.name.trim(),
      slug: draft.slug.trim(),
      sku: draft.sku.trim() || null,
      sizes: sizeList(draft.sizes),
      categoryId: draft.categoryId,
      description: draft.description.trim(),
      price: draft.price.trim() || null,
      salePrice: draft.salePrice.trim() || null,
      images: imagePaths(draft.images),
      ribbon: draft.ribbon.trim() || null,
      sortOrder: Number(draft.sortOrder),
      stock: Number(draft.stock),
      isFeatured: draft.isFeatured,
      isActive: draft.isActive,
    };

    try {
      const response = await fetch("/api/admin/products", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? { ...payload, id: editingId } : payload),
      });
      if (!response.ok) throw new Error(await responseError(response));
      const saved = await response.json() as ProductRecord;
      setProducts((current) => editingId
        ? current.map((product) => product.id === saved.id ? saved : product)
        : [saved, ...current]);
      setEditingId(saved.id);
      setParentCategoryId(categories.find((category) => category.id === saved.categoryId)?.parentId
        ?? categories.find((category) => category.id === saved.categoryId)?.id
        ?? "");
      setDraft(toDraft(saved));
      setNotice("Product saved to the catalog.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Product could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function archive(product: ProductRecord) {
    if (!window.confirm(`Archive “${product.name}”? It will be hidden from the public catalog.`)) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/products?id=${encodeURIComponent(product.id)}`, { method: "DELETE" });
      if (!response.ok) throw new Error(await responseError(response));
      setProducts((current) => current.map((item) => item.id === product.id ? { ...item, isActive: false } : item));
      if (editingId === product.id) setDraft((current) => ({ ...current, isActive: false }));
      setNotice("Product archived. Its record and images were kept.");
    } catch (archiveError) {
      setError(archiveError instanceof Error ? archiveError.message : "Product could not be archived.");
    }
  }

  async function archiveSelected() {
    if (!selectedIds.length || bulkBusy) return;
    if (!window.confirm(`Archive ${selectedIds.length} selected product${selectedIds.length === 1 ? "" : "s"}? Product records and image files will be kept.`)) return;
    setBulkBusy(true);
    setError("");
    setNotice("");
    const results = await Promise.allSettled(selectedIds.map(async (id) => {
      const response = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!response.ok) throw new Error(await responseError(response));
      return id;
    }));
    const archivedIds = results.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
    const failedCount = results.length - archivedIds.length;
    setProducts((current) => current.map((product) => archivedIds.includes(product.id) ? { ...product, isActive: false } : product));
    setSelectedIds((current) => current.filter((id) => !archivedIds.includes(id)));
    if (failedCount) setError(`${archivedIds.length} archived; ${failedCount} could not be archived. Review the list and retry.`);
    else setNotice(`${archivedIds.length} products archived. Records and images were preserved.`);
    setBulkBusy(false);
  }

  function setParentFilter(value: string) {
    setFilterParentId(value);
    setFilterSubcategoryId("");
    setCurrentPage(1);
    setSelectedIds([]);
  }

  function selectMedia(asset: MediaAsset) {
    if (asset.resourceType !== "image") return;
    update("images", [...imagePaths(draft.images), asset.url].join("\n"));
  }

  const inputClass = "min-h-11 w-full rounded border border-black/15 bg-white px-3 text-sm";
  const labelClass = "grid gap-1.5 text-sm font-medium";

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,.9fr)]">
      <section className="min-w-0 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[var(--maroon)]">Catalog products</h2>
            <p className="mt-1 text-sm text-black/60">{products.length} records · archive keeps records and image files</p>
          </div>
          <button type="button" onClick={startNew} className="min-h-10 rounded bg-[var(--maroon)] px-4 text-sm font-semibold text-white hover:bg-[var(--maroon)]/90">
            Add product
          </button>
        </div>
        <label className="mt-5 grid gap-1 text-sm font-medium">
          Search products
          <input value={search} onChange={(event) => { setSearch(event.target.value); setCurrentPage(1); }} className={inputClass} placeholder="Name or URL slug" />
        </label>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <label className="grid gap-1 text-xs font-medium">Category
            <select value={filterParentId} onChange={(event) => setParentFilter(event.target.value)} className={inputClass}>
              <option value="">All categories</option>
              {rootCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-medium">Subcategory
            <select value={filterSubcategoryId} disabled={!filterParentId} onChange={(event) => { setFilterSubcategoryId(event.target.value); setCurrentPage(1); setSelectedIds([]); }} className={inputClass}>
              <option value="">All subcategories</option>
              {categories.filter((category) => category.parentId === filterParentId).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-medium">Status
            <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value as typeof statusFilter); setCurrentPage(1); setSelectedIds([]); }} className={inputClass}>
              <option value="all">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft / archived</option>
            </select>
          </label>
        </div>
        {selectedIds.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded bg-[var(--ivory)] p-3">
            <p className="text-sm">{selectedIds.length} selected</p>
            <button type="button" disabled={bulkBusy} onClick={() => void archiveSelected()} className="min-h-9 rounded border border-red-700 px-3 text-sm text-red-800 disabled:opacity-50">{bulkBusy ? "Archiving…" : "Archive selected"}</button>
          </div>
        )}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-black/10 text-xs uppercase tracking-wide text-black/55">
                <th className="py-3 pr-3"><input type="checkbox" aria-label="Select products on this page" checked={visibleProducts.length > 0 && visibleProducts.every((product) => selectedIds.includes(product.id))} onChange={(event) => setSelectedIds((current) => event.target.checked ? Array.from(new Set([...current, ...visibleProducts.map((product) => product.id)])) : current.filter((id) => !visibleProducts.some((product) => product.id === id)))} /></th>
                <th className="py-3 pr-3">Product</th><th className="py-3 pr-3">Category</th><th className="py-3 pr-3">Status</th><th className="py-3 pr-3">Stock</th><th className="py-3 pr-3">Price</th><th className="py-3">Edit</th>
              </tr>
            </thead>
            <tbody>
              {visibleProducts.map((product) => (
                <tr key={product.id} className="border-b border-black/5">
                  <td className="py-3 pr-3"><input type="checkbox" aria-label={`Select ${product.name}`} checked={selectedIds.includes(product.id)} onChange={(event) => setSelectedIds((current) => event.target.checked ? [...current, product.id] : current.filter((id) => id !== product.id))} /></td>
                  <td className="py-3 pr-3">
                    <span className="block font-semibold">{product.name}</span>
                    <span className="text-xs text-black/55">/{product.slug}</span>
                  </td>
                  <td className="py-3 pr-3">{categories.find((category) => category.id === product.categoryId)?.name ?? "Unassigned"}</td>
                  <td className="py-3 pr-3">{product.isActive ? "Published" : "Draft / archived"}</td>
                  <td className="py-3 pr-3">{product.stock > 0 ? `${product.stock} in stock` : "Unavailable"}</td>
                  <td className="py-3 pr-3">
                    {product.salePrice ? (
                      <span className="grid">
                        <span className="font-semibold text-[var(--maroon)]">RM {product.salePrice}</span>
                        {product.price && <del className="text-xs text-black/50">RM {product.price}</del>}
                      </span>
                    ) : product.price ? `RM ${product.price}` : "Not set"}
                  </td>
                  <td className="py-3">
                    <button type="button" onClick={() => startEdit(product)} className="rounded border border-[var(--maroon)] px-3 py-1.5 text-[var(--maroon)] hover:bg-[var(--ivory)]">Edit</button>
                  </td>
                </tr>
              ))}
              {!filtered.length && <tr><td colSpan={7} className="py-8 text-center text-sm text-black/60">No matching products.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="text-black/60">{filtered.length ? `Showing ${(safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, filtered.length)} of ${filtered.length}` : "No products to show"}</span>
          <div className="flex gap-2">
            <button type="button" disabled={safePage <= 1} onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} className="min-h-9 rounded border border-black/20 px-3 disabled:opacity-40">Previous</button>
            <span className="inline-flex min-h-9 items-center px-2">Page {safePage} of {pageCount}</span>
            <button type="button" disabled={safePage >= pageCount} onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))} className="min-h-9 rounded border border-black/20 px-3 disabled:opacity-40">Next</button>
          </div>
        </div>
      </section>

      {formOpen ? (
        <form ref={formRef} onSubmit={save} className="grid scroll-mt-24 gap-4 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.15em] text-[var(--maroon)]">{editingId ? "Edit record" : "New record"}</p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-[var(--maroon)]">{editingId ? "Product details" : "Add a product"}</h2>
            </div>
            <button type="button" onClick={() => { setFormOpen(false); setError(""); setNotice(""); }} className="min-h-10 rounded border border-black/20 px-3 text-sm">Close</button>
          </div>
          {error && <p role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          {notice && <p role="status" className="rounded border border-green-200 bg-green-50 p-3 text-sm text-green-900">{notice}</p>}
          <label className={labelClass}>Product name
            <input ref={nameInputRef} required value={draft.name} onChange={(event) => {
              const name = event.target.value;
              setDraft((current) => ({ ...current, name, slug: editingId ? current.slug : slugFromName(name) }));
            }} className={inputClass} maxLength={240} />
          </label>
          <label className={labelClass}>Product URL slug
            <input required disabled={Boolean(editingId)} value={draft.slug} onChange={(event) => update("slug", event.target.value)} className={inputClass} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" />
            {editingId && <span className="text-xs font-normal text-black/55">Existing product URLs are locked to avoid breaking links.</span>}
          </label>
          <label className={labelClass}>SKU (unique product code)
            <input value={draft.sku} onChange={(event) => update("sku", event.target.value.toUpperCase())} className={inputClass} maxLength={40} placeholder="MM-KUR-0001" />
          </label>
          <label className={labelClass}>Sizes (separate with commas)
            <input value={draft.sizes} onChange={(event) => update("sizes", event.target.value)} className={inputClass} placeholder="M, L, XL, XXL" />
            <span className="text-xs font-normal text-black/55">Leave empty for products without sizes, such as sarees or garlands.</span>
          </label>
          <label className={labelClass}>Parent category
            <select required value={parentCategoryId} onChange={(event) => selectParentCategory(event.target.value)} className={inputClass}>
              <option value="">Select a parent category</option>
              {rootCategories.map((category) => (
                <option key={category.id} value={category.id} disabled={!category.isActive}>
                  {category.name}{category.isActive ? "" : " (archived)"}
                </option>
              ))}
            </select>
          </label>
          {parentCategoryId && subcategories.length > 0 ? (
            <label className={labelClass}>Subcategory
              <select required value={draft.categoryId === parentCategoryId ? "" : draft.categoryId} onChange={(event) => update("categoryId", event.target.value)} className={inputClass}>
                <option value="">Select a subcategory</option>
                {subcategories.map((category) => (
                  <option key={category.id} value={category.id} disabled={!category.isActive}>
                    {category.name}{category.isActive ? "" : " (archived)"}
                  </option>
                ))}
              </select>
            </label>
          ) : parentCategoryId ? (
            <p className="rounded bg-[var(--ivory)] px-3 py-2 text-sm text-black/65">
              This parent category has no subcategories; the product will be assigned directly to {selectedCategory?.name ?? "it"}.
            </p>
          ) : null}
          <div className="grid grid-cols-2 gap-3">
            <label className={labelClass}>Price (MYR)
              <input type="number" min="0" step="0.01" value={draft.price} onChange={(event) => update("price", event.target.value)} className={inputClass} />
            </label>
            <label className={labelClass}>Sale price (optional)
              <input type="number" min="0" step="0.01" value={draft.salePrice} onChange={(event) => update("salePrice", event.target.value)} className={inputClass} aria-invalid={salePriceError} />
            </label>
            <label className={`${labelClass} col-span-2`}>Stock quantity
              <input type="number" min="0" step="1" value={draft.stock} onChange={(event) => update("stock", event.target.value)} className={inputClass} />
            </label>
          </div>
          {salePriceError && <p role="alert" className="-mt-2 text-xs text-red-700">Sale price must be lower than the regular price.</p>}
          <label className={labelClass}>Description
            <textarea rows={4} value={draft.description} onChange={(event) => update("description", event.target.value)} className="w-full rounded border border-black/15 px-3 py-2 text-sm" maxLength={10000} />
          </label>
          <label className={labelClass}>Image paths or URLs (one per line; first image is primary)
            <textarea rows={4} value={draft.images} onChange={(event) => update("images", event.target.value)} className="w-full rounded border border-black/15 px-3 py-2 font-mono text-xs" placeholder="/images/products/example.webp" />
          </label>
          <div className="grid gap-2">
            {currentImages.map((image, index) => (
              <div key={`${image}-${index}`} className="flex items-center gap-3 rounded border border-black/10 p-2">
                <div className="relative h-16 w-14 flex-none overflow-hidden rounded bg-[var(--ivory)]">
                  <Image src={image} alt="" fill sizes="56px" className="object-contain" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="break-all text-xs text-black/65">{image}</p>
                  <p className="mt-1 text-xs font-semibold text-[var(--maroon)]">{index === 0 ? "Primary image" : `Image ${index + 1}`}</p>
                </div>
                {index > 0 && (
                  <button type="button" onClick={() => moveImageToPrimary(index)} className="min-h-9 rounded border border-[var(--maroon)] px-2 text-xs text-[var(--maroon)]">
                    Make primary
                  </button>
                )}
                <button type="button" onClick={() => removeImage(index)} aria-label={`Remove image ${index + 1}`} className="min-h-9 rounded border border-red-700 px-2 text-xs text-red-800">
                  Remove
                </button>
              </div>
            ))}
            {!currentImages.length && <p className="text-xs text-black/55">No images selected. Existing local image paths and Cloudinary URLs are supported.</p>}
          </div>
          <ImageUpload
            multiple
            onUploaded={(url) => setDraft((current) => ({
              ...current,
              images: [...imagePaths(current.images), url].join("\n"),
            }))}
          />
          <MediaPicker onSelect={selectMedia} />
          <label className={labelClass}>Ribbon label
            <input value={draft.ribbon} onChange={(event) => update("ribbon", event.target.value)} className={inputClass} maxLength={80} />
          </label>
          <label className={labelClass}>Sort order
            <input type="number" min="0" step="1" value={draft.sortOrder} onChange={(event) => update("sortOrder", event.target.value)} className={inputClass} />
          </label>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex min-h-8 items-center gap-2"><input type="checkbox" checked={draft.isActive} onChange={(event) => update("isActive", event.target.checked)} /> Published</label>
            <label className="flex min-h-8 items-center gap-2"><input type="checkbox" checked={draft.isFeatured} onChange={(event) => update("isFeatured", event.target.checked)} /> Featured</label>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-black/10 pt-4">
            <button type="submit" disabled={saving || !categories.length || salePriceError} className="min-h-11 rounded bg-[var(--maroon)] px-5 font-semibold text-white disabled:opacity-50">
              {saving ? "Saving..." : "Save product"}
            </button>
            {editingId && (
              <button type="button" onClick={() => {
                const product = products.find((item) => item.id === editingId);
                if (product) void archive(product);
              }} className="min-h-11 rounded border border-red-700 px-4 text-sm font-semibold text-red-800 hover:bg-red-50">
                Archive
              </button>
            )}
            <button type="button" onClick={startNew} className="min-h-11 rounded border border-black/20 px-4 text-sm">New product</button>
          </div>
        </form>
      ) : (
        <section className="grid min-h-48 place-items-center rounded border border-dashed border-[var(--gold)]/60 bg-white p-6 text-center">
          <div>
            <h2 className="font-serif text-xl font-bold text-[var(--maroon)]">Select a product or add one</h2>
            <p className="mt-2 max-w-xs text-sm leading-6 text-black/60">The product form opens here when you add a product or choose Edit from the list.</p>
          </div>
        </section>
      )}
    </div>
  );
}
