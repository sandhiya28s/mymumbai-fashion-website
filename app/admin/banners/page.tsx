import { asc } from "drizzle-orm";
import { connection } from "next/server";
import BannersManager from "@/components/admin/BannersManager";
import { db } from "@/db";
import { banners } from "@/db/schema";

export default async function AdminBannersPage() {
  await connection();
  if (!db) throw new Error("Cannot load banners: DATABASE_URL is not configured.");
  const bannerRows = await db.select().from(banners).orderBy(asc(banners.sortOrder));
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--maroon)]">Homepage assets</p>
      <h1 className="mt-1 font-serif text-4xl font-bold text-[var(--maroon)]">Banners</h1>
      <p className="mb-6 mt-2 text-sm text-black/65">Manage current hero and promotional banner records. Hiding a banner preserves its database record and image.</p>
      <BannersManager initialBanners={bannerRows} />
    </div>
  );
}
