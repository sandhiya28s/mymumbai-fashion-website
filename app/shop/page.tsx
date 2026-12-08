import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { and, asc, count, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import ProductPrice from "@/components/ProductPrice";

const PAGE_SIZE = 24;

function getCategoryBranchIds(rootId: string, allCategories: { id: string; parentId: string | null }[]): string[] {
  const ids = new Set<string>([rootId]);
  let foundNewChild = true;
  while (foundNewChild) {
    foundNewChild = false;
    for (const category of allCategories) {
      if (category.parentId && ids.has(category.parentId) && !ids.has(category.id)) {
        ids.add(category.id);
        foundNewChild = true;
      }
    }
  }
  return Array.from(ids);
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parsePage(value: string | undefined): number {
  const parsed = Number.parseInt(value ?? "1", 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1;
}

function parsePrice(value: string | undefined): number | null {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export const metadata: Metadata = {
  title: "Shop | MyMumbai Fashion & Designs",
  description: "Browse sarees, kurtis, menswear, jewellery, home decor and more from MyMumbai Fashion & Designs.",
};

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function ShopPage({ searchParams }: Props) {
  await connection();
  if (!db) throw new Error("Cannot load the shop catalog: DATABASE_URL is not configured.");

  const query = await searchParams;
  const categorySlug = firstParam(query.category);
  const page = parsePage(firstParam(query.page));
  const sort = firstParam(query.sort) ?? "featured";
  const minRaw = firstParam(query.minPrice);
  const maxRaw = firstParam(query.maxPrice);
  const minPrice = parsePrice(minRaw);
  const maxPrice = parsePrice(maxRaw);
  const invalidPrice = Boolean((minRaw && minPrice === null) || (maxRaw && maxPrice === null)
    || (minPrice !== null && maxPrice !== null && minPrice > maxPrice));

  const activeCategories = await db.select({
    id: categories.id,
    name: categories.name,
    slug: categories.slug,
    parentId: categories.parentId,
    sortOrder: categories.sortOrder,
  }).from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder));

  const selectedCategory = categorySlug
    ? activeCategories.find((category) => category.slug === categorySlug)
    : undefined;
  const invalidCategory = Boolean(categorySlug && !selectedCategory);
  const conditions = [eq(products.isActive, true)];
  if (selectedCategory) {
    const branchCategoryIds = getCategoryBranchIds(selectedCategory.id, activeCategories);
    conditions.push(inArray(products.categoryId, branchCategoryIds));
  }
  const currentPrice = sql<string>`coalesce(${products.salePrice}, ${products.price})`;
  if (!invalidPrice && minPrice !== null) conditions.push(gte(currentPrice, minPrice.toFixed(2)));
  if (!invalidPrice && maxPrice !== null) conditions.push(lte(currentPrice, maxPrice.toFixed(2)));
  const where = and(...conditions);
  const orderBy = sort === "price-low"
    ? [asc(currentPrice), asc(products.sortOrder)]
    : sort === "price-high"
      ? [desc(currentPrice), asc(products.sortOrder)]
      : sort === "name"
        ? [asc(products.name)]
        : [asc(products.sortOrder), desc(products.createdAt)];

  const [{ value: total }] = invalidCategory || invalidPrice
    ? [{ value: 0 }]
    : await db.select({ value: count() }).from(products).where(where);
  const productRows = invalidCategory || invalidPrice
    ? []
    : await db.select({
      name: products.name,
      slug: products.slug,
      price: products.price,
      salePrice: products.salePrice,
      images: products.images,
      ribbon: products.ribbon,
    }).from(products)
      .where(where)
      .orderBy(...orderBy)
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE);

  const pageCount = Math.ceil(total / PAGE_SIZE);
  function pageHref(targetPage: number) {
    const params = new URLSearchParams();
    if (categorySlug) params.set("category", categorySlug);
    if (minRaw) params.set("minPrice", minRaw);
    if (maxRaw) params.set("maxPrice", maxRaw);
    if (sort !== "featured") params.set("sort", sort);
    params.set("page", String(targetPage));
    return `/shop?${params.toString()}`;
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-y-1 text-xs text-[var(--charcoal)]/70 sm:text-sm">
        <Link href="/" className="underline-offset-4 hover:underline">Home</Link>
        <span aria-hidden="true" className="px-2">/</span>
        <span aria-current="page">Shop</span>
      </nav>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[var(--maroon)] sm:text-4xl">Shop</h1>
          <p className="mt-2 text-sm text-[var(--charcoal)]/75">
            {selectedCategory ? `Browsing ${selectedCategory.name}` : "Browse the MyMumbai collection"}
          </p>
        </div>
        <p className="text-sm text-[var(--charcoal)]/75" aria-live="polite">
          {invalidCategory || invalidPrice ? "0 products" : `${total} ${total === 1 ? "product" : "products"}`}
        </p>
      </div>

      <form method="get" className="mt-7 grid gap-3 rounded border border-[var(--gold)]/40 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="grid gap-1 text-sm font-medium text-[var(--charcoal)]">
          Category
          <select name="category" defaultValue={categorySlug ?? ""} className="min-h-11 rounded border border-black/20 bg-white px-3">
            <option value="">All categories</option>
            {activeCategories.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.parentId ? `— ${category.name}` : category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium text-[var(--charcoal)]">
          Min price (RM)
          <input name="minPrice" type="number" min="0" step="0.01" defaultValue={minRaw ?? ""} className="min-h-11 rounded border border-black/20 px-3" />
        </label>
        <label className="grid gap-1 text-sm font-medium text-[var(--charcoal)]">
          Max price (RM)
          <input name="maxPrice" type="number" min="0" step="0.01" defaultValue={maxRaw ?? ""} className="min-h-11 rounded border border-black/20 px-3" />
        </label>
        <label className="grid gap-1 text-sm font-medium text-[var(--charcoal)]">
          Sort by
          <select name="sort" defaultValue={sort} className="min-h-11 rounded border border-black/20 bg-white px-3">
            <option value="featured">Featured</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
            <option value="name">Name</option>
          </select>
        </label>
        <button type="submit" className="min-h-11 self-end rounded bg-[var(--maroon)] px-5 font-medium text-white hover:bg-[var(--maroon)]/90">
          Apply filters
        </button>
      </form>

      {invalidCategory && (
        <p role="alert" className="mt-6 rounded border border-red-300 bg-red-50 p-4 text-red-900">
          That category is unavailable. <Link href="/shop" className="font-semibold underline">View all products</Link>.
        </p>
      )}
      {invalidPrice && (
        <p role="alert" className="mt-6 rounded border border-red-300 bg-red-50 p-4 text-red-900">
          Enter valid non-negative prices, with the minimum no greater than the maximum.
        </p>
      )}

      {productRows.length > 0 ? (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {productRows.map((product) => {
            return (
              <Link
                key={product.slug}
                href={`/product/${product.slug}`}
                className="group overflow-hidden rounded border border-[var(--gold)]/40 bg-white transition-shadow hover:shadow-lg"
              >
                <div className="relative aspect-[4/5] overflow-hidden bg-[var(--ivory)]">
                  {product.images[0] ? (
                    <Image
                      src={product.images[0]}
                      alt={product.name}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="grid h-full place-items-center px-4 text-center text-sm text-[var(--charcoal)]/60">
                      Image coming soon
                    </div>
                  )}
                  {product.ribbon && (
                    <span className="absolute left-2 top-2 rounded bg-[var(--maroon)] px-2 py-1 text-xs text-white">
                      {product.ribbon}
                    </span>
                  )}
                </div>
                <div className="p-3">
                  <h2 className="line-clamp-2 min-h-12 font-medium text-[var(--charcoal)]">{product.name}</h2>
                  <ProductPrice price={product.price} salePrice={product.salePrice} className="mt-1 text-sm font-semibold text-[var(--maroon)]" />
                </div>
              </Link>
            );
          })}
        </div>
      ) : !invalidCategory && !invalidPrice ? (
        <div role="status" className="mt-8 rounded border border-[var(--gold)]/40 bg-white px-5 py-12 text-center">
          <h2 className="font-serif text-2xl text-[var(--maroon)]">No products found</h2>
          <p className="mt-2 text-[var(--charcoal)]/75">Try another category or clear the price filters.</p>
          <Link href="/shop" className="mt-4 inline-flex min-h-11 items-center rounded bg-[var(--maroon)] px-5 text-white">
            View all products
          </Link>
        </div>
      ) : null}

      {pageCount > 1 && (
        <nav aria-label="Shop pages" className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          {page > 1 && (
            <Link href={pageHref(page - 1)} className="inline-flex min-h-11 items-center rounded border border-[var(--maroon)] px-4 text-[var(--maroon)]">
              Previous
            </Link>
          )}
          <span className="text-sm text-[var(--charcoal)]">Page {page} of {pageCount}</span>
          {page < pageCount && (
            <Link href={pageHref(page + 1)} className="inline-flex min-h-11 items-center rounded border border-[var(--maroon)] px-4 text-[var(--maroon)]">
              Next
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}
