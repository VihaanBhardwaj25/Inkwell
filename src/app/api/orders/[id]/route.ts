import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getOrderForViewer } from "@/lib/orders";

/** JSON view of an order. Same ownership rule as the page: other users' orders return 404. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in to continue." }, { status: 401 });
  const order = await getOrderForViewer((await params).id, user);
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  return NextResponse.json({ order });
}
