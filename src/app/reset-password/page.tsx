import type { Metadata } from "next";
import Link from "next/link";
import { checkResetToken } from "@/app/actions/password";
import { ResetPasswordForm } from "@/components/auth-forms";
import { AuthShell } from "@/components/auth-shell";

// The token is in the URL: keep it out of Referer headers and search indexes.
export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer", robots: { index: false, follow: false } };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const valid = await checkResetToken(token);
  if (!valid) {
    return (
      <AuthShell mode="login" title="This link has expired" intro="Reset links work once and expire after 30 minutes. Request a new one and use the latest email we send.">
        <div className="flex flex-col items-center gap-4" data-testid="reset-invalid">
          <Link href="/forgot-password" className="btn btn-primary btn-lg w-full">
            Send a new link
          </Link>
          <Link href="/login" className="link link-chevron text-[15px]">
            Back to sign in
          </Link>
        </div>
      </AuthShell>
    );
  }
  return (
    <AuthShell mode="login" title="Choose a new password" intro="Pick a password you haven't used here before. We'll sign you in once it's saved.">
      <ResetPasswordForm token={token} />
    </AuthShell>
  );
}
