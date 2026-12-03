import { and, eq, ne } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { productInputSchema, productUpdateSchema } from "@/lib/admin-schemas";

function invalidRequest(issues: unknown) {
  return NextResponse.json({ error: "Invalid product data.", issues }, { status: 400 });
}

export async function GET() {
  if (!(await auth())?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  return NextResponse.json(await db.select().from(products).orderBy(products.sortOrder));
}

export async function POST(request: NextRequest) {
  if (!(await auth())?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return invalidRequest("Request body must be valid JSON.");
  }
  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) return invalidRequest(parsed.error.issues);

  const [category] = await db.select({ id: categories.id }).from(categories)
    .where(eq(categories.id, parsed.data.categoryId)).limit(1);
  if (!category) return NextResponse.json({ error: "Choose an existing category." }, { status: 400 });

  const [duplicate] = await db.select({ id: products.id }).from(products)
    .where(eq(products.slug, parsed.data.slug)).limit(1);
  if (duplicate) return NextResponse.json({ error: "That product URL is already in use." }, { status: 409 });
  if (parsed.data.sku) {
    const [skuTaken] = await db.select({ id: products.id }).from(products)
      .where(eq(products.sku, parsed.data.sku)).limit(1);
    if (skuTaken) return NextResponse.json({ error: "That SKU is already used by another product." }, { status: 409 });
  }

  try {
    const [created] = await db.insert(products).values(parsed.data).returning();
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    if (isUniqueConstraintViolation(error)) {
      return NextResponse.json({ error: "That product URL or SKU is already in use." }, { status: 409 });
    }
    throw error;
  }
}

export async function PUT(request: NextRequest) {
  if (!(await auth())?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return invalidRequest("Request body must be valid JSON.");
  }
  const parsed = productUpdateSchema.safeParse(body);
  if (!parsed.success) return invalidRequest(parsed.error.issues);
  const { id, ...values } = parsed.data;

  const [existing] = await db.select({ slug: products.slug }).from(products)
    .where(eq(products.id, id)).limit(1);
  if (!existing) return NextResponse.json({ error: "Product not found." }, { status: 404 });
  if (existing.slug !== values.slug) {
    return NextResponse.json({ error: "Existing product URLs cannot be changed." }, { status: 400 });
  }

  const [category] = await db.select({ id: categories.id }).from(categories)
    .where(eq(categories.id, values.categoryId)).limit(1);
  if (!category) return NextResponse.json({ error: "Choose an existing category." }, { status: 400 });

  const [duplicate] = await db.select({ id: products.id }).from(products)
    .where(and(eq(products.slug, values.slug), ne(products.id, id))).limit(1);
  if (duplicate) return NextResponse.json({ error: "That product URL is already in use." }, { status: 409 });
  if (values.sku) {
    const [skuTaken] = await db.select({ id: products.id }).from(products)
      .where(and(eq(products.sku, values.sku), ne(products.id, id))).limit(1);
    if (skuTaken) return NextResponse.json({ error: "That SKU is already used by another product." }, { status: 409 });
  }

  try {
    const [updated] = await db.update(products).set(values).where(eq(products.id, id)).returning();
    if (!updated) return NextResponse.json({ error: "Product not found." }, { status: 404 });
    return NextResponse.json(updated);
  } catch (error) {
    if (isUniqueConstraintViolation(error)) {
      return NextResponse.json({ error: "That product URL or SKU is already in use." }, { status: 409 });
    }
    throw error;
  }
}

export async function DELETE(request: NextRequest) {
  if (!(await auth())?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });

  const id = request.nextUrl.searchParams.get("id");
  if (!id || !productUpdateSchema.shape.id.safeParse(id).success) {
    return NextResponse.json({ error: "A valid product ID is required." }, { status: 400 });
  }
  const [archived] = await db.update(products).set({ isActive: false })
    .where(eq(products.id, id)).returning({ id: products.id });
  if (!archived) return NextResponse.json({ error: "Product not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}

function isUniqueConstraintViolation(error: unknown): boolean {
  return typeof error === "object"
    && error !== null
    && "code" in error
    && error.code === "23505";
}
