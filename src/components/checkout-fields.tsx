"use client";

import clsx from "clsx";
import { ChevronDown, CircleAlert } from "lucide-react";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

/* Apple-style floating-label inputs built on the shared `.field` look. */

type Base = { id: string; label: string; error?: string; className?: string; flash?: boolean };

const FLOAT =
  "pointer-events-none absolute left-4 right-4 top-1/2 -translate-y-1/2 truncate text-[17px] leading-tight text-ink-3 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] peer-focus:top-[17px] peer-focus:text-[12px] peer-[:not(:placeholder-shown)]:top-[17px] peer-[:not(:placeholder-shown)]:text-[12px] peer-aria-[invalid=true]:text-danger";

const FLASH = "!border-accent !shadow-[0_0_0_4px_rgb(232_74_39/0.16)]";

function FieldError({ id, error }: { id: string; error?: string }) {
  if (!error) return null;
  return (
    <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-[13px] leading-snug text-danger">
      <CircleAlert size={14} strokeWidth={2.2} className="mt-[1px] shrink-0" aria-hidden />
      {error}
    </p>
  );
}

export function Field({
  id,
  label,
  error,
  className,
  flash,
  prefix,
  suffix,
  ...props
}: Base & { prefix?: string; suffix?: ReactNode } & Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "className" | "placeholder" | "prefix">) {
  return (
    <div className={className}>
      <div className="relative">
        <input
          id={id}
          placeholder=" "
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={clsx(
            "field peer h-14 pb-[7px] pt-[23px] leading-tight transition-[border-color,box-shadow] duration-500",
            prefix && "pl-[3.1rem]",
            suffix && "pr-12",
            flash && FLASH,
          )}
          {...props}
        />
        {prefix && (
          <span
            aria-hidden
            className="pointer-events-none absolute left-4 top-[24px] text-[17px] leading-tight text-ink-2 opacity-0 transition-opacity duration-200 peer-focus:opacity-100 peer-[:not(:placeholder-shown)]:opacity-100"
          >
            {prefix}
          </span>
        )}
        <label htmlFor={id} className={FLOAT}>
          {label}
        </label>
        {suffix && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-ink-3">{suffix}</span>}
      </div>
      <FieldError id={id} error={error} />
    </div>
  );
}

export function SelectField({
  id,
  label,
  error,
  className,
  flash,
  children,
  ...props
}: Base & { children: ReactNode } & Omit<SelectHTMLAttributes<HTMLSelectElement>, "id" | "className">) {
  return (
    <div className={className}>
      <div className="relative">
        <select
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={clsx("field peer h-14 cursor-pointer appearance-none pb-[7px] pr-11 pt-[23px] leading-tight transition-[border-color,box-shadow] duration-500", flash && FLASH)}
          {...props}
        >
          {children}
        </select>
        <label htmlFor={id} className="pointer-events-none absolute left-4 top-[17px] -translate-y-1/2 text-[12px] leading-tight text-ink-3 peer-aria-[invalid=true]:text-danger">
          {label}
        </label>
        <ChevronDown size={18} strokeWidth={2} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden />
      </div>
      <FieldError id={id} error={error} />
    </div>
  );
}
