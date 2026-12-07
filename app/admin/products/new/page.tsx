
import type { Metadata } from "next";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { connection } from "next/server";

import ProductEditor from "@/components/admin/ProductEditor";
import { db } from "@/db";
import { categories } from "@/db/schema";

export const metadata: Metadata = {
  title: "Add Product | MyMumbai CMS",
};

export default async function NewProductPage() {
  await connection();

  if (!db) {
    throw new Error("Database is not configured.");
  }

  const categoryRows = await db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      parentId: categories.parentId,
      isActive: categories.isActive,
    })
    .from(categories)
    .orderBy(asc(categories.sortOrder), asc(categories.name));

  return (
    <div className="min-w-0">
      <div className="mb-5">
        <Link
          href="/admin/products"
          className="text-sm font-medium text-[var(--maroon)] hover:underline"
        >
          ← Back to Products
        </Link>
      </div>

      <ProductEditor categories={categoryRows} />
    </div>
  );
}
