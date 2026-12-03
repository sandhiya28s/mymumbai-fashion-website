import { and, eq, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { banners, categories, homepageContent, mediaAssets, products, tiles, websitePages } from "@/db/schema";
import { mediaRegistrationSchema } from "@/lib/admin-schemas";

function configureCloudinary() {
  const { CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, CLOUDINARY_CLOUD_NAME } = process.env;
  if (!CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET || !CLOUDINARY_CLOUD_NAME) return false;
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  });
  return true;
}

export async function GET() {
  if (!(await auth())?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  return NextResponse.json(await db.select().from(mediaAssets).orderBy(sql`${mediaAssets.createdAt} DESC`));
}

export async function POST(request: NextRequest) {
  if (!(await auth())?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  if (!configureCloudinary()) return NextResponse.json({ error: "Cloudinary is not configured." }, { status: 503 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = mediaRegistrationSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid media details.", issues: parsed.error.issues }, { status: 400 });
  if ((parsed.data.resourceType === "raw" && parsed.data.format.toLowerCase() !== "pdf")
    || (parsed.data.resourceType === "image" && parsed.data.format.toLowerCase() === "pdf")) {
    return NextResponse.json({ error: "Only image files and PDFs are accepted." }, { status: 400 });
  }
  const allowedImageFormats = new Set(["avif", "gif", "jpg", "jpeg", "png", "webp"]);
  if (parsed.data.resourceType === "image" && (!allowedImageFormats.has(parsed.data.format.toLowerCase()) || parsed.data.bytes > 10 * 1024 * 1024)) {
    return NextResponse.json({ error: "Images must be JPG, PNG, WebP, GIF or AVIF and no larger than 10 MB." }, { status: 400 });
  }

  const [existing] = await db.select().from(mediaAssets).where(eq(mediaAssets.publicId, parsed.data.publicId)).limit(1);
  if (existing) {
    if (existing.url !== parsed.data.url) return NextResponse.json({ error: "This Cloudinary asset is already registered with different details." }, { status: 409 });
    return NextResponse.json(existing);
  }

  try {
    const remote = await cloudinary.api.resource(parsed.data.publicId, { resource_type: parsed.data.resourceType });
    if (remote.secure_url !== parsed.data.url || remote.format !== parsed.data.format || remote.bytes !== parsed.data.bytes) {
      return NextResponse.json({ error: "Uploaded asset details did not match Cloudinary." }, { status: 400 });
    }
    const [saved] = await db.insert(mediaAssets).values(parsed.data).returning();
    return NextResponse.json(saved, { status: 201 });
  } catch (error) {
    console.error("Could not verify or register uploaded Cloudinary media.", error);
    return NextResponse.json({ error: "Cloudinary could not verify the uploaded file. The file was not added to the library." }, { status: 502 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!(await auth())?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  if (!configureCloudinary()) return NextResponse.json({ error: "Cloudinary is not configured." }, { status: 503 });

  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "A media ID is required." }, { status: 400 });
  const [asset] = await db.select().from(mediaAssets).where(eq(mediaAssets.id, id)).limit(1);
  if (!asset) return NextResponse.json({ error: "Media item not found." }, { status: 404 });

  const references = await Promise.all([
    db.select({ id: products.id }).from(products).where(sql`${asset.url} = ANY(${products.images})`).limit(1),
    db.select({ id: categories.id }).from(categories).where(and(
      sql`(${categories.image} = ${asset.url} OR ${categories.bannerImage} = ${asset.url} OR ${asset.url} = ANY(${categories.additionalImages}))`,
    )).limit(1),
    db.select({ id: banners.id }).from(banners).where(eq(banners.image, asset.url)).limit(1),
    db.select({ id: tiles.id }).from(tiles).where(eq(tiles.image, asset.url)).limit(1),
    db.select({
      draftSections: homepageContent.draftSections,
      publishedSections: homepageContent.publishedSections,
    }).from(homepageContent),
    db.select({ draftContent: websitePages.draftContent, publishedContent: websitePages.publishedContent }).from(websitePages),
  ]);
  const containsUrl = (value: unknown): boolean => {
    if (value === asset.url) return true;
    if (Array.isArray(value)) return value.some(containsUrl);
    if (typeof value === "object" && value !== null) return Object.values(value).some(containsUrl);
    return false;
  };
  const jsonReferences = [...references[4], ...references[5]].some((row) =>
    containsUrl("draftSections" in row ? row.draftSections : row.draftContent)
    || containsUrl("publishedSections" in row ? row.publishedSections : row.publishedContent),
  );
  if (references[0].length || references[1].length || references[2].length || references[3].length || jsonReferences) {
    return NextResponse.json({ error: "This file is in use. Remove its reference from the product or page before deleting it." }, { status: 409 });
  }

  try {
    const result = await cloudinary.uploader.destroy(asset.publicId, { resource_type: asset.resourceType });
    if (result.result !== "ok" && result.result !== "not found") {
      return NextResponse.json({ error: "Cloudinary did not confirm the file deletion." }, { status: 502 });
    }
  } catch (error) {
    console.error("Could not delete Cloudinary media.", error);
    return NextResponse.json({ error: "Cloudinary could not delete this file." }, { status: 502 });
  }
  await db.delete(mediaAssets).where(eq(mediaAssets.id, asset.id));
  return NextResponse.json({ ok: true });
}
