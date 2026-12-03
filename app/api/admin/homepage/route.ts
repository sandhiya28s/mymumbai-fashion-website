import { eq, inArray } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { homepageContent, products, tiles } from "@/db/schema";
import { auth } from "@/lib/auth";
import { homepageSectionsInputSchema } from "@/lib/admin-schemas";
import { defaultHomepageSections, normalizeHomepageSections } from "@/lib/homepage-sections";
import { categories } from "@/db/schema";

const HOMEPAGE_ID = "home";

export async function GET() {
  if (!(await auth())?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });

  const [content] = await db.select().from(homepageContent)
    .where(eq(homepageContent.id, HOMEPAGE_ID)).limit(1);
  return NextResponse.json({
    draftSections: normalizeHomepageSections(content?.draftSections ?? defaultHomepageSections),
    publishedSections: normalizeHomepageSections(content?.publishedSections ?? defaultHomepageSections),
  });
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
  const parsed = homepageSectionsInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid homepage sections.", issues: parsed.error.issues }, { status: 400 });
  }

  const referencedSlugs = Array.from(new Set(parsed.data.sections
    .filter((section) => section.productSource === "category" && section.categorySlug)
    .map((section) => section.categorySlug)));
  if (referencedSlugs.length) {
    const existing = await db.select({ slug: categories.slug }).from(categories);
    const existingSlugs = new Set(existing.map((category) => category.slug));
    const missing = referencedSlugs.filter((slug) => !existingSlugs.has(slug));
    if (missing.length) {
      return NextResponse.json({ error: `Unknown category URL: ${missing.join(", ")}` }, { status: 400 });
    }
    const productIds = Array.from(new Set(parsed.data.sections.flatMap((section) => section.productSource === "selected" ? section.productIds : [])));
    if (productIds.length) {
      const existing = await db.select({ id: products.id }).from(products).where(inArray(products.id, productIds));
      if (existing.length !== productIds.length) return NextResponse.json({ error: "One or more selected products no longer exist." }, { status: 400 });
    }
    const collectionIds = Array.from(new Set(parsed.data.sections.flatMap((section) => section.type === "collections" ? section.collectionIds : [])));
    if (collectionIds.length) {
      const existing = await db.select({ id: tiles.id }).from(tiles).where(inArray(tiles.id, collectionIds));
      if (existing.length !== collectionIds.length) return NextResponse.json({ error: "One or more selected collections no longer exist." }, { status: 400 });
    }
  }

  const [current] = await db.select({ publishedSections: homepageContent.publishedSections })
    .from(homepageContent).where(eq(homepageContent.id, HOMEPAGE_ID)).limit(1);
  const values = {
    id: HOMEPAGE_ID,
    draftSections: parsed.data.sections,
    publishedSections: current?.publishedSections ?? defaultHomepageSections,
    updatedAt: new Date(),
  };
  await db.insert(homepageContent).values(values).onConflictDoUpdate({
    target: homepageContent.id,
    set: { draftSections: values.draftSections, updatedAt: values.updatedAt },
  });
  return NextResponse.json({ ok: true, draftSections: values.draftSections });
}
