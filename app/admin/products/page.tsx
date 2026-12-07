
import type { Metadata } from "next";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { connection } from "next/server";

import ProductsManager from "@/components/admin/ProductsManager";
import { db } from "@/db";
import { categories, products } from "@/db/schema";

export const metadata: Metadata = {
  title: "Products | MyMumbai CMS",
};

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams?: Promise<{
    [key: string]: string | string[] | undefined;
  }>;
}) {
  await connection();

  if (!db) {
    throw new Error(
      "Cannot load products: DATABASE_URL is not configured.",
    );
  }

  const query = searchParams ? await searchParams : {};

  const categoryId =
    typeof query.categoryId === "string" &&
    /^[0-9a-f-]{36}$/i.test(query.categoryId)
      ? query.categoryId
      : undefined;

  const [productRows, categoryRows] = await Promise.all([
    db
      .select()
      .from(products)
      .orderBy(asc(products.sortOrder), asc(products.name)),

    db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        parentId: categories.parentId,
        isActive: categories.isActive,
      })
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.name)),
  ]);

  return (
    <main className="w-full min-w-0">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--maroon)]">
            Catalog
          </p>

          <h1 className="mt-1 font-serif text-3xl font-bold text-[var(--maroon)] sm:text-4xl">
            Products
          </h1>

          <p className="mt-2 text-sm text-black/65">
            Manage products, categories, pricing, stock, visibility and images.
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="inline-flex min-h-10 items-center justify-center rounded bg-[var(--maroon)] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--gold)]"
        >
          + Add Product
        </Link>
      </div>

      <ProductsManager
        initialProducts={productRows}
        categories={categoryRows}
        initialCategoryId={categoryId}
      />
    </main>
  );
}
