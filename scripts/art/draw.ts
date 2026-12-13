/* InkWell studio illustrations — procedural flat-lay SVGs, one archetype per product type. */
import type { ArtSpec } from "../seed-data";

export const SIZE = 1200;
const FONT = "Inter, 'DejaVu Sans', sans-serif";

/* ---------------------------------------------------------------- colour utils */
function hexToRgb(h: string) {
  const s = h.replace("#", "");
  const n = parseInt(s.length === 3 ? s.split("").map((c) => c + c).join("") : s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex(r: number, g: number, b: number) {
  return "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
}
export function mix(a: string, b: string, t: number) {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}
export const lighten = (c: string, t: number) => mix(c, "#ffffff", t);
export const darken = (c: string, t: number) => mix(c, "#000000", t);
function luminance(c: string) {
  const [r, g, b] = hexToRgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
export const onColor = (c: string) => (luminance(c) > 0.62 ? "#1b2238" : "#ffffff");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* ---------------------------------------------------------------- context */
export class Ctx {
  defs: string[] = [];
  private n = 0;
  id(p: string) {
    return `${p}${++this.n}`;
  }
  /** cylinder shading across the short axis (vertical gradient for horizontal objects) */
  cyl(color: string, opts: { gloss?: number; dir?: "v" | "h" } = {}) {
    const id = this.id("cyl");
    const g = opts.gloss ?? 0.4;
    const [x2, y2] = opts.dir === "h" ? ["1", "0"] : ["0", "1"];
    this.defs.push(
      `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">` +
        `<stop offset="0" stop-color="${darken(color, 0.12)}"/>` +
        `<stop offset="0.16" stop-color="${lighten(color, g * 0.55)}"/>` +
        `<stop offset="0.3" stop-color="${lighten(color, g * 0.2)}"/>` +
        `<stop offset="0.62" stop-color="${color}"/>` +
        `<stop offset="0.9" stop-color="${darken(color, 0.22)}"/>` +
        `<stop offset="1" stop-color="${darken(color, 0.32)}"/>` +
        `</linearGradient>`,
    );
    return `url(#${id})`;
  }
  flat(color: string, amt = 0.08, dir: "v" | "h" | "d" = "d") {
    const id = this.id("fl");
    const [x2, y2] = dir === "h" ? ["1", "0"] : dir === "v" ? ["0", "1"] : ["1", "1"];
    this.defs.push(
      `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${lighten(color, amt)}"/><stop offset="1" stop-color="${darken(color, amt)}"/></linearGradient>`,
    );
    return `url(#${id})`;
  }
  metal() {
    return this.cyl("#b9c0c9", { gloss: 0.7 });
  }
  gold() {
    return this.cyl("#c9a227", { gloss: 0.6 });
  }
  shadow(blur = 16, dx = 10, dy = 22, opacity = 0.3) {
    const id = this.id("sh");
    this.defs.push(
      `<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%">` +
        `<feGaussianBlur in="SourceAlpha" stdDeviation="${blur}"/><feOffset dx="${dx}" dy="${dy}" result="o"/>` +
        `<feFlood flood-color="#1b2238" flood-opacity="${opacity}"/><feComposite in2="o" operator="in"/>` +
        `<feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>`,
    );
    return `url(#${id})`;
  }
}

/* ---------------------------------------------------------------- backdrop */
const BACKDROPS: Record<string, [string, string]> = {
  writing: ["#eef1f8", "#d9e0ee"],
  paper: ["#f6efdf", "#e8dcc2"],
  art: ["#f7ebe4", "#ebd3c6"],
  school: ["#ebf3ee", "#d3e5da"],
};

export function wrap(ctx: Ctx, body: string, tone: string, accent?: string) {
  const [a, b] = BACKDROPS[tone] ?? BACKDROPS.paper;
  const bg = ctx.id("bg");
  const glow = ctx.id("glow");
  const grain = ctx.id("grain");
  ctx.defs.push(
    `<linearGradient id="${bg}" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`,
    `<radialGradient id="${glow}" cx="0.3" cy="0.22" r="0.75"><stop offset="0" stop-color="#ffffff" stop-opacity="0.75"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>`,
    `<filter id="${grain}"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0.1  0 0 0 0 0.12  0 0 0 0 0.2  0 0 0 0.05 0"/></filter>`,
  );
  void accent;
  const blob = "";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">` +
    `<defs>${ctx.defs.join("")}</defs>` +
    `<rect width="${SIZE}" height="${SIZE}" fill="url(#${bg})"/>` +
    `<rect width="${SIZE}" height="${SIZE}" fill="url(#${glow})"/>` +
    blob +
    `<rect width="${SIZE}" height="${SIZE}" filter="url(#${grain})" opacity="0.9"/>` +
    body +
    `</svg>`
  );
}

const g = (x: number, y: number, rot: number, inner: string, extra = "") =>
  `<g transform="translate(${x} ${y}) rotate(${rot})" ${extra}>${inner}</g>`;

function text(x: number, y: number, s: string, size: number, fill: string, opts: { weight?: number; anchor?: string; spacing?: number; italic?: boolean; family?: string; rotate?: number } = {}) {
  const tr = opts.rotate ? ` transform="rotate(${opts.rotate} ${x} ${y})"` : "";
  return `<text x="${x}" y="${y}" font-family="${opts.family ?? FONT}" font-size="${size}" font-weight="${opts.weight ?? 700}" fill="${fill}" text-anchor="${opts.anchor ?? "middle"}" dominant-baseline="central" letter-spacing="${opts.spacing ?? 0}"${opts.italic ? ' font-style="italic"' : ""}${tr}>${esc(s)}</text>`;
}

/* ================================================================ primitives */

type PenOpts = {
  body: string;
  cap?: string;
  accent?: string;
  tip?: "ball" | "needle" | "nib" | "fine" | "chisel" | "brush" | "bullet";
  ink?: string;
  label?: string;
  capped?: boolean;
  clear?: boolean;
  triangular?: boolean;
};

/** A pen lying horizontally, tip on the left, centred on (0,0). */
function pen(ctx: Ctx, L: number, W: number, o: PenOpts) {
  const x0 = -L / 2;
  const tipLen = o.tip === "nib" ? W * 2.4 : o.tip === "brush" ? W * 1.9 : o.tip === "chisel" ? W * 0.9 : o.tip === "needle" ? W * 1.5 : W * 1.1;
  const parts: string[] = [];
  const inkC = o.ink ?? "#1b2238";
  const bodyStart = x0 + tipLen;
  const capC = o.cap ?? o.body;
  if (!o.capped) {
    // tip
    if (o.tip === "nib") {
      parts.push(
        `<path d="M ${x0} 0 C ${x0 + tipLen * 0.25} ${-W * 0.12}, ${x0 + tipLen * 0.55} ${-W * 0.42}, ${bodyStart} ${-W * 0.42} L ${bodyStart} ${W * 0.42} C ${x0 + tipLen * 0.55} ${W * 0.42}, ${x0 + tipLen * 0.25} ${W * 0.12}, ${x0} 0 Z" fill="${ctx.metal()}"/>`,
        `<path d="M ${x0 + 4} 0 L ${x0 + tipLen * 0.62} 0" stroke="#5b6170" stroke-width="2.2"/>`,
        `<circle cx="${x0 + tipLen * 0.64}" cy="0" r="${W * 0.07}" fill="#5b6170"/>`,
      );
    } else if (o.tip === "brush") {
      parts.push(
        `<path d="M ${x0} 0 C ${x0 + tipLen * 0.3} ${-W * 0.1}, ${x0 + tipLen * 0.55} ${-W * 0.36}, ${bodyStart} ${-W * 0.36} L ${bodyStart} ${W * 0.36} C ${x0 + tipLen * 0.55} ${W * 0.36}, ${x0 + tipLen * 0.3} ${W * 0.1}, ${x0} 0 Z" fill="${ctx.cyl(inkC, { gloss: 0.3 })}"/>`,
      );
    } else if (o.tip === "chisel") {
      parts.push(`<path d="M ${x0} ${-W * 0.1} L ${bodyStart} ${-W * 0.36} L ${bodyStart} ${W * 0.36} L ${x0 + tipLen * 0.25} ${W * 0.3} Z" fill="${ctx.cyl(inkC, { gloss: 0.35 })}"/>`);
    } else if (o.tip === "needle" || o.tip === "fine") {
      parts.push(
        `<rect x="${x0}" y="${-W * 0.07}" width="${tipLen * 0.55}" height="${W * 0.14}" rx="${W * 0.05}" fill="${ctx.metal()}"/>`,
        `<path d="M ${x0 + tipLen * 0.5} ${-W * 0.16} L ${bodyStart} ${-W * 0.38} L ${bodyStart} ${W * 0.38} L ${x0 + tipLen * 0.5} ${W * 0.16} Z" fill="${ctx.metal()}"/>`,
      );
    } else {
      parts.push(
        `<path d="M ${x0} 0 L ${bodyStart} ${-W * 0.38} L ${bodyStart} ${W * 0.38} Z" fill="${ctx.metal()}"/>`,
        `<circle cx="${x0 + 3}" cy="0" r="${W * 0.07}" fill="#3a3f4b"/>`,
      );
    }
  }
  // grip
  const gripLen = o.accent ? L * 0.2 : 0;
  const bodyX = o.capped ? x0 : bodyStart;
  const bodyLen = L - (bodyX - x0);
  if (o.clear) {
    parts.push(`<rect x="${bodyX}" y="${-W / 2}" width="${bodyLen}" height="${W}" rx="${W * 0.45}" fill="${ctx.cyl("#e8edf4", { gloss: 0.8 })}" opacity="0.95"/>`);
    parts.push(`<rect x="${bodyX + bodyLen * 0.12}" y="${-W * 0.16}" width="${bodyLen * 0.6}" height="${W * 0.32}" rx="${W * 0.16}" fill="${inkC}" opacity="0.85"/>`);
  } else {
    parts.push(`<rect x="${bodyX}" y="${-W / 2}" width="${bodyLen}" height="${W}" rx="${o.triangular ? W * 0.3 : W * 0.48}" fill="${ctx.cyl(o.body)}"/>`);
    if (o.triangular) parts.push(`<path d="M ${bodyX + W * 0.4} ${-W * 0.1} L ${bodyX + bodyLen - W * 0.3} ${-W * 0.1}" stroke="${lighten(o.body, 0.35)}" stroke-width="${W * 0.06}" opacity="0.6"/>`);
  }
  if (gripLen && !o.capped) {
    parts.push(`<rect x="${bodyStart}" y="${-W * 0.52}" width="${gripLen}" height="${W * 1.04}" rx="${W * 0.45}" fill="${ctx.cyl(o.accent!, { gloss: 0.25 })}"/>`);
    for (let i = 1; i < 7; i++) parts.push(`<line x1="${bodyStart + (gripLen / 7) * i}" y1="${-W * 0.42}" x2="${bodyStart + (gripLen / 7) * i}" y2="${W * 0.42}" stroke="${darken(o.accent!, 0.25)}" stroke-width="2" opacity="0.5"/>`);
  }
  // end plug
  parts.push(`<rect x="${x0 + L - W * 0.55}" y="${-W * 0.5}" width="${W * 0.55}" height="${W}" rx="${W * 0.4}" fill="${ctx.cyl(darken(capC, 0.05))}"/>`);
  // cap
  const capLen = L * 0.3;
  const capX = o.capped ? x0 : x0 + L * 0.62;
  if (o.capped || o.cap) {
    parts.push(`<rect x="${capX}" y="${-W * 0.56}" width="${capLen}" height="${W * 1.12}" rx="${W * 0.5}" fill="${ctx.cyl(capC)}"/>`);
    // clip
    parts.push(
      `<rect x="${capX + capLen * 0.18}" y="${-W * 0.7}" width="${capLen * 0.72}" height="${W * 0.26}" rx="${W * 0.12}" fill="${ctx.metal()}" />`,
      `<rect x="${capX + capLen * 0.18}" y="${-W * 0.7}" width="${capLen * 0.72}" height="${W * 0.26}" rx="${W * 0.12}" fill="${capC}" opacity="0.35"/>`,
    );
  }
  if (o.label) {
    const lx = o.capped ? x0 + L * 0.62 : bodyStart + gripLen + (L - (bodyStart - x0) - gripLen) * 0.42;
    const lc = o.clear ? "#1b2238" : onColor(o.body);
    parts.push(text(lx, W * 0.04, o.label, W * 0.34, lc, { spacing: W * 0.03 }));
  }
  return parts.join("");
}

type PencilOpts = { body: string; tip?: string; end?: "eraser" | "dip"; endColor?: string; label?: string; stripes?: string; sharpened?: boolean };

/** Hexagonal pencil lying horizontally, point on the left. */
function pencil(ctx: Ctx, L: number, W: number, o: PencilOpts) {
  const x0 = -L / 2;
  const cone = W * 2.1;
  const parts: string[] = [];
  const bodyX = o.sharpened === false ? x0 : x0 + cone;
  // wood cone
  if (o.sharpened !== false) {
    parts.push(
      `<path d="M ${x0 + cone * 0.04} 0 L ${bodyX} ${-W / 2} L ${bodyX} ${W / 2} Z" fill="${ctx.cyl("#e7c39a", { gloss: 0.3 })}"/>`,
      `<path d="M ${bodyX} ${-W / 2} q ${-W * 0.12} ${W * 0.25} 0 ${W * 0.5} q ${-W * 0.12} ${W * 0.25} 0 ${W * 0.5}" fill="none" stroke="${o.body}" stroke-width="${W * 0.08}"/>`,
      `<path d="M ${x0} 0 L ${x0 + cone * 0.34} ${-W * 0.17} L ${x0 + cone * 0.34} ${W * 0.17} Z" fill="${o.tip ?? "#2e3138"}"/>`,
    );
  }
  const endW = o.end === "eraser" ? W * 1.7 : 0;
  const bodyLen = x0 + L - bodyX - endW;
  // facets
  parts.push(
    `<rect x="${bodyX}" y="${-W / 2}" width="${bodyLen}" height="${W}" fill="${o.body}"/>`,
    `<rect x="${bodyX}" y="${-W / 2}" width="${bodyLen}" height="${W * 0.3}" fill="${lighten(o.body, 0.28)}"/>`,
    `<rect x="${bodyX}" y="${W * 0.18}" width="${bodyLen}" height="${W * 0.32}" fill="${darken(o.body, 0.2)}"/>`,
  );
  if (o.stripes) {
    for (let i = 0; i < 3; i++) parts.push(`<rect x="${bodyX}" y="${-W / 2 + (W / 3) * i + W * 0.11}" width="${bodyLen}" height="${W * 0.11}" fill="${o.stripes}" opacity="0.92"/>`);
  }
  if (o.end === "eraser") {
    const fx = bodyX + bodyLen;
    parts.push(
      `<rect x="${fx}" y="${-W * 0.53}" width="${W * 0.95}" height="${W * 1.06}" fill="${ctx.gold()}"/>`,
      `<line x1="${fx + W * 0.3}" y1="${-W * 0.53}" x2="${fx + W * 0.3}" y2="${W * 0.53}" stroke="#8a6d14" stroke-width="2.5"/>`,
      `<line x1="${fx + W * 0.62}" y1="${-W * 0.53}" x2="${fx + W * 0.62}" y2="${W * 0.53}" stroke="#8a6d14" stroke-width="2.5"/>`,
      `<rect x="${fx + W * 0.95}" y="${-W * 0.48}" width="${W * 0.75}" height="${W * 0.96}" rx="${W * 0.18}" fill="${ctx.cyl(o.endColor ?? "#e88a8a", { gloss: 0.25 })}"/>`,
    );
  } else if (o.end === "dip") {
    parts.push(`<rect x="${x0 + L - W * 0.7}" y="${-W / 2}" width="${W * 0.7}" height="${W}" rx="${W * 0.12}" fill="${ctx.cyl(o.endColor ?? "#1b1b1f", { gloss: 0.4 })}"/>`);
  }
  if (o.label) parts.push(text(bodyX + bodyLen * 0.5, 0, o.label, W * 0.36, onColor(o.stripes ? darken(o.body, 0.2) : o.body), { spacing: W * 0.04 }));
  return parts.join("");
}

type BookOpts = { cover: string; accent?: string; label?: string; binding?: "stitch" | "spiral" | "wire" | "hard" | "glued"; pattern?: "ruled" | "grid" | "dots" | "plain"; sub?: string; pages?: number; corner?: number };

/** A closed notebook seen from above, centred. */
function book(ctx: Ctx, w: number, h: number, o: BookOpts) {
  const x = -w / 2;
  const y = -h / 2;
  const pages = o.pages ?? 10;
  const r = o.corner ?? 12;
  const parts: string[] = [];
  // page block peeking right & bottom
  parts.push(`<rect x="${x + 6}" y="${y + 6}" width="${w}" height="${h}" rx="${r}" fill="#f3eee2"/>`);
  for (let i = 1; i <= 4; i++) parts.push(`<line x1="${x + 14}" y1="${y + h + 6 - i * (pages / 5)}" x2="${x + w + 3}" y2="${y + h + 6 - i * (pages / 5)}" stroke="#d8cfbb" stroke-width="1.5"/>`);
  parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${ctx.flat(o.cover, 0.1)}"/>`);
  if (o.binding === "hard") {
    parts.push(`<rect x="${x}" y="${y}" width="${w * 0.09}" height="${h}" rx="${r}" fill="${darken(o.cover, 0.15)}"/>`);
  }
  if (o.binding === "stitch") parts.push(`<rect x="${x}" y="${y}" width="${w * 0.06}" height="${h}" rx="${r * 0.6}" fill="${darken(o.cover, 0.25)}"/>`);
  // cover pattern
  if (o.pattern && o.pattern !== "plain") {
    const pid = ctx.id("pat");
    const step = o.pattern === "grid" ? 22 : 30;
    const shape =
      o.pattern === "grid"
        ? `<path d="M ${step} 0 L 0 0 0 ${step}" fill="none" stroke="${onColor(o.cover)}" stroke-opacity="0.18" stroke-width="2"/>`
        : o.pattern === "dots"
          ? `<circle cx="${step / 2}" cy="${step / 2}" r="2.4" fill="${onColor(o.cover)}" fill-opacity="0.25"/>`
          : `<line x1="0" y1="${step - 1}" x2="${step}" y2="${step - 1}" stroke="${onColor(o.cover)}" stroke-opacity="0.16" stroke-width="2"/>`;
    ctx.defs.push(`<pattern id="${pid}" width="${step}" height="${step}" patternUnits="userSpaceOnUse">${shape}</pattern>`);
    parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#${pid})"/>`);
  }
  // accent band
  if (o.accent) parts.push(`<rect x="${x}" y="${y + h * 0.7}" width="${w}" height="${h * 0.08}" fill="${o.accent}" opacity="0.95"/>`);
  // label plate
  const lw = w * 0.56;
  const lh = h * 0.22;
  const lx = x + w * 0.22;
  const ly = y + h * 0.2;
  parts.push(`<rect x="${lx}" y="${ly}" width="${lw}" height="${lh}" rx="${lh * 0.18}" fill="#fffdf6"/>`);
  if (o.label) parts.push(text(lx + lw / 2, ly + lh * 0.34, o.label, Math.min(lh * 0.3, lw / (o.label.length * 0.62)), darken(o.cover, 0.25), { weight: 800 }));
  parts.push(
    `<line x1="${lx + lw * 0.1}" y1="${ly + lh * 0.66}" x2="${lx + lw * 0.9}" y2="${ly + lh * 0.66}" stroke="#c9c2b2" stroke-width="2"/>`,
    `<line x1="${lx + lw * 0.1}" y1="${ly + lh * 0.86}" x2="${lx + lw * 0.9}" y2="${ly + lh * 0.86}" stroke="#c9c2b2" stroke-width="2"/>`,
  );
  if (o.sub) parts.push(text(x + w / 2, y + h * 0.88, o.sub, Math.min(h * 0.04, (w * 0.86) / (o.sub.length * 0.66)), onColor(o.cover), { weight: 600, spacing: 1.5 }));
  if (o.binding === "spiral" || o.binding === "wire") {
    const n = Math.floor(h / 34);
    for (let i = 0; i < n; i++) {
      const cy = y + 20 + i * ((h - 40) / (n - 1));
      parts.push(`<circle cx="${x + 22}" cy="${cy}" r="6" fill="#2a2d36"/>`);
      parts.push(`<path d="M ${x - 14} ${cy - 2} q 20 -16 36 2" fill="none" stroke="${o.binding === "wire" ? "#3b3e46" : ctx.metal()}" stroke-width="${o.binding === "wire" ? 4 : 6}" stroke-linecap="round"/>`);
    }
  }
  return parts.join("");
}

/** Paint tube lying horizontally, cap on the left. */
function tube(ctx: Ctx, L: number, W: number, color: string, label?: string, capColor = "#1f2128") {
  const x0 = -L / 2;
  const cap = W * 0.7;
  const parts = [
    `<rect x="${x0}" y="${-W * 0.28}" width="${cap}" height="${W * 0.56}" rx="${W * 0.08}" fill="${ctx.cyl(capColor, { gloss: 0.45 })}"/>`,
    `<path d="M ${x0 + cap} ${-W * 0.24} L ${x0 + cap + W * 0.5} ${-W * 0.5} L ${x0 + L - W * 0.18} ${-W * 0.5} L ${x0 + L - W * 0.18} ${W * 0.5} L ${x0 + cap + W * 0.5} ${W * 0.5} L ${x0 + cap} ${W * 0.24} Z" fill="${ctx.cyl("#eef0f3", { gloss: 0.7 })}"/>`,
    `<rect x="${x0 + cap + W * 0.9}" y="${-W * 0.5}" width="${L * 0.42}" height="${W}" fill="${ctx.cyl(color, { gloss: 0.3 })}"/>`,
    `<path d="M ${x0 + L - W * 0.18} ${-W * 0.5} l ${W * 0.18} ${W * 0.12} l ${-W * 0.1} ${W * 0.12} l ${W * 0.1} ${W * 0.12} l ${-W * 0.1} ${W * 0.12} l ${W * 0.1} ${W * 0.12} l ${-W * 0.1} ${W * 0.12} l ${W * 0.1} ${W * 0.12} l ${-W * 0.18} ${W * 0.16} Z" fill="#d7dbe1"/>`,
  ];
  if (label) parts.push(text(x0 + L * 0.8, 0, label, W * 0.26, "#3a3f4b", { weight: 700 }));
  return parts.join("");
}

function brush(ctx: Ctx, L: number, W: number, handle: string, ferrule: string, hair: string, tipSize = 1) {
  const x0 = -L / 2;
  const hairL = W * 2.2 * tipSize;
  const ferL = W * 2.4;
  return [
    `<path d="M ${x0} 0 C ${x0 + hairL * 0.3} ${-W * 0.25 * tipSize}, ${x0 + hairL * 0.6} ${-W * 0.6 * tipSize}, ${x0 + hairL} ${-W * 0.45} L ${x0 + hairL} ${W * 0.45} C ${x0 + hairL * 0.6} ${W * 0.6 * tipSize}, ${x0 + hairL * 0.3} ${W * 0.25 * tipSize}, ${x0} 0 Z" fill="${ctx.cyl(hair, { gloss: 0.4 })}"/>`,
    `<rect x="${x0 + hairL}" y="${-W * 0.5}" width="${ferL}" height="${W}" rx="${W * 0.15}" fill="${ctx.cyl(ferrule, { gloss: 0.7 })}"/>`,
    `<path d="M ${x0 + hairL + ferL} ${-W * 0.5} L ${x0 + L * 0.55} ${-W * 0.62} Q ${x0 + L} ${-W * 0.25} ${x0 + L} 0 Q ${x0 + L} ${W * 0.25} ${x0 + L * 0.55} ${W * 0.62} L ${x0 + hairL + ferL} ${W * 0.5} Z" fill="${ctx.cyl(handle, { gloss: 0.5 })}"/>`,
  ].join("");
}

function tin(ctx: Ctx, w: number, h: number, color: string, r = 18) {
  return `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${r}" fill="${ctx.flat(color, 0.12)}"/><rect x="${-w / 2 + 12}" y="${-h / 2 + 12}" width="${w - 24}" height="${h - 24}" rx="${r - 6}" fill="${darken(color, 0.12)}"/>`;
}

/* ================================================================ archetypes */

type Draw = (ctx: Ctx, s: ArtSpec) => string;
const C = SIZE / 2;

const ARCHETYPES: Record<string, Draw> = {
  rollerball: (ctx, s) => {
    const sh = ctx.shadow();
    return (
      g(C - 30, C - 70, -28, pen(ctx, 860, 74, { body: "#e9edf3", clear: true, ink: s.colors[0], tip: "needle", label: s.label, cap: s.colors[0] }), `filter="${sh}"`) +
      g(C + 120, C + 210, -28, pen(ctx, 300, 84, { body: s.colors[0], capped: true }).replace(/^/, ""), `filter="${sh}"`)
    );
  },
  "fountain-pen": (ctx, s) => {
    const sh = ctx.shadow();
    return (
      g(C - 10, C - 40, -32, pen(ctx, 820, 92, { body: s.colors[0], tip: "nib", accent: s.colors[1], label: s.label, triangular: true }), `filter="${sh}"`) +
      g(C + 170, C + 240, -32, `<rect x="-160" y="-52" width="320" height="104" rx="46" fill="${ctx.cyl(s.colors[0])}"/><rect x="-110" y="-68" width="230" height="28" rx="12" fill="${ctx.metal()}"/>`, `filter="${sh}"`)
    );
  },
  "gel-pen": (ctx, s) => {
    const sh = ctx.shadow();
    return (
      g(C - 40, C - 60, -30, pen(ctx, 860, 78, { body: s.colors[0], tip: "ball", accent: "#3b3f4a", label: s.label, ink: s.colors[0] }), `filter="${sh}"`) +
      g(C + 160, C + 220, -30, `<rect x="-150" y="-44" width="300" height="88" rx="40" fill="${ctx.cyl(s.colors[0])}"/><rect x="-100" y="-58" width="210" height="24" rx="11" fill="${ctx.metal()}"/>`, `filter="${sh}"`)
    );
  },
  "pen-pack": (ctx, s) => {
    const sh = ctx.shadow(14, 8, 18, 0.26);
    const n = s.count ?? s.colors.length;
    const out: string[] = [];
    for (let i = 0; i < n; i++) {
      const col = s.colors[i % s.colors.length];
      const t = n === 1 ? 0 : i / (n - 1) - 0.5;
      out.push(g(C + t * 160, C + t * 520, -24, pen(ctx, 820, 66, { body: col === "#f4f4f2" ? "#f4f4f2" : col, cap: col, capped: true, label: i === Math.floor(n / 2) ? s.label : undefined, accent: col }), `filter="${sh}"`));
    }
    return out.join("");
  },
  "pencil-pack": (ctx, s) => {
    const sh = ctx.shadow(12, 6, 16, 0.25);
    const n = s.count ?? 6;
    const out: string[] = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1) - 0.5;
      out.push(
        g(C + t * 90, C + t * 560, -18, pencil(ctx, 880, 64, { body: s.colors[0], stripes: s.colors[1] === s.colors[0] ? undefined : s.colors[1], end: s.label === "APSARA" ? "dip" : "dip", endColor: s.colors[2] ?? "#1b1b1f", label: i === Math.floor(n / 2) ? s.label : undefined }), `filter="${sh}"`),
      );
    }
    return out.join("");
  },
  highlighters: (ctx, s) => {
    const sh = ctx.shadow();
    return s.colors
      .map((c, i) => {
        const t = i / (s.colors.length - 1) - 0.5;
        return g(C + t * 120, C + t * 600, -20, pen(ctx, 760, 118, { body: c, cap: darken(c, 0.05), tip: "chisel", ink: c, label: i === 2 ? s.label : undefined, triangular: true }), `filter="${sh}"`);
      })
      .join("");
  },
  fineliners: (ctx, s) => {
    const sh = ctx.shadow(12, 6, 16, 0.24);
    const box = ctx.flat("#2b4fb3", 0.1);
    let out = g(C, C + 300, 0, `<rect x="-420" y="-120" width="840" height="240" rx="26" fill="${box}"/>` + text(0, 40, s.label ?? "", 62, "#ffffff", { weight: 800, spacing: 6 }), `filter="${sh}"`);
    s.colors.forEach((c, i) => {
      const x = -360 + i * 80;
      out += g(C + x, C - 60, 90, pen(ctx, 640, 46, { body: "#e9ecf2", cap: c, capped: true, triangular: true }), `filter="${sh}"`);
    });
    return out;
  },
  "mech-pencil": (ctx, s) => {
    const sh = ctx.shadow();
    const body = s.colors[0];
    const inner =
      `<rect x="-420" y="-5" width="70" height="10" fill="#3a3f4b"/>` +
      `<path d="M -350 -14 L -290 -34 L -290 34 L -350 14 Z" fill="${ctx.metal()}"/>` +
      `<rect x="-290" y="-36" width="560" height="72" rx="10" fill="${ctx.cyl(body)}"/>` +
      `<rect x="-200" y="-36" width="120" height="72" fill="${ctx.cyl(s.colors[2] ?? "#2a6bd1")}"/>` +
      `<rect x="270" y="-34" width="120" height="68" rx="12" fill="${ctx.cyl("#f3f4f6", { gloss: 0.6 })}"/>` +
      `<rect x="388" y="-26" width="44" height="52" rx="18" fill="${ctx.cyl("#ffffff", { gloss: 0.3 })}"/>` +
      `<rect x="40" y="-48" width="200" height="20" rx="8" fill="${ctx.metal()}"/>` +
      text(110, 2, s.label ?? "", 30, "#ffffff", { weight: 700, italic: true });
    return g(C, C, -30, inner, `filter="${sh}"`);
  },
  "ink-bottle": (ctx, s) => {
    const sh = ctx.shadow(22, 0, 26, 0.3);
    const ink = s.colors[0];
    const glass = ctx.id("glass");
    ctx.defs.push(`<linearGradient id="${glass}" x1="0" x2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.55"/><stop offset="0.18" stop-color="#ffffff" stop-opacity="0.08"/><stop offset="0.8" stop-color="#ffffff" stop-opacity="0.05"/><stop offset="1" stop-color="#ffffff" stop-opacity="0.35"/></linearGradient>`);
    const inner =
      `<ellipse cx="0" cy="250" rx="250" ry="34" fill="#1b2238" opacity="0.12"/>` +
      `<path d="M -230 -110 Q -230 -170 -170 -170 L 170 -170 Q 230 -170 230 -110 L 230 200 Q 230 250 180 250 L -180 250 Q -230 250 -230 200 Z" fill="${darken(ink, 0.35)}"/>` +
      `<path d="M -230 -40 L 230 -40 L 230 200 Q 230 250 180 250 L -180 250 Q -230 250 -230 200 Z" fill="${ink}"/>` +
      `<path d="M -230 -110 Q -230 -170 -170 -170 L 170 -170 Q 230 -170 230 -110 L 230 200 Q 230 250 180 250 L -180 250 Q -230 250 -230 200 Z" fill="url(#${glass})"/>` +
      `<rect x="-110" y="-300" width="220" height="140" rx="16" fill="${ctx.cyl("#1f2128", { dir: "h", gloss: 0.5 })}"/>` +
      `<rect x="-170" y="10" width="340" height="170" rx="10" fill="${s.colors[1] ?? "#efe6cf"}"/>` +
      text(0, 62, s.label ?? "", 58, darken(ink, 0.2), { weight: 800, italic: true }) +
      text(0, 128, "ROYAL BLUE · 60 ml", 24, "#3a3f4b", { weight: 600, spacing: 2 });
    return g(C, C + 30, 0, inner, `filter="${sh}"`);
  },

  /* paper */
  "notebook-stack": (ctx, s) => {
    const sh = ctx.shadow();
    return s.colors
      .map((c, i) => g(C - 60 + i * 60, C - 90 + i * 70, -10 + i * 8, book(ctx, 560, 720, { cover: c, label: s.label, binding: "stitch", accent: lighten(c, 0.4), sub: "172 PAGES · SINGLE LINE" }), `filter="${sh}"`))
      .join("");
  },
  spiral: (ctx, s) => g(C + 20, C, -8, book(ctx, 640, 820, { cover: s.colors[0], label: s.label, binding: "spiral", accent: s.colors[1], sub: "A4 · 300 PAGES · 5 SUBJECTS" }), `filter="${ctx.shadow()}"`),
  notebook: (ctx, s) =>
    g(C - 70, C - 40, -9, book(ctx, 560, 760, { cover: lighten(s.colors[0], 0.35), label: s.label, binding: "stitch", pattern: "dots", sub: "B5 · DOT RULED" }), `filter="${ctx.shadow()}"`) +
    g(C + 80, C + 40, 6, book(ctx, 560, 760, { cover: s.colors[0], label: s.label, binding: "stitch", pattern: "dots", sub: "B5 · DOT RULED" }), `filter="${ctx.shadow()}"`),
  sketchbook: (ctx, s) =>
    g(C + 20, C, -7, book(ctx, 660, 860, { cover: s.colors[0], label: s.label, binding: "wire", sub: "SKETCH · 160 GSM · A4", corner: 8 }), `filter="${ctx.shadow()}"`),
  "watercolour-pad": (ctx, s) => {
    const sh = ctx.shadow();
    const swatches = ["#4cc9f0", "#f9c80e", "#ea3546", "#2a9d8f"]
      .map((c, i) => `<circle cx="${-180 + i * 120}" cy="200" r="44" fill="${c}" opacity="0.75"/>`)
      .join("");
    return g(C, C, -6, book(ctx, 760, 620, { cover: s.colors[0], label: s.label, binding: "glued", sub: "WATERCOLOUR · 300 GSM · COLD PRESS", corner: 6 }) + swatches, `filter="${sh}"`);
  },
  ream: (ctx, s) => {
    const sh = ctx.shadow(24, 10, 26, 0.3);
    const inner =
      `<rect x="-380" y="-270" width="760" height="540" rx="10" fill="#ffffff"/>` +
      `<rect x="-380" y="-250" width="760" height="500" rx="10" fill="${ctx.flat(s.colors[0], 0.1)}"/>` +
      `<rect x="-380" y="-60" width="760" height="120" fill="#ffffff"/>` +
      text(0, 0, s.label ?? "", 64, s.colors[0], { weight: 900, spacing: 4 }) +
      text(0, -150, "A4 · 75 GSM", 40, "#ffffff", { weight: 700, spacing: 4 }) +
      text(0, 150, "500 SHEETS", 40, "#ffffff", { weight: 700, spacing: 6 });
    return g(C, C, -10, inner, `filter="${sh}"`);
  },
  "long-book": (ctx, s) =>
    s.colors
      .concat([lighten(s.colors[0], 0.25)])
      .map((c, i) => g(C - 100 + i * 100, C - 30 + i * 30, -8 + i * 7, book(ctx, 420, 860, { cover: c, label: s.label, binding: "stitch", sub: "LONG BOOK · 200 PAGES" }), `filter="${ctx.shadow()}"`))
      .join(""),
  "sticky-notes": (ctx, s) =>
    s.colors
      .map((c, i) => {
        const pos = [[-230, -200], [170, -230], [-210, 200], [200, 170], [0, 0]][i];
        const pad = `<rect x="-200" y="-200" width="400" height="400" rx="6" fill="${darken(c, 0.12)}"/><rect x="-204" y="-212" width="400" height="400" rx="6" fill="${c}"/><rect x="-204" y="-212" width="400" height="60" fill="${darken(c, 0.06)}" opacity="0.5"/>`;
        return g(C + pos[0], C + pos[1], [-8, 6, 4, -5, -2][i], pad, `filter="${ctx.shadow(12, 6, 14, 0.22)}"`);
      })
      .join(""),
  "graph-book": (ctx, s) =>
    g(C - 50, C - 30, -10, book(ctx, 600, 800, { cover: "#ffffff", pattern: "grid", label: s.label, binding: "stitch", accent: s.colors[0], sub: "" }), `filter="${ctx.shadow()}"`) +
    g(C + 70, C + 40, 5, book(ctx, 600, 800, { cover: s.colors[0], pattern: "grid", label: s.label, binding: "stitch", sub: "GRAPH · 1 MM" }), `filter="${ctx.shadow()}"`),
  "drawing-book": (ctx, s) => {
    const sh = ctx.shadow();
    const art = `<circle cx="160" cy="-170" r="70" fill="${s.colors[1]}"/><path d="M -330 260 L -120 20 L 40 180 L 140 90 L 330 260 Z" fill="${darken(s.colors[0], 0.25)}" opacity="0.7"/>`;
    return g(C, C, -5, book(ctx, 760, 900, { cover: s.colors[0], label: s.label, binding: "stitch", sub: "DRAWING BOOK · A3 · 40 SHEETS" }) + art, `filter="${sh}"`);
  },
  "craft-paper": (ctx, s) =>
    s.colors
      .map((c, i) => g(C + (i - 2.5) * 40, C + (i - 2.5) * 20, -30 + i * 11, `<rect x="-300" y="-400" width="600" height="800" rx="6" fill="${ctx.flat(c, 0.06)}"/>`, `filter="${ctx.shadow(10, 4, 12, 0.2)}"`))
      .join(""),
  journal: (ctx, s) => {
    const sh = ctx.shadow();
    const inner =
      book(ctx, 620, 860, { cover: s.colors[0], label: s.label, binding: "hard", sub: "A5 · RULED · 192 PAGES", corner: 18 }) +
      `<rect x="200" y="-430" width="36" height="860" fill="${ctx.cyl("#1d1f24", { dir: "h", gloss: 0.3 })}"/>` +
      `<path d="M -60 430 L -60 520 L -30 495 L 0 520 L 0 430 Z" fill="${s.colors[1]}"/>`;
    return g(C, C - 20, -7, inner, `filter="${sh}"`);
  },

  /* art */
  "watercolour-pans": (ctx, s) => {
    const sh = ctx.shadow();
    const cols = 6;
    const rows = Math.ceil(s.colors.length / cols);
    const pw = 108;
    const ph = 76;
    let pans = "";
    s.colors.forEach((c, i) => {
      const cx = -((cols - 1) * (pw + 14)) / 2 + (i % cols) * (pw + 14);
      const cy = -((rows - 1) * (ph + 16)) / 2 + Math.floor(i / cols) * (ph + 16) + 40;
      pans += `<rect x="${cx - pw / 2}" y="${cy - ph / 2}" width="${pw}" height="${ph}" rx="8" fill="#f3f4f6"/><rect x="${cx - pw / 2 + 7}" y="${cy - ph / 2 + 7}" width="${pw - 14}" height="${ph - 14}" rx="5" fill="${ctx.flat(c, 0.12)}"/>`;
    });
    const w = cols * (pw + 14) + 60;
    const h = rows * (ph + 16) + 120;
    const inner =
      tin(ctx, w, h, "#2f3b57") +
      `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="70" rx="18" fill="${darken("#2f3b57", 0.15)}"/>` +
      text(0, -h / 2 + 36, s.label ?? "", 40, "#ffffff", { weight: 800, italic: true }) +
      pans;
    const br = g(C + 40, C + 360, -10, brush(ctx, 620, 26, "#c0392b", "#c9ced6", "#2a2a2a", 0.8), `filter="${sh}"`);
    return g(C, C - 80, -4, inner, `filter="${sh}"`) + br;
  },
  "paint-tubes": (ctx, s) => {
    const sh = ctx.shadow(12, 6, 16, 0.24);
    const n = s.colors.length;
    return s.colors
      .map((c, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = C - 220 + col * 440;
        const y = C - ((Math.ceil(n / 2) - 1) * 150) / 2 + row * 150;
        return g(x, y, col ? -4 : 4, tube(ctx, 400, 96, c, i === 0 ? s.label?.split(" ")[0] : undefined), `filter="${sh}"`);
      })
      .join("");
  },
  "oil-pastels": (ctx, s) => {
    const sh = ctx.shadow();
    const n = Math.min(12, s.colors.length);
    let sticks = "";
    for (let i = 0; i < n; i++) {
      const x = -330 + i * 60;
      const c = s.colors[i];
      sticks += `<rect x="${x - 24}" y="-200" width="48" height="380" rx="22" fill="${ctx.cyl(c, { dir: "h", gloss: 0.3 })}"/><rect x="${x - 24}" y="-40" width="48" height="220" fill="${ctx.cyl("#f7f3ea", { dir: "h", gloss: 0.2 })}"/><rect x="${x - 24}" y="-40" width="48" height="16" fill="${c}"/>`;
    }
    const inner = `<rect x="-410" y="-280" width="820" height="560" rx="24" fill="${ctx.flat("#f3c623", 0.1)}"/><rect x="-380" y="-240" width="760" height="470" rx="14" fill="#3a2e1d" opacity="0.92"/>` + sticks + `<rect x="-410" y="230" width="820" height="50" fill="${darken("#f3c623", 0.1)}"/>` + text(0, 255, `${s.label ?? ""} OIL PASTELS · 50`, 30, "#3a2e1d", { weight: 800, spacing: 3 });
    return g(C, C, -6, inner, `filter="${sh}"`);
  },
  "colour-pencils": (ctx, s) => {
    const sh = ctx.shadow(12, 6, 16, 0.24);
    let out = "";
    const n = s.colors.length;
    s.colors.forEach((c, i) => {
      const a = -48 + (96 / (n - 1)) * i;
      out += g(C, C + 380, a, `<g transform="translate(0 -420) rotate(-90)">${pencil(ctx, 760, 46, { body: c, end: "dip", endColor: darken(c, 0.15), tip: darken(c, 0.1) })}</g>`, `filter="${sh}"`);
    });
    out += g(C, C + 330, 0, `<path d="M -330 -60 L 330 -60 L 300 200 L -300 200 Z" fill="${ctx.flat("#1e6b3a", 0.12)}"/>` + text(0, 40, s.label ?? "", 54, "#ffffff", { weight: 800 }) + text(0, 110, "CLASSIC COLOUR · 24", 28, "#d9f2e1", { weight: 700, spacing: 4 }), `filter="${sh}"`);
    return out;
  },
  "sketch-tin": (ctx, s) => {
    const sh = ctx.shadow();
    const grades = ["6B", "5B", "4B", "3B", "2B", "B", "HB", "F", "H", "2H", "3H", "4H"];
    let pencils = "";
    grades.forEach((gr, i) => {
      pencils += `<g transform="translate(0 ${-286 + i * 52})">${pencil(ctx, 820, 40, { body: "#1f4fa3", end: "dip", endColor: "#0d1b3e", label: gr })}</g>`;
    });
    const inner = tin(ctx, 940, 700, s.colors[0], 22) + pencils + `<rect x="-470" y="320" width="940" height="60" rx="18" fill="${s.colors[1]}"/>` + text(0, 350, s.label ?? "", 30, "#ffffff", { weight: 700, spacing: 3 });
    return g(C, C, -8, inner, `filter="${sh}"`);
  },
  "brush-pens": (ctx, s) => {
    const sh = ctx.shadow(12, 6, 16, 0.24);
    return s.colors
      .map((c, i) => {
        const t = i / (s.colors.length - 1) - 0.5;
        return g(C + t * 140, C + t * 640, -14, pen(ctx, 900, 56, { body: lighten(c, 0.15), cap: darken(c, 0.05), tip: "brush", ink: darken(c, 0.1), label: i === 4 ? s.label : undefined }), `filter="${sh}"`);
      })
      .join("");
  },
  brushes: (ctx, s) => {
    const sh = ctx.shadow(12, 6, 16, 0.24);
    const n = s.count ?? 5;
    let out = "";
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1) - 0.5;
      out += g(C + t * 80, C + t * 600, -22, brush(ctx, 880 - i * 30, 30 + i * 4, s.colors[0], "#c9ced6", s.colors[1], 0.7 + i * 0.12), `filter="${sh}"`);
    }
    return out;
  },
  "poster-jars": (ctx, s) => {
    const sh = ctx.shadow(10, 4, 12, 0.22);
    let out = g(C, C, 0, `<rect x="-430" y="-250" width="860" height="500" rx="30" fill="${ctx.flat("#ffffff", 0.06)}"/>` + text(0, 205, `${s.label ?? ""} POSTER COLOURS`, 30, "#3a3f4b", { weight: 800, spacing: 3 }), `filter="${sh}"`);
    s.colors.forEach((c, i) => {
      const x = C - 320 + (i % 5) * 160;
      const y = C - 95 + Math.floor(i / 5) * 165;
      out += g(x, y, 0, `<circle r="68" fill="${ctx.cyl("#eef0f3", { gloss: 0.6 })}"/><circle r="56" fill="${c}"/><circle r="56" fill="${ctx.cyl("#ffffff", { gloss: 0.5 })}" opacity="0.18"/>`, `filter="${sh}"`);
    });
    return out;
  },
  canvas: (ctx) => {
    const sh = ctx.shadow();
    const weave = ctx.id("weave");
    ctx.defs.push(`<pattern id="${weave}" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#f8f4ea"/><path d="M0 4 H8 M4 0 V8" stroke="#e5ddc9" stroke-width="1.4"/></pattern>`);
    return [0, 1, 2]
      .map((i) =>
        g(
          C - 60 + i * 60,
          C - 60 + i * 60,
          -8 + i * 6,
          `<rect x="-300" y="-380" width="600" height="760" rx="6" fill="#c9b28c"/><rect x="-290" y="-370" width="580" height="740" rx="4" fill="url(#${weave})"/>` +
            (i === 2 ? `<rect x="60" y="250" width="200" height="90" rx="10" fill="#2b4c7e"/>` + text(160, 280, "BRUSTRO", 26, "#ffffff", { weight: 800, spacing: 2 }) + text(160, 316, "8 × 10 in", 22, "#d6e2f5", { weight: 600 }) : ""),
          `filter="${sh}"`,
        ),
      )
      .join("");
  },
  charcoal: (ctx, s) => {
    const sh = ctx.shadow(10, 4, 12, 0.25);
    const n = s.count ?? 6;
    let out = "";
    for (let i = 0; i < n; i++) {
      const w = 34 + (i % 3) * 14;
      const L = 620 - (i % 2) * 120;
      out += g(C - 260 + i * 104, C + (i % 2 ? 40 : -30), -12 + i * 5, `<path d="M ${-w / 2} ${-L / 2} Q 0 ${-L / 2 - 18} ${w / 2} ${-L / 2 + 6} L ${w / 2 + 4} ${L / 2 - 10} Q 0 ${L / 2 + 14} ${-w / 2} ${L / 2} Z" fill="${ctx.cyl(s.colors[i % 2], { dir: "h", gloss: 0.18 })}"/>`, `filter="${sh}"`);
    }
    return out;
  },
  kneadable: (ctx, s) => {
    const sh = ctx.shadow();
    return (
      g(C - 150, C - 80, -6, `<rect x="-200" y="-260" width="400" height="520" rx="40" fill="${ctx.flat("#1b2238", 0.15)}"/><rect x="-170" y="-230" width="340" height="300" rx="26" fill="#9aa3b2"/>` + text(0, 150, s.label ?? "", 34, "#ffffff", { weight: 800 }) + text(0, 200, "KNEADABLE", 28, "#c9d1de", { weight: 700, spacing: 4 }), `filter="${sh}"`) +
      g(C + 220, C + 220, 0, `<path d="M -150 -40 C -120 -150 60 -160 130 -90 C 200 -20 160 110 40 130 C -80 150 -190 80 -150 -40 Z" fill="${ctx.flat(s.colors[0], 0.15)}"/>`, `filter="${sh}"`)
    );
  },

  /* school */
  "geometry-box": (ctx, s) => {
    const sh = ctx.shadow();
    const instruments =
      // protractor
      `<path d="M -330 120 A 150 150 0 0 1 -30 120 Z" fill="#dfe9f5" opacity="0.9" stroke="#9fb3cc" stroke-width="3"/>` +
      Array.from({ length: 13 }, (_, i) => {
        const a = Math.PI - (Math.PI / 12) * i;
        return `<line x1="${-180 + Math.cos(a) * 130}" y1="${120 - Math.sin(a) * 130}" x2="${-180 + Math.cos(a) * 148}" y2="${120 - Math.sin(a) * 148}" stroke="#4a5d7a" stroke-width="2"/>`;
      }).join("") +
      // compass
      `<g transform="translate(150 -40) rotate(18)"><rect x="-14" y="-230" width="28" height="60" rx="8" fill="${ctx.metal()}"/><path d="M -10 -175 L -70 200 L -56 202 L 4 -170 Z" fill="${ctx.metal()}"/><path d="M 10 -175 L 70 200 L 56 202 L -4 -170 Z" fill="${ctx.metal()}"/><rect x="50" y="150" width="22" height="70" fill="#f2c14e"/></g>` +
      // scale
      `<g transform="translate(0 210)"><rect x="-380" y="-28" width="760" height="56" rx="6" fill="#eef3f9" opacity="0.95"/>` +
      Array.from({ length: 31 }, (_, i) => `<line x1="${-360 + i * 24}" y1="-28" x2="${-360 + i * 24}" y2="${i % 5 ? -14 : -4}" stroke="#2a3a55" stroke-width="2"/>`).join("") +
      `</g>` +
      // set square
      `<path d="M 280 -200 L 380 -200 L 380 80 Z" fill="#cfe3f7" opacity="0.85" stroke="#9fb3cc" stroke-width="3"/>`;
    const inner =
      tin(ctx, 860, 640, s.colors[0], 26) +
      `<rect x="-430" y="-320" width="860" height="80" rx="26" fill="${darken(s.colors[0], 0.15)}"/>` +
      text(0, -280, (s.label ?? "").toUpperCase() + " · MATHEMATICAL DRAWING INSTRUMENTS", 26, s.colors[1], { weight: 800, spacing: 2 }) +
      instruments;
    return g(C, C, -5, inner, `filter="${sh}"`);
  },
  erasers: (ctx, s) => {
    const sh = ctx.shadow(10, 4, 12, 0.22);
    let out = "";
    for (let i = 0; i < 5; i++) {
      const x = C - 300 + (i % 3) * 300 + (i > 2 ? 150 : 0);
      const y = C - 130 + Math.floor(i / 3) * 260;
      out += g(x, y, [-10, 6, -4, 8, -6][i], `<rect x="-130" y="-80" width="260" height="160" rx="26" fill="${ctx.flat("#ffffff", 0.06)}"/><rect x="-40" y="-82" width="170" height="164" fill="${s.colors[1]}"/><rect x="-40" y="-82" width="170" height="30" fill="${s.colors[2]}"/>` + text(45, 20, s.label ?? "", 28, "#ffffff", { weight: 800 }), `filter="${sh}"`);
    }
    return out;
  },
  sharpener: (ctx, s) => {
    const sh = ctx.shadow();
    let out = "";
    for (let i = 0; i < 3; i++) {
      const c = [s.colors[0], s.colors[1], lighten(s.colors[0], 0.3)][i];
      out += g(C - 250 + i * 250, C + (i === 1 ? -80 : 60), [-8, 4, 10][i], `<rect x="-120" y="-180" width="240" height="360" rx="60" fill="${ctx.flat(c, 0.12)}"/><rect x="-120" y="-180" width="240" height="150" rx="60" fill="${darken(c, 0.12)}"/><circle cx="-45" cy="-105" r="32" fill="#2b2f38"/><circle cx="50" cy="-105" r="22" fill="#2b2f38"/><rect x="-80" y="-150" width="160" height="22" rx="4" fill="${ctx.metal()}"/><rect x="-100" y="20" width="200" height="130" rx="30" fill="${lighten(c, 0.35)}" opacity="0.5"/>`, `filter="${sh}"`);
    }
    return out;
  },
  ruler: (ctx, s) => {
    const sh = ctx.shadow();
    let ticks = "";
    for (let i = 0; i <= 300; i += 2) {
      const x = -480 + i * 3.2;
      const len = i % 10 === 0 ? 46 : i % 5 === 0 ? 32 : 20;
      ticks += `<line x1="${x}" y1="-78" x2="${x}" y2="${-78 + len}" stroke="${s.colors[1]}" stroke-width="${i % 10 === 0 ? 3 : 2}"/>`;
      if (i % 20 === 0) ticks += text(x, -10, String(i / 10), 22, s.colors[1], { weight: 700 });
    }
    const inner = `<rect x="-520" y="-90" width="1040" height="180" rx="14" fill="${s.colors[0]}" opacity="0.92"/><rect x="-520" y="-90" width="1040" height="30" fill="#ffffff" opacity="0.35"/>` + ticks + text(0, 50, s.label ?? "", 30, s.colors[1], { weight: 800, spacing: 8 });
    return g(C, C, -24, inner, `filter="${sh}"`);
  },
  "glue-stick": (ctx, s) => {
    const sh = ctx.shadow(18, 0, 22, 0.25);
    let out = "";
    for (let i = 0; i < 3; i++) {
      const inner =
        `<ellipse cx="0" cy="330" rx="120" ry="22" fill="#1b2238" opacity="0.10"/>` +
        `<rect x="-100" y="-300" width="200" height="190" rx="22" fill="${ctx.cyl(s.colors[0], { dir: "h", gloss: 0.5 })}"/>` +
        `<rect x="-100" y="-100" width="200" height="420" rx="18" fill="${ctx.cyl(s.colors[1], { dir: "h", gloss: 0.5 })}"/>` +
        `<rect x="-100" y="20" width="200" height="200" fill="${ctx.cyl(s.colors[0], { dir: "h", gloss: 0.4 })}"/>` +
        text(0, 90, s.label ?? "", 40, "#ffffff", { weight: 800, rotate: -90 }) +
        `<rect x="-100" y="280" width="200" height="40" rx="10" fill="${ctx.cyl(darken(s.colors[1], 0.08), { dir: "h" })}"/>`;
      out += g(C - 260 + i * 260, C + (i === 1 ? -30 : 20), [-4, 0, 5][i], inner, `filter="${sh}"`);
    }
    return out;
  },
  scissors: (ctx, s) => {
    const sh = ctx.shadow();
    const blade = ctx.metal();
    const inner =
      `<path d="M -40 -20 L 420 -70 Q 440 -66 430 -52 L -20 30 Z" fill="${blade}"/>` +
      `<path d="M -40 20 L 420 70 Q 440 66 430 52 L -20 -30 Z" fill="${blade}"/>` +
      `<circle cx="-10" cy="0" r="16" fill="#5b6170"/>` +
      `<g fill="${ctx.cyl(s.colors[0], { gloss: 0.4 })}"><path d="M -60 -30 C -120 -190 -340 -200 -360 -110 C -380 -20 -220 10 -60 -8 Z"/><path d="M -60 30 C -120 190 -340 200 -360 110 C -380 20 -220 -10 -60 8 Z"/></g>` +
      `<ellipse cx="-230" cy="-110" rx="90" ry="46" fill="${lighten(s.colors[0], 0.75)}" transform="rotate(8 -230 -110)"/>` +
      `<ellipse cx="-230" cy="110" rx="90" ry="46" fill="${lighten(s.colors[0], 0.75)}" transform="rotate(-8 -230 110)"/>`;
    return g(C + 20, C, -28, inner, `filter="${sh}"`);
  },
  calculator: (ctx, s) => {
    const sh = ctx.shadow();
    let keys = "";
    const colsN = 5;
    for (let r = 0; r < 7; r++)
      for (let c = 0; c < colsN; c++) {
        const x = -232 + c * 116;
        const y = -20 + r * 72;
        const fill = r < 2 ? "#4a5160" : r === 6 && c === 4 ? "#2f6fdb" : c >= 3 && r >= 2 ? "#e9ebef" : "#3a404c";
        keys += `<rect x="${x - 46}" y="${y - 24}" width="92" height="48" rx="12" fill="${ctx.flat(fill, 0.12, "v")}"/>`;
      }
    const inner =
      `<rect x="-310" y="-430" width="620" height="900" rx="56" fill="${ctx.flat(s.colors[0], 0.1)}"/>` +
      `<rect x="-260" y="-370" width="520" height="190" rx="18" fill="#2a2f38"/>` +
      `<rect x="-230" y="-345" width="460" height="140" rx="10" fill="#c7d3b8"/>` +
      text(180, -255, "3.14159", 64, "#2b3326", { weight: 600, anchor: "end", family: "'DejaVu Sans Mono', monospace" }) +
      text(-250, -140, s.label ?? "", 30, "#e7ebf2", { weight: 800, anchor: "start", spacing: 2 }) +
      `<rect x="40" y="-158" width="200" height="34" rx="6" fill="#2c3a24"/>` +
      `<g transform="translate(0 40)">${keys}</g>`;
    return g(C, C + 10, -10, inner, `filter="${sh}"`);
  },
  stapler: (ctx, s) => {
    const sh = ctx.shadow();
    const inner =
      `<rect x="-420" y="-110" width="840" height="220" rx="100" fill="${ctx.cyl("#2b2d42", { gloss: 0.3 })}"/>` +
      `<rect x="-400" y="-90" width="760" height="180" rx="86" fill="${ctx.cyl(s.colors[0], { gloss: 0.45 })}"/>` +
      `<rect x="-340" y="-30" width="560" height="60" rx="26" fill="${ctx.metal()}"/>` +
      text(-40, 0, "KANGARO", 34, "#2b2d42", { weight: 900, spacing: 6 }) +
      `<g transform="translate(140 260) rotate(8)"><rect x="-170" y="-60" width="340" height="120" rx="10" fill="${ctx.flat("#f4f1ea", 0.06)}"/>` +
      text(0, 0, "No.10 · 1000 PINS", 26, "#2b2d42", { weight: 800, spacing: 2 }) +
      `</g>`;
    return g(C, C - 60, -16, inner, `filter="${sh}"`);
  },
  "exam-pad": (ctx, s) => {
    const sh = ctx.shadow();
    let lines = "";
    for (let i = 0; i < 12; i++) lines += `<line x1="-250" y1="${-170 + i * 46}" x2="250" y2="${-170 + i * 46}" stroke="#bfd0ea" stroke-width="2"/>`;
    const inner =
      `<rect x="-340" y="-460" width="680" height="920" rx="30" fill="${ctx.flat(s.colors[0], 0.12)}"/>` +
      `<rect x="-290" y="-330" width="580" height="740" rx="6" fill="#fffdf7"/>` +
      `<line x1="-210" y1="-330" x2="-210" y2="410" stroke="#e58b84" stroke-width="2.5"/>` +
      lines +
      `<rect x="-180" y="-430" width="360" height="130" rx="22" fill="${ctx.cyl("#c9ced6", { gloss: 0.7 })}"/>` +
      `<rect x="-120" y="-400" width="240" height="40" rx="12" fill="${darken("#c9ced6", 0.2)}"/>` +
      text(0, 430, s.label ?? "", 30, s.colors[1], { weight: 800 });
    return g(C, C, -7, inner, `filter="${sh}"`);
  },
  "pencil-pouch": (ctx, s) => {
    const sh = ctx.shadow();
    const weave = ctx.id("cv");
    ctx.defs.push(`<pattern id="${weave}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${s.colors[0]}"/><path d="M0 5 H10" stroke="${darken(s.colors[0], 0.08)}" stroke-width="2"/></pattern>`);
    const inner =
      `<rect x="-460" y="-220" width="920" height="440" rx="120" fill="url(#${weave})"/>` +
      `<rect x="-460" y="-220" width="920" height="440" rx="120" fill="${ctx.cyl("#ffffff", { gloss: 0.3 })}" opacity="0.18"/>` +
      `<path d="M -400 -120 L 400 -120" stroke="#2b2d36" stroke-width="16" stroke-dasharray="6 6"/>` +
      `<rect x="330" y="-146" width="70" height="52" rx="12" fill="${ctx.metal()}"/><rect x="390" y="-136" width="90" height="30" rx="14" fill="${s.colors[1]}"/>` +
      `<rect x="-120" y="40" width="240" height="80" rx="14" fill="#fffdf7"/>` +
      text(0, 80, s.label ?? "", 40, s.colors[0], { weight: 900, spacing: 4 });
    return g(C, C, -8, inner, `filter="${sh}"`);
  },
  crayons: (ctx, s) => {
    const sh = ctx.shadow();
    let crayons = "";
    s.colors.forEach((c, i) => {
      const x = -315 + i * 70;
      crayons += `<path d="M ${x - 26} -110 L ${x - 26} -190 Q ${x} -250 ${x + 26} -190 L ${x + 26} -110 Z" fill="${ctx.cyl(c, { dir: "h", gloss: 0.3 })}"/><rect x="${x - 28}" y="-120" width="56" height="200" rx="6" fill="${ctx.cyl(c, { dir: "h", gloss: 0.25 })}"/><rect x="${x - 28}" y="-90" width="56" height="130" fill="${lighten(c, 0.55)}" opacity="0.9"/><line x1="${x - 28}" y1="-60" x2="${x + 28}" y2="-60" stroke="${c}" stroke-width="5"/>`;
    });
    const inner = crayons + `<rect x="-400" y="-20" width="800" height="380" rx="24" fill="${ctx.flat("#f5b700", 0.12)}"/><rect x="-400" y="-20" width="800" height="70" rx="20" fill="#e63946"/>` + text(0, 15, `${s.label ?? ""} WAX CRAYONS`, 34, "#ffffff", { weight: 900, spacing: 3 }) + text(0, 200, "24", 150, "#e63946", { weight: 900 }) + text(0, 300, "SHADES", 30, "#7a4b00", { weight: 800, spacing: 8 });
    return g(C, C + 40, -6, inner, `filter="${sh}"`);
  },
  "correction-tape": (ctx, s) => {
    const sh = ctx.shadow();
    const inner =
      `<path d="M -320 -160 Q -320 -240 -230 -240 L 180 -240 Q 300 -240 330 -130 L 380 60 Q 400 140 330 170 L -230 220 Q -320 228 -320 140 Z" fill="${ctx.flat(s.colors[0], 0.14)}"/>` +
      `<circle cx="-70" cy="-10" r="160" fill="${lighten(s.colors[0], 0.6)}" opacity="0.65"/><circle cx="-70" cy="-10" r="120" fill="#ffffff"/><circle cx="-70" cy="-10" r="50" fill="${lighten(s.colors[0], 0.3)}"/>` +
      `<rect x="340" y="40" width="120" height="30" rx="6" fill="#ffffff" transform="rotate(15 340 40)"/>` +
      `<g transform="translate(120 330) rotate(-4)"><rect x="-300" y="-30" width="600" height="60" fill="#ffffff" opacity="0.9"/></g>`;
    return g(C - 30, C - 40, -12, inner, `filter="${sh}"`);
  },
};

const SCALE: Record<string, number> = {
  erasers: 1.32,
  sharpener: 1.3,
  scissors: 1.3,
  kneadable: 1.22,
  rollerball: 1.12,
  "gel-pen": 1.12,
  "fountain-pen": 1.12,
  "mech-pencil": 1.18,
  stapler: 1.12,
  "correction-tape": 1.15,
  "pencil-pouch": 1.1,
  "glue-stick": 1.12,
  "poster-jars": 1.12,
  "oil-pastels": 1.12,
  "watercolour-pans": 1.1,
  ruler: 1.04,
};

export function renderProduct(spec: ArtSpec, category: string): string {
  const ctx = new Ctx();
  const draw = ARCHETYPES[spec.kind];
  if (!draw) throw new Error(`No archetype for ${spec.kind}`);
  const sc = SCALE[spec.kind] ?? 1.06;
  const body = `<g transform="translate(${C} ${C}) scale(${sc}) translate(${-C} ${-C})">${draw(ctx, spec)}</g>`;
  return wrap(ctx, body, category, spec.colors[0]);
}

/** Class-list cover: several archetypes arranged as a desk flat-lay. */
export function renderClassList(kinds: string[], tint: string, specs: Record<string, ArtSpec>): string {
  const ctx = new Ctx();
  const spots = [
    [0.3, 0.31, 0.56, -8],
    [0.73, 0.3, 0.52, 7],
    [0.29, 0.72, 0.52, 5],
    [0.72, 0.71, 0.54, -6],
    [0.52, 0.5, 0.4, 0],
  ];
  const body = kinds
    .slice(0, spots.length)
    .map((k, i) => {
      const spec = specs[k];
      if (!spec) return "";
      const inner = ARCHETYPES[spec.kind](ctx, spec);
      const [fx, fy, sc, rot] = spots[i];
      // each archetype is drawn for a 1200 canvas centred at (600,600): scale it into its spot
      return `<g transform="translate(${fx * SIZE} ${fy * SIZE}) rotate(${rot}) scale(${sc}) translate(${-C} ${-C})">${inner}</g>`;
    })
    .join("");
  const tintId = ctx.id("tint");
  ctx.defs.push(`<radialGradient id="${tintId}" cx="0.5" cy="0.5" r="0.7"><stop offset="0.55" stop-color="${tint}" stop-opacity="0"/><stop offset="1" stop-color="${tint}" stop-opacity="0.18"/></radialGradient>`);
  return wrap(ctx, `<rect width="${SIZE}" height="${SIZE}" fill="url(#${tintId})"/>` + body, "paper");
}
