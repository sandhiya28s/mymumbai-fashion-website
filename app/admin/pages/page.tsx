import { connection } from "next/server";
import WebsitePagesManager from "@/components/admin/WebsitePagesManager";
import { db } from "@/db";
import { websitePages } from "@/db/schema";
import { defaultWebsitePageContent, websitePageOptions } from "@/lib/website-pages";

export default async function AdminWebsitePagesPage() {
  await connection();
  if (!db) throw new Error("Cannot load website pages: DATABASE_URL is not configured.");
  const rows = await db.select().from(websitePages);
  const bySlug = new Map(rows.map((row) => [row.slug, row]));
  const pages = websitePageOptions.map((option) => {
    const page = bySlug.get(option.slug);
    return {
      ...option,
      draftContent: page?.draftContent ?? defaultWebsitePageContent(option.slug),
      publishedContent: page?.publishedContent ?? null,
      updatedAt: page?.updatedAt?.toISOString() ?? null,
    };
  });
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--maroon)]">Content studio</p>
      <h1 className="mt-1 font-serif text-4xl font-bold text-[var(--maroon)]">Website pages</h1>
      <p className="mb-6 mt-2 max-w-3xl text-sm leading-6 text-black/65">Edit supported existing content pages with private drafts and explicit publishing. Existing pages stay unchanged until you publish.</p>
      <WebsitePagesManager initialPages={pages} />
    </div>
  );
}
