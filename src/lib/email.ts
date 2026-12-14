import "server-only";
import { asc, eq } from "drizzle-orm";
import { Resend } from "resend";
import { db } from "@/db";
import { orderItems, orders, userEmails, users } from "@/db/schema";
import { formatINR } from "./money";
import { LABEL_FEE } from "./pricing";

/**
 * Transactional email through Resend (provisioned via the Vercel Marketplace, which sets RESEND_API_KEY).
 * Email is never on the critical path: callers run these after the response (next/server `after`),
 * failures are logged, and without a key every send is a logged no-op.
 *
 * EMAIL_FROM must use a domain verified in Resend to reach any inbox. Until one is verified, Resend's
 * shared onboarding@resend.dev sender only delivers to the Resend account owner's own address.
 */
const FROM = process.env.EMAIL_FROM?.trim() || "InkWell <onboarding@resend.dev>";

/** Absolute links in emails come from configuration, never from the request's Host header. */
export function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  return process.env.NODE_ENV === "production" ? "https://inkwell-stationery-eta.vercel.app" : "http://localhost:3000";
}

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

let client: Resend | null = null;

type Mail = { to: string; cc?: string[]; subject: string; html: string; text: string; idempotencyKey: string; tag: string };

export async function sendMail(mail: Mail): Promise<{ ok: boolean; id?: string; skipped?: boolean }> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) {
    console.info(`[email] RESEND_API_KEY not set; skipped "${mail.tag}" email`);
    return { ok: false, skipped: true };
  }
  // The demo accounts (admin@/shopper@/student@inkwell.store) are fictional addresses on a domain we
  // don't own: never email them.
  if (/@inkwell\.store$/i.test(mail.to.trim())) {
    console.info(`[email] skipped "${mail.tag}" email to demo account`);
    return { ok: false, skipped: true };
  }
  client ??= new Resend(key);
  try {
    const { data, error } = await client.emails.send(
      { from: FROM, to: mail.to, ...(mail.cc?.length ? { cc: mail.cc } : {}), subject: mail.subject, html: mail.html, text: mail.text, tags: [{ name: "type", value: mail.tag }] },
      { idempotencyKey: mail.idempotencyKey },
    );
    if (error) {
      console.error(`[email] ${mail.tag} failed: ${error.name}: ${error.message}`);
      return { ok: false };
    }
    console.info(`[email] ${mail.tag} sent (${data?.id})`);
    return { ok: true, id: data?.id };
  } catch (err) {
    console.error(`[email] ${mail.tag} threw`, err);
    return { ok: false };
  }
}

/* ------------------------------------------------------------------------------------------ */
/* Layout                                                                                      */
/* ------------------------------------------------------------------------------------------ */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const INK = "#17163a";
const MUTED = "#5d5c78";
const ROYAL = "#3a2fe6";

function button(href: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 8px"><tr><td style="border-radius:999px;background:${ROYAL}">
<a href="${esc(href)}" style="display:inline-block;padding:14px 26px;font:600 16px ${FONT};color:#ffffff;text-decoration:none;border-radius:999px">${esc(label)}</a>
</td></tr></table>`;
}

function layout(opts: { preheader: string; body: string }) {
  const url = siteUrl();
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>InkWell</title></head>
<body style="margin:0;padding:0;background:#f4f4f9">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(opts.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f9"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 8px 20px;font:700 20px ${FONT};letter-spacing:-0.4px;color:${INK}"><a href="${esc(url)}" style="color:${INK};text-decoration:none"><span style="color:${ROYAL}">&#9679;</span> InkWell</a></td></tr>
<tr><td style="background:#ffffff;border-radius:24px;padding:36px 32px;font:16px/1.55 ${FONT};color:${INK}">${opts.body}</td></tr>
<tr><td style="padding:20px 8px 0;font:12px/1.6 ${FONT};color:${MUTED}">InkWell Stationery &middot; Pune, India. This is a demo store: checkout is simulated and no real money is charged.<br><a href="${esc(url)}/help" style="color:${MUTED}">Help centre</a></td></tr>
</table></td></tr></table></body></html>`;
}

const h1 = (s: string) => `<h1 style="margin:0 0 12px;font:700 26px/1.2 ${FONT};letter-spacing:-0.6px;color:${INK}">${s}</h1>`;
const p = (s: string) => `<p style="margin:0 0 14px;color:${MUTED}">${s}</p>`;

/* ------------------------------------------------------------------------------------------ */
/* Emails                                                                                      */
/* ------------------------------------------------------------------------------------------ */

export async function sendWelcomeEmail(user: { id: string; name: string; email: string }) {
  const first = user.name.split(" ")[0];
  const url = siteUrl();
  const html = layout({
    preheader: "Your InkWell account is ready.",
    body:
      h1(`Welcome to InkWell, ${esc(first)}.`) +
      p("Your account is ready. Your cart, orders and reviews are saved to it, so you can pick up on any device.") +
      p("Buy 10 or more of the same item and that line is automatically 10% off. Delivery is free on orders of ₹499 or more.") +
      button(`${url}/class-lists`, "Browse class lists") +
      p(`Or describe what you need and let the <a href="${esc(url)}/kit-builder" style="color:${ROYAL}">AI Kit Builder</a> pick it for you.`),
  });
  const text = `Welcome to InkWell, ${first}.\n\nYour account is ready. Buy 10 or more of the same item and that line is 10% off; delivery is free over ₹499.\n\nClass lists: ${url}/class-lists\nAI Kit Builder: ${url}/kit-builder\n`;
  return sendMail({ to: user.email, subject: "Welcome to InkWell", html, text, idempotencyKey: `welcome/${user.id}`, tag: "welcome" });
}

export async function sendPasswordResetEmail(user: { name: string; email: string }, link: string, tokenId: string) {
  const first = user.name.split(" ")[0];
  const html = layout({
    preheader: "Reset your InkWell password. The link works for 30 minutes.",
    body:
      h1("Reset your password") +
      p(`Hi ${esc(first)}, we got a request to reset the password for your InkWell account.`) +
      button(link, "Choose a new password") +
      p("This link works once and expires in 30 minutes.") +
      p("If you didn't ask for this, you can ignore this email. Your password won't change."),
  });
  const text = `Hi ${first},\n\nReset your InkWell password here (works once, expires in 30 minutes):\n${link}\n\nIf you didn't ask for this, ignore this email.\n`;
  return sendMail({ to: user.email, subject: "Reset your InkWell password", html, text, idempotencyKey: `reset/${tokenId}`, tag: "password-reset" });
}

export async function sendOrderConfirmationEmail(orderId: string) {
  const [o] = await db
    .select({ order: orders, email: users.email, name: users.name })
    .from(orders)
    .innerJoin(users, eq(users.id, orders.userId))
    .where(eq(orders.id, orderId));
  if (!o) return { ok: false };
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId)).orderBy(asc(orderItems.id));
  // Extra emails on the account get a copy (demo-domain addresses are never emailed).
  const cc = (await db.select({ email: userEmails.email }).from(userEmails).where(eq(userEmails.userId, o.order.userId)))
    .map((e) => e.email)
    .filter((e) => !/@inkwell\.store$/i.test(e));
  const order = o.order;
  const url = `${siteUrl()}/orders/${order.id}`;
  const first = o.name.split(" ")[0];
  const placed = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(order.createdAt);

  const row = (left: string, right: string, opts: { strong?: boolean; color?: string } = {}) =>
    `<tr><td style="padding:6px 0;color:${opts.color ?? MUTED};${opts.strong ? `font-weight:700;color:${INK};font-size:17px` : ""}">${left}</td><td align="right" style="padding:6px 0;white-space:nowrap;color:${opts.color ?? INK};${opts.strong ? "font-weight:700;font-size:17px" : ""}">${right}</td></tr>`;

  const lines = items
    .map(
      (i) =>
        `<tr><td style="padding:10px 0;border-top:1px solid #ececf3"><div style="font-weight:600;color:${INK}">${esc(i.name)}</div><div style="font-size:13px;color:${MUTED}">${esc(i.brand)} &middot; ${i.quantity} &times; ${formatINR(i.unitPrice)}${
          i.discount > 0 ? ` &middot; <span style="color:#0b8a5f">10% bulk saving</span>` : ""
        }</div></td><td align="right" style="padding:10px 0;border-top:1px solid #ececf3;white-space:nowrap;color:${INK}">${formatINR(i.lineTotal)}</td></tr>`,
    )
    .join("");

  const totals =
    row("Items", formatINR(order.itemsSubtotal)) +
    (order.bulkDiscount > 0 ? row("Bulk savings", `&minus;${formatINR(order.bulkDiscount)}`, { color: "#0b8a5f" }) : "") +
    (order.labelName ? row(`Name labels: &ldquo;${esc(order.labelName)}&rdquo;`, formatINR(order.labelFee || LABEL_FEE)) : "") +
    row("Delivery", order.shippingFee > 0 ? formatINR(order.shippingFee) : "Free") +
    row("Total", formatINR(order.total), { strong: true });

  const address = [order.fullName, order.addressLine1, order.addressLine2, `${order.city}, ${order.state} ${order.pincode}`].filter(Boolean).map((l) => esc(String(l))).join("<br>");

  const html = layout({
    preheader: `Order ${order.orderNumber} is confirmed. Total ${formatINR(order.total)}.`,
    body:
      h1(`Thanks, ${esc(first)}. Your order is confirmed.`) +
      p(`Order <strong style="color:${INK}">${esc(order.orderNumber)}</strong> &middot; ${esc(placed)}`) +
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 6px;font:15px/1.45 ${FONT}">${lines}</table>` +
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 0;padding-top:8px;border-top:1px solid #ececf3;font:15px/1.45 ${FONT}">${totals}</table>` +
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0 0;font:14px/1.55 ${FONT}"><tr>
<td valign="top" style="padding-right:12px;width:50%"><div style="font-weight:600;color:${INK};margin-bottom:4px">Delivering to</div><div style="color:${MUTED}">${address}</div></td>
<td valign="top" style="width:50%"><div style="font-weight:600;color:${INK};margin-bottom:4px">Payment</div><div style="color:${MUTED}">${esc(order.paymentMethod)}<br>Simulated: no money was charged.</div></td></tr></table>` +
      button(url, "View your order") +
      p("Most orders are packed within one working day and arrive in 3 to 7 working days. We'll show each step on your order page."),
  });

  const text =
    `Thanks, ${first}. Your InkWell order ${order.orderNumber} is confirmed.\n\n` +
    items.map((i) => `${i.quantity} x ${i.name} (${i.brand}): ${formatINR(i.lineTotal)}`).join("\n") +
    `\n\nItems: ${formatINR(order.itemsSubtotal)}` +
    (order.bulkDiscount > 0 ? `\nBulk savings: -${formatINR(order.bulkDiscount)}` : "") +
    (order.labelName ? `\nName labels ("${order.labelName}"): ${formatINR(order.labelFee || LABEL_FEE)}` : "") +
    `\nDelivery: ${order.shippingFee > 0 ? formatINR(order.shippingFee) : "Free"}\nTotal: ${formatINR(order.total)}\n\nView your order: ${url}\n`;

  return sendMail({ to: o.email, cc, subject: `Order ${order.orderNumber} confirmed`, html, text, idempotencyKey: `order/${order.id}`, tag: "order-confirmation" });
}

/** Security notice after a sign-in email or password change, sent to the address that was in use. */
export async function sendSecurityNotice(to: { name: string; email: string }, what: "email" | "password", detail: string, key: string) {
  const first = to.name.split(" ")[0];
  const url = siteUrl();
  const title = what === "email" ? "Your sign-in email was changed" : "Your password was changed";
  const html = layout({
    preheader: title,
    body:
      h1(title) +
      p(`Hi ${esc(first)}, ${esc(detail)}`) +
      p("If this was you, there's nothing to do. If it wasn't, reset your password straight away.") +
      button(`${url}/forgot-password`, "Reset password"),
  });
  const text = `Hi ${first}, ${detail}\n\nIf this wasn't you, reset your password: ${url}/forgot-password\n`;
  return sendMail({ to: to.email, subject: `InkWell: ${title.toLowerCase()}`, html, text, idempotencyKey: `security/${key}`, tag: `security-${what}` });
}

/** "It's back": sent once per alert when an admin restocks a product someone asked about. */
export async function sendBackInStockEmail(to: { name: string; email: string }, product: { slug: string; name: string; brand: string; price: number; imageUrl: string; stock: number }, key: string) {
  const first = to.name.split(" ")[0];
  const url = `${siteUrl()}/products/${product.slug}`;
  const img = product.imageUrl.startsWith("/") ? `${siteUrl()}${product.imageUrl}` : product.imageUrl;
  const html = layout({
    preheader: `${product.brand} ${product.name} is back in stock.`,
    body:
      h1("It's back in stock.") +
      p(`Hi ${esc(first)}, you asked us to tell you when this was available again. It's back, but there ${product.stock <= 10 ? `are only ${product.stock} left` : "may not be many for long"}.`) +
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0 4px;background:#f4f4f9;border-radius:18px"><tr>
<td width="120" style="padding:14px"><img src="${esc(img)}" width="104" height="104" alt="" style="display:block;border-radius:12px;background:#ffffff"></td>
<td style="padding:14px 18px 14px 0;font:15px/1.45 ${FONT};color:${INK}"><div style="font-size:13px;color:${MUTED}">${esc(product.brand)}</div><div style="font-weight:700">${esc(product.name)}</div><div style="margin-top:4px">${formatINR(product.price)}</div></td></tr></table>` +
      button(url, "Add it to your cart") +
      p("You'll get this email once. To be told again, tap Notify me on the product page next time it sells out."),
  });
  const text = `Hi ${first}, ${product.brand} ${product.name} is back in stock (${formatINR(product.price)}).\n\nAdd it to your cart: ${url}\n`;
  return sendMail({ to: to.email, subject: `Back in stock: ${product.name}`, html, text, idempotencyKey: `restock/${key}`, tag: "back-in-stock" });
}
