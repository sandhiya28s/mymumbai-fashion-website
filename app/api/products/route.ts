import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { products } from "@/db/schema";
import { and, eq, ilike, or } from "drizzle-orm";

export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams.get("search");
  if (!db) return NextResponse.json({ products: [], page: 1 });
  const conditions = [eq(products.isActive, true)];
  if (search) conditions.push(or(ilike(products.name, `%${search}%`), ilike(products.description, `%${search}%`))!);
  const rows = await db.select().from(products).where(and(...conditions)).limit(24);
  return NextResponse.json({ products: rows, page: 1 });
}
