"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { answerSupport, type SupportReply } from "@/lib/support";
import type { ActionResult } from "@/lib/types";

const inputSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(2000) }))
    .min(1)
    .max(20),
});

// Best-effort per-shopper limit (per server instance) so the public assistant can't be used to burn AI credits.
const WINDOW_MS = 5 * 60_000;
const MAX_PER_WINDOW = 20;
const hits = new Map<string, number[]>();

function limited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  return recent.length > MAX_PER_WINDOW;
}

export async function askSupport(input: { messages: { role: "user" | "assistant"; content: string }[] }): Promise<ActionResult<{ reply: SupportReply }>> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Type a question first." };
  const messages = parsed.data.messages;
  const latest = messages.at(-1)!;
  if (latest.role !== "user") return { ok: false, error: "Type a question first." };
  if (latest.content.length > 500) return { ok: false, error: "Keep your question under 500 characters." };

  const user = await getCurrentUser();
  const h = await headers();
  const key = user ? `u:${user.id}` : `ip:${h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown"}`;
  if (limited(key)) return { ok: false, error: "You're sending messages very quickly. Wait a minute, then try again." };

  try {
    const reply = await answerSupport(messages, user ? { id: user.id, name: user.name } : null);
    return { ok: true, data: { reply } };
  } catch (err) {
    console.error("[support]", err);
    return { ok: false, error: "The assistant hit a snag. Try again, or browse the help centre." };
  }
}
