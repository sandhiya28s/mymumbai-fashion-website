import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { categories, tiles } from "@/db/schema";
import { tileInputSchema, tileUpdateSchema } from "@/lib/admin-schemas";

function invalidRequest(issues: unknown) {
  return NextResponse.json({ error: "Invalid collection data.", issues }, { status: 400 });
}

export async function GET() {
  if (!(await auth())?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  return NextResponse.json(await db.select().from(tiles).orderBy(tiles.sortOrder));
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
  const parsed = tileInputSchema.safeParse(body);
  if (!parsed.success) return invalidRequest(parsed.error.issues);
  if (parsed.data.categoryId) {
    const [category] = await db.select({ id: categories.id }).from(categories)
      .where(eq(categories.id, parsed.data.categoryId)).limit(1);
    if (!category) return NextResponse.json({ error: "Choose an existing category." }, { status: 400 });
  }
  const [created] = await db.insert(tiles).values(parsed.data).returning();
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
  const parsed = tileUpdateSchema.safeParse(body);
  if (!parsed.success) return invalidRequest(parsed.error.issues);
  const { id, ...values } = parsed.data;
  if (values.categoryId) {
    const [category] = await db.select({ id: categories.id }).from(categories)
      .where(eq(categories.id, values.categoryId)).limit(1);
    if (!category) return NextResponse.json({ error: "Choose an existing category." }, { status: 400 });
  }
  const [updated] = await db.update(tiles).set(values).where(eq(tiles.id, id)).returning();
  if (!updated) return NextResponse.json({ error: "Collection not found." }, { status: 404 });
  return NextResponse.json(updated);
}

export async function DELETE(request: NextRequest) {
  if (!(await auth())?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });

  const id = request.nextUrl.searchParams.get("id");
  if (!id || !tileUpdateSchema.shape.id.safeParse(id).success) {
    return NextResponse.json({ error: "A valid collection ID is required." }, { status: 400 });
  }
  const [removed] = await db.delete(tiles).where(eq(tiles.id, id)).returning({ id: tiles.id });
  if (!removed) return NextResponse.json({ error: "Collection not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
