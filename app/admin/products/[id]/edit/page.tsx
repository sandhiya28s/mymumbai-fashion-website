
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { connection } from "next/server";

import ProductEditor from "@/components/admin/ProductEditor";
import { db } from "@/db";
import { categories, products } from "@/db/schema";

export const metadata: Metadata = {
  title: "Edit Product | MyMumbai CMS",
};

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditProductPage({ params }: PageProps) {
  await connection();

  const { id } = await params;

  if (!db) {
    throw new Error("Database is not configured.");
  }

  const productRows = await db
    .select()
    .from(products)
    .where(eq(products.id, id))
    .limit(1);

  if (!productRows.length) {
    notFound();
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

      <ProductEditor
        categories={categoryRows}
        product={productRows[0]}
      />
    </div>
  );
}
