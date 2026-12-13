import type { Metadata } from "next";
import { CartPageView } from "@/components/cart-page";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Your cart" };

export default async function CartPage() {
  await requireUser("/cart");
  return <CartPageView />;
}
