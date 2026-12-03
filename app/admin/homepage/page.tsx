import { asc, eq } from "drizzle-orm";
import { connection } from "next/server";
import HomepageManager from "@/components/admin/HomepageManager";
import { db } from "@/db";
import { categories, homepageContent, products, tiles } from "@/db/schema";
import { defaultHomepageSections, normalizeHomepageSections } from "@/lib/homepage-sections";

export default async function AdminHomepagePage() {
  await connection();
  if (!db) throw new Error("Cannot load homepage settings: DATABASE_URL is not configured.");
  const [[content], categoryRows, productRows, collectionRows] = await Promise.all([
    db.select().from(homepageContent).where(eq(homepageContent.id, "home")).limit(1),
    db.select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      parentId: categories.parentId,
      isActive: categories.isActive,
    }).from(categories).orderBy(asc(categories.sortOrder), asc(categories.name)),
    db.select({ id: products.id, name: products.name, slug: products.slug, isActive: products.isActive, isFeatured: products.isFeatured })
      .from(products).orderBy(asc(products.name)),
    db.select({ id: tiles.id, label: tiles.label }).from(tiles).orderBy(asc(tiles.sortOrder)),
  ]);

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--maroon)]">Public storefront</p>
      <h1 className="mt-1 font-serif text-4xl font-bold text-[var(--maroon)]">Homepage sections</h1>
      <p className="mb-6 mt-2 text-sm text-black/65">Edit section copy, visibility and order without changing product or category URLs. Save a draft and preview it before publishing.</p>
      <HomepageManager
        initialDraft={normalizeHomepageSections(content?.draftSections ?? defaultHomepageSections)}
        initialPublished={normalizeHomepageSections(content?.publishedSections ?? defaultHomepageSections)}
        categories={categoryRows}
        products={productRows}
        collections={collectionRows}
      />
    </div>
  );
}
