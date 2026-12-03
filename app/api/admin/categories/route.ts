import { and, eq, isNull, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { categoryCreateSchema, categoryUpdateSchema } from "@/lib/admin-schemas";

function invalidRequest(issues: unknown) {
  return NextResponse.json({ error: "Invalid category data.", issues }, { status: 400 });
}

export async function GET() {
  if (!(await auth())?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  return NextResponse.json(await db.select().from(categories).orderBy(categories.sortOrder));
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
  const parsed = categoryCreateSchema.safeParse(body);
  if (!parsed.success) return invalidRequest(parsed.error.issues);

  if (parsed.data.parentId) {
    const [parent] = await db.select({ id: categories.id, parentId: categories.parentId }).from(categories)
      .where(eq(categories.id, parsed.data.parentId)).limit(1);
    if (!parent) return NextResponse.json({ error: "Choose an existing parent category." }, { status: 400 });
    if (parent.parentId) return NextResponse.json({ error: "Subcategories can only have a top-level parent." }, { status: 400 });
  }

  const sameLevel = parsed.data.parentId
    ? eq(categories.parentId, parsed.data.parentId)
    : isNull(categories.parentId);
  const [duplicateName] = await db.select({ id: categories.id }).from(categories)
    .where(and(sql`lower(${categories.name}) = lower(${parsed.data.name})`, sameLevel)).limit(1);
  if (duplicateName) return NextResponse.json({ error: "A category with that name already exists at this level." }, { status: 409 });

  const [duplicate] = await db.select({ id: categories.id }).from(categories)
    .where(eq(categories.slug, parsed.data.slug)).limit(1);
  if (duplicate) return NextResponse.json({ error: "That category URL is already in use." }, { status: 409 });

  const [created] = await db.insert(categories).values(parsed.data).returning();
  return NextResponse.json(created, { status: 201 });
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
  const parsed = categoryUpdateSchema.safeParse(body);
  if (!parsed.success) return invalidRequest(parsed.error.issues);
  const { id, ...values } = parsed.data;
  if (!Object.keys(values).length) return invalidRequest("At least one category setting is required.");
  const [updated] = await db.update(categories).set(values)
    .where(eq(categories.id, id)).returning();
  if (!updated) return NextResponse.json({ error: "Category not found." }, { status: 404 });
  return NextResponse.json(updated);
}

export async function DELETE(request: NextRequest) {
  if (!(await auth())?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });

  const id = request.nextUrl.searchParams.get("id");
  if (!id || !categoryUpdateSchema.shape.id.safeParse(id).success) {
    return NextResponse.json({ error: "A valid category ID is required." }, { status: 400 });
  }
  const [archived] = await db.update(categories).set({ isActive: false })
    .where(eq(categories.id, id)).returning({ id: categories.id });
  if (!archived) return NextResponse.json({ error: "Category not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
