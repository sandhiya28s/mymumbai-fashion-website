import { asc, eq } from "drizzle-orm";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import CategoryDetailManager from "@/components/admin/CategoryDetailManager";
import { db } from "@/db";
import { categories, products } from "@/db/schema";

export default async function AdminCategoryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  if (!db) throw new Error("Cannot load category details: DATABASE_URL is not configured.");
  const { id } = await params;
  const [category] = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
  if (!category) notFound();

  const [parent, children, categoryProducts] = await Promise.all([
    category.parentId
      ? db.select({ id: categories.id, name: categories.name, slug: categories.slug }).from(categories).where(eq(categories.id, category.parentId)).limit(1)
      : Promise.resolve([]),
    db.select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      isActive: categories.isActive,
      image: categories.image,
    }).from(categories).where(eq(categories.parentId, category.id)).orderBy(asc(categories.sortOrder)),
    db.select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      price: products.price,
      salePrice: products.salePrice,
      stock: products.stock,
      isActive: products.isActive,
      images: products.images,
    }).from(products).where(eq(products.categoryId, category.id)).orderBy(asc(products.sortOrder), asc(products.name)),
  ]);
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--maroon)]">Category management</p>
      <h1 className="mb-6 mt-1 font-serif text-4xl font-bold text-[var(--maroon)]">{category.name}</h1>
      <CategoryDetailManager initialCategory={category} parent={parent[0] ?? null} subcategories={children} products={categoryProducts} />
    </div>
  );
}
