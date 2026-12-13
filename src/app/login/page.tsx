import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForms } from "./forms";
import { getCurrentUser, safeRedirectPath } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ redirect?: string }> }) {
  const sp = await searchParams;
  const redirectTo = safeRedirectPath(sp.redirect, "");
  const user = await getCurrentUser();
  if (user) redirect(redirectTo || (user.role === "admin" ? "/admin" : "/"));
  return <AuthForms mode="login" redirectTo={redirectTo} />;
}
