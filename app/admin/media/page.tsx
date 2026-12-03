import { desc } from "drizzle-orm";
import { connection } from "next/server";
import MediaLibrary from "@/components/admin/MediaLibrary";
import { db } from "@/db";
import { mediaAssets } from "@/db/schema";
import type { MediaAsset } from "@/lib/media";

export default async function AdminMediaPage() {
  await connection();
  if (!db) throw new Error("Cannot load the media library: DATABASE_URL is not configured.");
  const rows = await db.select().from(mediaAssets).orderBy(desc(mediaAssets.createdAt));
  const assets: MediaAsset[] = rows.map((asset) => {
    if (asset.resourceType !== "image" && asset.resourceType !== "raw") {
      throw new Error(`Cannot load media asset ${asset.id}: unsupported resource type.`);
    }
    return { ...asset, resourceType: asset.resourceType, createdAt: asset.createdAt.toISOString() };
  });
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--maroon)]">Assets</p>
      <h1 className="mt-1 font-serif text-4xl font-bold text-[var(--maroon)]">Media library</h1>
      <p className="mb-6 mt-2 max-w-3xl text-sm leading-6 text-black/65">Upload and reuse images or downloadable PDFs. Files referenced by products, categories, banners or pages are protected from deletion.</p>
      <MediaLibrary initialAssets={assets} />
    </div>
  );
}
