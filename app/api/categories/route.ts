import { NextResponse } from "next/server";
import { fallbackMenu } from "@/lib/menu";

export async function GET() {
  return NextResponse.json(fallbackMenu);
}
