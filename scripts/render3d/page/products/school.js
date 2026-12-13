/** School supplies: calculator, geometry box, erasers, sharpener, ruler, glue, scissors, stapler … */
import * as THREE from "three";
import { slab, rbox, mesh, group, ground, flatPlane, uvRect, lathe, sweep, circleSection, polygonSection, layDown, roundedRectShape, extrudeUp } from "../lib/geo.js";
import { canvasTexture, text, roundRect, SANS, DISPLAY, MONO } from "../lib/tex.js";
import * as M from "../lib/mat.js";
import { prof, shell } from "./parts.js";

const deg = THREE.MathUtils.degToRad;

/* ---------------------------------------------------------------- calculator */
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
    g.addColorStop(0, "#b9c0b0");
    g.addColorStop(1, "#a7ae9e");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, ch);
    const ink = "rgba(28,32,30,0.92)";
    text(ctx, "S  A  M  STO RCL  SD REG  FIX SCI  Rad", cw * 0.03, ch * 0.16, { size: ch * 0.075, weight: 600, color: "rgba(28,32,30,0.22)", family: MONO });
    text(ctx, "D", cw * 0.84, ch * 0.16, { size: ch * 0.09, weight: 700, color: ink, family: MONO });
    text(ctx, "sin(30)+√2", cw * 0.05, ch * 0.4, { size: ch * 0.18, weight: 500, color: ink, family: MONO });
    text(ctx, "1.914213562", cw * 0.95, ch * 0.88, { size: ch * 0.38, weight: 400, color: ink, align: "right", family: MONO, spacing: ch * 0.01 });
  });
  const bezel = mesh(slab(6.3, 2.55, 0.06, { r: 0.22, bevel: 0.025 }), M.plastic("#1b1e23", { rough: 0.3, clearcoat: 0.6 }));
  bezel.position.set(X(4.0), H - 0.02, Z(2.55));
  const lcd = mesh(slab(5.75, 1.92, 0.04, { r: 0.08, bevel: 0.01, bevelSegs: 2 }), [
    new THREE.MeshPhysicalMaterial({ map: lcdTex, roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.03 }),
    M.plastic("#1b1e23"),
  ]);
  lcd.position.set(X(4.0), H + 0.0, Z(2.55));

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
