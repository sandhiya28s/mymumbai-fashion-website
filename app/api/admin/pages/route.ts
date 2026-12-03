import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { websitePages } from "@/db/schema";
import { websitePageUpdateSchema } from "@/lib/admin-schemas";
import { defaultWebsitePageContent, websitePageOptions } from "@/lib/website-pages";

export async function GET() {
  if (!(await auth())?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const rows = await db.select().from(websitePages);
  const bySlug = new Map(rows.map((row) => [row.slug, row]));
  return NextResponse.json(websitePageOptions.map((option) => {
    const page = bySlug.get(option.slug);
    return {
      ...option,
      draftContent: page?.draftContent ?? defaultWebsitePageContent(option.slug),
      publishedContent: page?.publishedContent ?? null,
      updatedAt: page?.updatedAt ?? null,
    };
  }));
}

export async function PUT(request: NextRequest) {
  if (!(await auth())?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = websitePageUpdateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid website page content.", issues: parsed.error.issues }, { status: 400 });
  const [current] = await db.select({ publishedContent: websitePages.publishedContent })
    .from(websitePages).where(eq(websitePages.slug, parsed.data.slug)).limit(1);
  const values = {
    slug: parsed.data.slug,
    draftContent: parsed.data.content,
    publishedContent: current?.publishedContent ?? null,
    updatedAt: new Date(),
  };
  await db.insert(websitePages).values(values).onConflictDoUpdate({
    target: websitePages.slug,
    set: { draftContent: values.draftContent, updatedAt: values.updatedAt },
  });
  return NextResponse.json({ ok: true, draftContent: values.draftContent });
}
