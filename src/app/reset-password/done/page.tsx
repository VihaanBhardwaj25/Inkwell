import { Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";

export const metadata: Metadata = { title: "Password updated", robots: { index: false, follow: false } };

export default function ResetDonePage() {
  return (
    <AuthShell mode="login" title="Password updated" intro="You're signed in. To keep your account safe, we signed you out on every other device.">
      <div className="flex flex-col items-center gap-4" data-testid="reset-done">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-leaf-tint text-leaf-deep">
          <Check size={22} strokeWidth={2.4} aria-hidden />
        </span>
        <Link href="/" className="btn btn-primary btn-lg mt-2 w-full">
          Continue shopping
        </Link>
        <Link href="/orders" className="link link-chevron text-[15px]">
          See your orders
        </Link>
      </div>
    </AuthShell>
  );
}
