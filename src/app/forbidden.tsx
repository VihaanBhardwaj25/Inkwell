import { Lock } from "lucide-react";
import Link from "next/link";
import { logout } from "@/app/actions/auth";

export default function Forbidden() {
  return <ForbiddenView />;
}

export function ForbiddenView() {
  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-[680px] flex-col items-center justify-center px-5 py-20 text-center sm:py-28" data-testid="forbidden">
      <div className="relative animate-fade-up">
        <p className="select-none bg-gradient-to-b from-ink via-ink/80 to-ink/15 bg-clip-text text-[clamp(112px,22vw,200px)] font-bold leading-[0.9] tracking-[-0.045em] text-transparent">
          <span className="sr-only">Error </span>403
        </p>
        <span aria-hidden className="glass-strong absolute -right-3 -top-2 grid h-14 w-14 place-items-center rounded-full text-ink shadow-float ring-1 ring-black/[0.05] sm:-right-5 sm:h-16 sm:w-16">
          <Lock size={24} strokeWidth={1.8} />
        </span>
      </div>
      <h1 className="t-headline mt-6 animate-fade-up" style={{ animationDelay: "80ms" }}>This area is for InkWell admins.</h1>
      <p className="t-lead mt-3 max-w-[32rem] animate-fade-up" style={{ animationDelay: "140ms" }}>
        Your account doesn&apos;t have permission to open the admin dashboard. If you manage the store, sign out and sign in with an admin account.
      </p>
      <div className="mt-9 flex w-full flex-col justify-center gap-3 animate-fade-up sm:w-auto sm:flex-row" style={{ animationDelay: "200ms" }}>
        <form action={logout}>
          <button className="btn btn-primary min-h-11 w-full sm:w-auto">Sign out to switch account</button>
        </form>
        <Link href="/" className="btn btn-secondary min-h-11">
          Back to the shop
        </Link>
      </div>
    </div>
  );
}
