/**
 * Session cookie format: <token>.<role>.<expiresUnix>.<hmac>
 *
 * - <token> is 32 random bytes (base64url). Postgres stores only sha256(token).
 * - <hmac> = HMAC-SHA256(SESSION_SECRET, "<token>.<role>.<exp>") lets proxy.ts make a
 *   trustworthy *optimistic* role check without a database round-trip.
 * - Every page, server action and route handler still re-validates the session and
 *   role against the database (src/lib/auth.ts) — the proxy is only the first gate.
 *
 * Uses Web Crypto only, so it runs in proxy.ts, route handlers and server actions alike.
 */
export const SESSION_COOKIE = "iw_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export type Role = "user" | "admin";

const encoder = new TextEncoder();

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV === "production" && process.env.VERCEL_ENV === "production") {
    throw new Error("SESSION_SECRET must be set (32+ chars) in production.");
  }
  return "inkwell-dev-only-secret-change-me-0123456789abcdef";
}

function toBase64Url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = "";
  for (const b of arr) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toBase64Url(await crypto.subtle.sign("HMAC", key, encoder.encode(data)));
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function generateToken(): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(token));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function signSessionCookie(token: string, role: Role, expiresUnix: number): Promise<string> {
  const payload = `${token}.${role}.${expiresUnix}`;
  return `${payload}.${await hmac(payload)}`;
}

export type VerifiedCookie = { token: string; role: Role; expiresUnix: number };

export async function verifySessionCookie(value: string | undefined | null): Promise<VerifiedCookie | null> {
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length !== 4) return null;
  const [token, role, exp, sig] = parts;
  if (role !== "user" && role !== "admin") return null;
  const expiresUnix = Number(exp);
  if (!Number.isFinite(expiresUnix) || expiresUnix * 1000 < Date.now()) return null;
  const expected = await hmac(`${token}.${role}.${exp}`);
  if (!timingSafeEqual(expected, sig)) return null;
  return { token, role, expiresUnix };
}
