"use client";

import clsx from "clsx";
import { PenLine, Star } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { submitReview } from "@/app/actions/reviews";

const WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];
const BODY_MAX = 1500;

export function ReviewForm({
  productId,
  existing,
  loggedIn,
  loginHref,
}: {
  productId: number;
  existing: { rating: number; title: string; body: string } | null;
  loggedIn: boolean;
  loginHref: string;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState(existing?.title ?? "");
  const [body, setBody] = useState(existing?.body ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const [status, setStatus] = useState<string | null>(null);

  if (!loggedIn) {
    return (
      <div className="rounded-[28px] bg-paper p-6 text-center shadow-[inset_0_0_0_1px_var(--color-hair)] sm:p-7">
        <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-tile text-ink-2">
          <PenLine size={19} strokeWidth={1.9} />
        </span>
        <p className="mt-4 text-[17px] font-semibold tracking-[-0.016em]">Used this product?</p>
        <p className="t-small mt-1 text-ink-2">Log in to rate it and help other shoppers.</p>
        <Link href={loginHref} className="btn btn-primary btn-sm mt-5 min-h-11">
          Log in to write a review
        </Link>
      </div>
    );
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setStatus("Posting your review and refreshing the summary…");
    start(async () => {
      const res = await submitReview({ productId, rating, title, body });
      setStatus(null);
      if (!res.ok) {
        setErrors(res.fieldErrors ?? {});
        toast.error(res.error);
        return;
      }
      toast.success(res.message ?? "Review posted");
      router.refresh();
    });
  };

  const shown = hover || rating;
  return (
    <form onSubmit={onSubmit} className="rounded-[28px] bg-paper p-6 shadow-[inset_0_0_0_1px_var(--color-hair)] sm:p-7" data-testid="review-form">
      <p className="text-[21px] font-semibold tracking-[-0.02em]">{existing ? "Update your review" : "Write a review"}</p>
      <p className="t-small mt-1 text-ink-2">Share how it writes, feels and holds up.</p>

      <fieldset className="mt-6">
        <legend className="label">Your rating</legend>
        <div className="flex items-center gap-3">
          <div className="-ml-1.5 flex" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                onMouseEnter={() => setHover(n)}
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                aria-pressed={rating === n}
                className="grid h-11 w-11 place-items-center rounded-full transition-transform duration-200 ease-[var(--ease-out)] hover:scale-110 active:scale-90"
                data-testid={`rate-${n}`}
              >
                <Star
                  size={28}
                  className={clsx("transition-colors duration-200", n <= shown ? "text-[#c98a12]" : "text-[#cfc4b2]")}
                  fill="currentColor"
                  strokeWidth={0}
                />
              </button>
            ))}
          </div>
          <span className={clsx("t-small font-medium transition-opacity duration-200", shown ? "text-ink-2 opacity-100" : "opacity-0")} aria-hidden>
            {WORDS[shown]}
          </span>
        </div>
        {errors.rating && <p className="mt-1 text-[14px] text-danger">{errors.rating}</p>}
      </fieldset>

      <div className="mt-5">
        <label className="label" htmlFor="review-title">
          Title
        </label>
        <input
          id="review-title"
          className="field"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={80}
          placeholder="Sum it up in a few words"
          aria-invalid={Boolean(errors.title)}
          data-testid="review-title"
        />
        {errors.title && <p className="mt-1.5 text-[14px] text-danger">{errors.title}</p>}
      </div>

      <div className="mt-5">
        <div className="flex items-baseline justify-between">
          <label className="label" htmlFor="review-body">
            Review
          </label>
          <span className="t-micro text-ink-3" data-tabular aria-hidden>
            {body.length}/{BODY_MAX}
          </span>
        </div>
        <textarea
          id="review-body"
          className="field min-h-32 resize-y leading-[1.5]"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={BODY_MAX}
          placeholder="How does it write, feel, blend or hold up? Mention ink, paper, grip or value."
          aria-invalid={Boolean(errors.body)}
          data-testid="review-body"
        />
        {errors.body && <p className="mt-1.5 text-[14px] text-danger">{errors.body}</p>}
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <button className="btn btn-primary min-h-11 w-full sm:w-auto" disabled={pending} data-testid="review-submit">
          {pending && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />}
          {pending ? "Posting…" : existing ? "Update review" : "Post review"}
        </button>
        {status && (
          <span className="t-small text-ink-2" aria-live="polite">
            {status}
          </span>
        )}
      </div>
    </form>
  );
}
