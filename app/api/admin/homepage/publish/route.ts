import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { homepageContent } from "@/db/schema";
import { auth } from "@/lib/auth";

export async function POST() {
  if (!(await auth())?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });

  const [content] = await db.select({ draftSections: homepageContent.draftSections })
    .from(homepageContent).where(eq(homepageContent.id, "home")).limit(1);
  if (!content) {
    return NextResponse.json({ error: "Save a homepage draft before publishing." }, { status: 409 });
  }

  const [published] = await db.update(homepageContent)
    .set({ publishedSections: content.draftSections, updatedAt: new Date() })
    .where(eq(homepageContent.id, "home"))
    .returning({ publishedSections: homepageContent.publishedSections });
  return NextResponse.json({ ok: true, publishedSections: published.publishedSections });
}
