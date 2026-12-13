"use client";

import clsx from "clsx";
import { Star } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { submitReview } from "@/app/actions/reviews";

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
      <div className="rounded-[18px] bg-[color:var(--color-paper)] p-5 text-center shadow-[inset_0_0_0_1px_rgb(24_34_63/0.08)]">
        <p className="font-semibold">Used this product?</p>
        <p className="mt-1 text-sm text-[color:var(--color-graphite)]">Log in to rate it and help other shoppers.</p>
        <Link href={loginHref} className="btn btn-ink btn-sm mt-4">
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
    <form onSubmit={onSubmit} className="space-y-4 rounded-[18px] bg-[color:var(--color-paper)] p-5 shadow-[inset_0_0_0_1px_rgb(24_34_63/0.08)]" data-testid="review-form">
      <p className="font-display text-xl">{existing ? "Update your review" : "Write a review"}</p>
      <fieldset>
        <legend className="label">Your rating</legend>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              aria-pressed={rating === n}
              className="rounded-md p-0.5 transition hover:scale-110"
              data-testid={`rate-${n}`}
            >
              <Star size={28} className={clsx(n <= shown ? "text-[color:var(--color-ochre)]" : "text-[color:var(--color-ink)]/15")} fill="currentColor" strokeWidth={0} />
            </button>
          ))}
        </div>
        {errors.rating && <p className="mt-1 text-sm text-[color:var(--color-danger)]">{errors.rating}</p>}
      </fieldset>
      <div>
        <label className="label" htmlFor="review-title">
          Title
        </label>
        <input id="review-title" className="field" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Sum it up in a few words" aria-invalid={Boolean(errors.title)} data-testid="review-title" />
        {errors.title && <p className="mt-1 text-sm text-[color:var(--color-danger)]">{errors.title}</p>}
      </div>
      <div>
        <label className="label" htmlFor="review-body">
          Review
        </label>
        <textarea
          id="review-body"
          className="field min-h-28"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={1500}
          placeholder="How does it write, feel, blend or hold up? Mention ink, paper, grip or value."
          aria-invalid={Boolean(errors.body)}
          data-testid="review-body"
        />
        {errors.body && <p className="mt-1 text-sm text-[color:var(--color-danger)]">{errors.body}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-ink" disabled={pending} data-testid="review-submit">
          {pending ? "Posting…" : existing ? "Update review" : "Post review"}
        </button>
        {status && <span className="text-sm text-[color:var(--color-graphite)]" aria-live="polite">{status}</span>}
      </div>
    </form>
  );
}
