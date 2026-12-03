import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { v2 as cloudinary } from "cloudinary";

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => ({})) as { resourceType?: unknown };
  const resourceType = body.resourceType ?? "image";
  if (resourceType !== "image" && resourceType !== "raw") {
    return NextResponse.json({ error: "Choose an image or PDF upload." }, { status: 400 });
  }
  const { CLOUDINARY_API_SECRET, CLOUDINARY_API_KEY, CLOUDINARY_CLOUD_NAME } = process.env;
  if (!CLOUDINARY_API_SECRET || !CLOUDINARY_API_KEY || !CLOUDINARY_CLOUD_NAME) {
    return NextResponse.json({ error: "Cloudinary upload is not configured." }, { status: 503 });
  }
  const timestamp = Math.round(Date.now() / 1000);
  const folder = "mymumbai";
  const signature = cloudinary.utils.api_sign_request({ timestamp, folder }, CLOUDINARY_API_SECRET);
  return NextResponse.json({ timestamp, signature, cloudName: CLOUDINARY_CLOUD_NAME, apiKey: CLOUDINARY_API_KEY, folder, resourceType });
}
