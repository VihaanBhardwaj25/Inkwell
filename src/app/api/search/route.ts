import { NextResponse, type NextRequest } from "next/server";
import { searchProducts } from "@/lib/queries";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 80);
  if (q.trim().length < 2) return NextResponse.json({ results: [] });
  const results = await searchProducts({ q, sort: "featured" });
  return NextResponse.json({ results: results.slice(0, 6) });
}
