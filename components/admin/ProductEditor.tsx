
"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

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

type Props = {
  categories: CategoryRecord[];
  product?: ProductRecord;
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function getError(response: Response) {
  const body = await response.json().catch(() => null);

  if (body?.issues && Array.isArray(body.issues)) {
    const firstIssue = body.issues[0];
    if (firstIssue?.message) return firstIssue.message;
  }

  return body?.error ?? `Request failed (${response.status}).`;
}

export default function ProductEditor({ categories, product }: Props) {
  const router = useRouter();
  const editing = Boolean(product);

  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [sku, setSku] = useState(product?.sku ?? "");
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? "");
  const [description, setDescription] = useState(
    product?.description ?? "",
  );
  const [price, setPrice] = useState(product?.price ?? "");
  const [salePrice, setSalePrice] = useState(
    product?.salePrice ?? "",
  );
  const [sizesText, setSizesText] = useState(
    product?.sizes?.join(", ") ?? "",
  );
  const [images, setImages] = useState<string[]>(
    product?.images ?? [],
  );
  const [ribbon, setRibbon] = useState(product?.ribbon ?? "");
  const [stock, setStock] = useState(String(product?.stock ?? 0));
  const [sortOrder, setSortOrder] = useState(
    String(product?.sortOrder ?? 0),
  );
  const [isFeatured, setIsFeatured] = useState(
    product?.isFeatured ?? false,
  );
  const [isActive, setIsActive] = useState(
    product?.isActive ?? true,
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const inputClass =
    "min-h-11 w-full rounded border border-black/15 bg-white px-3 text-sm outline-none transition focus:border-[var(--maroon)] focus:ring-2 focus:ring-[var(--maroon)]/10";

  const labelClass = "grid gap-1.5 text-sm font-medium text-black/75";

  function addImage(url: string) {
    setImages((current) => {
      if (current.includes(url)) return current;

      if (current.length >= 20) {
        setError("You can add a maximum of 20 product images.");
        return current;
      }

      setError("");
      return [...current, url];
    });
  }

  function removeImage(index: number) {
    setImages((current) => current.filter((_, i) => i !== index));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    setError("");
    setNotice("");

    if (!categoryId) {
      setError("Please select a product category.");
      return;
    }

    if (!slug.trim()) {
      setError("Please enter a valid product URL slug.");
      return;
    }

    const parsedStock = Number(stock);
    const parsedSortOrder = Number(sortOrder);

    if (
      !Number.isInteger(parsedStock) ||
      parsedStock < 0 ||
      parsedStock > 1000000
    ) {
      setError("Stock must be a whole number between 0 and 1000000.");
      return;
    }

    if (
      !Number.isInteger(parsedSortOrder) ||
      parsedSortOrder < 0 ||
      parsedSortOrder > 100000
    ) {
      setError("Sort order must be a whole number between 0 and 100000.");
      return;
    }

    const sizes = Array.from(
      new Set(
        sizesText
          .split(",")
          .map((size) => size.trim())
          .filter(Boolean),
      ),
    );

    if (sizes.some((size) => size.length > 40)) {
      setError("Each size must be 40 characters or fewer.");
      return;
    }

    if (sizes.length > 50) {
      setError("You can add a maximum of 50 sizes.");
      return;
    }

    const payload = {
      ...(product ? { id: product.id } : {}),
      name: name.trim(),
      slug: slug.trim(),
      sku: sku.trim() || null,
      sizes,
      categoryId,
      description: description.trim(),
      price: price.trim() || null,
      salePrice: salePrice.trim() || null,
      images,
      ribbon: ribbon.trim() || null,
      sortOrder: parsedSortOrder,
      stock: parsedStock,
      isFeatured,
      isActive,
    };

    setSaving(true);

    try {
      const response = await fetch("/api/admin/products", {
        method: product ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(await getError(response));
      }

      setNotice(
        product
          ? "Product updated successfully."
          : "Product created successfully.",
      );

      router.push("/admin/products");
      router.refresh();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "The product could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  }

  const rootCategories = categories.filter(
    (category) => category.parentId === null,
  );

  return (
    <form onSubmit={handleSubmit} className="grid min-w-0 gap-5">
      {/* PAGE HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--gold)]">
            Catalog management
          </p>

          <h1 className="mt-1 font-serif text-3xl font-bold text-[var(--maroon)]">
            {editing ? "Edit Product" : "Add New Product"}
          </h1>

          <p className="mt-1 text-sm text-black/60">
            {editing
              ? "Update product information and store settings."
              : "Add a new product to your online store."}
          </p>
        </div>

        <Link
          href="/admin/products"
          className="inline-flex min-h-10 items-center rounded border border-black/20 px-4 text-sm font-medium hover:bg-[var(--ivory)]"
        >
          Cancel
        </Link>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}

      {notice && (
        <p
          role="status"
          className="rounded border border-green-200 bg-green-50 p-3 text-sm text-green-800"
        >
          {notice}
        </p>
      )}

      {/* TWO COLUMN EDITOR */}
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.8fr)]">

        {/* LEFT COLUMN */}
        <div className="grid min-w-0 gap-5">

          {/* BASIC INFORMATION */}
          <section className="grid gap-4 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
            <div>
              <h2 className="font-serif text-xl font-bold text-[var(--maroon)]">
                Basic Information
              </h2>
              <p className="mt-1 text-xs text-black/55">
                Enter the product name and description.
              </p>
            </div>

            <label className={labelClass}>
              Product Name *
              <input
                required
                maxLength={240}
                value={name}
                onChange={(event) => {
                  const value = event.target.value;
                  setName(value);

                  if (!slugTouched) {
                    setSlug(slugify(value));
                  }
                }}
                className={inputClass}
                placeholder="Enter product name"
              />
            </label>

            <label className={labelClass}>
              Product URL Slug *
              <input
                required
                maxLength={180}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                title="Use lowercase letters, numbers and hyphens."
                value={slug}
                disabled={editing}
                onChange={(event) => {
                  setSlugTouched(true);
                  setSlug(slugify(event.target.value));
                }}
                className={`${inputClass} disabled:bg-gray-100 disabled:text-black/50`}
                placeholder="product-url-name"
              />
              <span className="text-xs text-black/45">
                {editing
                  ? "Existing product URLs cannot be changed."
                  : "Generated automatically from the product name. You can edit it."}
              </span>
            </label>

            <label className={labelClass}>
              SKU
              <input
                maxLength={120}
                value={sku}
                onChange={(event) => setSku(event.target.value)}
                className={inputClass}
                placeholder="Example: MM-001"
              />
            </label>

            <label className={labelClass}>
              Product Description
              <textarea
                maxLength={10000}
                rows={6}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="w-full rounded border border-black/15 bg-white p-3 text-sm outline-none focus:border-[var(--maroon)]"
                placeholder="Describe the product, material, features and details..."
              />
              <span className="text-right text-xs text-black/45">
                {description.length}/10000
              </span>
            </label>
          </section>

          {/* CATEGORY AND SIZES */}
          <section className="grid gap-4 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
            <div>
              <h2 className="font-serif text-xl font-bold text-[var(--maroon)]">
                Category and Sizes
              </h2>
              <p className="mt-1 text-xs text-black/55">
                Organize the product in your store.
              </p>
            </div>

            <label className={labelClass}>
              Product Category *
              <select
                required
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className={inputClass}
              >
                <option value="">Select a category</option>

                {rootCategories.map((parent) => {
                  const children = categories.filter(
                    (category) => category.parentId === parent.id,
                  );

                  return (
                    <optgroup key={parent.id} label={parent.name}>
                      <option value={parent.id}>
                        {parent.name} — Main Category
                      </option>

                      {children.map((child) => (
                        <option key={child.id} value={child.id}>
                          {child.name}
                        </option>
                      ))}
                    </optgroup>
                  );
                })}

                {categories
                  .filter(
                    (category) =>
                      category.parentId !== null &&
                      !categories.some(
                        (parent) =>
                          parent.id === category.parentId,
                      ),
                  )
                  .map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
              </select>
            </label>

            <label className={labelClass}>
              Available Sizes
              <input
                value={sizesText}
                onChange={(event) => setSizesText(event.target.value)}
                className={inputClass}
                placeholder="S, M, L, XL, XXL"
              />
              <span className="text-xs text-black/45">
                Separate each size with a comma. Leave blank if sizes do not apply.
              </span>
            </label>
          </section>

          {/* PRODUCT IMAGES */}
          <section className="grid min-w-0 gap-4 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
            <div>
              <h2 className="font-serif text-xl font-bold text-[var(--maroon)]">
                Product Images
              </h2>
              <p className="mt-1 text-xs text-black/55">
                Upload images or select existing files from your Media Library.
                The first image is the primary product image.
              </p>
            </div>

            <ImageUpload
              multiple
              onUploaded={(url: string) => addImage(url)}
            />

            <MediaPicker
              accept="image"
              label="Choose images from Media Library"
              onSelect={(asset: MediaAsset) => addImage(asset.url)}
            />

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {images.map((url, index) => (
                <div
                  key={`${url}-${index}`}
                  className="group relative min-w-0 overflow-hidden rounded border border-black/10 bg-[var(--ivory)]"
                >
                  <div className="relative aspect-square">
                    <Image
                      src={url}
                      alt={`${name || "Product"} image ${index + 1}`}
                      fill
                      sizes="(max-width: 640px) 50vw, 180px"
                      className="object-cover"
                    />
                  </div>

                  {index === 0 && (
                    <span className="absolute left-1 top-1 rounded bg-[var(--maroon)] px-2 py-1 text-[10px] font-semibold text-white">
                      Primary
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    aria-label={`Remove image ${index + 1}`}
                    className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-white text-sm font-bold text-red-700 shadow hover:bg-red-50"
                  >
                    ×
                  </button>

                  <p className="truncate border-t border-black/10 bg-white px-2 py-1 text-center text-[10px] text-black/55">
                    Image {index + 1}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-xs text-black/50">
              {images.length} of 20 images added.
            </p>
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <div className="grid min-w-0 gap-5">

          {/* PRICING */}
          <section className="grid gap-4 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-5">
            <h2 className="font-serif text-xl font-bold text-[var(--maroon)]">
              Pricing
            </h2>

            <label className={labelClass}>
              Regular Price *
              <input
                required
                inputMode="decimal"
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                className={inputClass}
                placeholder="0.00"
              />
            </label>

            <label className={labelClass}>
              Sale Price
              <input
                inputMode="decimal"
                type="number"
                min="0"
                step="0.01"
                value={salePrice}
                onChange={(event) => setSalePrice(event.target.value)}
                className={inputClass}
                placeholder="Optional sale price"
              />
              <span className="text-xs text-black/45">
                Must be lower than the regular price.
              </span>
            </label>
          </section>

          {/* INVENTORY */}
          <section className="grid gap-4 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-5">
            <h2 className="font-serif text-xl font-bold text-[var(--maroon)]">
              Inventory
            </h2>

            <label className={labelClass}>
              Stock Quantity *
              <input
                required
                type="number"
                min="0"
                max="1000000"
                step="1"
                value={stock}
                onChange={(event) => setStock(event.target.value)}
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Sort Order
              <input
                type="number"
                min="0"
                max="100000"
                step="1"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
                className={inputClass}
              />
              <span className="text-xs text-black/45">
                Lower numbers appear first where sorting is applied.
              </span>
            </label>

            <label className={labelClass}>
              Product Ribbon
              <input
                maxLength={80}
                value={ribbon}
                onChange={(event) => setRibbon(event.target.value)}
                className={inputClass}
                placeholder="New Arrival, Bestseller, Sale..."
              />
            </label>
          </section>

          {/* PUBLISHING */}
          <section className="grid gap-4 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-5">
            <h2 className="font-serif text-xl font-bold text-[var(--maroon)]">
              Visibility and Status
            </h2>

            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(event) => setIsActive(event.target.checked)}
                className="mt-1 h-4 w-4 accent-[var(--maroon)]"
              />
              <span>
                <span className="block text-sm font-semibold">
                  Published
                </span>
                <span className="block text-xs text-black/50">
                  Show this product in the public store.
                </span>
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(event) => setIsFeatured(event.target.checked)}
                className="mt-1 h-4 w-4 accent-[var(--maroon)]"
              />
              <span>
                <span className="block text-sm font-semibold">
                  Featured Product
                </span>
                <span className="block text-xs text-black/50">
                  Mark this product as featured.
                </span>
              </span>
            </label>
          </section>

          {/* SAVE BUTTONS */}
          <section className="grid gap-3 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-5">
            <button
              type="submit"
              disabled={saving}
              className="min-h-12 rounded bg-[var(--maroon)] px-5 text-sm font-semibold text-white transition hover:bg-[var(--gold)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Saving Product..."
                : editing
                  ? "Update Product"
                  : "Save Product"}
            </button>

            <Link
              href="/admin/products"
              className="flex min-h-10 items-center justify-center rounded border border-black/20 px-4 text-sm font-medium hover:bg-[var(--ivory)]"
            >
              Cancel
            </Link>
          </section>
        </div>
      </div>
    </form>
  );
}
