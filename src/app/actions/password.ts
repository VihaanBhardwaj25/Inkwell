"use server";

import { and, eq, gt, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { passwordResets, sessions, users } from "@/db/schema";
import { createSession, findUserByEmail, hashPassword } from "@/lib/auth";
import { emailConfigured, sendPasswordResetEmail, siteUrl } from "@/lib/email";
import { passwordSchema } from "@/lib/password-rules";
import { generateToken, hashToken } from "@/lib/session-token";

const RESET_TTL_MS = 30 * 60_000;

export type ForgotState = { sent?: string; error?: string; fieldError?: string } | undefined;
export type ResetState = { error?: string; fieldError?: string } | undefined;

// Best-effort throttle (per server instance) so the form can't be used to flood an inbox.
const attempts = new Map<string, number[]>();
function throttled(key: string, max: number, windowMs = 15 * 60_000) {
  const now = Date.now();
  const recent = (attempts.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  attempts.set(key, recent);
  return recent.length > max;
}

/**
 * Always answers the same way whether or not the email has an account, so the form can't be used to
 * find out who shops at InkWell. The email itself is sent after the response, which also keeps the
 * response time the same either way.
 */
export async function requestPasswordReset(_prev: ForgotState, formData: FormData): Promise<ForgotState> {
  const parsed = z.string().trim().toLowerCase().email().max(200).safeParse(String(formData.get("email") ?? ""));
  if (!parsed.success) return { fieldError: "Enter the email address you signed up with." };
  const email = parsed.data;
  if (!emailConfigured()) return { error: "Password reset emails aren't switched on for this store yet. Try again later." };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (throttled(`ip:${ip}`, 8) || throttled(`email:${email}`, 3)) {
    return { error: "Too many reset requests. Wait 15 minutes, then try again." };
  }

  const user = await findUserByEmail(email);
  if (user) {
    const token = generateToken();
    const id = await hashToken(token);
    await db.delete(passwordResets).where(and(eq(passwordResets.userId, user.id), isNull(passwordResets.usedAt)));
    await db.insert(passwordResets).values({ id, userId: user.id, expiresAt: new Date(Date.now() + RESET_TTL_MS) });
    const link = `${siteUrl()}/reset-password?token=${encodeURIComponent(token)}`;
    after(() => sendPasswordResetEmail({ name: user.name, email: user.email }, link, id));
  }
  return { sent: email };
}

/** Looks a reset token up without using it (the page shows the form only for a live link). */
export async function checkResetToken(token: string): Promise<boolean> {
  if (!token || token.length > 200) return false;
  const id = await hashToken(token);
  const [row] = await db
    .select({ id: passwordResets.id })
    .from(passwordResets)
    .where(and(eq(passwordResets.id, id), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date())));
  return Boolean(row);
}

export async function resetPassword(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const token = String(formData.get("token") ?? "");
  const pw = passwordSchema.safeParse(String(formData.get("password") ?? ""));
  if (!pw.success) return { fieldError: pw.error.issues[0].message };
  if (!token || token.length > 200) return { error: "This reset link isn't valid. Request a new one." };

  const id = await hashToken(token);
  const passwordHash = await hashPassword(pw.data);
  const user = await db.transaction(async (tx) => {
    // Claim the token atomically so a link can never be used twice, even by two tabs at once.
    const [claimed] = await tx
      .update(passwordResets)
      .set({ usedAt: new Date() })
      .where(and(eq(passwordResets.id, id), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date())))
      .returning({ userId: passwordResets.userId });
    if (!claimed) return null;
    const [u] = await tx.update(users).set({ passwordHash }).where(eq(users.id, claimed.userId)).returning({ id: users.id, role: users.role });
    // Signing out every other device is the point of a reset.
    await tx.delete(sessions).where(eq(sessions.userId, claimed.userId));
    await tx.delete(passwordResets).where(and(eq(passwordResets.userId, claimed.userId), isNull(passwordResets.usedAt)));
    return u ?? null;
  });
  if (!user) return { error: "This reset link has expired or was already used. Request a new one." };

  await createSession(user);
  // Setting the session cookie re-renders this route, where the now-used link would read as expired,
  // so confirm on a page of its own.
  redirect("/reset-password/done");
}
