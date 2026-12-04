import "server-only";
import { asc, eq, sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { categories as categoriesTable, products as productsTable } from "@/db/schema";

export type MenuCategoryChild = {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  productCount: number;
};

export type MenuCategory = {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  productCount: number;
  children: MenuCategoryChild[];
};

const fixedLinkSlugs = new Set([
  "additional-service",
  "book-online",
  "buy-now",
  "blog",
  "login",
  "shop",
  "services",
]);

export async function getMenu(): Promise<MenuCategory[]> {
  await connection();
  if (!db) {
    throw new Error("Cannot load the category menu: DATABASE_URL is not configured.");
  }

  const [rows, countRows] = await Promise.all([
    db
      .select({
        id: categoriesTable.id,
        name: categoriesTable.name,
        slug: categoriesTable.slug,
        parentId: categoriesTable.parentId,
        sortOrder: categoriesTable.sortOrder,
      })
      .from(categoriesTable)
      .where(eq(categoriesTable.isActive, true))
      .orderBy(asc(categoriesTable.sortOrder), asc(categoriesTable.name)),
    db
      .select({
        categoryId: productsTable.categoryId,
        count: sql<number>`count(*)::int`,
      })
      .from(productsTable)
      .where(eq(productsTable.isActive, true))
      .groupBy(productsTable.categoryId),
  ]);

  const directCounts = new Map<string, number>(
    countRows.map((row) => [row.categoryId, Number(row.count)]),
  );

  const childRows = rows.filter((row) => row.parentId !== null);

  return rows
    .filter((row) => row.parentId === null && !fixedLinkSlugs.has(row.slug))
    .map((parent) => {
      const children = childRows
        .filter((child) => child.parentId === parent.id && !fixedLinkSlugs.has(child.slug))
        .map((child) => ({
          id: child.id,
          name: child.name,
          slug: child.slug,
          sortOrder: child.sortOrder,
          productCount: directCounts.get(child.id) ?? 0,
        }));

      const direct = directCounts.get(parent.id) ?? 0;
      const childrenTotal = children.reduce((sum, child) => sum + child.productCount, 0);

      return {
        id: parent.id,
        name: parent.name,
        slug: parent.slug,
        sortOrder: parent.sortOrder,
        productCount: direct + childrenTotal,
        children,
      };
    });
}
