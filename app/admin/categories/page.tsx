import { asc } from "drizzle-orm";
import { connection } from "next/server";
import CategoriesManager from "@/components/admin/CategoriesManager";
import { db } from "@/db";
import { categories } from "@/db/schema";

export default async function AdminCategoriesPage() {
  await connection();
  if (!db) throw new Error("Cannot load categories: DATABASE_URL is not configured.");
  const categoryRows = await db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.name));
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--maroon)]">Catalog structure</p>
      <h1 className="mt-1 font-serif text-4xl font-bold text-[var(--maroon)]">Categories</h1>
      <p className="mb-6 mt-2 text-sm text-black/65">Use existing categories when editing products. Existing names, URLs and parent relationships are protected; new categories can be added as needed.</p>
      <CategoriesManager initialCategories={categoryRows} />
    </div>
  );
}
