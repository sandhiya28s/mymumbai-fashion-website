import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { orderSchema } from "@/lib/validators";
import { rateLimit } from "@/lib/rateLimit";
import { getResend } from "@/lib/resend";

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") ?? "unknown";
  if (!rateLimit(ip)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const parsed = orderSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  if (parsed.data.website) return NextResponse.json({ ok: true });
  if (db) await db.insert(orders).values({ customerName: parsed.data.customerName, phone: parsed.data.phone, email: parsed.data.email, address: parsed.data.address, items: parsed.data.items, total: String(parsed.data.total) });
  const resend = getResend();
  if (resend && process.env.OWNER_EMAIL) await resend.emails.send({ from: "MyMumbai Fashion & Designs <onboarding@resend.dev>", to: process.env.OWNER_EMAIL, subject: "New order", text: `Name: ${parsed.data.customerName}\nPhone: ${parsed.data.phone}\nEmail: ${parsed.data.email}\nTotal: ${parsed.data.total}` }).catch(() => null);
  return NextResponse.json({ ok: true });
}
