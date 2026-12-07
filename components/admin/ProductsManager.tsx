
"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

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

async function responseError(response: Response) {
  const body = (await response.json().catch(() => null)) as {
    error?: string;
  } | null;

  return body?.error ?? `Request failed (${response.status}).`;
}

export default function ProductsManager({
  initialProducts,
  categories,
  initialCategoryId,
}: {
  initialProducts: ProductRecord[];
  categories: CategoryRecord[];
  initialCategoryId?: string;
  initialEditId?: string;
  editorOnly?: boolean;
}) {
  const router = useRouter();

  const [products, setProducts] = useState(initialProducts);
  const [search, setSearch] = useState("");

  const initialCategory = categories.find(
    (category) => category.id === initialCategoryId,
  );

  const [filterParentId, setFilterParentId] = useState(
    initialCategory?.parentId ?? initialCategory?.id ?? "",
  );

  const [filterSubcategoryId, setFilterSubcategoryId] = useState(
    initialCategory?.parentId ? initialCategory.id : "",
  );

  const [statusFilter, setStatusFilter] = useState<
    "all" | "published" | "draft"
  >("all");

  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [bulkBusy, setBulkBusy] = useState(false);

  const rootCategories = useMemo(
    () => categories.filter((category) => category.parentId === null),
    [categories],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    const categoryIds = filterSubcategoryId
      ? new Set([filterSubcategoryId])
      : filterParentId
        ? new Set(
            categories
              .filter(
                (category) =>
                  category.id === filterParentId ||
                  category.parentId === filterParentId,
              )
              .map((category) => category.id),
          )
        : null;

    return products.filter((product) => {
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.slug.toLowerCase().includes(query) ||
        (product.sku ?? "").toLowerCase().includes(query);

      const matchesCategory =
        !categoryIds || categoryIds.has(product.categoryId);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "published"
          ? product.isActive
          : !product.isActive);

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [
    categories,
    filterParentId,
    filterSubcategoryId,
    products,
    search,
    statusFilter,
  ]);

  const pageSize = 25;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, pageCount);

  const visibleProducts = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  function setParentFilter(value: string) {
    setFilterParentId(value);
    setFilterSubcategoryId("");
    setCurrentPage(1);
    setSelectedIds([]);
  }

  async function archive(product: ProductRecord) {
    if (
      !window.confirm(
        `Archive "${product.name}"? It will be hidden from the public catalog.`,
      )
    ) {
      return;
    }

    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/admin/products?id=${encodeURIComponent(product.id)}`,
        { method: "DELETE" },
      );

      if (!response.ok) {
        throw new Error(await responseError(response));
      }

      setProducts((current) =>
        current.map((item) =>
          item.id === product.id
            ? { ...item, isActive: false }
            : item,
        ),
      );

      setNotice("Product archived successfully.");
    } catch (archiveError) {
      setError(
        archiveError instanceof Error
          ? archiveError.message
          : "Product could not be archived.",
      );
    }
  }

  async function archiveSelected() {
    if (!selectedIds.length || bulkBusy) return;

    if (
      !window.confirm(
        `Archive ${selectedIds.length} selected products?`,
      )
    ) {
      return;
    }

    setBulkBusy(true);
    setError("");
    setNotice("");

    const results = await Promise.allSettled(
      selectedIds.map(async (id) => {
        const response = await fetch(
          `/api/admin/products?id=${encodeURIComponent(id)}`,
          { method: "DELETE" },
        );

        if (!response.ok) {
          throw new Error(await responseError(response));
        }

        return id;
      }),
    );

    const archivedIds = results.flatMap((result) =>
      result.status === "fulfilled" ? [result.value] : [],
    );

    const failedCount = results.length - archivedIds.length;

    setProducts((current) =>
      current.map((product) =>
        archivedIds.includes(product.id)
          ? { ...product, isActive: false }
          : product,
      ),
    );

    setSelectedIds((current) =>
      current.filter((id) => !archivedIds.includes(id)),
    );

    if (failedCount) {
      setError(
        `${archivedIds.length} archived; ${failedCount} could not be archived.`,
      );
    } else {
      setNotice(`${archivedIds.length} products archived successfully.`);
    }

    setBulkBusy(false);
  }

  const inputClass =
    "h-10 w-full min-w-0 rounded border border-black/15 bg-white px-3 text-sm";

  return (
    <section className="min-w-0 rounded border border-[var(--gold)]/40 bg-white p-4 sm:p-6">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[var(--maroon)]">
            Catalog products
          </h2>

          <p className="mt-1 text-sm text-black/60">
            {products.length} products in your catalog
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/admin/products/new")}
          className="inline-flex min-h-10 items-center justify-center rounded bg-[var(--maroon)] px-5 text-sm font-semibold text-white transition hover:bg-[var(--gold)]"
        >
          + Add Product
        </button>
      </div>

      {/* SEARCH */}
      <label className="mt-5 grid gap-1 text-sm font-medium">
        Search products

        <input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setCurrentPage(1);
          }}
          className={inputClass}
          placeholder="Search by product name, SKU or URL slug"
        />
      </label>

      {/* FILTERS */}
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <label className="grid gap-1 text-xs font-semibold">
          Category

          <select
            value={filterParentId}
            onChange={(event) => setParentFilter(event.target.value)}
            className={inputClass}
          >
            <option value="">All categories</option>

            {rootCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 text-xs font-semibold">
          Subcategory

          <select
            value={filterSubcategoryId}
            disabled={!filterParentId}
            onChange={(event) => {
              setFilterSubcategoryId(event.target.value);
              setCurrentPage(1);
              setSelectedIds([]);
            }}
            className={inputClass}
          >
            <option value="">All subcategories</option>

            {categories
              .filter(
                (category) => category.parentId === filterParentId,
              )
              .map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
          </select>
        </label>

        <label className="grid gap-1 text-xs font-semibold">
          Status

          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(
                event.target.value as typeof statusFilter,
              );
              setCurrentPage(1);
              setSelectedIds([]);
            }}
            className={inputClass}
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft / archived</option>
          </select>
        </label>
      </div>

      {/* NOTIFICATIONS */}
      {error && (
        <p
          role="alert"
          className="mt-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}

      {notice && (
        <p
          role="status"
          className="mt-4 rounded border border-green-200 bg-green-50 p-3 text-sm text-green-900"
        >
          {notice}
        </p>
      )}

      {/* BULK ACTION */}
      {selectedIds.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded bg-[var(--ivory)] p-3">
          <p className="text-sm">
            {selectedIds.length} products selected
          </p>

          <button
            type="button"
            disabled={bulkBusy}
            onClick={() => void archiveSelected()}
            className="min-h-9 rounded border border-red-700 px-3 text-sm text-red-800 disabled:opacity-50"
          >
            {bulkBusy ? "Archiving..." : "Archive selected"}
          </button>
        </div>
      )}

      {/* PRODUCT TABLE */}
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-black/10 text-xs uppercase tracking-wide text-black/55">
              <th className="py-3 pr-3">
                <input
                  type="checkbox"
                  aria-label="Select products on this page"
                  checked={
                    visibleProducts.length > 0 &&
                    visibleProducts.every((product) =>
                      selectedIds.includes(product.id),
                    )
                  }
                  onChange={(event) =>
                    setSelectedIds((current) =>
                      event.target.checked
                        ? Array.from(
                            new Set([
                              ...current,
                              ...visibleProducts.map(
                                (product) => product.id,
                              ),
                            ]),
                          )
                        : current.filter(
                            (id) =>
                              !visibleProducts.some(
                                (product) => product.id === id,
                              ),
                          ),
                    )
                  }
                />
              </th>

              <th className="py-3 pr-3">Product</th>
              <th className="py-3 pr-3">Category</th>
              <th className="py-3 pr-3">Status</th>
              <th className="py-3 pr-3">Stock</th>
              <th className="py-3 pr-3">Price</th>
              <th className="py-3">Actions</th>
            </tr>
          </thead>

          <tbody>
            {visibleProducts.map((product) => (
              <tr
                key={product.id}
                className="border-b border-black/5"
              >
                <td className="py-3 pr-3">
                  <input
                    type="checkbox"
                    aria-label={`Select ${product.name}`}
                    checked={selectedIds.includes(product.id)}
                    onChange={(event) =>
                      setSelectedIds((current) =>
                        event.target.checked
                          ? [...current, product.id]
                          : current.filter(
                              (id) => id !== product.id,
                            ),
                      )
                    }
                  />
                </td>

                <td className="py-3 pr-3">
                  <span className="block font-semibold">
                    {product.name}
                  </span>

                  <span className="text-xs text-black/55">
                    /{product.slug}
                  </span>

                  {product.sku && (
                    <span className="block text-xs text-black/45">
                      SKU: {product.sku}
                    </span>
                  )}
                </td>

                <td className="py-3 pr-3">
                  {categories.find(
                    (category) => category.id === product.categoryId,
                  )?.name ?? "Unassigned"}
                </td>

                <td className="py-3 pr-3">
                  <span
                    className={
                      product.isActive
                        ? "rounded-full bg-green-50 px-2 py-1 text-xs text-green-800"
                        : "rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-600"
                    }
                  >
                    {product.isActive ? "Published" : "Draft / archived"}
                  </span>
                </td>

                <td className="py-3 pr-3">
                  {product.stock > 0
                    ? `${product.stock} in stock`
                    : "Unavailable"}
                </td>

                <td className="py-3 pr-3">
                  {product.salePrice ? (
                    <span className="grid">
                      <span className="font-semibold text-[var(--maroon)]">
                        RM {product.salePrice}
                      </span>

                      {product.price && (
                        <del className="text-xs text-black/50">
                          RM {product.price}
                        </del>
                      )}
                    </span>
                  ) : product.price ? (
                    `RM ${product.price}`
                  ) : (
                    "Not set"
                  )}
                </td>

                <td className="py-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        router.push(
                          `/admin/products/${product.id}/edit`,
                        )
                      }
                      className="rounded border border-[var(--maroon)] px-3 py-1.5 text-xs font-semibold text-[var(--maroon)] hover:bg-[var(--ivory)]"
                    >
                      Edit
                    </button>

                    {product.isActive && (
                      <button
                        type="button"
                        onClick={() => void archive(product)}
                        className="rounded border border-red-700 px-3 py-1.5 text-xs text-red-800 hover:bg-red-50"
                      >
                        Archive
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}

            {!filtered.length && (
              <tr>
                <td
                  colSpan={7}
                  className="py-10 text-center text-sm text-black/60"
                >
                  No matching products found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* PAGINATION */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="text-black/60">
          {filtered.length
            ? `Showing ${(safePage - 1) * pageSize + 1}–${Math.min(
                safePage * pageSize,
                filtered.length,
              )} of ${filtered.length} products`
            : "No products to show"}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() =>
              setCurrentPage((page) => Math.max(1, page - 1))
            }
            className="min-h-9 rounded border border-black/20 px-3 disabled:opacity-40"
          >
            Previous
          </button>

          <span className="px-2">
            Page {safePage} of {pageCount}
          </span>

          <button
            type="button"
            disabled={safePage >= pageCount}
            onClick={() =>
              setCurrentPage((page) =>
                Math.min(pageCount, page + 1),
              )
            }
            className="min-h-9 rounded border border-black/20 px-3 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
