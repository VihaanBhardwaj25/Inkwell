/** School supplies: calculator, geometry box, erasers, sharpener, ruler, glue, scissors, stapler … */
import * as THREE from "three";
import { slab, rbox, mesh, group, ground, flatPlane, uvRect, lathe, sweep, circleSection, polygonSection, layDown, roundedRectShape, extrudeUp } from "../lib/geo.js";
import { canvasTexture, text, roundRect, SANS, DISPLAY, MONO } from "../lib/tex.js";
import * as M from "../lib/mat.js";
import { prof, shell, seg, ribbed, fan, printTex, wrapLabel, hexPencil } from "./parts.js";
import { tray } from "./art.js";
import { makePencil } from "./writing.js";

const deg = THREE.MathUtils.degToRad;

/* ---------------------------------------------------------------- calculator */
/** Seven-segment digits, right-aligned at x with baseline y and digit height h. */
export function seg7(ctx, str, x, y, h, color) {
  const SEG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg", "-": "g" };
  const w = h * 0.5,
    t = h * 0.1,
    g = t * 0.18,
    gap = h * 0.2,
    sk = 0.1;
  const hbar = (x0, x1, yy) => {
    ctx.beginPath();
    ctx.moveTo(x0, yy);
    ctx.lineTo(x0 + t / 2, yy - t / 2);
    ctx.lineTo(x1 - t / 2, yy - t / 2);
    ctx.lineTo(x1, yy);
    ctx.lineTo(x1 - t / 2, yy + t / 2);
    ctx.lineTo(x0 + t / 2, yy + t / 2);
    ctx.closePath();
    ctx.fill();
  };
  const vbar = (xx, y0, y1) => {
    ctx.beginPath();
    ctx.moveTo(xx, y0);
    ctx.lineTo(xx + t / 2, y0 + t / 2);
    ctx.lineTo(xx + t / 2, y1 - t / 2);
    ctx.lineTo(xx, y1);
    ctx.lineTo(xx - t / 2, y1 - t / 2);
    ctx.lineTo(xx - t / 2, y0 + t / 2);
    ctx.closePath();
    ctx.fill();
  };
  ctx.save();
  ctx.fillStyle = color;
  let cx = x,
    dot = false;
  const chars = [...str];
  for (let i = chars.length - 1; i >= 0; i--) {
    const c = chars[i];
    if (c === ".") {
      dot = true;
      continue;
    }
    cx -= w + gap;
    ctx.save();
    ctx.translate(cx, y - h);
    ctx.transform(1, 0, -sk, 1, sk * h, 0);
    const s = SEG[c] || "";
    const T = t / 2,
      M2 = h / 2,
      B = h - t / 2;
    if (s.includes("a")) hbar(T + g, w - T - g, T);
    if (s.includes("g")) hbar(T + g, w - T - g, M2);
    if (s.includes("d")) hbar(T + g, w - T - g, B);
    if (s.includes("f")) vbar(T, T + g, M2 - g);
    if (s.includes("e")) vbar(T, M2 + g, B - g);
    if (s.includes("b")) vbar(w - T, T + g, M2 - g);
    if (s.includes("c")) vbar(w - T, M2 + g, B - g);
    if (dot) {
      ctx.fillRect(w + gap * 0.25, h - t, t, t);
      dot = false;
    }
    ctx.restore();
  }
  ctx.restore();
}

export function calculator(p) {
  const [bodyC, panelC] = p.art.colors;
  const W = 8.0,
    D = 15.6,
    H = 1.25;
  const k = 200; // px per cm for the face texture
  const X = (u) => u - W / 2,
    Z = (v) => v - D / 2;

  // --- key layout (u across from left, v down from the display end) -----------------
  const keys = [];
  const fn = (u, v, label, o = {}) => keys.push({ u, v, w: o.w ?? 0.9, d: o.d ?? 0.5, label, kind: o.kind ?? "fn", sec: o.sec, alpha: o.alpha });
  fn(1.05, 5.05, "SHIFT", { kind: "shift" });
  fn(2.2, 5.05, "ALPHA", { kind: "alpha" });
  fn(5.8, 5.05, "MODE", { sec: "CLR" });
  fn(6.95, 5.05, "ON", { kind: "on" });
  fn(1.05, 6.0, "x⁻¹", { sec: "x!" });
  fn(2.2, 6.0, "nCr", { sec: "nPr" });
  fn(5.8, 6.0, "Pol(", { sec: "Rec(" });
  fn(6.95, 6.0, "x³", { sec: "∛" });
  const rows = [
    [["a b/c", "d/c"], ["√", ""], ["x²", ""], ["^", "ˣ√"], ["log", "10ˣ"], ["ln", "eˣ"]],
    [["(−)", "A"], ["°'\"", "B"], ["hyp", "C"], ["sin", "sin⁻¹"], ["cos", "cos⁻¹"], ["tan", "tan⁻¹"]],
    [["RCL", "STO"], ["ENG", "←"], ["(", ""], [")", "X"], [",", "Y"], ["M+", "M−"]],
  ];
  rows.forEach((r, ri) =>
    r.forEach(([l, s], i) => fn(0.95 + i * 1.22, 7.0 + ri * 0.95, l, { sec: s, w: 0.92, d: 0.52 })),
  );
  const pad = [
    ["7", "8", "9", "DEL", "AC"],
    ["4", "5", "6", "×", "÷"],
    ["1", "2", "3", "+", "−"],
    ["0", "·", "EXP", "Ans", "="],
  ];
  const padSec = [
    ["", "", "", "INS", "OFF"],
    ["", "", "", "nPr", "Rec("],
    ["S-SUM", "S-VAR", "", "%", ""],
    ["Rnd", "Ran#", "π", "DRG▸", ""],
  ];
  pad.forEach((r, ri) =>
    r.forEach((l, i) =>
      keys.push({ u: 1.12 + i * 1.44, v: 10.05 + ri * 1.32, w: 1.18, d: 0.86, label: l, kind: l === "DEL" || l === "AC" ? "del" : "num", sec: padSec[ri][i] }),
    ),
  );

  // --- face texture: body top with the silver panel, prints and secondary legends -----
  const face = canvasTexture(W * k, D * k, (ctx, cw, ch) => {
    const P = (u) => u * k;
    ctx.fillStyle = bodyC;
    ctx.fillRect(0, 0, cw, ch);
    // fine vertical hairline texture on the lower body
    ctx.globalAlpha = 0.05;
    for (let x = 0; x < cw; x += 4) {
      ctx.fillStyle = x % 8 ? "#ffffff" : "#000000";
      ctx.fillRect(x, P(5.6), 2, ch);
    }
    ctx.globalAlpha = 1;
    // silver upper panel
    const g = ctx.createLinearGradient(0, P(0.4), 0, P(4.6));
    g.addColorStop(0, M.shade(panelC, 0.18));
    g.addColorStop(1, M.shade(panelC, -0.05));
    ctx.fillStyle = g;
    roundRect(ctx, P(0.35), P(0.35), P(W - 0.7), P(4.35), P(0.55));
    ctx.fill();
    text(ctx, "CASIO", P(0.75), P(1.05), { size: P(0.46), weight: 800, color: "#1c2a4a", spacing: P(0.05) });
    text(ctx, "fx-82MS", P(W - 0.75), P(0.98), { size: P(0.34), weight: 700, color: "#22262c", align: "right" });
    text(ctx, "S-V.P.A.M.", P(W - 0.75), P(1.32), { size: P(0.18), weight: 600, color: "#3a3f46", align: "right", spacing: P(0.02) });
    text(ctx, "2nd edition", P(0.78), P(1.32), { size: P(0.16), weight: 500, color: "#3a3f46" });
    text(ctx, "REPLAY", P(4.0), P(4.4) + P(0.25), { size: P(0.16), weight: 700, color: "#cfd4db", align: "center", spacing: P(0.02) });
    // secondary legends
    for (const key of keys) {
      if (key.sec) {
        const col = key.kind === "num" || key.kind === "del" ? "#e8c45a" : "#e8c45a";
        text(ctx, key.sec, P(key.u - key.w / 2 + 0.02), P(key.v - key.d / 2 - 0.08), { size: P(0.17), weight: 600, color: col });
      }
      if (key.alpha === undefined && key.kind === "fn" && /sin|cos|tan|°|hyp|\(−\)|RCL|ENG|\)|,/.test(key.label)) {
        const a = { "(−)": "A", "°'\"": "B", hyp: "C", sin: "D", cos: "E", tan: "F", ")": "X", ",": "Y" }[key.label];
        if (a) text(ctx, a, P(key.u + key.w / 2 - 0.02), P(key.v - key.d / 2 - 0.08), { size: P(0.17), weight: 700, color: "#e0605a", align: "right" });
      }
    }
    text(ctx, "SCIENTIFIC CALCULATOR", P(W / 2), P(D - 0.55), { size: P(0.17), weight: 600, color: "rgba(220,224,230,0.55)", align: "center", spacing: P(0.06) });
  });
  const bodyTop = M.satin("#ffffff", { rough: 0.5, clearcoat: 0.25, extra: { map: face } });
  const bodySide = M.satin(bodyC, { rough: 0.48, clearcoat: 0.2 });
  const body = mesh(slab(W, D, H, { r: 0.85, bevel: 0.32, bevelSegs: 8 }), [bodyTop, bodySide]);

  // --- display window: dark bezel + LCD
  const lcdTex = canvasTexture(6.0 * k, 2.0 * k, (ctx, cw, ch) => {
    const g = ctx.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0, "#bfc6b6");
    g.addColorStop(1, "#aab1a1");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, ch);
    const ink = "rgba(30,34,32,0.9)";
    // status indicators (only "D" lit)
    text(ctx, "S   A   M   STO  RCL   SD  REG   FIX  SCI", cw * 0.04, ch * 0.15, { size: ch * 0.07, weight: 600, color: "rgba(30,34,32,0.10)", family: MONO });
    text(ctx, "D", cw * 0.88, ch * 0.15, { size: ch * 0.08, weight: 700, color: ink, family: MONO });
    // dot-matrix input line
    text(ctx, "sin(30)+√(2)", cw * 0.04, ch * 0.42, { size: ch * 0.2, weight: 600, color: ink, family: MONO });
    // 7-segment result, right aligned
    seg7(ctx, "1.914213562", cw * 0.96, ch * 0.9, ch * 0.4, ink);
  });
  const bezel = mesh(slab(6.3, 2.55, 0.06, { r: 0.22, bevel: 0.025 }), M.plastic("#1b1e23", { rough: 0.3, clearcoat: 0.6 }));
  bezel.position.set(X(4.0), H - 0.02, Z(2.55));
  const lcd = mesh(slab(5.75, 1.92, 0.012, { r: 0.08, bevel: 0.004, bevelSegs: 1 }), [
    new THREE.MeshPhysicalMaterial({ map: lcdTex, roughness: 0.55, clearcoat: 1, clearcoatRoughness: 0.12 }),
    M.plastic("#1b1e23"),
  ]);
  lcd.position.set(X(4.0), H + 0.036, Z(2.55));
  lcd.userData.noCast = true;

  // --- keys + legends (one atlas)
  const cell = 256,
    cols = 8;
  const rowsN = Math.ceil(keys.length / cols);
  const atlas = canvasTexture(cell * cols, cell * rowsN, (ctx) => {
    keys.forEach((key, i) => {
      const cx = (i % cols) * cell + cell / 2,
        cy = Math.floor(i / cols) * cell + cell / 2;
      const col = key.kind === "shift" ? "#e8c45a" : key.kind === "alpha" ? "#e0605a" : "#f4f5f7";
      const long = key.label.length > 3;
      const size = key.kind === "num" ? (long ? 62 : 104) : long ? 54 : 74;
      text(ctx, key.label, cx, cy, { size, weight: key.kind === "num" ? 500 : 600, color: col, align: "center", baseline: "middle", maxWidth: cell * 0.9 });
    });
  });
  atlas.anisotropy = 16;
  const keyMats = {
    fn: M.plastic("#2f343c", { rough: 0.38, clearcoat: 0.45 }),
    shift: M.plastic("#2f343c", { rough: 0.38, clearcoat: 0.45 }),
    alpha: M.plastic("#2f343c", { rough: 0.38, clearcoat: 0.45 }),
    on: M.plastic("#2f343c", { rough: 0.38, clearcoat: 0.45 }),
    num: M.plastic("#454b55", { rough: 0.34, clearcoat: 0.55 }),
    del: M.plastic("#d4613f", { rough: 0.34, clearcoat: 0.55 }),
  };
  const legendMat = M.print(atlas, { rough: 0.38, clearcoat: 0.45 });
  const parts = [body, bezel, lcd];
  keys.forEach((key, i) => {
    const kh = key.kind === "num" || key.kind === "del" ? 0.26 : 0.22;
    const kmesh = mesh(rbox(key.w, kh, key.d, Math.min(key.d * 0.32, 0.16), 4), keyMats[key.kind]);
    kmesh.position.set(X(key.u), H - 0.04, Z(key.v));
    parts.push(kmesh);
    const lw = key.w * 0.92,
      ld = key.d * 0.92;
    const asp = lw / ld;
    // legend quad mapped to its atlas cell (keep aspect by cropping the cell)
    const cu = (i % cols) / cols,
      cv = 1 - (Math.floor(i / cols) + 1) / rowsN;
    const du = 1 / cols,
      dv = 1 / rowsN;
    let u0 = cu,
      u1 = cu + du,
      v0 = cv,
      v1 = cv + dv;
    if (asp > 1) {
      const h = dv / asp;
      v0 = cv + (dv - h) / 2;
      v1 = v0 + h;
    }
    const lg = uvRect(flatPlane(lw, ld), u0, v0, u1, v1);
    const leg = mesh(lg, legendMat, { pos: [X(key.u), H - 0.04 + kh + 0.002, Z(key.v)], noCast: true });
    parts.push(leg);
  });
  // replay D-pad
  const dpad = mesh(
    lathe(prof([[0, 0.24], [0.88, 0.24], [0.95, 0.16], [0.95, 0.0], [0, 0]].reverse(), 0.06, 0.05, 6), 96),
    M.metal("#c5cad1", { rough: 0.28 }),
  );
  dpad.position.set(X(4.0), H - 0.04, Z(5.5));
  const arrows = canvasTexture(512, 512, (ctx) => {
    ctx.fillStyle = "#3b4047";
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(256, 256);
      ctx.rotate((i * Math.PI) / 2);
      ctx.beginPath();
      ctx.moveTo(0, -200);
      ctx.lineTo(-32, -150);
      ctx.lineTo(32, -150);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.strokeStyle = "rgba(60,64,71,0.35)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(256, 256, 90, 0, Math.PI * 2);
    ctx.stroke();
  });
  const arr = mesh(flatPlane(1.8, 1.8), M.print(arrows, { rough: 0.3, metalness: 0 }), { pos: [X(4.0), H - 0.04 + 0.242, Z(5.5)], noCast: true });
  parts.push(dpad, arr);

  const g = group(parts);
  g.rotation.y = deg(-24);
  return { object: g };
}

void ground;
void sweep;
void circleSection;
void polygonSection;
void layDown;
void roundedRectShape;
void extrudeUp;
void shell;
void SANS;
void DISPLAY;

/* ---------------------------------------------------------------- clear drawing instruments */
const INK = "#16325c";

/** Scale print: mm ticks along the near edge, numbers, brand. */
function scaleTexture(lenCm, widthCm, o = {}) {
  const k = Math.min(130, 4096 / (lenCm + 1.5));
  return canvasTexture((lenCm + 1.5) * k, widthCm * k, (ctx, W, H) => {
    const x0 = 0.75 * k;
    ctx.fillStyle = o.ink ?? INK;
    for (let i = 0; i <= lenCm * 10; i++) {
      const L = i % 10 === 0 ? 0.55 : i % 5 === 0 ? 0.4 : 0.25;
      ctx.fillRect(x0 + i * 0.1 * k - 0.6, H - L * k, Math.max(1.2, 0.018 * k), L * k);
      if (i % 10 === 0) text(ctx, String(i / 10), x0 + i * 0.1 * k, H - 0.68 * k, { size: 0.3 * k, weight: 600, color: o.ink ?? INK, align: "center" });
    }
    if (o.inch) {
      const ip = 2.54 * k;
      for (let i = 0; i <= (lenCm / 2.54) * 16; i++) {
        const L = i % 16 === 0 ? 0.45 : i % 8 === 0 ? 0.35 : i % 4 === 0 ? 0.26 : 0.17;
        ctx.fillRect(x0 + (i / 16) * ip - 0.6, 0, Math.max(1.2, 0.016 * k), L * k);
        if (i % 16 === 0) text(ctx, String(i / 16), x0 + (i / 16) * ip, 0.75 * k, { size: 0.24 * k, weight: 600, color: o.ink ?? INK, align: "center" });
      }
    }
    if (o.brand) {
      text(ctx, o.brand, W * 0.5, H * 0.56, { size: 0.36 * k, weight: 800, color: o.ink ?? INK, align: "center", spacing: 0.04 * k });
      if (o.sub) text(ctx, o.sub, W * 0.5, H * 0.56 + 0.32 * k, { size: 0.18 * k, weight: 600, color: o.ink ?? INK, align: "center", spacing: 0.02 * k });
    }
  });
}

function clearPiece(shape, t, printMap, tint = "#eef4fb", printSize) {
  const g = extrudeUp(shape, t, { bevel: Math.min(0.03, t / 3), bevelSegs: 2 });
  const body = mesh(g, M.clear(tint, { opacity: 0.4, env: 2.4, extra: { side: THREE.DoubleSide } }));
  const parts = [body];
  if (printMap) {
    const [pw, pd, px, pz] = printSize;
    parts.push(mesh(flatPlane(pw, pd), M.print(printMap, { rough: 0.3 }), { pos: [px, t + 0.003, pz], noCast: true }));
  }
  return group(parts);
}

export function protractor(R = 5, t = 0.14) {
  const sh = new THREE.Shape();
  sh.moveTo(-R, 0.6);
  sh.absarc(0, 0.6, R, Math.PI, 0, true);
  sh.lineTo(R, 0);
  sh.lineTo(-R, 0);
  sh.closePath();
  // shape y → world −z: arc bulges toward −z (away from camera)
  const k = 120;
  const map = canvasTexture(2 * R * k, (R + 0.6) * k, (ctx, W, H) => {
    const cx = W / 2,
      cy = H - 0.6 * k;
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    for (let a = 0; a <= 180; a++) {
      const L = a % 10 === 0 ? 0.6 : a % 5 === 0 ? 0.42 : 0.25;
      const th = Math.PI - (a * Math.PI) / 180;
      ctx.lineWidth = a % 10 === 0 ? 3 : 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(th) * (R - 0.05) * k, cy - Math.sin(th) * (R - 0.05) * k);
      ctx.lineTo(cx + Math.cos(th) * (R - 0.05 - L) * k, cy - Math.sin(th) * (R - 0.05 - L) * k);
      ctx.stroke();
      if (a % 10 === 0) {
        ctx.save();
        ctx.translate(cx + Math.cos(th) * (R - 0.95) * k, cy - Math.sin(th) * (R - 0.95) * k);
        ctx.rotate(Math.PI / 2 - th);
        text(ctx, String(a), 0, 0, { size: 0.28 * k, weight: 600, color: INK, align: "center", baseline: "middle" });
        ctx.restore();
      }
    }
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 1.0 * k, Math.PI, 0);
    ctx.stroke();
    ctx.fillRect(cx - 1.5, cy - 0.5 * k, 3, 0.5 * k);
    ctx.fillRect(0.2 * k, cy - 1, W - 0.4 * k, 2);
    text(ctx, "Camlin", cx, cy - 2.2 * k, { size: 0.42 * k, weight: 800, color: INK, align: "center" });
  });
  return clearPiece(sh, t, map, "#eef4fb", [2 * R, R + 0.6, 0, -(R + 0.6) / 2 + 0.0]);
}

export function setSquare(a, b, t = 0.14) {
  // right angle at origin, legs along +x (a) and −z (b)
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.lineTo(a, 0);
  sh.lineTo(0, b);
  sh.closePath();
  const inner = new THREE.Path();
  const m = 1.4;
  const ia = a - m * (1 + a / b) - m,
    ib = b - m * (1 + b / a) - m;
  inner.moveTo(m, m);
  inner.lineTo(m + ia, m);
  inner.lineTo(m, m + ib);
  inner.closePath();
  sh.holes.push(inner);
  const k = 120;
  const map = canvasTexture(a * k, b * k, (ctx, W, H) => {
    ctx.fillStyle = INK;
    for (let i = 0; i <= Math.floor(a * 10) - 4; i++) {
      const L = i % 10 === 0 ? 0.45 : i % 5 === 0 ? 0.32 : 0.2;
      ctx.fillRect(0.15 * k + i * 0.1 * k, H - L * k, 1.6, L * k);
      if (i % 10 === 0 && i > 0) text(ctx, String(i / 10), 0.15 * k + i * 0.1 * k, H - 0.6 * k, { size: 0.24 * k, weight: 600, color: INK, align: "center" });
    }
    for (let i = 0; i <= Math.floor(b * 10) - 4; i++) {
      const L = i % 10 === 0 ? 0.45 : i % 5 === 0 ? 0.32 : 0.2;
      ctx.fillRect(0, H - 0.15 * k - i * 0.1 * k, L * k, 1.6);
    }
  });
  return clearPiece(sh, t, map, "#eef4fb", [a, b, a / 2, -b / 2]);
}

function compassLeg(len, w0, w1, mat) {
  const sh = new THREE.Shape();
  sh.moveTo(0, -w0 / 2);
  sh.lineTo(len, -w1 / 2);
  sh.lineTo(len, w1 / 2);
  sh.lineTo(0, w0 / 2);
  sh.closePath();
  return mesh(extrudeUp(sh, 0.24, { bevel: 0.06, bevelSegs: 3 }), mat);
}

export function compass(o = {}) {
  const chromeM = M.chrome();
  const parts = [];
  const L = o.len ?? 10.5;
  for (const s of [-1, 1]) {
    const leg = compassLeg(L, 0.55, 0.32, chromeM);
    leg.rotation.y = deg(s * 3.2);
    leg.position.y = s > 0 ? 0.0 : 0.26;
    parts.push(leg);
    const end = new THREE.Vector3(L, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), deg(s * 3.2));
    if (s > 0 || o.divider) {
      // needle
      const needle = layDown(group([seg(0, 0.8, 0.07, 0.045, M.steel(), 0.01, 24), mesh(lathe([[0.045, 0.8], [0.0, 1.25]], 24), M.steel())]), 0);
      needle.position.set(end.x - 0.05, (s > 0 ? 0 : 0.26) + 0.12, end.z);
      needle.rotation.y = deg(s * 3.2);
      parts.push(needle);
    } else {
      // pencil holder + short pencil
      const holder = mesh(rbox(0.9, 0.42, 0.55, 0.12, 3), chromeM, { pos: [end.x - 0.5, 0.2, end.z] });
      const pencil = layDown(group([seg(0, 2.2, 0.17, 0.17, M.lacquer("#f2c230", { rough: 0.3 }), 0.02, 24), mesh(lathe([[0.17, 2.2], [0.06, 2.9], [0.0, 3.0]], 24), M.wood())]), 0);
      pencil.position.set(end.x - 1.8, 0.22, end.z - 0.05);
      parts.push(holder, pencil);
    }
  }
  // head: hinge knob + handle
  parts.push(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.55, 48), M.plastic("#1d2026", { rough: 0.3 }), { pos: [0.2, 0.27, 0] }));
  parts.push(mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.3, 32).rotateZ(Math.PI / 2), M.plastic("#1d2026", { rough: 0.35 }), { pos: [-0.75, 0.26, 0] }));
  parts.push(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 32), M.chrome(), { pos: [0.2, 0.58, 0] }));
  return group(parts);
}

export function geometryBox(p) {
  const [blue, yellow] = p.art.colors;
  const w = 16.6,
    d = 9.6,
    h = 1.5;
  const tinOut = M.lacquer(blue, { rough: 0.28, extra: { metalness: 0.2 } });
  const tinIn = M.metal("#d8dbdf", { rough: 0.32 });
  const parts = [tray(w, d, h, 0.07, 0.45, tinOut, tinIn, { rimMat: M.metal("#dcdfe3", { rough: 0.25 }) })];
  // contents in the tin
  const c1 = compass();
  c1.position.set(-6.4, 0.07, -2.4);
  const c2 = compass({ divider: true, len: 9.8 });
  c2.position.set(-6.0, 0.07, -0.6);
  const sc = mesh(slab(16.0, 2.3, 0.18, { r: 0.15, bevel: 0.05 }), M.clear("#eef4fb", { opacity: 0.45, env: 2.4 }), { pos: [0, 0.07, 1.4] });
  const scP = mesh(flatPlane(16.0, 2.3), M.print(scaleTexture(14.5, 2.3, { brand: "Camlin" }), { rough: 0.3 }), { pos: [0, 0.07 + 0.183, 1.4], noCast: true });
  const pencil = layDown(makePencil({ art: { colors: ["#f2c230", "#151515", "#f2c230"], label: "Noris" } }, { length: 14.5 }), 0);
  pencil.position.set(-7.3, 0.07 + 0.36, 3.4);
  const eraser = mesh(rbox(2.6, 0.8, 1.6, 0.18, 4), M.rubber("#f4f4f2"), { pos: [4.8, 0.07, -2.6] });
  const sharp = mesh(rbox(1.9, 0.9, 1.3, 0.18, 4), M.plastic(yellow, { rough: 0.35 }), { pos: [5.0, 0.07, -0.6] });
  parts.push(c1, c2, sc, scP, pencil, eraser, sharp);
  const baseG = group(parts);
  // lid lying behind, printed
  const lidArt = canvasTexture(2000, Math.round((2000 * d) / w), (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, M.shade(blue, 0.1));
    g.addColorStop(1, M.shade(blue, -0.15));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // line drawing of instruments
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(W * 0.78, H * 0.95, H * 0.55, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(W * 0.56, H * 0.95);
    ctx.lineTo(W * 0.56, H * 0.2);
    ctx.lineTo(W * 0.98, H * 0.95);
    ctx.stroke();
    ctx.fillStyle = yellow;
    ctx.fillRect(0, H * 0.8, W, H * 0.06);
    text(ctx, "Camlin", W * 0.06, H * 0.3, { size: H * 0.16, weight: 800, color: "#ffffff", family: DISPLAY });
    text(ctx, p.art.label ?? "Scholar", W * 0.06, H * 0.52, { size: H * 0.17, weight: 700, color: yellow });
    text(ctx, "MATHEMATICAL DRAWING INSTRUMENTS", W * 0.06, H * 0.66, { size: H * 0.05, weight: 700, color: "rgba(255,255,255,0.9)", spacing: 5 });
  });
  const lid = mesh(slab(w + 0.12, d + 0.12, 0.55, { r: 0.5, bevel: 0.18, bevelSegs: 6 }), [M.lacquer("#ffffff", { rough: 0.26, extra: { map: lidArt, metalness: 0.15 } }), tinOut]);
  lid.position.set(-1.0, 0, -d - 1.2);
  lid.rotation.y = deg(-5);
  // protractor + set squares in front
  const pr = protractor(5);
  pr.position.set(-4.0, 0, d / 2 + 6.6);
  pr.rotation.y = deg(8);
  const s1 = setSquare(10, 10);
  s1.position.set(1.0, 0, d / 2 + 11.0);
  s1.rotation.y = deg(12);
  const s2 = setSquare(10.4, 6.0);
  s2.position.set(5.2, 0.0, d / 2 + 6.4);
  s2.rotation.y = deg(-8);
  const g = group([baseG, lid, pr, s1, s2]);
  g.rotation.y = deg(-16);
  return { object: g, view: { camera: { elev: 34 } } };
}

/* ---------------------------------------------------------------- erasers */
export function erasers(p) {
  const [white, sleeve, gold] = p.art.colors;
  const mk = (sleeved) => {
    const w = 4.2,
      h = 0.95,
      d = 1.7;
    const body = mesh(rbox(w, h, d, 0.22, 5), M.rubber(white, { rough: 0.78, sheen: 0.2 }));
    if (!sleeved) return group([body]);
    const art = canvasTexture(1024, 512, (ctx, W, H) => {
      ctx.fillStyle = sleeve;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = gold;
      ctx.fillRect(0, H * 0.08, W, H * 0.035);
      ctx.fillRect(0, H * 0.885, W, H * 0.035);
      text(ctx, p.art.label ?? "APSARA", W / 2, H * 0.48, { size: H * 0.28, weight: 800, color: gold, align: "center", spacing: 10 });
      text(ctx, "NON-DUST ERASER", W / 2, H * 0.72, { size: H * 0.11, weight: 700, color: "#ffffff", align: "center", spacing: 6 });
    });
    const sl = mesh(slab(w * 0.66, d + 0.06, h + 0.06, { r: 0.06, bevel: 0.03, bevelSegs: 2 }), [M.paper("#ffffff", { map: art, rough: 0.6 }), M.paper(sleeve, { rough: 0.6 })]);
    sl.position.y = -0.03;
    return group([body, sl]);
  };
  const items = [];
  const a = mk(true);
  a.position.set(-1.2, 0, -1.2);
  a.rotation.y = deg(4);
  const b = mk(true);
  b.position.set(-0.6, 0, 0.75);
  b.rotation.y = deg(-3);
  const c = mk(true);
  c.position.set(-0.9, 0.98, -0.2);
  c.rotation.y = deg(-12);
  const e = mk(false);
  e.position.set(3.9, 0, 2.2);
  e.rotation.y = deg(28);
  const f = mk(true);
  f.position.set(4.2, 0, -1.4);
  f.rotation.y = deg(-20);
  items.push(a, b, c, e, f);
  const g = group(items);
  g.rotation.y = deg(-14);
  return { object: g };
}

/* ---------------------------------------------------------------- sharpener */
function sharpener(c) {
  const parts = [];
  const w = 3.6,
    d = 2.5;
  const head = mesh(rbox(w, 1.15, d, 0.3, 5), M.plastic(c, { rough: 0.3, clearcoat: 0.6 }), { pos: [0, 1.45, 0] });
  const box = mesh(rbox(w - 0.05, 1.55, d - 0.05, 0.35, 5), M.clear(M.shade(c, 0.55), { opacity: 0.5, env: 2.2 }), { pos: [0, 0, 0] });
  // shavings inside
  const shav = mesh(rbox(w - 0.5, 0.6, d - 0.5, 0.25, 3), M.wood("#d9b48a", { rough: 0.9 }), { pos: [0, 0.08, 0] });
  parts.push(head, box, shav);
  // two holes on the front face (+z)
  [[-0.75, 0.42], [0.85, 0.3]].forEach(([x, r]) => {
    const cone = mesh(lathe([[0.0, -1.6], [r, 0.0]], 48), M.satin("#121316", { rough: 0.7 }));
    cone.rotation.x = Math.PI / 2;
    cone.position.set(x, 2.0, d / 2 + 0.005);
    const rim = mesh(new THREE.TorusGeometry(r, 0.05, 12, 48), M.plastic(M.shade(c, -0.15), { rough: 0.35 }), { pos: [x, 2.0, d / 2 + 0.01] });
    parts.push(cone, rim);
  });
  // blade plate + screw on top
  const blade = mesh(rbox(2.4, 0.05, 0.9, 0.03, 2), M.steel(), { pos: [0, 2.6, -0.45] });
  const screw = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 24), M.chrome(), { pos: [0.5, 2.64, -0.45] });
  parts.push(blade, screw);
  const lab = printTex(512, 256, (ctx, W, H) => text(ctx, "FABER-CASTELL", W / 2, H * 0.6, { size: H * 0.2, weight: 800, color: "rgba(255,255,255,0.92)", align: "center", spacing: 4 }));
  parts.push(mesh(new THREE.PlaneGeometry(2.6, 1.3), M.print(lab), { pos: [0, 2.35, d / 2 + 0.012], noCast: true }));
  return group(parts);
}
export function sharpeners(p) {
  const [a, b] = p.art.colors;
  const s1 = sharpener(a);
  s1.rotation.y = deg(-18);
  s1.position.set(-2.4, 0, 0.6);
  const s2 = sharpener(b);
  s2.rotation.y = deg(14);
  s2.position.set(2.2, 0, -1.0);
  const s3 = sharpener("#e76f51");
  s3.rotation.y = deg(-4);
  s3.position.set(0.3, 0, 3.6);
  void s3;
  return { object: group([s1, s2]) };
}

/* ---------------------------------------------------------------- ruler */
export function ruler(p) {
  const [tint, ink] = p.art.colors;
  const L = 31.6,
    W = 3.6,
    t = 0.28;
  const body = mesh(slab(L, W, t, { r: 0.35, bevel: 0.09, bevelSegs: 4 }), M.clear(tint, { opacity: 0.55, env: 2.4, extra: { side: THREE.DoubleSide } }));
  const map = scaleTexture(30, W, { inch: true, brand: p.art.label ?? "STAEDTLER", sub: "Mars 563 · shatterproof · 30 cm", ink });
  const pr = mesh(flatPlane(L - 0.1, W - 0.05), M.print(map, { rough: 0.25, clearcoat: 0.4 }), { pos: [0, t + 0.003, 0], noCast: true });
  const g = group([body, pr]);
  g.rotation.y = deg(-30);
  return { object: g, view: { camera: { elev: 34 } } };
}

/* ---------------------------------------------------------------- glue stick */
function glueStick(o) {
  const [red, white] = o.colors;
  const R = 1.25,
    H = 8.4;
  const parts = [];
  const map = canvasTexture(1024, 2048, (ctx, W, Hh) => {
    ctx.fillStyle = white;
    ctx.fillRect(0, 0, W, Hh);
    ctx.fillStyle = red;
    ctx.fillRect(0, Hh * 0.86, W, Hh * 0.14);
    // print facing +z: three's cylinder u=0.5 faces −z... centre the art at u≈0
    for (const cx of [0, W]) {
      ctx.save();
      ctx.translate(cx, Hh * 0.45);
      ctx.rotate(-Math.PI / 2);
      text(ctx, o.label ?? "Camlin", 0, 30, { size: 150, weight: 800, color: red, align: "center", family: DISPLAY });
      text(ctx, "GLUE STICK · 15 g", 0, 120, { size: 58, weight: 700, color: "#2b2f36", align: "center", spacing: 6 });
      ctx.restore();
    }
  });
  parts.push(mesh(new THREE.CylinderGeometry(R, R, H, 96, 1, true), M.plastic("#ffffff", { rough: 0.32, clearcoat: 0.6, extra: { map } }), { pos: [0, H / 2 + 0.6, 0] }));
  // twist base
  parts.push(ribbed(0, 0.62, R + 0.02, 18, M.plastic(red, { rough: 0.35 }), 0.03));
  parts.push(mesh(lathe(prof([[0, 0], [R * 0.9, 0], [R + 0.02, 0.15]], 0.1, 0.05), 96), M.plastic(red, { rough: 0.35 })));
  if (o.capped) {
    parts.push(mesh(lathe(prof([[R + 0.03, H + 0.3], [R + 0.08, H + 0.4], [R + 0.08, H + 2.6], [R * 0.6, H + 2.85], [0, H + 2.88]], [0, 0.05, 0.4, 0.3, 0], 0.15), 96), M.plastic(red, { rough: 0.26, clearcoat: 0.7 })));
  } else {
    parts.push(mesh(lathe(prof([[R, H + 0.55], [R * 0.86, H + 0.65], [R * 0.86, H + 1.4], [R * 0.6, H + 1.6], [0, H + 1.62]], [0, 0.05, 0.25, 0.2, 0], 0.1), 96), M.satin("#f3f1ea", { rough: 0.3, clearcoat: 0.3, extra: { sheen: 0.4 } })));
    parts.push(mesh(lathe(prof([[0, H + 0.6], [R, H + 0.6]], 0, 0.1), 96), M.plastic(white)));
  }
  return group(parts);
}
export function glueSticks(p) {
  const a = glueStick({ colors: p.art.colors, label: p.art.label, capped: true });
  a.position.set(-1.6, 0, -1.2);
  a.rotation.y = deg(20);
  const b = glueStick({ colors: p.art.colors, label: p.art.label, capped: true });
  b.position.set(1.4, 0, -2.4);
  b.rotation.y = deg(-10);
  const c = layDown(glueStick({ colors: p.art.colors, label: p.art.label, capped: false }), deg(180));
  c.rotation.y = deg(-150);
  c.position.set(4.5, 0, 2.6);
  ground(c);
  const cap = mesh(lathe(prof([[0, 0], [1.33 * 0.6, 0.02], [1.33, 0.25], [1.33, 2.5], [1.2, 2.5]], [0, 0.3, 0.4, 0.05, 0], 0.15), 96), M.plastic(p.art.colors[0], { rough: 0.26, clearcoat: 0.7 }));
  const capL = layDown(cap, 0);
  capL.rotation.y = deg(20);
  capL.position.set(-3.6, 0, 3.6);
  ground(capL);
  return { object: group([a, b, c, capL]), view: { camera: { elev: 26 } } };
}

/* ---------------------------------------------------------------- scissors */
export function scissors(p) {
  const [blue, steelC] = p.art.colors;
  const steelM = M.metal(steelC, { rough: 0.18, brushed: true });
  const plast = M.plastic(blue, { rough: 0.3, clearcoat: 0.6 });
  const half = (s) => {
    const parts = [];
    // blade (in XZ plane via shape: shape y → −z)
    const bl = new THREE.Shape();
    bl.moveTo(-0.6, 0);
    bl.lineTo(6.6, -0.02 * s);
    bl.quadraticCurveTo(7.3, 0.15 * s, 7.0, 0.55 * s);
    bl.quadraticCurveTo(4.0, 0.95 * s, 0.4, 0.75 * s);
    bl.lineTo(-0.6, 0.6 * s);
    bl.closePath();
    const blade = mesh(extrudeUp(bl, 0.12, { bevel: 0.03, bevelSegs: 2 }), steelM);
    blade.position.y = s > 0 ? 0.42 : 0.3;
    parts.push(blade);
    // handle loop
    const outer = new THREE.Shape();
    outer.absellipse(-3.2, -0.9 * s, 2.0, 1.25, 0, Math.PI * 2, false, 0);
    const hole = new THREE.Path();
    hole.absellipse(-3.25, -0.95 * s, 1.35, 0.72, 0, Math.PI * 2, true, 0);
    outer.holes.push(hole);
    const loop = mesh(extrudeUp(outer, 0.62, { bevel: 0.22, bevelSegs: 6, curveSegs: 48 }), plast);
    const neckS = new THREE.Shape();
    neckS.moveTo(-1.6, -0.15 * s);
    neckS.lineTo(0.5, 0.0);
    neckS.lineTo(0.5, 0.7 * s);
    neckS.lineTo(-1.4, 0.55 * s - 0.9 * s);
    neckS.closePath();
    const neck = mesh(extrudeUp(neckS, 0.5, { bevel: 0.18, bevelSegs: 5 }), plast, { pos: [0, 0.06, 0] });
    loop.position.y = s > 0 ? 0.1 : 0.0;
    neck.position.y = s > 0 ? 0.16 : 0.06;
    parts.push(loop, neck);
    const g = group(parts);
    g.rotation.y = deg(s * 7);
    return g;
  };
  const pivot = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.7, 32), M.chrome(), { pos: [0, 0.3, 0] });
  const lab = printTex(512, 128, (ctx, W, H) => text(ctx, "KOKUYO", W / 2, H * 0.7, { size: H * 0.6, weight: 800, color: "rgba(255,255,255,0.9)", align: "center", spacing: 8 }));
  const g = group([half(1), half(-1), pivot]);
  const tag = mesh(flatPlane(1.6, 0.4), M.print(lab), { pos: [-3.25, 0.84, 1.4], noCast: true });
  tag.rotation.y = deg(-7);
  void tag;
  g.rotation.y = deg(-32);
  return { object: g, view: { camera: { elev: 34 } } };
}

/* ---------------------------------------------------------------- stapler */
function sideExtrude(pts, width, mat, bevel = 0.15) {
  const sh = new THREE.Shape();
  sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: width - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 5, curveSegments: 24 });
  g.translate(0, 0, -(width - 2 * bevel) / 2);
  return mesh(g, mat);
}
import { fillet as filletPts } from "../lib/geo.js";
export function stapler(p) {
  const [red, dark] = p.art.colors;
  const W = 2.5;
  const base = sideExtrude(filletPts([[0, 0], [10.2, 0], [10.4, 0.5], [9.8, 0.75], [0.6, 0.75], [0, 0.6]], 0.25, 6), W, M.plastic(dark, { rough: 0.35, clearcoat: 0.4 }), 0.12);
  const anvil = mesh(rbox(1.6, 0.06, 1.4, 0.03, 2), M.chrome(), { pos: [8.9, 0.74, 0] });
  const top = sideExtrude(
    filletPts([[0.4, 1.05], [10.0, 1.05], [10.5, 1.35], [10.2, 1.95], [6.0, 2.55], [1.2, 2.45], [0.2, 1.9]], [0, 0.2, 0.3, 0.4, 1.6, 0.8, 0.6], 8),
    W + 0.1,
    M.plastic(red, { rough: 0.24, clearcoat: 0.8, ccRough: 0.05 }),
    0.2,
  );
  const mag = sideExtrude([[0.8, 0.82], [9.9, 0.82], [9.9, 1.08], [0.8, 1.08]], W - 0.3, M.metal("#c9ccd1", { rough: 0.25 }), 0.03);
  const hinge = mesh(new THREE.CylinderGeometry(0.25, 0.25, W + 0.16, 32).rotateX(Math.PI / 2), M.chrome(), { pos: [0.75, 1.05, 0] });
  const lab = printTex(1024, 256, (ctx, Wc, H) => {
    text(ctx, "KANGARO", Wc * 0.5, H * 0.62, { size: H * 0.5, weight: 800, color: "#ffffff", align: "center", spacing: 10 });
  });
  const logo = mesh(new THREE.PlaneGeometry(3.2, 0.8), M.print(lab, { rough: 0.3 }), { pos: [5.0, 1.8, (W + 0.1) / 2 + 0.003], noCast: true });
  const stap = group([base, anvil, top, mag, hinge, logo]);
  stap.position.x = -5.2;
  stap.rotation.y = deg(-28);
  // box of No.10 staples
  const boxArt = canvasTexture(1024, 512, (ctx, Wc, H) => {
    ctx.fillStyle = "#f4f4f2";
    ctx.fillRect(0, 0, Wc, H);
    ctx.fillStyle = red;
    ctx.fillRect(0, 0, Wc, H * 0.42);
    text(ctx, "KANGARO", Wc * 0.08, H * 0.3, { size: H * 0.2, weight: 800, color: "#fff", spacing: 6 });
    text(ctx, "No.10", Wc * 0.08, H * 0.7, { size: H * 0.22, weight: 800, color: dark });
    text(ctx, "1000 STAPLES", Wc * 0.08, H * 0.88, { size: H * 0.1, weight: 700, color: "#555", spacing: 4 });
  });
  const box = mesh(slab(5.2, 2.6, 1.1, { r: 0.08, bevel: 0.04, bevelSegs: 2 }), [M.coated("#ffffff", { map: boxArt, rough: 0.5 }), M.coated(red, { rough: 0.5 })], { pos: [2.2, 0, 4.2] });
  box.rotation.y = deg(18);
  const g = group([stap, box]);
  return { object: g, view: { camera: { elev: 28 } } };
}

/* ---------------------------------------------------------------- pencil pouch */
export function pencilPouch(p) {
  const [teal, zipC] = p.art.colors;
  const L = 21,
    A = 4.4,
    B = 2.3;
  const r = (k) => k;
  void r;
  const rows = 120,
    segs = 96;
  const pos = [],
    uv = [],
    idx = [];
  const hAt = (x) => {
    const t = Math.min(1, Math.abs(x) / (L / 2));
    return B * Math.pow(Math.max(0, 1 - Math.pow(t, 8)), 0.45) + 0.12;
  };
  const wAt = (x) => {
    const t = Math.min(1, Math.abs(x) / (L / 2));
    return A * (1 - 0.06 * t * t);
  };
  for (let j = 0; j <= rows; j++) {
    const x = -L / 2 + (j / rows) * L;
    const a = wAt(x),
      b = hAt(x);
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2;
      const c = Math.cos(th),
        s = Math.sin(th);
      // superellipse section, flatter on the bottom
      const e = 0.7;
      const sx = Math.sign(c) * Math.pow(Math.abs(c), e),
        sy = Math.sign(s) * Math.pow(Math.abs(s), e);
      let y = sy * b;
      if (y < 0) y *= 0.45;
      pos.push(x, y + b * 0.45 + 0.02, sx * a);
      uv.push(j / rows, i / segs);
    }
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < segs; i++) {
      const a = j * (segs + 1) + i,
        b = a + 1,
        c = a + segs + 1,
        d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const rr = (() => {
    let s = 5;
    return () => ((s = (s * 16807) % 2147483647) / 2147483647);
  })();
  const weave = canvasTexture(1024, 1024, (ctx, W, H) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 4) {
      ctx.fillStyle = `rgba(255,255,255,${0.15 + rr() * 0.15})`;
      ctx.fillRect(0, y, W, 2);
    }
    for (let x = 0; x < W; x += 4) {
      ctx.fillStyle = `rgba(0,0,0,${0.12 + rr() * 0.12})`;
      ctx.fillRect(x, 0, 2, H);
    }
  }, { data: true });
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  weave.repeat.set(14, 10);
  const body = mesh(g, M.fabric(teal, { bumpMap: weave, bumpScale: 1.2 }));
  // zipper along the top
  const zr = 60;
  const zpos = [],
    zuv = [],
    zidx = [];
  for (let j = 0; j <= zr; j++) {
    const x = -L / 2 + 0.8 + (j / zr) * (L - 1.6);
    const y = hAt(x) * 1.45 + 0.02 + 0.015;
    for (const s of [-1, 1]) {
      zpos.push(x, y - 0.06 * (s * s) + 0.03, s * 0.42);
      zuv.push(j / zr, (s + 1) / 2);
    }
  }
  for (let j = 0; j < zr; j++) {
    const a = j * 2;
    zidx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const zg = new THREE.BufferGeometry();
  zg.setAttribute("position", new THREE.Float32BufferAttribute(zpos, 3));
  zg.setAttribute("uv", new THREE.Float32BufferAttribute(zuv, 2));
  zg.setIndex(zidx);
  zg.computeVertexNormals();
  const teeth = canvasTexture(4096, 128, (ctx, W, H) => {
    ctx.fillStyle = M.shade(zipC, -0.25);
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = zipC;
    ctx.fillRect(0, 0, W, H * 0.3);
    ctx.fillRect(0, H * 0.7, W, H * 0.3);
    ctx.fillStyle = "#e9eaec";
    for (let x = 0; x < W; x += 16) {
      ctx.fillRect(x, H * 0.3, 9, H * 0.22);
      ctx.fillRect(x + 8, H * 0.48, 9, H * 0.22);
    }
  });
  const zip = mesh(zg, M.satin("#ffffff", { rough: 0.45, extra: { map: teeth, side: THREE.DoubleSide } }));
  // slider + pull tab
  const zx = L / 2 - 3.0;
  const zy = hAt(zx) * 1.45 + 0.05;
  const slider = mesh(rbox(1.2, 0.35, 0.95, 0.15, 3), M.metal("#cfd2d6", { rough: 0.25 }), { pos: [zx, zy, 0] });
  const tab = mesh(rbox(2.4, 0.12, 0.7, 0.3, 4), M.metal("#d8dade", { rough: 0.22 }), { pos: [zx + 1.6, zy - 0.05, 0.1] });
  tab.rotation.z = deg(-6);
  const pull = mesh(rbox(3.0, 0.08, 0.5, 0.2, 3), M.fabric(zipC), { pos: [zx + 3.0, zy - 0.25, 0.15] });
  pull.rotation.z = deg(-12);
  // woven label on the front
  const lab = canvasTexture(512, 256, (ctx, W, H) => {
    ctx.fillStyle = zipC;
    ctx.fillRect(0, 0, W, H);
    text(ctx, p.art.label ?? "DOMS", W / 2, H * 0.68, { size: H * 0.5, weight: 800, color: "#ffffff", align: "center", spacing: 12 });
  });
  const labM = mesh(rbox(2.8, 1.3, 0.06, 0.05, 2), [M.fabric(zipC), M.fabric(zipC), M.fabric(zipC), M.fabric(zipC), M.fabric("#ffffff", { extra: { map: lab } }), M.fabric(zipC)]);
  labM.position.set(-L / 2 + 4.2, B * 0.55, wAt(-L / 2 + 4.2) * 0.985);
  labM.rotation.x = deg(-14);
  const gg = group([body, zip, slider, tab, pull, labM]);
  gg.rotation.y = deg(-24);
  return { object: gg };
}

/* ---------------------------------------------------------------- crayons */
function crayon(c, label) {
  const R = 0.48,
    L = 9.2;
  const wrap = canvasTexture(1024, 512, (ctx, W, H) => {
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, W, H);
    const ink = M.luminance(c) > 0.4 ? "#1d1f22" : "#ffffff";
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(W * 0.04, 0, W * 0.015, H);
    ctx.fillRect(W * 0.94, 0, W * 0.015, H);
    ctx.globalAlpha = 1;
    text(ctx, label, W * 0.14, H * 0.71, { size: H * 0.13, weight: 800, color: ink });
    text(ctx, "WAX CRAYONS", W * 0.45, H * 0.71, { size: H * 0.085, weight: 700, color: ink, spacing: 4 });
  });
  const wax = M.paint(c, { rough: 0.38, clearcoat: 0.25 });
  const stick = mesh(lathe(prof([[0, 0], [R * 0.85, 0], [R, 0.15], [R, L - 1.5], [R * 0.45, L - 0.15], [R * 0.3, L], [0, L]], [0, 0.1, 0.03, 0.05, 0.08, 0.05, 0], 0.2), 64), wax);
  const paper = mesh(lathe(prof([[R + 0.012, 0.8], [R + 0.012, L - 2.0]], 0, 0.3), 96, { uvSwap: true }), M.paper("#ffffff", { map: wrap, rough: 0.75 }));
  return group([stick, paper]);
}
export function crayons(p) {
  const cols = p.art.colors;
  const cs = cols.slice(0, 10).map((c) => crayon(c, p.art.label ?? "Camlin"));
  const obj = fan(cs, { gap: 1.08, dTheta: 3.0, stagger: [0, 0.8, 0.3, 1.1, 0.5, 0.9, 0.2, 1.2, 0.6, 0.4], yaw: 30 });
  ground(obj);
  return { object: obj };
}

/* ---------------------------------------------------------------- correction tape */
function correctionTape(c, white) {
  const sh = new THREE.Shape();
  // side-sweep body outline (plan view)
  const pts = filletPts(
    [
      [-4.2, -1.9],
      [2.4, -1.9],
      [4.6, -0.6],
      [5.4, -0.25],
      [5.4, 0.25],
      [4.6, 0.6],
      [2.4, 1.9],
      [-4.2, 1.9],
    ].concat([[-4.2, -1.9]]),
    [0, 1.4, 1.0, 0.2, 0.2, 1.0, 1.4, 1.6, 0],
    10,
  );
  sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  const body = mesh(extrudeUp(sh, 1.55, { bevel: 0.38, bevelSegs: 8, curveSegs: 32 }), M.plastic(c, { rough: 0.26, clearcoat: 0.8, ccRough: 0.05 }));
  // window showing the tape reel
  const reel = mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.3, 64), M.satin(white, { rough: 0.5 }), { pos: [-1.6, 1.42, 0] });
  const reelHub = mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.33, 48), M.plastic(M.shade(c, -0.2), { rough: 0.4 }), { pos: [-1.6, 1.43, 0] });
  const win = mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.06, 64), M.clear("#ffffff", { opacity: 0.28, env: 2.6 }), { pos: [-1.6, 1.58, 0] });
  const ring = mesh(new THREE.TorusGeometry(1.6, 0.06, 12, 64).rotateX(Math.PI / 2), M.plastic(M.shade(c, -0.2)), { pos: [-1.6, 1.58, 0] });
  // tip with white tape
  const tip = mesh(rbox(1.0, 0.9, 0.8, 0.2, 3), M.satin("#f2f2f0", { rough: 0.35 }), { pos: [5.55, 0.33, 0] });
  const tape = mesh(rbox(1.25, 0.04, 0.55, 0.02, 2), M.satin("#ffffff", { rough: 0.6 }), { pos: [5.6, 0.12, 0] });
  const lab = printTex(1024, 256, (ctx, W, H) => {
    text(ctx, "KOKUYO", W * 0.0, H * 0.62, { size: H * 0.46, weight: 800, color: "rgba(255,255,255,0.95)", spacing: 10 });
    text(ctx, "5 mm × 6 m", W * 0.62, H * 0.62, { size: H * 0.3, weight: 600, color: "rgba(255,255,255,0.85)" });
  });
  const labM = mesh(flatPlane(4.0, 1.0), M.print(lab, { rough: 0.3 }), { pos: [2.1, 1.553, 0.05], noCast: true });
  return group([body, reel, reelHub, win, ring, tip, tape, labM]);
}
export function correctionTapes(p) {
  const [c, white] = p.art.colors;
  const a = correctionTape(c, white);
  a.rotation.y = deg(-28);
  a.position.set(0.5, 0, 1.4);
  const b = correctionTape(M.shade(c, 0.35), white);
  b.rotation.y = deg(-8);
  b.position.set(-1.2, 0, -3.6);
  return { object: group([a, b]), view: { camera: { elev: 32 } } };
}
