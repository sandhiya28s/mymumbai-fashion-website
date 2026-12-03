import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { websitePages } from "@/db/schema";
import { websitePageSlugs } from "@/lib/website-pages";

const publishSchema = z.object({ slug: z.enum(websitePageSlugs) }).strict();

export async function POST(request: NextRequest) {
  if (!(await auth())?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = publishSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Choose an existing website page." }, { status: 400 });

  const [page] = await db.select({ draftContent: websitePages.draftContent })
    .from(websitePages).where(eq(websitePages.slug, parsed.data.slug)).limit(1);
  if (!page) return NextResponse.json({ error: "Save this page draft before publishing." }, { status: 409 });
  const [published] = await db.update(websitePages)
    .set({ publishedContent: page.draftContent, updatedAt: new Date() })
    .where(eq(websitePages.slug, parsed.data.slug))
    .returning({ publishedContent: websitePages.publishedContent });
  return NextResponse.json({ ok: true, publishedContent: published.publishedContent });
}
