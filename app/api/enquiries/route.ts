import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { enquiries } from "@/db/schema";
import { enquirySchema } from "@/lib/validators";
import { rateLimit } from "@/lib/rateLimit";
import { getResend } from "@/lib/resend";

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") ?? "unknown";
  if (!rateLimit(ip)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const parsed = enquirySchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  if (parsed.data.website) return NextResponse.json({ ok: true });
  if (!db) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  await db.insert(enquiries).values(parsed.data);
  const resend = getResend();
  if (resend && process.env.OWNER_EMAIL) await resend.emails.send({ from: "MyMumbai Fashion & Designs <onboarding@resend.dev>", to: process.env.OWNER_EMAIL, subject: parsed.data.subject || "New enquiry", text: `Name: ${parsed.data.name}\nPhone: ${parsed.data.phone}\nEmail: ${parsed.data.email}\nMessage: ${parsed.data.message}` }).catch(() => null);
  return NextResponse.json({ ok: true });
}
