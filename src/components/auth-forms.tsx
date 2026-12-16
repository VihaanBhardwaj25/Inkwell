"use client";

import clsx from "clsx";
import { AlertCircle, Check, Eye, EyeOff } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useActionState, useState, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { login, signup, type AuthFormState } from "@/app/actions/auth";
import { requestPasswordReset, resetPassword, type ForgotState, type ResetState } from "@/app/actions/password";


const EASE = [0.22, 1, 0.36, 1] as const;

function FormAlert({ msg }: { msg?: string }) {
  return (
    <AnimatePresence initial={false}>
      {msg && (
        <motion.p
          role="alert"
          className="flex items-start gap-2.5 rounded-[14px] bg-danger/[0.07] px-4 py-3 text-[15px] leading-snug text-danger"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: EASE }}
        >
          <AlertCircle size={18} className="mt-px shrink-0" aria-hidden />
          {msg}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

/** Apple ID style input: the label sits inside the field and floats up once there is a value or focus. */
function FloatingField({
  id,
  label,
  error,
  hint,
  trailing,
  inputRef,
  className,
  ...input
}: InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  trailing?: ReactNode;
  inputRef?: Ref<HTMLInputElement>;
  "data-testid"?: string;
}) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <div className="relative">
        <input
          {...input}
          id={id}
          ref={inputRef}
          placeholder=" "
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={clsx(
            "peer block h-[58px] w-full rounded-[12px] border bg-paper px-4 pb-[7px] pt-[23px] text-[17px] leading-[1.3] text-ink outline-none transition-[border-color,box-shadow] duration-200",
            error
              ? "border-danger shadow-[0_0_0_4px_rgb(215_0_21/0.1)]"
              : "border-[#cfc4b2] hover:border-[#b2a690] focus:border-accent focus:shadow-[0_0_0_4px_rgb(232_74_39/0.16)]",
            trailing ? "pr-14" : "",
          )}
        />
        <label
          htmlFor={id}
          className={clsx(
            "pointer-events-none absolute left-[17px] top-1/2 origin-left -translate-y-1/2 text-[17px] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
            "peer-focus:top-[17px] peer-focus:text-[12px] peer-[:not(:placeholder-shown)]:top-[17px] peer-[:not(:placeholder-shown)]:text-[12px] peer-autofill:top-[17px] peer-autofill:text-[12px]",
            error ? "text-danger" : "text-ink-3",
          )}
        >
          {label}
        </label>
        {trailing}
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-2 flex items-center gap-1.5 text-[14px] text-danger">
          <AlertCircle size={14} className="shrink-0" aria-hidden />
          {error}
        </p>
      )}
      {hint && (
        <div id={`${id}-hint`} className="mt-2.5">
          {hint}
        </div>
      )}
    </div>
  );
}

function PasswordField({
  autoComplete,
  error,
  testId,
  hint,
  onValue,
}: {
  autoComplete: string;
  error?: string;
  testId: string;
  hint?: ReactNode;
  onValue?: (v: string) => void;
}) {
  const [show, setShow] = useState(false);
  return (
    <FloatingField
      id="password"
      name="password"
      label="Password"
      type={show ? "text" : "password"}
      autoComplete={autoComplete}
      required
      error={error}
      hint={hint}
      onChange={onValue ? (e) => onValue(e.currentTarget.value) : undefined}
      data-testid={testId}
      trailing={
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-1.5 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full text-ink-2 transition hover:bg-black/[0.05] hover:text-ink"
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
        >
          {show ? <EyeOff size={19} strokeWidth={1.9} /> : <Eye size={19} strokeWidth={1.9} />}
        </button>
      }
    />
  );
}

function SubmitButton({ pending, idle, busy, testId }: { pending: boolean; idle: string; busy: string; testId: string }) {
  return (
    <button className="btn btn-primary btn-lg w-full disabled:opacity-80" disabled={pending} data-testid={testId}>
      {pending && <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" />}
      {pending ? busy : idle}
    </button>
  );
}

export function LoginForm({ redirectTo }: { redirectTo: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(login, undefined);
  return (
    <div>
      <form action={action} className="space-y-3.5" noValidate>
        <input type="hidden" name="redirect" value={redirectTo} />
        <FormAlert msg={state?.error} />
        <FloatingField
          id="email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          defaultValue={state?.fields?.email}
          required
          error={state?.fieldErrors?.email}
          data-testid="login-email"
        />
        <PasswordField autoComplete="current-password" error={state?.fieldErrors?.password} testId="login-password" />
        <div className="flex justify-end">
          <Link href="/forgot-password" className="link text-[15px]" data-testid="forgot-password-link">
            Forgot password?
          </Link>
        </div>
        <div className="pt-2.5">
          <SubmitButton pending={pending} idle="Sign in" busy="Signing in…" testId="login-submit" />
        </div>
      </form>

      <p className="mt-6 text-center text-[15px] text-ink-2">
        New to InkWell?{" "}
        <Link href={`/signup?redirect=${encodeURIComponent(redirectTo)}`} className="link link-chevron">
          Create an account
        </Link>
      </p>

    </div>
  );
}

function Requirement({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <span className={clsx("inline-flex items-center gap-1.5 text-[13px] transition-colors duration-300", ok ? "text-success" : "text-ink-3")}>
      <span className={clsx("grid h-4 w-4 place-items-center rounded-full transition-colors duration-300", ok ? "bg-success text-white" : "bg-tile-2 text-transparent")}>
        <Check size={10} strokeWidth={3.4} aria-hidden />
      </span>
      {children}
    </span>
  );
}

export function SignupForm({ redirectTo }: { redirectTo: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(signup, undefined);
  const [pw, setPw] = useState("");
  // React resets the form after each submission, so clear the live password checks with it.
  const [seenState, setSeenState] = useState(state);
  if (seenState !== state) {
    setSeenState(state);
    setPw("");
  }
  return (
    <div>
      <form action={action} className="space-y-3.5" noValidate>
        <input type="hidden" name="redirect" value={redirectTo} />
        <FormAlert msg={state?.error} />
        <FloatingField
          id="name"
          name="name"
          label="Full name"
          autoComplete="name"
          defaultValue={state?.fields?.name}
          required
          error={state?.fieldErrors?.name}
          data-testid="signup-name"
        />
        <FloatingField
          id="email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          defaultValue={state?.fields?.email}
          required
          error={state?.fieldErrors?.email}
          data-testid="signup-email"
        />
        <PasswordField
          autoComplete="new-password"
          error={state?.fieldErrors?.password}
          testId="signup-password"
          onValue={setPw}
          hint={
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 px-1" aria-label="Password requirements">
              <Requirement ok={pw.length >= 8}>8 or more characters</Requirement>
              <Requirement ok={/[A-Za-z]/.test(pw)}>A letter</Requirement>
              <Requirement ok={/[0-9]/.test(pw)}>A number</Requirement>
            </div>
          }
        />
        <div className="pt-2.5">
          <SubmitButton pending={pending} idle="Create account" busy="Creating your account…" testId="signup-submit" />
        </div>
      </form>
      <p className="mt-4 text-center text-[12px] leading-snug text-ink-3">This is a demo store. No real payments are taken.</p>
      <p className="mt-6 text-center text-[15px] text-ink-2">
        Already have an account?{" "}
        <Link href={`/login?redirect=${encodeURIComponent(redirectTo)}`} className="link link-chevron">
          Sign in
        </Link>
      </p>
    </div>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<ForgotState, FormData>(requestPasswordReset, undefined);
  if (state?.sent) {
    return (
      <div className="text-center" data-testid="forgot-sent">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-leaf-tint text-leaf-deep">
          <Check size={22} strokeWidth={2.4} aria-hidden />
        </span>
        <p className="mt-4 text-[17px] font-semibold">Check your inbox</p>
        <p className="mx-auto mt-2 max-w-[22rem] text-[15px] leading-[1.5] text-ink-2">
          If there&apos;s an InkWell account for <span className="font-medium text-ink">{state.sent}</span>, we&apos;ve sent a link to reset its password. It
          works once and expires in 30 minutes. Check your spam folder if it doesn&apos;t arrive in a minute.
        </p>
        <Link href="/login" className="btn btn-secondary mt-7">
          Back to sign in
        </Link>
      </div>
    );
  }
  return (
    <div>
      <form action={action} className="space-y-3.5" noValidate>
        <FormAlert msg={state?.error} />
        <FloatingField
          id="email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          error={state?.fieldError}
          data-testid="forgot-email"
        />
        <div className="pt-2.5">
          <SubmitButton pending={pending} idle="Email me a reset link" busy="Sending…" testId="forgot-submit" />
        </div>
      </form>
      <p className="mt-6 text-center text-[15px] text-ink-2">
        Remembered it?{" "}
        <Link href="/login" className="link link-chevron">
          Sign in
        </Link>
      </p>
    </div>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<ResetState, FormData>(resetPassword, undefined);
  const [pw, setPw] = useState("");
  return (
    <div>
      <form action={action} className="space-y-3.5" noValidate>
        <input type="hidden" name="token" value={token} />
        <FormAlert msg={state?.error} />
        <PasswordField
          autoComplete="new-password"
          error={state?.fieldError}
          testId="reset-password"
          onValue={setPw}
          hint={
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 px-1" aria-label="Password requirements">
              <Requirement ok={pw.length >= 8}>8 or more characters</Requirement>
              <Requirement ok={/[A-Za-z]/.test(pw)}>A letter</Requirement>
              <Requirement ok={/[0-9]/.test(pw)}>A number</Requirement>
            </div>
          }
        />
        <div className="pt-2.5">
          <SubmitButton pending={pending} idle="Save new password" busy="Saving…" testId="reset-submit" />
        </div>
      </form>
      {state?.error && (
        <p className="mt-6 text-center text-[15px] text-ink-2">
          <Link href="/forgot-password" className="link link-chevron">
            Request a new link
          </Link>
        </p>
      )}
    </div>
  );
}
