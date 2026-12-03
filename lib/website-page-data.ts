import { eq } from "drizzle-orm";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { websitePages } from "@/db/schema";
import { defaultWebsitePageContent, type WebsitePageSlug } from "@/lib/website-pages";

export async function getWebsitePageContent(slug: WebsitePageSlug, previewDraft = false) {
  await connection();
  if (!db) return null;
  if (previewDraft && !(await auth())?.user) notFound();

  const [page] = await db.select({
    draftContent: websitePages.draftContent,
    publishedContent: websitePages.publishedContent,
  }).from(websitePages).where(eq(websitePages.slug, slug)).limit(1);
  if (previewDraft) return page?.draftContent ?? defaultWebsitePageContent(slug);
  return page?.publishedContent ?? null;
}
