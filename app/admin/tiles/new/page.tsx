
import { asc } from "drizzle-orm";
import { connection } from "next/server";

import TileEditor from "@/components/admin/TileEditor";
import { db } from "@/db";
import { categories } from "@/db/schema";

export default async function NewTilePage() {
  await connection();

  if (!db) {
    throw new Error("Cannot load categories: DATABASE_URL is not configured.");
  }

  const categoryRows = await db
    .select({
      id: categories.id,
      name: categories.name,
      parentId: categories.parentId,
      isActive: categories.isActive,
    })
    .from(categories)
    .orderBy(asc(categories.sortOrder), asc(categories.name));

  return (
    <TileEditor categories={categoryRows} />
  );
}
