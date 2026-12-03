import { asc } from "drizzle-orm";
import { connection } from "next/server";
import ProductsManager from "@/components/admin/ProductsManager";
import { db } from "@/db";
import { categories, products } from "@/db/schema";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await connection();
  if (!db) throw new Error("Cannot load products: DATABASE_URL is not configured.");
  const query = searchParams ? await searchParams : {};
  const categoryId = typeof query.categoryId === "string" && /^[0-9a-f-]{36}$/i.test(query.categoryId) ? query.categoryId : undefined;
  const editId = typeof query.editId === "string" && /^[0-9a-f-]{36}$/i.test(query.editId) ? query.editId : undefined;
  const [productRows, categoryRows] = await Promise.all([
    db.select().from(products).orderBy(asc(products.sortOrder), asc(products.name)),
    db.select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      parentId: categories.parentId,
      isActive: categories.isActive,
    }).from(categories).orderBy(asc(categories.sortOrder), asc(categories.name)),
  ]);

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--maroon)]">Catalog</p>
      <h1 className="mt-1 font-serif text-4xl font-bold text-[var(--maroon)]">Products</h1>
      <p className="mb-6 mt-2 text-sm text-black/65">Assign products to existing categories, set price and stock, manage visibility, and keep the first image as the product primary image.</p>
      <ProductsManager initialProducts={productRows} categories={categoryRows} initialCategoryId={categoryId} initialEditId={editId} />
    </div>
  );
}
