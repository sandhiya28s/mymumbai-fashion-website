
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import BannerEditor from "@/components/admin/BannerEditor";
import { db } from "@/db";
import { banners } from "@/db/schema";

export default async function EditBannerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const { id } = await params;

  if (!db) {
    throw new Error(
      "Cannot edit banner: DATABASE_URL is not configured."
    );
  }

  const rows = await db
    .select()
    .from(banners)
    .where(eq(banners.id, id))
    .limit(1);

  const banner = rows[0];

  if (!banner) {
    notFound();
  }

  return <BannerEditor initialBanner={banner} />;
}
