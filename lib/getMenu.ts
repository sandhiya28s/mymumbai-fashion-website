import "server-only";
import { asc, eq } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { categories as categoriesTable } from "@/db/schema";

export type MenuCategory = {
  id: string;
  name: string;
  slug: string;
  children: { id: string; name: string; slug: string }[];
};

const fixedLinkSlugs = new Set(["additional-service", "book-online", "buy-now", "blog", "login", "shop", "services"]);

export async function getMenu(): Promise<MenuCategory[]> {
  await connection();
  if (!db) {
    throw new Error("Cannot load the category menu: DATABASE_URL is not configured.");
  }

  const rows = await db
    .select({
      id: categoriesTable.id,
      name: categoriesTable.name,
      slug: categoriesTable.slug,
      parentId: categoriesTable.parentId,
    })
    .from(categoriesTable)
    .where(eq(categoriesTable.isActive, true))
    .orderBy(asc(categoriesTable.sortOrder));

  const childRows = rows.filter((row) => row.parentId !== null);
  return rows
    .filter((row) => row.parentId === null && !fixedLinkSlugs.has(row.slug))
    .map((parent) => ({
      id: parent.id,
      name: parent.name,
      slug: parent.slug,
      children: childRows
        .filter((child) => child.parentId === parent.id && !fixedLinkSlugs.has(child.slug))
        .map(({ id, name, slug }) => ({ id, name, slug })),
    }));
}
