import "server-only";
import bcrypt from "bcryptjs";
import { and, eq, gt, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import {
  generateToken,
  hashToken,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  signSessionCookie,
  verifySessionCookie,
} from "./session-token";

export type SessionUser = { id: string; email: string; name: string; role: "user" | "admin"; avatarVersion: number };

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function findUserByEmail(email: string) {
  const [u] = await db
    .select()
    .from(users)
    .where(sql`lower(${users.email}) = ${email.trim().toLowerCase()}`)
    .limit(1);
  return u ?? null;
}

export async function createSession(user: { id: string; role: "user" | "admin" }) {
  const token = generateToken();
  const expiresUnix = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  await db.insert(sessions).values({
    id: await hashToken(token),
    userId: user.id,
    expiresAt: new Date(expiresUnix * 1000),
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await signSessionCookie(token, user.role, expiresUnix), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const verified = await verifySessionCookie(jar.get(SESSION_COOKIE)?.value);
  if (verified) {
    await db.delete(sessions).where(eq(sessions.id, await hashToken(verified.token)));
  }
  jar.delete(SESSION_COOKIE);
}

/** Authoritative session lookup (signature + database). Memoised per request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const verified = await verifySessionCookie(jar.get(SESSION_COOKIE)?.value);
  if (!verified) return null;
  const [row] = await db
    .select({ id: users.id, email: users.email, name: users.name, role: users.role, avatarVersion: users.avatarVersion })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, await hashToken(verified.token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return row ?? null;
});

/** For pages: redirects anonymous visitors to /login?redirect=<path>. */
export async function requireUser(returnTo: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?redirect=${encodeURIComponent(returnTo)}`);
  return user;
}

/** For admin pages: anonymous → /login, signed-in non-admin → 403. */
export async function requireAdmin(returnTo = "/admin"): Promise<SessionUser> {
  const user = await requireUser(returnTo);
  if (user.role !== "admin") forbidden();
  return user;
}

export class AuthError extends Error {
  constructor(
    message: string,
    public status: 401 | 403,
  ) {
    super(message);
  }
}

/** For server actions / route handlers: throws instead of redirecting. */
export async function assertUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthError("Log in to continue.", 401);
  return user;
}

export async function assertAdmin(): Promise<SessionUser> {
  const user = await assertUser();
  if (user.role !== "admin") throw new AuthError("Admins only.", 403);
  return user;
}

export function safeRedirectPath(raw: string | null | undefined, fallback = "/"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  return raw;
}
