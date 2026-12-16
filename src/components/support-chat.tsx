"use client";

import clsx from "clsx";
import { ArrowUp, BookOpen, ChevronRight, MessageCircle, RotateCcw, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { askSupport } from "@/app/actions/support";
import type { SupportReply } from "@/lib/support";
import { formatINR } from "@/lib/money";
import { pigmentClass } from "@/lib/pigments";
import { OPEN_SUPPORT_EVENT } from "@/lib/support-events";
import { InkWellMark } from "./logo";
import { ProductImage } from "./product-image";

type Msg = { id: string; role: "user" | "assistant"; text: string; reply?: SupportReply; error?: boolean };

const STORAGE_KEY = "inkwell-support-v1";
const SUGGESTIONS = ["When will my order arrive?", "How does the bulk discount work?", "Which payment methods can I use?", "Do you have fountain pens?"];
const WELCOME = "Hi! I'm the InkWell assistant. Ask me about orders, delivery, prices, payments, products, class lists or your account.";
const SPRING = { type: "spring", stiffness: 420, damping: 36, mass: 0.9 } as const;

let seq = 0;
const uid = () => `m${Date.now().toString(36)}${(seq++).toString(36)}`;

/** Routes whose phones show a fixed bar along the bottom; the launcher sits above it there. */
function hasBottomBar(path: string) {
  return path.startsWith("/products/") || path.startsWith("/checkout") || /^\/class-lists\/[^/]+/.test(path);
}

export function SupportChat() {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, startTransition] = useTransition();
  const reduce = useReducedMotion();
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const restored = useRef(false);

  // Keep the conversation across page loads in this tab.
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "[]") as Msg[];
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from sessionStorage after hydration
      if (Array.isArray(saved) && saved.length) setMessages(saved.slice(-30));
    } catch {
      /* ignore corrupt storage */
    }
  }, []);
  useEffect(() => {
    if (!restored.current) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      /* storage full or disabled */
    }
  }, [messages]);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [messages, pending, open, reduce]);

  const send = useCallback(
    (raw: string) => {
      const text = raw.trim().slice(0, 500);
      if (!text || pending) return;
      const userMsg: Msg = { id: uid(), role: "user", text };
      const history = [...messages.filter((m) => !m.error), userMsg].slice(-10).map((m) => ({ role: m.role, content: m.text }));
      setMessages((m) => [...m, userMsg]);
      setDraft("");
      startTransition(async () => {
        const res = await askSupport({ messages: history }).catch(() => null);
        setMessages((m) => [
          ...m,
          res?.ok
            ? { id: uid(), role: "assistant", text: res.data.reply.text, reply: res.data.reply }
            : { id: uid(), role: "assistant", text: res && !res.ok ? res.error : "I couldn't reach InkWell just now. Check your connection and try again.", error: true },
        ]);
      });
    },
    [messages, pending],
  );

  // Other parts of the site (help centre, menus) open the assistant, optionally with a question.
  useEffect(() => {
    const onOpen = (e: Event) => {
      setOpen(true);
      const q = (e as CustomEvent<{ question?: string }>).detail?.question;
      if (q) setTimeout(() => send(q), 0);
    };
    window.addEventListener(OPEN_SUPPORT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_SUPPORT_EVENT, onOpen);
  }, [send]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => input.current?.focus({ preventScroll: true }), 220);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        launcher.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Lock page scroll behind the full-screen sheet on phones.
  useEffect(() => {
    if (!open || window.matchMedia("(min-width: 640px)").matches) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (pathname.startsWith("/admin")) return null;

  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant" && m.reply);

  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.button
            ref={launcher}
            key="launcher"
            type="button"
            data-testid="chat-launcher"
            aria-label="Open the InkWell assistant"
            aria-expanded={false}
            onClick={() => setOpen(true)}
            initial={reduce ? false : { opacity: 0, scale: 0.8, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 8 }}
            transition={SPRING}
            className={clsx(
              "fixed right-4 z-40 flex h-13 items-center gap-2 rounded-full bg-night pl-4 pr-4 text-[15px] font-medium text-white shadow-[0_10px_30px_-8px_rgb(17_19_26/0.55)] transition-colors hover:bg-night-2 sm:right-6 sm:h-12 sm:pr-5",
              hasBottomBar(pathname) ? "bottom-[calc(env(safe-area-inset-bottom)+92px)] lg:bottom-6" : "bottom-[calc(env(safe-area-inset-bottom)+16px)] sm:bottom-6",
            )}
          >
            <MessageCircle size={20} strokeWidth={2} aria-hidden />
            <span className="hidden sm:inline">Help</span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.div
            key="panel"
            role="dialog"
            aria-label="InkWell assistant"
            data-testid="chat-panel"
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 16 }}
            transition={SPRING}
            style={{ transformOrigin: "bottom right" }}
            className="glass-strong fixed inset-x-0 bottom-0 top-[max(env(safe-area-inset-top),10px)] z-[60] flex flex-col overflow-hidden rounded-t-[28px] shadow-[var(--shadow-float)] ring-1 ring-hair sm:inset-x-auto sm:bottom-6 sm:right-6 sm:top-auto sm:h-[min(640px,calc(100dvh-96px))] sm:w-[400px] sm:rounded-[28px]"
          >
            <header className="flex items-center gap-3 border-b border-hair px-5 py-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent text-accent-ink">
                <InkWellMark size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-[family-name:var(--font-display)] text-[17px] font-semibold leading-tight tracking-[-0.02em]">InkWell assistant</p>
                <p className="truncate text-[13px] text-ink-2">Orders, delivery, prices and products</p>
              </div>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  aria-label="Start a new chat"
                  title="New chat"
                  className="grid h-9 w-9 place-items-center rounded-full text-ink-2 transition hover:bg-black/[0.05] hover:text-ink"
                >
                  <RotateCcw size={17} />
                </button>
              )}
              <button
                type="button"
                data-testid="chat-close"
                onClick={() => {
                  setOpen(false);
                  launcher.current?.focus();
                }}
                aria-label="Close the assistant"
                className="grid h-9 w-9 place-items-center rounded-full bg-black/[0.05] text-ink-2 transition hover:bg-black/[0.09] hover:text-ink"
              >
                <X size={18} />
              </button>
            </header>

            <div ref={scroller} className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-5 sm:px-5" aria-live="polite" aria-busy={pending}>
              <Bubble role="assistant">{WELCOME}</Bubble>
              {messages.length === 0 && (
                <div className="flex flex-wrap gap-2 pl-1" data-testid="chat-suggestions">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => send(s)}
                      className="rounded-full bg-paper px-3.5 py-2 text-left text-[14px] text-ink shadow-[inset_0_0_0_1px_var(--color-hair)] transition hover:bg-royal-tint hover:text-royal-deep"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              {messages.map((m) =>
                m.role === "user" ? (
                  <Bubble key={m.id} role="user">
                    {m.text}
                  </Bubble>
                ) : (
                  <div key={m.id} className="space-y-2.5" data-testid="chat-reply" data-kind={m.reply?.kind ?? "error"}>
                    <Bubble role="assistant" tone={m.error ? "error" : m.reply?.kind === "refusal" ? "muted" : undefined}>
                      {m.text}
                    </Bubble>
                    {m.reply && <ReplyExtras reply={m.reply} onNavigate={() => window.matchMedia("(max-width: 639px)").matches && setOpen(false)} />}
                    {m === lastAssistant && m.reply && (
                      <p className="pl-1 text-[12px] text-ink-3">{m.reply.source === "ai" ? "AI answer from InkWell's help centre and catalogue" : "Answered from the InkWell help centre"}</p>
                    )}
                  </div>
                ),
              )}

              {pending && (
                <div className="flex w-fit items-center gap-1.5 rounded-[20px] rounded-bl-[6px] bg-tile px-4 py-3.5" aria-label="The assistant is typing">
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      className="h-2 w-2 rounded-full bg-ink-3"
                      animate={reduce ? undefined : { opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
                      transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
                    />
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(draft);
              }}
              className="border-t border-hair bg-paper/60 px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3 sm:px-5"
            >
              <div className="flex items-end gap-2 rounded-[22px] bg-paper p-1.5 pl-4 shadow-[inset_0_0_0_1px_var(--color-hair)] focus-within:shadow-[inset_0_0_0_1.5px_var(--color-accent),0_0_0_4px_rgb(232_74_39/0.12)]">
                <label htmlFor="support-input" className="sr-only">
                  Ask about orders, delivery, prices or products
                </label>
                <textarea
                  id="support-input"
                  ref={input}
                  data-testid="chat-input"
                  rows={1}
                  value={draft}
                  maxLength={500}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      send(draft);
                    }
                  }}
                  placeholder="Ask about your order, delivery, prices…"
                  className="max-h-28 min-h-[40px] flex-1 resize-none bg-transparent py-2 text-[16px] leading-[1.4] text-ink outline-none [field-sizing:content] placeholder:text-ink-3"
                />
                <button
                  type="submit"
                  data-testid="chat-send"
                  disabled={!draft.trim() || pending}
                  aria-label="Send"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent text-accent-ink transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-tile-2 disabled:text-ink-3"
                >
                  <ArrowUp size={19} strokeWidth={2.4} />
                </button>
              </div>
              <p className="mt-2 text-center text-[11.5px] text-ink-3">
                Only answers questions about shopping at InkWell.{" "}
                <Link href="/help" className="underline underline-offset-2 hover:text-ink">
                  Help centre
                </Link>
              </p>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Bubble({ role, tone, children }: { role: "user" | "assistant"; tone?: "muted" | "error"; children: React.ReactNode }) {
  return (
    <div
      className={clsx(
        "w-fit max-w-[88%] whitespace-pre-line px-4 py-2.5 text-[15px] leading-[1.5]",
        role === "user"
          ? "ml-auto rounded-[20px] rounded-br-[6px] bg-accent text-accent-ink"
          : tone === "error"
            ? "rounded-[20px] rounded-bl-[6px] bg-rose-tint text-rose-deep"
            : tone === "muted"
              ? "rounded-[20px] rounded-bl-[6px] bg-saffron-tint text-ink"
              : "rounded-[20px] rounded-bl-[6px] bg-tile text-ink",
      )}
      data-testid={role === "user" ? "chat-user" : "chat-text"}
    >
      {children}
    </div>
  );
}

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });

function ReplyExtras({ reply, onNavigate }: { reply: SupportReply; onNavigate: () => void }) {
  return (
    <>
      {reply.orders.length > 0 && (
        <ul className="space-y-1.5" data-testid="chat-orders">
          {reply.orders.map((o) => (
            <li key={o.id}>
              <Link
                href={`/orders/${o.id}`}
                onClick={onNavigate}
                className="flex items-center gap-3 rounded-[16px] bg-paper px-3.5 py-2.5 shadow-[inset_0_0_0_1px_var(--color-hair)] transition hover:bg-tile"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold" data-tabular>
                    {o.orderNumber}
                  </p>
                  <p className="text-[12.5px] text-ink-2" data-tabular>
                    {dateFmt.format(new Date(o.placedAt))} · {o.itemCount} items · {formatINR(o.total)}
                  </p>
                </div>
                <span className="rounded-full bg-royal-tint px-2.5 py-1 text-[12px] font-semibold text-royal-deep">{o.status}</span>
                <ChevronRight size={16} className="text-ink-3" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {reply.products.length > 0 && (
        <ul className="space-y-1.5" data-testid="chat-products">
          {reply.products.map((p) => (
            <li key={p.slug}>
              <Link
                href={`/products/${p.slug}`}
                onClick={onNavigate}
                className="flex items-center gap-3 rounded-[16px] bg-paper p-2 pr-3.5 shadow-[inset_0_0_0_1px_var(--color-hair)] transition hover:bg-tile"
              >
                <span className={clsx("relative h-12 w-12 shrink-0 overflow-hidden rounded-[12px] bg-[var(--pg-tint)]", pigmentClass(p.category))}>
                  <ProductImage src={p.imageUrl} alt="" sizes="48px" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold">{p.name}</span>
                  <span className="block text-[12.5px] text-ink-2">
                    {p.brand} · <span className={p.inStock ? "" : "text-danger"}>{p.stockLabel}</span>
                  </span>
                </span>
                <span className="text-[14px] font-medium" data-tabular>
                  {formatINR(p.price)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {reply.faq.length > 0 && (
        <div className="flex flex-wrap gap-1.5" data-testid="chat-faq">
          {reply.faq.map((f) => (
            <Link
              key={f.id}
              href={`/help#${f.id}`}
              onClick={(e) => {
                if (window.location.pathname === "/help") {
                  e.preventDefault();
                  window.location.hash = f.id;
                }
                onNavigate();
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1.5 text-[13px] text-royal-deep shadow-[inset_0_0_0_1px_var(--color-hair)] transition hover:bg-royal-tint"
            >
              <BookOpen size={13} aria-hidden /> {f.q}
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
