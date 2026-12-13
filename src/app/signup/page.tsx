import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForms } from "../login/forms";
import { getCurrentUser, safeRedirectPath } from "@/lib/auth";

export const metadata: Metadata = { title: "Create account" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ redirect?: string }> }) {
  const sp = await searchParams;
  const redirectTo = safeRedirectPath(sp.redirect, "/");
  if (await getCurrentUser()) redirect(redirectTo);
  return <AuthForms mode="signup" redirectTo={redirectTo} />;
}
