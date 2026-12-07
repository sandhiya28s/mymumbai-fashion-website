
import { eq, asc } from "drizzle-orm";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import TileEditor from "@/components/admin/TileEditor";
import { db } from "@/db";
import { categories, tiles } from "@/db/schema";

export default async function EditTilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const { id } = await params;

  if (!db) {
    throw new Error("Cannot load collection: DATABASE_URL is not configured.");
  }

  const [tileRows, categoryRows] = await Promise.all([
    db
      .select()
      .from(tiles)
      .where(eq(tiles.id, id))
      .limit(1),

    db
      .select({
        id: categories.id,
        name: categories.name,
        parentId: categories.parentId,
        isActive: categories.isActive,
      })
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.name)),
  ]);

  const tile = tileRows[0];

  if (!tile) {
    notFound();
  }

  return (
    <TileEditor
      initialTile={tile}
      categories={categoryRows}
    />
  );
}
