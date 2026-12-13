import { AuthShell } from "@/components/auth-shell";
import { LoginForm, SignupForm } from "@/components/auth-forms";

export function AuthForms({ mode, redirectTo }: { mode: "login" | "signup"; redirectTo: string }) {
  const hint = redirectTo && redirectTo !== "/" ? " to continue where you left off" : "";
  return mode === "login" ? (
    <AuthShell mode="login" title="Sign in to InkWell" intro={`Sign in${hint}. Your cart, orders and reviews are saved to your account.`}>
      <LoginForm redirectTo={redirectTo} />
    </AuthShell>
  ) : (
    <AuthShell mode="signup" title="Create your InkWell account" intro="One account for your cart, order history, Buy Again and reviews.">
      <SignupForm redirectTo={redirectTo || "/"} />
    </AuthShell>
  );
}
