import { asc } from "drizzle-orm";
import { connection } from "next/server";
import TilesManager from "@/components/admin/TilesManager";
import { db } from "@/db";
import { categories, tiles } from "@/db/schema";

export default async function AdminTilesPage() {
  await connection();
  if (!db) throw new Error("Cannot load featured collections: DATABASE_URL is not configured.");
  const [tileRows, categoryRows] = await Promise.all([
    db.select().from(tiles).orderBy(asc(tiles.sortOrder)),
    db.select({
      id: categories.id,
      name: categories.name,
      parentId: categories.parentId,
      isActive: categories.isActive,
    }).from(categories).orderBy(asc(categories.sortOrder), asc(categories.name)),
  ]);
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--maroon)]">Homepage assets</p>
      <h1 className="mt-1 font-serif text-4xl font-bold text-[var(--maroon)]">Featured collections</h1>
      <p className="mb-6 mt-2 text-sm text-black/65">Use existing category records for collection links and preserve image files when removing a tile.</p>
      <TilesManager initialTiles={tileRows} categories={categoryRows} />
    </div>
  );
}
