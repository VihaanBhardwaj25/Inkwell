"use server";

import { and, asc, count, desc, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import sharp from "sharp";
import { z } from "zod";
import { db } from "@/db";
import { paymentMethods, sessions, userAddresses, userAvatars, userEmails, userPhones, users } from "@/db/schema";
import { addressSchema, phoneSchema, type AddressInput } from "@/lib/address";
import { assertUser, AuthError, createSession, findUserByEmail, hashPassword, verifyPassword } from "@/lib/auth";
import { sendSecurityNotice } from "@/lib/email";
import { passwordSchema } from "@/lib/password-rules";
import { digitsOnly, expiryValid, luhnValid, UPI_RE } from "@/lib/payment";
import { SESSION_COOKIE } from "@/lib/session-token";
import type { ActionResult } from "@/lib/types";

type FieldErrors = Record<string, string>;
type Result = ActionResult & { fieldErrors?: FieldErrors };

const LIMITS = { emails: 5, phones: 5, addresses: 10, payments: 10 } as const;

/** A problem the shopper can act on (limits, missing item): shown as-is. */
class AccountError extends Error {}

function fail(err: unknown): { ok: false; error: string; needsLogin?: boolean } {
  if (err instanceof AccountError) return { ok: false, error: err.message };
  if (err instanceof AuthError) return { ok: false, error: err.message, needsLogin: err.status === 401 };
  console.error("[account]", err);
  return { ok: false, error: "Something went wrong saving that. Try again." };
}

function fieldErrors(issues: z.core.$ZodIssue[]): FieldErrors {
  const out: FieldErrors = {};
  for (const i of issues) out[String(i.path[0] ?? "form")] ??= i.message;
  return out;
}

const done = (message: string): Result => {
  revalidatePath("/account");
  return { ok: true, message };
};

/* ------------------------------------------------------------------------------------------ */
/* Profile                                                                                      */
/* ------------------------------------------------------------------------------------------ */

export async function updateName(name: string): Promise<Result> {
  try {
    const user = await assertUser();
    const parsed = z.string().trim().min(2, "Enter your name.").max(60, "Keep it under 60 characters.").safeParse(name);
    if (!parsed.success) return { ok: false, error: "Check your name.", fieldErrors: { name: parsed.error.issues[0].message } };
    await db.update(users).set({ name: parsed.data }).where(eq(users.id, user.id));
    revalidatePath("/", "layout");
    return done("Name updated");
  } catch (err) {
    return fail(err);
  }
}

const MAX_UPLOAD = 4 * 1024 * 1024;

export async function uploadAvatar(formData: FormData): Promise<Result> {
  try {
    const user = await assertUser();
    const file = formData.get("avatar");
    if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a picture to upload." };
    if (file.size > MAX_UPLOAD) return { ok: false, error: "That picture is too large. Use one under 4 MB." };
    if (!/^image\/(jpeg|png|webp|gif|avif|heic|heif)$/i.test(file.type)) return { ok: false, error: "Use a JPEG, PNG, WebP or GIF picture." };
    // Re-encode everything: fixes rotation, strips EXIF (incl. GPS location) and rejects non-images.
    let webp: Buffer;
    try {
      webp = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40_000_000 })
        .rotate()
        .resize(256, 256, { fit: "cover", position: "attention" })
        .webp({ quality: 82 })
        .toBuffer();
    } catch {
      return { ok: false, error: "We couldn't read that picture. Try a different file." };
    }
    const data = webp.toString("base64");
    await db.transaction(async (tx) => {
      await tx
        .insert(userAvatars)
        .values({ userId: user.id, data })
        .onConflictDoUpdate({ target: userAvatars.userId, set: { data, updatedAt: new Date() } });
      await tx.update(users).set({ avatarVersion: sql`${users.avatarVersion} + 1` }).where(eq(users.id, user.id));
    });
    revalidatePath("/", "layout");
    return done("Profile picture updated");
  } catch (err) {
    return fail(err);
  }
}

export async function removeAvatar(): Promise<Result> {
  try {
    const user = await assertUser();
    await db.delete(userAvatars).where(eq(userAvatars.userId, user.id));
    await db.update(users).set({ avatarVersion: 0 }).where(eq(users.id, user.id));
    revalidatePath("/", "layout");
    return done("Profile picture removed");
  } catch (err) {
    return fail(err);
  }
}

/* ------------------------------------------------------------------------------------------ */
/* Sign-in & security                                                                           */
/* ------------------------------------------------------------------------------------------ */

export async function changeSignInEmail(input: { email: string; password: string }): Promise<Result> {
  try {
    const user = await assertUser();
    const email = z.string().trim().toLowerCase().email("Enter a valid email address.").max(200).safeParse(input.email);
    if (!email.success) return { ok: false, error: "Check the highlighted fields.", fieldErrors: { email: email.error.issues[0].message } };
    if (email.data === user.email.toLowerCase()) return { ok: false, error: "That's already your sign-in email.", fieldErrors: { email: "That's already your sign-in email." } };
    const [row] = await db.select({ hash: users.passwordHash }).from(users).where(eq(users.id, user.id));
    if (!row || !(await verifyPassword(input.password, row.hash))) return { ok: false, error: "Check the highlighted fields.", fieldErrors: { password: "That password isn't right." } };
    if (await findUserByEmail(email.data)) return { ok: false, error: "Check the highlighted fields.", fieldErrors: { email: "Another account already uses this email." } };
    await db.update(users).set({ email: email.data }).where(eq(users.id, user.id));
    await db.delete(userEmails).where(and(eq(userEmails.userId, user.id), sql`lower(${userEmails.email}) = ${email.data}`));
    after(() => sendSecurityNotice({ name: user.name, email: user.email }, "email", `the email you sign in to InkWell with was changed to ${email.data}.`, `email/${user.id}/${Date.now()}`));
    revalidatePath("/", "layout");
    return done("Sign-in email updated");
  } catch (err) {
    return fail(err);
  }
}

export async function changePassword(input: { current: string; next: string }): Promise<Result> {
  try {
    const user = await assertUser();
    const next = passwordSchema.safeParse(input.next);
    if (!next.success) return { ok: false, error: "Check the highlighted fields.", fieldErrors: { next: next.error.issues[0].message } };
    const [row] = await db.select({ hash: users.passwordHash, role: users.role }).from(users).where(eq(users.id, user.id));
    if (!row || !(await verifyPassword(input.current, row.hash))) return { ok: false, error: "Check the highlighted fields.", fieldErrors: { current: "That password isn't right." } };
    await db.update(users).set({ passwordHash: await hashPassword(next.data) }).where(eq(users.id, user.id));
    // Sign out every device, then sign this one back in.
    await db.delete(sessions).where(eq(sessions.userId, user.id));
    await createSession({ id: user.id, role: row.role });
    after(() => sendSecurityNotice({ name: user.name, email: user.email }, "password", "the password for your InkWell account was just changed. Other devices have been signed out.", `password/${user.id}/${Date.now()}`));
    return done("Password changed. Other devices were signed out.");
  } catch (err) {
    return fail(err);
  }
}

export async function deleteAccount(input: { password: string; confirm: string }): Promise<Result> {
  let deleted = false;
  try {
    const user = await assertUser();
    if (user.role === "admin") return { ok: false, error: "Admin accounts can't be deleted from here." };
    if (input.confirm.trim().toUpperCase() !== "DELETE") return { ok: false, error: "Check the highlighted fields.", fieldErrors: { confirm: "Type DELETE to confirm." } };
    const [row] = await db.select({ hash: users.passwordHash }).from(users).where(eq(users.id, user.id));
    if (!row || !(await verifyPassword(input.password, row.hash))) return { ok: false, error: "Check the highlighted fields.", fieldErrors: { password: "That password isn't right." } };
    await db.delete(users).where(eq(users.id, user.id)); // cascades: sessions, cart, orders, reviews, saved details
    (await cookies()).delete(SESSION_COOKIE);
    deleted = true;
  } catch (err) {
    return fail(err);
  }
  if (deleted) redirect("/?account=deleted");
  return { ok: true };
}

/* ------------------------------------------------------------------------------------------ */
/* Emails                                                                                       */
/* ------------------------------------------------------------------------------------------ */

export async function addEmail(raw: string): Promise<Result> {
  try {
    const user = await assertUser();
    const email = z.string().trim().toLowerCase().email("Enter a valid email address.").max(200).safeParse(raw);
    if (!email.success) return { ok: false, error: email.error.issues[0].message, fieldErrors: { email: email.error.issues[0].message } };
    if (email.data === user.email.toLowerCase()) return { ok: false, error: "That's your sign-in email already.", fieldErrors: { email: "That's your sign-in email already." } };
    const [{ n }] = await db.select({ n: count() }).from(userEmails).where(eq(userEmails.userId, user.id));
    if (n >= LIMITS.emails) return { ok: false, error: `You can add up to ${LIMITS.emails} extra emails.` };
    const inserted = await db.insert(userEmails).values({ userId: user.id, email: email.data }).onConflictDoNothing().returning({ id: userEmails.id });
    if (!inserted.length) return { ok: false, error: "That email is already on your account.", fieldErrors: { email: "That email is already on your account." } };
    return done("Email added");
  } catch (err) {
    return fail(err);
  }
}

export async function removeEmail(id: number): Promise<Result> {
  try {
    const user = await assertUser();
    await db.delete(userEmails).where(and(eq(userEmails.id, id), eq(userEmails.userId, user.id)));
    return done("Email removed");
  } catch (err) {
    return fail(err);
  }
}

/* ------------------------------------------------------------------------------------------ */
/* Phones                                                                                       */
/* ------------------------------------------------------------------------------------------ */

export async function addPhone(input: { label: string; number: string }): Promise<Result> {
  try {
    const user = await assertUser();
    const number = phoneSchema.safeParse(input.number);
    if (!number.success) return { ok: false, error: number.error.issues[0].message, fieldErrors: { number: number.error.issues[0].message } };
    const label = z.string().trim().min(1).max(20).catch("Mobile").parse(input.label);
    const existing = await db.select({ number: userPhones.number }).from(userPhones).where(eq(userPhones.userId, user.id));
    if (existing.length >= LIMITS.phones) return { ok: false, error: `You can save up to ${LIMITS.phones} phone numbers.` };
    if (existing.some((e) => e.number === number.data)) return { ok: false, error: "That number is already saved.", fieldErrors: { number: "That number is already saved." } };
    await db.insert(userPhones).values({ userId: user.id, label, number: number.data, isDefault: existing.length === 0 });
    return done("Phone number added");
  } catch (err) {
    return fail(err);
  }
}

export async function removePhone(id: number): Promise<Result> {
  try {
    const user = await assertUser();
    await db.transaction(async (tx) => {
      const [gone] = await tx.delete(userPhones).where(and(eq(userPhones.id, id), eq(userPhones.userId, user.id))).returning({ isDefault: userPhones.isDefault });
      if (gone?.isDefault) await promoteFirst(tx, userPhones, user.id);
    });
    return done("Phone number removed");
  } catch (err) {
    return fail(err);
  }
}

export async function setDefaultPhone(id: number): Promise<Result> {
  try {
    const user = await assertUser();
    await makeDefault(userPhones, user.id, id);
    return done("Default phone updated");
  } catch (err) {
    return fail(err);
  }
}

/* ------------------------------------------------------------------------------------------ */
/* Addresses                                                                                    */
/* ------------------------------------------------------------------------------------------ */

export async function saveAddress(input: AddressInput & { label?: string; id?: number | null; makeDefault?: boolean }): Promise<Result> {
  try {
    const user = await assertUser();
    const parsed = addressSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error.issues) };
    const label = z.string().trim().min(1).max(20).catch("Home").parse(input.label ?? "Home");
    const values = { ...parsed.data, addressLine2: parsed.data.addressLine2 || null, label };
    await db.transaction(async (tx) => {
      if (input.id) {
        const updated = await tx
          .update(userAddresses)
          .set(values)
          .where(and(eq(userAddresses.id, input.id), eq(userAddresses.userId, user.id)))
          .returning({ id: userAddresses.id });
        if (!updated.length) throw new AccountError("That address isn't on your account.");
        if (input.makeDefault) await makeDefault(userAddresses, user.id, input.id, tx);
      } else {
        const [{ n }] = await tx.select({ n: count() }).from(userAddresses).where(eq(userAddresses.userId, user.id));
        if (n >= LIMITS.addresses) throw new AccountError(`You can save up to ${LIMITS.addresses} addresses.`);
        const [row] = await tx.insert(userAddresses).values({ ...values, userId: user.id, isDefault: n === 0 }).returning({ id: userAddresses.id });
        if (input.makeDefault && n > 0) await makeDefault(userAddresses, user.id, row.id, tx);
      }
    });
    return done(input.id ? "Address updated" : "Address saved");
  } catch (err) {
    return fail(err);
  }
}

export async function deleteAddress(id: number): Promise<Result> {
  try {
    const user = await assertUser();
    await db.transaction(async (tx) => {
      const [gone] = await tx.delete(userAddresses).where(and(eq(userAddresses.id, id), eq(userAddresses.userId, user.id))).returning({ isDefault: userAddresses.isDefault });
      if (gone?.isDefault) await promoteFirst(tx, userAddresses, user.id);
    });
    return done("Address deleted");
  } catch (err) {
    return fail(err);
  }
}

export async function setDefaultAddress(id: number): Promise<Result> {
  try {
    const user = await assertUser();
    await makeDefault(userAddresses, user.id, id);
    return done("Default address updated");
  } catch (err) {
    return fail(err);
  }
}

/* ------------------------------------------------------------------------------------------ */
/* Payment methods                                                                              */
/* ------------------------------------------------------------------------------------------ */

function cardBrand(num: string) {
  if (/^4/.test(num)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(num)) return "Mastercard";
  if (/^3[47]/.test(num)) return "Amex";
  if (/^(60|65|81|82|508)/.test(num)) return "RuPay";
  return "Card";
}

export async function addCard(input: { cardName: string; cardNumber: string; expiry: string }): Promise<Result> {
  try {
    const user = await assertUser();
    const errors: FieldErrors = {};
    const name = input.cardName.trim();
    if (name.length < 2 || name.length > 60) errors.cardName = "Enter the name on the card.";
    if (!luhnValid(input.cardNumber)) errors.cardNumber = "That card number isn't valid. Try the test card 4242 4242 4242 4242.";
    if (!expiryValid(input.expiry)) errors.expiry = "Enter a future expiry date as MM/YY.";
    if (Object.keys(errors).length) return { ok: false, error: "Check the highlighted fields.", fieldErrors: errors };
    const digits = digitsOnly(input.cardNumber);
    const [mm, yy] = input.expiry.split("/").map((s) => Number(s.trim()));
    const [{ n }] = await db.select({ n: count() }).from(paymentMethods).where(eq(paymentMethods.userId, user.id));
    if (n >= LIMITS.payments) return { ok: false, error: `You can save up to ${LIMITS.payments} payment methods.` };
    // Only brand, last four, expiry and name are kept. The number itself is never stored.
    await db.insert(paymentMethods).values({
      userId: user.id,
      type: "card",
      brand: cardBrand(digits),
      last4: digits.slice(-4),
      expMonth: mm,
      expYear: 2000 + yy,
      holderName: name,
      isDefault: n === 0,
    });
    return done("Card saved");
  } catch (err) {
    return fail(err);
  }
}

export async function addUpi(raw: string): Promise<Result> {
  try {
    const user = await assertUser();
    const upi = raw.trim().toLowerCase();
    if (!UPI_RE.test(upi)) return { ok: false, error: "Enter a UPI ID like name@okbank.", fieldErrors: { upiId: "Enter a UPI ID like name@okbank." } };
    const existing = await db.select({ upiId: paymentMethods.upiId }).from(paymentMethods).where(eq(paymentMethods.userId, user.id));
    if (existing.length >= LIMITS.payments) return { ok: false, error: `You can save up to ${LIMITS.payments} payment methods.` };
    if (existing.some((e) => e.upiId === upi)) return { ok: false, error: "That UPI ID is already saved.", fieldErrors: { upiId: "That UPI ID is already saved." } };
    await db.insert(paymentMethods).values({ userId: user.id, type: "upi", upiId: upi, isDefault: existing.length === 0 });
    return done("UPI ID saved");
  } catch (err) {
    return fail(err);
  }
}

export async function deletePaymentMethod(id: number): Promise<Result> {
  try {
    const user = await assertUser();
    await db.transaction(async (tx) => {
      const [gone] = await tx.delete(paymentMethods).where(and(eq(paymentMethods.id, id), eq(paymentMethods.userId, user.id))).returning({ isDefault: paymentMethods.isDefault });
      if (gone?.isDefault) await promoteFirst(tx, paymentMethods, user.id);
    });
    return done("Payment method removed");
  } catch (err) {
    return fail(err);
  }
}

export async function setDefaultPayment(id: number): Promise<Result> {
  try {
    const user = await assertUser();
    await makeDefault(paymentMethods, user.id, id);
    return done("Default payment method updated");
  } catch (err) {
    return fail(err);
  }
}

/* ------------------------------------------------------------------------------------------ */
/* helpers                                                                                      */
/* ------------------------------------------------------------------------------------------ */

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type DefaultTable = typeof userPhones | typeof userAddresses | typeof paymentMethods;

async function makeDefault(table: DefaultTable, userId: string, id: number, tx: Tx | typeof db = db) {
  const [target] = await tx.select({ id: table.id }).from(table).where(and(eq(table.id, id), eq(table.userId, userId)));
  if (!target) throw new AccountError("That item isn't on your account.");
  await tx.update(table).set({ isDefault: false }).where(and(eq(table.userId, userId), ne(table.id, id)));
  await tx.update(table).set({ isDefault: true }).where(eq(table.id, id));
}

async function promoteFirst(tx: Tx, table: DefaultTable, userId: string) {
  const [first] = await tx.select({ id: table.id }).from(table).where(eq(table.userId, userId)).orderBy(desc(table.createdAt), asc(table.id)).limit(1);
  if (first) await tx.update(table).set({ isDefault: true }).where(eq(table.id, first.id));
}
