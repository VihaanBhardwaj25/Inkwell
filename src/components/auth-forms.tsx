"use client";

import { Eye, EyeOff, ShieldCheck, ShoppingBag, UserRound } from "lucide-react";
import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { login, signup, type AuthFormState } from "@/app/actions/auth";

const DEMOS = [
  { label: "Admin", email: "admin@inkwell.store", password: "Admin@1234", icon: ShieldCheck, note: "Dashboard, products, orders" },
  { label: "Shopper", email: "shopper@inkwell.store", password: "Shopper@1234", icon: ShoppingBag, note: "2 past orders, reviews" },
  { label: "Second shopper", email: "student@inkwell.store", password: "Student@1234", icon: UserRound, note: "For order-privacy checks" },
];

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1.5 text-sm text-[color:var(--color-danger)]">{msg}</p> : null;
}

function PasswordInput({ name, autoComplete, defaultValue, invalid, testId }: { name: string; autoComplete: string; defaultValue?: string; invalid?: boolean; testId?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={name} name={name} type={show ? "text" : "password"} autoComplete={autoComplete} className="field pr-11" defaultValue={defaultValue} aria-invalid={invalid} required data-testid={testId} />
      <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-2 text-[color:var(--color-graphite)] hover:bg-black/5" aria-label={show ? "Hide password" : "Show password"}>
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

export function LoginForm({ redirectTo }: { redirectTo: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(login, undefined);
  const emailRef = useRef<HTMLInputElement>(null);
  const passRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const fill = (email: string, password: string) => {
    if (emailRef.current) emailRef.current.value = email;
    const pw = formRef.current?.querySelector<HTMLInputElement>('input[name="password"]');
    if (pw) pw.value = password;
    passRef.current = pw ?? null;
  };

  return (
    <div>
      <div className="mb-6">
        <p className="mb-2.5 text-sm font-semibold">Demo accounts — fill in one click</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {DEMOS.map((d) => (
            <button
              key={d.email}
              type="button"
              onClick={() => fill(d.email, d.password)}
              className="group rounded-[14px] bg-[color:var(--color-paper)] p-3 text-left shadow-[inset_0_0_0_1px_rgb(24_34_63/0.1)] transition hover:shadow-[inset_0_0_0_1.5px_var(--color-cobalt)]"
              data-testid={`demo-${d.label.toLowerCase().replace(/\s+/g, "-")}`}
            >
              <span className="flex items-center gap-2 font-semibold">
                <d.icon size={16} className="text-[color:var(--color-cobalt)]" />
                {d.label}
              </span>
              <span className="mt-0.5 block truncate text-xs text-[color:var(--color-graphite)]">{d.email}</span>
              <span className="block text-xs text-[color:var(--color-faint)]">{d.note}</span>
            </button>
          ))}
        </div>
      </div>
      <form ref={formRef} action={action} className="space-y-4" noValidate>
        <input type="hidden" name="redirect" value={redirectTo} />
        {state?.error && (
          <p role="alert" className="rounded-[12px] bg-[color:var(--color-danger)]/8 p-3 text-sm text-[color:var(--color-danger)]">
            {state.error}
          </p>
        )}
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input ref={emailRef} id="email" name="email" type="email" autoComplete="email" className="field" defaultValue={state?.fields?.email} aria-invalid={Boolean(state?.fieldErrors?.email)} required data-testid="login-email" />
          <FieldError msg={state?.fieldErrors?.email} />
        </div>
        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <PasswordInput name="password" autoComplete="current-password" invalid={Boolean(state?.fieldErrors?.password)} testId="login-password" />
          <FieldError msg={state?.fieldErrors?.password} />
        </div>
        <button className="btn btn-primary w-full" disabled={pending} data-testid="login-submit">
          {pending ? "Logging in…" : "Log in"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-[color:var(--color-graphite)]">
        New to InkWell?{" "}
        <Link href={`/signup?redirect=${encodeURIComponent(redirectTo)}`} className="font-semibold text-[color:var(--color-cobalt)] hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}

export function SignupForm({ redirectTo }: { redirectTo: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(signup, undefined);
  return (
    <div>
      <form action={action} className="space-y-4" noValidate>
        <input type="hidden" name="redirect" value={redirectTo} />
        {state?.error && (
          <p role="alert" className="rounded-[12px] bg-[color:var(--color-danger)]/8 p-3 text-sm text-[color:var(--color-danger)]">
            {state.error}
          </p>
        )}
        <div>
          <label className="label" htmlFor="name">
            Full name
          </label>
          <input id="name" name="name" autoComplete="name" className="field" defaultValue={state?.fields?.name} aria-invalid={Boolean(state?.fieldErrors?.name)} required data-testid="signup-name" />
          <FieldError msg={state?.fieldErrors?.name} />
        </div>
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input id="email" name="email" type="email" autoComplete="email" className="field" defaultValue={state?.fields?.email} aria-invalid={Boolean(state?.fieldErrors?.email)} required data-testid="signup-email" />
          <FieldError msg={state?.fieldErrors?.email} />
        </div>
        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <PasswordInput name="password" autoComplete="new-password" invalid={Boolean(state?.fieldErrors?.password)} testId="signup-password" />
          <p className="mt-1.5 text-xs text-[color:var(--color-graphite)]">At least 8 characters, with a letter and a number.</p>
          <FieldError msg={state?.fieldErrors?.password} />
        </div>
        <button className="btn btn-primary w-full" disabled={pending} data-testid="signup-submit">
          {pending ? "Creating your account…" : "Create account"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-[color:var(--color-graphite)]">
        Already have an account?{" "}
        <Link href={`/login?redirect=${encodeURIComponent(redirectTo)}`} className="font-semibold text-[color:var(--color-cobalt)] hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
