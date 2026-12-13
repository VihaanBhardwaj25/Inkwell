"use server";

import { z } from "zod";
import { buildKit, type Kit } from "@/lib/kit-builder";
import type { ActionResult } from "@/lib/types";

export async function buildKitAction(query: string): Promise<ActionResult<{ kit: Kit }>> {
  const parsed = z.string().trim().min(4, "Describe what you need in a few words.").max(300).safeParse(query);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  try {
    return { ok: true, data: { kit: await buildKit(parsed.data) } };
  } catch (err) {
    console.error("[kit-builder]", err);
    return { ok: false, error: "The kit builder hit a snag. Try rephrasing your request." };
  }
}
