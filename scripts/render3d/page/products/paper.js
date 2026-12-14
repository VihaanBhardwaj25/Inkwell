/** Paper products: notebooks, pads, reams, sticky notes, craft paper, journals. */
import * as THREE from "three";
import { slab, extrudeUp, roundedRectShape, rbox, mesh, group, ground, flatPlane, fillet } from "../lib/geo.js";
import { canvasTexture, text, roundRect, paperEdgeTexture, rng, SANS, DISPLAY, SERIF } from "../lib/tex.js";
import * as M from "../lib/mat.js";
import { shell } from "./parts.js";

const deg = THREE.MathUtils.degToRad;
const PX = 90; // texture pixels per cm for covers

/** Cover texture: draw(ctx, W, H, k) with k = px per cm. Canvas top = far (head) edge. */
export function coverTex(w, d, draw, ppc = PX) {
  const k = Math.min(ppc, 4096 / Math.max(w, d));
  return canvasTexture(w * k, d * k, (ctx, W, H) => draw(ctx, W, H, k));
}

function edgeMat(o = {}) {
  const t = paperEdgeTexture({ lines: o.lines ?? 46, base: o.base ?? "#f5f4ef", seed: o.seed ?? 3 });
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(4, 1);
  return M.paper("#ffffff", { map: t, bumpMap: t, bumpScale: 0.35, rough: 0.95 });
}

/**
 * Generic book / notebook / pad. Spine along the left (−x) edge, head at −z.
 * Returns a group with its base at y = 0, centred on x/z.
 */
export function book(o) {
  const {
    w,
    d,
    t, // page block thickness
    coverT = 0.035,
    cover, // material for the top cover's top face
    coverSide, // material for cover edges / bottom
    back, // material of back cover (default coverSide)
    overhang = 0.0,
    radius = 0.3,
    pageColor = "#f6f5f0",
    spine = "tape",
    spineColor = "#333",
    spineW = 1.1,
  } = o;
  const parts = [];
  const pw = w - overhang - (o.inset ?? 0.06),
    pd = d - 2 * overhang - (o.inset ?? 0.06) * 2;
  const backMat = back ?? coverSide;
  // back cover
  parts.push(mesh(slab(w, d, coverT, { r: radius, bevel: coverT * 0.45 }), [backMat, backMat]));
  // page block
  const pageTop = M.paper(pageColor, { rough: 0.9 });
  const block = mesh(slab(pw, pd, t, { r: Math.max(0.05, radius - overhang), bevel: 0.02, bevelSegs: 2 }), [pageTop, edgeMat({ base: pageColor, lines: o.lines })]);
  block.position.set((w - pw) / 2 - (o.inset ?? 0.06) * 0 + (spine === "hard" ? -0.0 : 0), coverT, 0);
  if (spine !== "hard") block.position.x = (w - pw) / 2 - 0.001;
  else block.position.x = 0.04;
  parts.push(block);
  // top cover
  const top = mesh(slab(w, d, coverT, { r: radius, bevel: coverT * 0.45 }), [cover, coverSide]);
  top.position.y = coverT + t;
  parts.push(top);
  const H = coverT * 2 + t;
  if (spine === "tape") {
    // cloth binding tape wrapping the spine
    const sh = new THREE.Shape();
    const x0 = -w / 2 - 0.035,
      x1 = -w / 2 + spineW,
      y0 = -0.012,
      y1 = H + 0.012,
      R = (y1 - y0) / 2;
    sh.moveTo(x1, y0);
    sh.lineTo(x1, y1);
    sh.lineTo(x0 + R, y1);
    sh.absarc(x0 + R, y0 + R, R, Math.PI / 2, (Math.PI * 3) / 2, false);
    sh.lineTo(x1, y0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: d - 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 24 });
    g.translate(0, 0, -(d - 0.02) / 2);
    const tapeMat = o.spineMat ?? M.fabric(spineColor, { extra: { roughness: 0.85 } });
    parts.push(mesh(g, tapeMat));
  }
  if (spine === "staple") {
    // saddle stitched: two staples visible on the spine fold
    const fold = mesh(rbox(0.3, H, d, H / 2.2, 4, true), coverSide);
    fold.position.set(-w / 2 + 0.12, 0, 0);
    parts.push(fold);
  }
  const g = group(parts);
  g.userData.height = H;
  return g;
}

/* ---------------------------------------------------------------- cover artwork */
function grad(ctx, W, H, c, amt = 0.1) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, M.shade(c, amt));
  g.addColorStop(1, M.shade(c, -amt * 0.6));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function nameLabel(ctx, x, y, w, h, k, fields, o = {}) {
  ctx.save();
  ctx.fillStyle = o.bg ?? "rgba(255,255,255,0.97)";
  roundRect(ctx, x, y, w, h, 0.35 * k);
  ctx.fill();
  const n = fields.length;
  for (let i = 0; i < n; i++) {
    const yy = y + (h / (n + 0.3)) * (i + 1);
    text(ctx, fields[i], x + 0.45 * k, yy, { size: 0.32 * k, weight: 700, color: o.ink ?? "#6e747d", spacing: 0.05 * k });
    ctx.fillStyle = o.line ?? "#c3c8cf";
    ctx.fillRect(x + 0.45 * k + 2.0 * k, yy + 0.05 * k, w - 2.9 * k, Math.max(2, 0.025 * k));
  }
  ctx.restore();
}

function classmateArt(c, label, sub) {
  return (ctx, W, H, k) => {
    grad(ctx, W, H, c, 0.05);
    // large soft arcs (premium, abstract)
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = "#ffffff";
    for (let i = 0; i < 9; i++) {
      ctx.lineWidth = (0.18 + i * 0.03) * k;
      ctx.beginPath();
      ctx.arc(W * 1.05, H * 1.02, (4 + i * 2.1) * k, Math.PI, Math.PI * 1.5);
      ctx.stroke();
    }
    ctx.restore();
    text(ctx, label ?? "classmate", 1.3 * k, 2.9 * k, { size: 1.9 * k, weight: 800, color: "#ffffff", spacing: -0.04 * k });
    text(ctx, "NOTEBOOK", 1.35 * k, 3.75 * k, { size: 0.42 * k, weight: 600, color: "rgba(255,255,255,0.85)", spacing: 0.18 * k });
    nameLabel(ctx, 1.3 * k, H - 7.6 * k, W - 2.6 * k, 4.6 * k, k, ["NAME", "SUBJECT", "CLASS", "SCHOOL"]);
    text(ctx, sub ?? "Single Line · 172 Pages", W - 1.3 * k, H - 1.3 * k, { size: 0.42 * k, weight: 600, color: "rgba(255,255,255,0.9)", align: "right" });
  };
}

/* ---------------------------------------------------------------- builders */
export function notebookStack(p, opt = {}) {
  const cols = p.art.colors;
  const w = 18,
    d = 24,
    t = 0.62;
  const items = [];
  const order = [cols[2] ?? cols[0], cols[1] ?? cols[0], cols[0]].slice(3 - (opt.n ?? 3));
  const offs0 = [
    [0.9, 0.5, -7],
    [-0.5, -0.2, 5],
    [0.15, 0.25, -1.5],
  ];
  const offs = offs0.slice(3 - order.length);
  let y = 0;
  order.forEach((c, i) => {
    const art = coverTex(w, d, classmateArt(c, p.art.label));
    const nb = book({
      w,
      d,
      t,
      cover: M.coated("#ffffff", { map: art, rough: 0.4, clearcoat: 0.35, ccRough: 0.12 }),
      coverSide: M.coated(c, { rough: 0.4 }),
      spineColor: M.shade(c, -0.35),
      spineMat: M.coated(M.shade(c, -0.3), { rough: 0.5, clearcoat: 0.3 }),
    });
    nb.position.set(offs[i][0], y, offs[i][1]);
    nb.rotation.y = deg(offs[i][2]);
    y += nb.userData.height + 0.002;
    items.push(nb);
  });
  const g = group(items);
  g.rotation.y = deg(-24);
  return { object: g };
}

function campusArt(c) {
  return (ctx, W, H, k) => {
    ctx.fillStyle = "#fbfbf9";
    ctx.fillRect(0, 0, W, H);
    // coloured band with logotype
    ctx.fillStyle = c;
    ctx.fillRect(0, 2.0 * k, W, 0.18 * k);
    text(ctx, "Campus", 2.2 * k, 4.6 * k, { size: 2.1 * k, weight: 700, color: c, family: DISPLAY, spacing: -0.03 * k });
    text(ctx, "KOKUYO", 2.25 * k, 5.6 * k, { size: 0.42 * k, weight: 700, color: "#3a3f47", spacing: 0.25 * k });
    text(ctx, "B5 · Dot-ruled lines · 80 sheets", W - 1.4 * k, 5.6 * k, { size: 0.38 * k, weight: 500, color: "#6a707a", align: "right" });
    // dotted guide rows for title
    for (let r = 0; r < 4; r++) {
      const yy = H - (8.8 - r * 1.6) * k;
      ctx.fillStyle = "#c9ced6";
      ctx.fillRect(2.2 * k, yy, W - 4.4 * k, Math.max(2, 0.03 * k));
      for (let x = 2.2 * k; x < W - 2.2 * k; x += 0.9 * k) {
        ctx.beginPath();
        ctx.arc(x, yy - 0.45 * k, 0.045 * k, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = c;
    ctx.fillRect(0, H - 1.6 * k, W, 1.6 * k);
    text(ctx, "Dot-ruled lines  ·  B5  ·  6 mm", 2.2 * k, H - 0.62 * k, { size: 0.42 * k, weight: 600, color: "#ffffff", spacing: 0.04 * k });
    text(ctx, "No.", 2.2 * k, H - 9.4 * k, { size: 0.4 * k, weight: 600, color: "#8a8f98" });
    text(ctx, "Date", W / 2, H - 9.4 * k, { size: 0.4 * k, weight: 600, color: "#8a8f98" });
  };
}

export function notebook(p) {
  const [c, bg] = p.art.colors;
  const w = 17.9,
    d = 25.2,
    t = 0.5;
  const mk = (rot, pos) => {
    const nb = book({
      w,
      d,
      t,
      cover: M.coated("#ffffff", { map: coverTex(w, d, campusArt(c)), rough: 0.55, clearcoat: 0.25, ccRough: 0.3 }),
      coverSide: M.coated(bg ?? "#ffffff", { rough: 0.55 }),
      spineMat: M.fabric(c),
      spineW: 1.3,
    });
    nb.rotation.y = deg(rot);
    nb.position.set(...pos);
    return nb;
  };
  const a = mk(-6, [1.2, 0, 0.6]);
  const b = mk(4, [-0.4, a.userData.height + 0.002, -0.3]);
  const g = group([a, b]);
  g.rotation.y = deg(-22);
  return { object: g };
}

/** Double-wire spiral along the left edge. */
function spiralWire(d, H, opts = {}) {
  const n = opts.loops ?? Math.round(d / 0.85);
  const r = H / 2 + 0.22;
  const mat = opts.mat ?? M.metal(opts.color ?? "#2a2d33", { rough: 0.3 });
  const parts = [];
  const tubeGeo = (() => {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = -Math.PI * 0.62 + (i / 40) * Math.PI * 1.24; // C-shaped loop through holes
      pts.push(new THREE.Vector3(-Math.cos(a) * r, Math.sin(a) * r, 0));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 48, opts.wire ?? 0.045, 10, false);
  })();
  for (let i = 0; i < n; i++) {
    const z = -d / 2 + 0.7 + (i * (d - 1.4)) / (n - 1);
    for (const dz of opts.double === false ? [0] : [-0.09, 0.09]) {
      const m = mesh(tubeGeo, mat);
      m.position.set(opts.x ?? 0, H / 2, z + dz);
      m.rotation.y = deg(dz > 0 ? 4 : -4);
      parts.push(m);
    }
  }
  tubeGeo.userData.shared = true;
  return group(parts);
}

/** Punched holes along an edge, drawn into a cover texture. */
function punchHoles(ctx, W, H, k, n, alongX = false) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < n; i++) {
    const t = 0.7 * k + (i * ((alongX ? W : H) - 1.4 * k)) / (n - 1);
    ctx.beginPath();
    if (alongX) ctx.roundRect(t - 0.17 * k, 0.45 * k, 0.34 * k, 0.4 * k, 0.08 * k);
    else ctx.roundRect(0.45 * k, t - 0.17 * k, 0.4 * k, 0.34 * k, 0.08 * k);
    ctx.fill();
  }
  ctx.restore();
}

export function spiral(p) {
  const [c, ink] = p.art.colors;
  const w = 21.8,
    d = 29.7,
    t = 1.5;
  const loops = 34;
  const art = coverTex(w, d, (ctx, W, H, k) => {
    grad(ctx, W, H, c, 0.08);
    // bold diagonal colour block
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(W * 0.45, H);
    ctx.lineTo(W, H * 0.52);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.moveTo(W * 0.3, H);
    ctx.lineTo(W, H * 0.38);
    ctx.lineTo(W, H * 0.45);
    ctx.lineTo(W * 0.38, H);
    ctx.closePath();
    ctx.fill();
    text(ctx, "classmate", 2.2 * k, 3.4 * k, { size: 1.2 * k, weight: 800, color: "#ffffff" });
    text(ctx, p.art.label ?? "PULSE", 2.15 * k, 7.6 * k, { size: 3.6 * k, weight: 800, color: "#ffffff", family: DISPLAY, spacing: 0.1 * k });
    text(ctx, "5 SUBJECT · A4 · 300 PAGES", 2.25 * k, 8.8 * k, { size: 0.5 * k, weight: 600, color: "rgba(255,255,255,0.9)", spacing: 0.12 * k });
    text(ctx, "70 GSM", W - 1.5 * k, H - 1.5 * k, { size: 0.6 * k, weight: 700, color: "rgba(255,255,255,0.85)", align: "right", spacing: 0.1 * k });
    punchHoles(ctx, W, H, k, loops);
  });
  art.premultiplyAlpha = false;
  const polyCover = M.plastic("#ffffff", { rough: 0.38, clearcoat: 0.5, extra: { map: art, alphaTest: 0.5, side: THREE.DoubleSide } });
  const polyBack = M.plastic(M.shade(ink, 0.05), { rough: 0.45 });
  const nb = book({ w, d, t, coverT: 0.05, cover: polyCover, coverSide: polyBack, spine: "none", inset: 0.04 });
  // colour-coded divider tabs peeking from the fore edge
  const tabCols = ["#f2c14e", "#4ea8de", "#5fbf77", "#ef6f6c"];
  tabCols.forEach((tc, i) => {
    const tab = mesh(rbox(1.0, 0.03, 2.4, 0.2, 3), M.plastic(tc, { rough: 0.4 }));
    tab.position.set(w / 2 - 0.25, 0.05 + ((i + 1) / 5) * t, -d / 2 + 4 + i * 3.3);
    nb.add(tab);
  });
  nb.add(spiralWire(d, nb.userData.height, { loops, x: -w / 2 + 0.65, color: "#2c2f36" }));
  nb.rotation.y = deg(-20);
  return { object: nb };
}

export function sketchbook(p) {
  const [c, pageC] = p.art.colors;
  const w = 29.7,
    d = 21.0,
    t = 1.1;
  // landscape, wire-bound along the top (far) edge
  const art = coverTex(w, d, (ctx, W, H, k) => {
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, W, H);
    // fine linen emboss
    ctx.globalAlpha = 0.05;
    for (let y = 0; y < H; y += 3) {
      ctx.fillStyle = y % 6 ? "#fff" : "#000";
      ctx.fillRect(0, y, W, 1);
    }
    ctx.globalAlpha = 1;
    text(ctx, p.art.label ?? "BRUSTRO", 2.4 * k, H - 6.0 * k, { size: 1.5 * k, weight: 800, color: "#d9c48f", spacing: 0.35 * k });
    text(ctx, "ARTISTS' SKETCH BOOK", 2.45 * k, H - 4.6 * k, { size: 0.62 * k, weight: 600, color: "#efe9dc", spacing: 0.28 * k });
    ctx.fillStyle = "#d9c48f";
    ctx.fillRect(2.45 * k, H - 4.0 * k, 5 * k, 0.04 * k);
    text(ctx, "A4 · 160 GSM · 50 SHEETS · ACID FREE", 2.45 * k, H - 3.1 * k, { size: 0.42 * k, weight: 500, color: "rgba(239,233,220,0.75)", spacing: 0.12 * k });
    punchHoles(ctx, W, H, k, 30, true);
  });
  const cover = M.coated("#ffffff", { map: art, rough: 0.6, clearcoat: 0.1, extra: { alphaTest: 0.5, side: THREE.DoubleSide } });
  const nb = book({
    w,
    d,
    t,
    coverT: 0.08,
    cover,
    coverSide: M.coated(c, { rough: 0.6 }),
    back: M.coated("#3a3631", { rough: 0.8, clearcoat: 0 }),
    spine: "none",
    pageColor: pageC,
    lines: 26,
  });
  const wire = spiralWire(w, nb.userData.height, { loops: 30, x: 0, color: "#1c1d20", wire: 0.05 });
  wire.rotation.y = -Math.PI / 2;
  wire.position.z = -d / 2 + 0.65;
  nb.add(wire);
  nb.rotation.y = deg(-16);
  return { object: nb };
}

/** Soft watercolour wash on cold-press paper. */
function washTexture(w, d, colors, seed = 5) {
  const r = rng(seed);
  return coverTex(
    w,
    d,
    (ctx, W, H) => {
      ctx.fillStyle = "#f7f2e6";
      ctx.fillRect(0, 0, W, H);
      ctx.filter = `blur(${Math.round(W * 0.012)}px)`;
      for (let i = 0; i < 26; i++) {
        const c = colors[i % colors.length];
        ctx.globalAlpha = 0.1 + r() * 0.12;
        ctx.fillStyle = c;
        ctx.beginPath();
        const x = W * (0.12 + r() * 0.76),
          y = H * (0.18 + r() * 0.62);
        ctx.ellipse(x, y, W * (0.08 + r() * 0.16), H * (0.05 + r() * 0.1), r() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.filter = "none";
      ctx.globalAlpha = 1;
      // paper tooth
      for (let i = 0; i < 26000; i++) {
        const v = r();
        ctx.fillStyle = v > 0.5 ? "rgba(255,255,255,0.10)" : "rgba(120,110,90,0.06)";
        ctx.fillRect(r() * W, r() * H, 2 + r() * 3, 2 + r() * 3);
      }
    },
    70,
  );
}
function toothBump(w, d) {
  const r = rng(9);
  const t = coverTex(
    w,
    d,
    (ctx, W, H) => {
      ctx.fillStyle = "#808080";
      ctx.fillRect(0, 0, W, H);
      ctx.filter = "blur(1.5px)";
      for (let i = 0; i < 30000; i++) {
        const v = Math.round(90 + r() * 90);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.beginPath();
        ctx.arc(r() * W, r() * H, 1.5 + r() * 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    50,
  );
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

export function watercolourPad(p) {
  const [c, pageC] = p.art.colors;
  const w = 21.0,
    d = 14.8,
    t = 0.75;
  // A5 landscape pad, glued along the head; cover folded back to show a wash on the top sheet
  const sheet = M.paper(pageC, { map: washTexture(w, d, ["#2b6cb0", "#3fa7a3", "#89c2d9", "#e0a96d"]), bumpMap: toothBump(w, d), bumpScale: 1.2, rough: 0.95 });
  const pad = book({ w, d, t, coverT: 0.03, cover: sheet, coverSide: M.paper(pageC), back: M.coated("#5c5348", { rough: 0.9, clearcoat: 0 }), spine: "none", pageColor: pageC, lines: 14 });
  // glued head: a thin dark binding strip along the far edge
  const glue = mesh(rbox(w - 0.02, pad.userData.height + 0.03, 0.5, 0.05, 3), M.coated("#1f2328", { rough: 0.55, clearcoat: 0.2 }));
  glue.position.set(0, -0.015, -d / 2 + 0.24);
  pad.add(glue);
  // the cover, folded flat behind the pad
  const art = coverTex(w, d, (ctx, W, H, k) => {
    grad(ctx, W, H, c, 0.06);
    text(ctx, p.art.label ?? "BRUSTRO", 1.6 * k, 2.8 * k, { size: 1.05 * k, weight: 800, color: "#f3ead6", spacing: 0.3 * k });
    text(ctx, "Watercolour", 1.6 * k, H - 4.2 * k, { size: 1.6 * k, weight: 300, color: "#ffffff", family: SERIF });
    text(ctx, "300 GSM · COLD PRESS · 25% COTTON · 12 SHEETS", 1.65 * k, H - 2.6 * k, { size: 0.38 * k, weight: 600, color: "rgba(255,255,255,0.85)", spacing: 0.1 * k });
    text(ctx, "A5", W - 1.6 * k, 2.8 * k, { size: 1.0 * k, weight: 700, color: "rgba(255,255,255,0.8)", align: "right" });
  });
  const cov = mesh(slab(w, d, 0.04, { r: 0.25, bevel: 0.015 }), [M.coated("#ffffff", { map: art, rough: 0.55, clearcoat: 0.2 }), M.coated(c, { rough: 0.6 })]);
  cov.position.set(0, 0, -d - 0.9);
  const g = group([pad, cov]);
  g.rotation.y = deg(-18);
  return { object: g };
}

export function ream(p) {
  const [c, bg] = p.art.colors;
  const w = 21.0,
    d = 29.7,
    h = 5.0;
  const k = 70;
  // wrapper texture laid out as a box net: top printed, sides banded
  const top = coverTex(w, d, (ctx, W, H, k2) => {
    ctx.fillStyle = bg ?? "#ffffff";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, W, H * 0.36);
    // diagonal light stripe
    ctx.fillStyle = M.shade(c, 0.12);
    ctx.beginPath();
    ctx.moveTo(W * 0.55, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, H * 0.36);
    ctx.lineTo(W * 0.8, H * 0.36);
    ctx.closePath();
    ctx.fill();
    text(ctx, "JK", 1.6 * k2, 5.2 * k2, { size: 3.2 * k2, weight: 800, color: "#ffffff", family: DISPLAY });
    text(ctx, "COPIER", 1.65 * k2, 8.1 * k2, { size: 1.65 * k2, weight: 800, color: "#ffffff", spacing: 0.32 * k2 });
    text(ctx, "Multipurpose paper", 1.65 * k2, 9.4 * k2, { size: 0.6 * k2, weight: 500, color: "rgba(255,255,255,0.88)" });
    const y0 = H * 0.36 + 3.0 * k2;
    text(ctx, "A4", 1.6 * k2, y0 + 1.6 * k2, { size: 2.6 * k2, weight: 800, color: c });
    text(ctx, "210 × 297 mm", 1.65 * k2, y0 + 2.7 * k2, { size: 0.55 * k2, weight: 600, color: "#5b6470" });
    text(ctx, "75", W * 0.5, y0 + 1.6 * k2, { size: 2.6 * k2, weight: 800, color: c });
    text(ctx, "GSM", W * 0.5 + 3.4 * k2, y0 + 1.6 * k2, { size: 0.8 * k2, weight: 700, color: c });
    text(ctx, "500 SHEETS", W * 0.5, y0 + 2.7 * k2, { size: 0.55 * k2, weight: 700, color: "#5b6470", spacing: 0.1 * k2 });
    ctx.fillStyle = "#e3e7eb";
    ctx.fillRect(1.6 * k2, H - 5.2 * k2, W - 3.2 * k2, 0.04 * k2);
    text(ctx, "ECO-FRIENDLY · ELEMENTAL CHLORINE FREE · HIGH WHITENESS", 1.6 * k2, H - 4.2 * k2, { size: 0.36 * k2, weight: 600, color: "#7b8490", spacing: 0.06 * k2 });
    text(ctx, "JK Paper", W - 1.6 * k2, H - 1.6 * k2, { size: 0.9 * k2, weight: 800, color: c, align: "right" });
  }, k);
  const side = canvasTexture(2048, 512, (ctx, W, H) => {
    ctx.fillStyle = bg ?? "#ffffff";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = c;
    ctx.fillRect(0, H * 0.12, W, H * 0.3);
    for (let i = 0; i < 4; i++) text(ctx, "JK COPIER  ·  A4  ·  75 GSM  ·  500 SHEETS", W * (0.02 + i * 0.25), H * 0.33, { size: H * 0.12, weight: 800, color: "#ffffff", spacing: 3 });
  });
  side.wrapS = THREE.RepeatWrapping;
  const wrapTop = M.coated("#ffffff", { map: top, rough: 0.55, clearcoat: 0.15, ccRough: 0.4 });
  const wrapSide = M.coated("#ffffff", { map: side, rough: 0.55, clearcoat: 0.15, ccRough: 0.4 });
  const block = mesh(slab(w, d, h, { r: 0.12, bevel: 0.22, bevelSegs: 6 }), [wrapTop, wrapSide]);
  // end-flap folds (thin creased triangles on the short ends)
  const flapMat = M.coated(bg ?? "#ffffff", { rough: 0.6, clearcoat: 0.1 });
  const parts = [block];
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape();
    sh.moveTo(-w / 2 + 0.25, 0.2);
    sh.lineTo(w / 2 - 0.25, 0.2);
    sh.lineTo(w / 2 - 0.25 - h * 0.42, h * 0.5);
    sh.lineTo(-w / 2 + 0.25 + h * 0.42, h * 0.5);
    sh.closePath();
    const fg = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false });
    const f = mesh(fg, flapMat, { pos: [0, 0, s * (d / 2 + 0.003) - (s < 0 ? 0.012 : 0)] });
    parts.push(f);
  }
  const g = group(parts);
  g.rotation.y = deg(-28);
  return { object: g };
}

function youvaArt(c, accent, label) {
  return (ctx, W, H, k) => {
    grad(ctx, W, H, c, 0.08);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(W * 0.92, H * 0.2, 6 * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = M.shade(c, 0.16);
    ctx.beginPath();
    ctx.arc(W * 0.1, H * 0.95, 9 * k, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, "Navneet", 1.4 * k, 2.6 * k, { size: 0.7 * k, weight: 700, color: "rgba(255,255,255,0.9)" });
    text(ctx, label ?? "YOUVA", 1.35 * k, 5.6 * k, { size: 2.6 * k, weight: 800, color: "#ffffff", family: DISPLAY, spacing: 0.08 * k });
    text(ctx, "LONG BOOK · 200 PAGES", 1.45 * k, 6.8 * k, { size: 0.5 * k, weight: 700, color: accent, spacing: 0.16 * k });
    nameLabel(ctx, 1.4 * k, H - 9.5 * k, W - 2.8 * k, 5.6 * k, k, ["NAME", "STD.", "SUBJECT", "SCHOOL"]);
  };
}

export function longBook(p) {
  const [c, accent] = p.art.colors;
  const w = 20,
    d = 33,
    t = 0.85;
  const mk = (rot, pos) => {
    const b = book({
      w,
      d,
      t,
      cover: M.coated("#ffffff", { map: coverTex(w, d, youvaArt(c, accent, p.art.label)), rough: 0.38, clearcoat: 0.4, ccRough: 0.1 }),
      coverSide: M.coated(c, { rough: 0.4 }),
      spineMat: M.coated(M.shade(c, -0.35), { rough: 0.5 }),
    });
    b.rotation.y = deg(rot);
    b.position.set(...pos);
    return b;
  };
  const a = mk(-5, [1.5, 0, 0.6]);
  const b = mk(3, [-0.6, a.userData.height + 0.002, -0.4]);
  const g = group([a, b]);
  g.rotation.y = deg(-24);
  return { object: g };
}

export function stickyNotes(p, o = {}) {
  const cols = p.art.colors.slice(0, o.n ?? 5);
  const s = 7.6,
    t = 0.82;
  const items = [];
  let y = 0;
  cols.forEach((c, i) => {
    const edge = paperEdgeTexture({ lines: 40, base: c, seed: i + 1 });
    edge.wrapS = THREE.RepeatWrapping;
    const top = M.paper(c, { rough: 0.85 });
    const side = M.paper("#ffffff", { map: edge, bumpMap: edge, bumpScale: 0.3, rough: 0.9 });
    const pad = mesh(slab(s, s, t, { r: 0.06, bevel: 0.02, bevelSegs: 2 }), [top, side]);
    pad.position.set(Math.sin(i * 1.3) * 0.35, y, Math.cos(i * 1.7) * 0.3);
    pad.rotation.y = deg(i * 9 - 18);
    y += t + 0.001;
    items.push(pad);
  });
  // a single peeled note on the top pad, curling slightly
  const g = group(items);
  g.rotation.y = deg(-10);
  return { object: g };
}

function graphArt(c, label) {
  return (ctx, W, H, k) => {
    grad(ctx, W, H, c, 0.06);
    // graph grid motif in the lower right
    ctx.save();
    ctx.beginPath();
    ctx.rect(W * 0.38, H * 0.42, W * 0.62, H * 0.58);
    ctx.clip();
    for (let x = 0; x < W; x += 0.25 * k) {
      const major = Math.round(x / (0.25 * k)) % 4 === 0;
      ctx.fillStyle = major ? "rgba(255,255,255,0.32)" : "rgba(255,255,255,0.14)";
      ctx.fillRect(x, 0, major ? 3 : 1.5, H);
    }
    for (let y = 0; y < H; y += 0.25 * k) {
      const major = Math.round(y / (0.25 * k)) % 4 === 0;
      ctx.fillStyle = major ? "rgba(255,255,255,0.32)" : "rgba(255,255,255,0.14)";
      ctx.fillRect(0, y, W, major ? 3 : 1.5);
    }
    // a plotted curve
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 0.09 * k;
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const x = W * 0.38 + (i / 100) * W * 0.62;
      const y = H * 0.82 - Math.sin((i / 100) * Math.PI * 1.5) * H * 0.18 - (i / 100) * H * 0.12;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
    text(ctx, label ?? "classmate", 1.5 * k, 3.0 * k, { size: 1.7 * k, weight: 800, color: "#ffffff" });
    text(ctx, "GRAPH BOOK", 1.55 * k, 4.6 * k, { size: 0.95 * k, weight: 700, color: "#ffffff", spacing: 0.18 * k });
    text(ctx, "A4 · 1 mm / 5 mm / 10 mm", 1.55 * k, 5.6 * k, { size: 0.48 * k, weight: 600, color: "rgba(255,255,255,0.85)" });
    nameLabel(ctx, 1.5 * k, H * 0.5, W * 0.3, 4.2 * k, k, ["NAME", "CLASS", "ROLL"], {});
  };
}

export function graphBook(p) {
  const [c] = p.art.colors;
  const w = 21,
    d = 29.7,
    t = 0.38;
  const mk = (rot, pos, cc) => {
    const b = book({
      w,
      d,
      t,
      cover: M.coated("#ffffff", { map: coverTex(w, d, graphArt(cc, p.art.label)), rough: 0.4, clearcoat: 0.35 }),
      coverSide: M.coated(cc, { rough: 0.4 }),
      spineMat: M.coated(M.shade(cc, -0.3), { rough: 0.5 }),
      spineW: 0.9,
    });
    b.rotation.y = deg(rot);
    b.position.set(...pos);
    return b;
  };
  const a = mk(-7, [1.2, 0, 0.8], M.shade(c, -0.12));
  const b = mk(3, [-0.5, a.userData.height + 0.002, -0.4], c);
  const g = group([a, b]);
  g.rotation.y = deg(-22);
  return { object: g };
}

export function drawingBook(p) {
  const [c, accent] = p.art.colors;
  const w = 42,
    d = 29.7,
    t = 0.55;
  const art = coverTex(
    w,
    d,
    (ctx, W, H, k) => {
      ctx.fillStyle = "#fbfaf6";
      ctx.fillRect(0, 0, W, H);
      // painterly colour field: dry-brush strokes with ragged ends
      const rs = rng(17);
      const strokes = [
        [c, 0.16, 0.66, 0.56, 0.17, -0.16],
        [accent, 0.36, 0.52, 0.48, 0.12, -0.2],
        ["#2b6cb0", 0.58, 0.74, 0.34, 0.08, -0.12],
      ];
      for (const [col, x, y, len, th, rot] of strokes) {
        ctx.save();
        ctx.translate(W * x, H * y);
        ctx.rotate(rot);
        const L = W * len,
          T = H * th;
        for (let i = 0; i < 160; i++) {
          const yy = (rs() - 0.5) * T;
          const x0 = rs() * L * 0.06,
            x1 = L * (0.88 + rs() * 0.12) * (1 - Math.pow(Math.abs(yy) / (T / 2), 3) * 0.25);
          ctx.globalAlpha = 0.35 + rs() * 0.4;
          ctx.fillStyle = col;
          ctx.fillRect(x0, yy, x1 - x0, 1.5 + rs() * T * 0.05);
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      text(ctx, p.art.label ?? "Camlin", 2.4 * k, 4.2 * k, { size: 2.2 * k, weight: 800, color: c, family: DISPLAY });
      text(ctx, "DRAWING BOOK", 2.5 * k, 6.0 * k, { size: 1.0 * k, weight: 800, color: "#1f2328", spacing: 0.3 * k });
      text(ctx, "A3 · 40 SHEETS · CARTRIDGE PAPER", 2.5 * k, 7.2 * k, { size: 0.5 * k, weight: 600, color: "#6b717b", spacing: 0.12 * k });
      nameLabel(ctx, W - 15.5 * k, 2.4 * k, 13 * k, 4.6 * k, k, ["NAME", "CLASS", "SCHOOL"], { bg: "#f1efe9" });
    },
    60,
  );
  const b = book({
    w,
    d,
    t,
    coverT: 0.05,
    cover: M.coated("#ffffff", { map: art, rough: 0.5, clearcoat: 0.35 }),
    coverSide: M.coated("#f4f2ec", { rough: 0.6 }),
    spine: "tape",
    spineMat: M.coated(c, { rough: 0.45, clearcoat: 0.4 }),
    spineW: 1.0,
    lines: 20,
  });
  b.rotation.y = deg(-14);
  return { object: b };
}

export function craftPaper(p) {
  const cols = p.art.colors;
  const w = 21,
    d = 29.7,
    th = 0.025;
  const items = [];
  const n = cols.length * 2;
  for (let i = 0; i < n; i++) {
    const c = cols[i % cols.length];
    const sheet = mesh(slab(w, d, th, { r: 0.05, bevel: 0.008, bevelSegs: 1 }), [M.paper(c, { rough: 0.88 }), M.paper(M.shade(c, -0.05), { rough: 0.9 })]);
    // fan around the lower-left corner
    const pivot = group([sheet]);
    sheet.position.set(w / 2 - 0.8, 0, -d / 2 + 0.8);
    pivot.rotation.y = deg(-i * 5.2);
    pivot.position.y = i * (th + 0.004);
    items.push(pivot);
  }
  const g = group(items);
  g.rotation.y = deg(30);
  return { object: g };
}

export function journal(p) {
  const [c, accent] = p.art.colors;
  const w = 14.8,
    d = 21.0,
    t = 1.45;
  const boardT = 0.22,
    over = 0.3;
  // linen texture for the boards
  const r = rng(4);
  const linen = canvasTexture(1024, 1024, (ctx, W, H) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < W; i += 3) {
      ctx.fillStyle = `rgba(255,255,255,${0.12 + r() * 0.1})`;
      ctx.fillRect(i, 0, 1.4, H);
      ctx.fillStyle = `rgba(0,0,0,${0.1 + r() * 0.1})`;
      ctx.fillRect(0, i, W, 1.4);
    }
  }, { data: true });
  linen.wrapS = linen.wrapT = THREE.RepeatWrapping;
  linen.repeat.set(3, 4);
  const art = coverTex(w, d, (ctx, W, H, k) => {
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, W, H);
    // blind-debossed title (slightly darker), small foil mark
    text(ctx, p.art.label ?? "PULSE", W / 2, H * 0.42, { size: 1.5 * k, weight: 700, color: M.shade(c, -0.22), align: "center", spacing: 0.5 * k });
    text(ctx, "classmate", W / 2, H - 1.8 * k, { size: 0.5 * k, weight: 700, color: "rgba(255,255,255,0.55)", align: "center", spacing: 0.06 * k });
  });
  const boardTop = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: art, roughness: 0.82, bumpMap: linen, bumpScale: 0.8, sheen: 0.4, sheenColor: new THREE.Color(M.shade(c, 0.4)), sheenRoughness: 0.6 });
  const boardSide = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(c), roughness: 0.85, bumpMap: linen, bumpScale: 0.6, sheen: 0.4, sheenColor: new THREE.Color(M.shade(c, 0.4)) });
  const pages = M.paper("#f8f5ec");
  const parts = [];
  const bottom = mesh(slab(w, d, boardT, { r: 0.18, bevel: 0.07 }), [boardSide, boardSide]);
  const block = mesh(slab(w - over - 0.25, d - over * 2, t, { r: 0.12, bevel: 0.03 }), [pages, edgeMat({ base: "#f8f5ec", lines: 60 })]);
  block.position.set(0.12 + over / 2 - 0.1, boardT, 0);
  const top = mesh(slab(w, d, boardT, { r: 0.18, bevel: 0.07 }), [boardTop, boardSide]);
  top.position.y = boardT + t;
  const H = boardT * 2 + t;
  // rounded spine
  const spine = mesh(new THREE.CylinderGeometry(H / 2, H / 2, d, 48, 1, false, Math.PI, Math.PI).rotateX(Math.PI / 2), boardSide);
  spine.scale.set(0.55, 1, 1);
  spine.position.set(-w / 2 + 0.01, H / 2, 0);
  parts.push(bottom, block, top, spine);
  // elastic band (vertical, near the fore edge)
  const elMat = M.fabric(accent, { extra: { roughness: 0.75 } });
  const ex = w / 2 - 1.6;
  const band = mesh(rbox(0.7, 0.07, d + 0.12, 0.03, 2), elMat, { pos: [ex, H, 0] });
  const endA = mesh(rbox(0.7, H + 0.07, 0.07, 0.03, 2), elMat, { pos: [ex, 0, d / 2 + 0.04] });
  const endB = mesh(rbox(0.7, H + 0.07, 0.07, 0.03, 2), elMat, { pos: [ex, 0, -d / 2 - 0.04] });
  parts.push(band, endA, endB);
  // ribbon marker draping out of the tail
  const ribbon = shell(
    (s, tt) => {
      const z = d / 2 - 0.3 + s * 4.2;
      const y = Math.max(0.012, (H * 0.55) * (1 - Math.min(1, s * 2.4)) ** 2);
      const x = -2.6 + s * 1.6 + tt * 0.32;
      return [x, y + 0.005, z];
    },
    30,
    4,
    0.012,
    { top: M.fabric(accent, { extra: { roughness: 0.55, sheen: 1 } }) },
  );
  parts.push(ribbon);
  const g = group(parts);
  g.rotation.y = deg(-22);
  return { object: g };
}

export function examPad(p) {
  const [c, accent] = p.art.colors;
  const w = 23.5,
    d = 33,
    t = 0.32;
  const art = coverTex(w, d, (ctx, W, H, k) => {
    grad(ctx, W, H, c, 0.08);
    // printed 15 cm scale along the left edge
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    for (let i = 0; i <= 150; i++) {
      const y = H - 4 * k - i * 0.1 * k * 1.0;
      const len = i % 10 === 0 ? 0.6 : i % 5 === 0 ? 0.42 : 0.26;
      ctx.fillRect(0.35 * k, y, len * k, Math.max(2, 0.025 * k));
      if (i % 10 === 0) text(ctx, String(i / 10), 1.15 * k, y + 0.14 * k, { size: 0.36 * k, weight: 600, color: "rgba(255,255,255,0.92)" });
    }
    text(ctx, p.art.label ?? "classmate", W / 2 + 0.8 * k, H * 0.52, { size: 2.2 * k, weight: 800, color: "#ffffff", align: "center" });
    text(ctx, "EXAM PAD", W / 2 + 0.8 * k, H * 0.52 + 1.4 * k, { size: 0.8 * k, weight: 700, color: accent, align: "center", spacing: 0.3 * k });
    ctx.fillStyle = accent;
    ctx.fillRect(W / 2 + 0.8 * k - 2 * k, H * 0.52 + 2.1 * k, 4 * k, 0.06 * k);
  });
  const board = mesh(slab(w, d, t, { r: 0.9, bevel: 0.12 }), [M.plastic("#ffffff", { rough: 0.32, clearcoat: 0.6, extra: { map: art } }), M.plastic(c, { rough: 0.35 })]);
  // clip assembly at the head
  const steel = M.metal("#cfd3d8", { rough: 0.22 });
  const clipBase = mesh(rbox(9.5, 0.16, 2.6, 0.07, 4), steel, { pos: [0, t, -d / 2 + 2.0] });
  const clipLever = mesh(rbox(8.8, 0.22, 1.9, 0.1, 4), steel, { pos: [0, t + 0.16, -d / 2 + 2.2] });
  clipLever.rotation.x = deg(-4);
  const rivets = [-3.2, 3.2].map((x) => mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 24), steel, { pos: [x, t + 0.2, -d / 2 + 1.4] }));
  const roll = mesh(new THREE.CylinderGeometry(0.28, 0.28, 9.0, 32).rotateZ(Math.PI / 2), steel, { pos: [0, t + 0.3, -d / 2 + 1.05] });
  const pad = mesh(rbox(7.0, 0.12, 0.7, 0.05, 3), M.rubber("#1e2227"), { pos: [0, t + 0.05, -d / 2 + 2.95] });
  const g = group([board, clipBase, clipLever, roll, pad, ...rivets]);
  g.rotation.y = deg(-20);
  return { object: g };
}

void extrudeUp;
void roundedRectShape;
void flatPlane;
void fillet;
void SANS;
