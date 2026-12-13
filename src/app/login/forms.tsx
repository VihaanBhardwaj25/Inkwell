import { AuthShell } from "@/components/auth-shell";
import { LoginForm, SignupForm } from "@/components/auth-forms";

export function AuthForms({ mode, redirectTo }: { mode: "login" | "signup"; redirectTo: string }) {
  const hint = redirectTo && redirectTo !== "/" ? " to continue to that page" : "";
  return mode === "login" ? (
    <AuthShell title="Welcome back" intro={`Log in${hint}. Your cart, orders and reviews are saved to your account.`}>
      <LoginForm redirectTo={redirectTo} />
    </AuthShell>
  ) : (
    <AuthShell title="Create your account" intro="One account for your cart, order history, Buy Again and reviews.">
      <SignupForm redirectTo={redirectTo || "/"} />
    </AuthShell>
  );
}
