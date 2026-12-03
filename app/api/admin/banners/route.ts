import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { banners } from "@/db/schema";
import { bannerInputSchema, bannerUpdateSchema } from "@/lib/admin-schemas";

function invalidRequest(issues: unknown) {
  return NextResponse.json({ error: "Invalid banner data.", issues }, { status: 400 });
}

export async function GET() {
  if (!(await auth())?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  return NextResponse.json(await db.select().from(banners).orderBy(banners.sortOrder));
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
  const parsed = bannerInputSchema.safeParse(body);
  if (!parsed.success) return invalidRequest(parsed.error.issues);
  const [created] = await db.insert(banners).values(parsed.data).returning();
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
  const parsed = bannerUpdateSchema.safeParse(body);
  if (!parsed.success) return invalidRequest(parsed.error.issues);
  const { id, ...values } = parsed.data;
  const [updated] = await db.update(banners).set(values).where(eq(banners.id, id)).returning();
  if (!updated) return NextResponse.json({ error: "Banner not found." }, { status: 404 });
  return NextResponse.json(updated);
}

export async function DELETE(request: NextRequest) {
  if (!(await auth())?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });

  const id = request.nextUrl.searchParams.get("id");
  if (!id || !bannerUpdateSchema.shape.id.safeParse(id).success) {
    return NextResponse.json({ error: "A valid banner ID is required." }, { status: 400 });
  }
  const [archived] = await db.update(banners).set({ isActive: false })
    .where(eq(banners.id, id)).returning({ id: banners.id });
  if (!archived) return NextResponse.json({ error: "Banner not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
