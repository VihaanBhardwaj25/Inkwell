"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { sendWelcomeEmail } from "@/lib/email";
import { passwordSchema } from "@/lib/password-rules";
import { db } from "@/db";
import { clearHits, clientIp, countHits, recordHit } from "@/lib/rate-limit";
import { users } from "@/db/schema";
import { createSession, destroySession, findUserByEmail, hashPassword, safeRedirectPath, verifyPassword } from "@/lib/auth";

/**
 * Brute-force guard for sign-in and sign-up, shared across all server instances (src/lib/rate-limit.ts):
 * at most 10 failed sign-ins per email and 30 per IP in 15 minutes, and 10 sign-ups per IP an hour.
 */
const FIFTEEN_MIN = 15 * 60_000;
const HOUR = 60 * 60_000;

export type AuthFormState = { error?: string; fields?: Record<string, string>; fieldErrors?: Record<string, string> } | undefined;

const signupSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(60, "Keep it under 60 characters."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: passwordSchema,
});

export async function signup(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const raw = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  };
  const parsed = signupSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { fieldErrors, fields: { name: raw.name, email: raw.email } };
  }
  const signupKey = `signup:ip:${await clientIp()}`;
  if ((await countHits(signupKey, HOUR)) >= 10) {
    return { error: "Too many new accounts from this network. Wait an hour, then try again.", fields: { name: raw.name, email: raw.email } };
  }
  if (await findUserByEmail(parsed.data.email)) {
    return { fieldErrors: { email: "An account with this email already exists. Log in instead." }, fields: { name: raw.name, email: raw.email } };
  }
  await recordHit(signupKey);
  const [user] = await db
    .insert(users)
    .values({ name: parsed.data.name, email: parsed.data.email, passwordHash: await hashPassword(parsed.data.password) })
    .returning({ id: users.id, role: users.role });
  await createSession(user);
  after(() => sendWelcomeEmail({ id: user.id, name: parsed.data.name, email: parsed.data.email }));
  redirect(safeRedirectPath(String(formData.get("redirect") ?? ""), "/"));
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export async function login(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const raw = { email: String(formData.get("email") ?? ""), password: String(formData.get("password") ?? "") };
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { fieldErrors, fields: { email: raw.email } };
  }
  const emailKey = `login:email:${parsed.data.email}`;
  const ipKey = `login:ip:${await clientIp()}`;
  const [byEmail, byIp] = await Promise.all([countHits(emailKey, FIFTEEN_MIN), countHits(ipKey, FIFTEEN_MIN)]);
  if (byEmail >= 10 || byIp >= 30) {
    return { error: "Too many sign-in attempts. Wait 15 minutes, then try again, or reset your password.", fields: { email: raw.email } };
  }
  const user = await findUserByEmail(parsed.data.email);
  // Same message either way so the form doesn't reveal which emails are registered.
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    await Promise.all([recordHit(emailKey), recordHit(ipKey)]);
    return { error: "That email and password don't match. Check them and try again.", fields: { email: raw.email } };
  }
  await clearHits(emailKey);
  await createSession(user);
  const fallback = user.role === "admin" ? "/admin" : "/";
  redirect(safeRedirectPath(String(formData.get("redirect") ?? ""), fallback));
}

export async function logout() {
  await destroySession();
  redirect("/");
}
