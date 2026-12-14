/** Art supplies: watercolour sets, tubes, pastels, pencils, brushes, canvases, charcoal … */
import * as THREE from "three";
import { slab, rbox, mesh, group, ground, flatPlane, lathe, sweep, circleSection, polygonSection, layDown, roundedRectShape, extrudeUp, bounds } from "../lib/geo.js";
import { canvasTexture, text, roundRect, rng, SANS, DISPLAY, SERIF } from "../lib/tex.js";
import * as M from "../lib/mat.js";
import { prof, shell, hexPencil, fan, seg, ribbed, wrapLabel, printTex } from "./parts.js";

const deg = THREE.MathUtils.degToRad;

/** Open tray: rounded-rect box with walls of thickness t (outer w×d×h), base at y=0. */
export function tray(w, d, h, t, r, outerMat, innerMat, o = {}) {
  const outer = roundedRectShape(w, d, r);
  const inner = roundedRectShape(w - 2 * t, d - 2 * t, Math.max(0.05, r - t));
  outer.holes.push(inner);
  const wall = extrudeUp(outer, h, { bevel: o.lip ?? Math.min(t * 0.45, 0.06), bevelSegs: 4 });
  const floor = slab(w - t, d - t, t, { r: Math.max(0.05, r - t / 2), bevel: 0.01, bevelSegs: 1 });
  return group([mesh(wall, [o.rimMat ?? outerMat, outerMat]), mesh(floor, innerMat)]);
}

/** Round artist brush along +Y, tip at top. */
export function brush(o = {}) {
  const L = o.length ?? 18;
  const hr = o.handleR ?? 0.32;
  const handleL = L * 0.62,
    ferL = L * 0.16,
    hairL = o.hairL ?? L * 0.13;
  const handle = mesh(
    lathe(prof([[0, 0], [hr * 0.6, 0], [hr * 0.75, 0.25], [hr * 0.9, handleL * 0.4], [hr, handleL * 0.78], [hr * 0.86, handleL]], [0, 0.1, 0.2, 0, 0.5, 0], 0.3), 64),
    M.lacquer(o.handle ?? "#7f1d1d", { rough: 0.22 }),
  );
  const fr = hr * 0.86;
  const ferrule = mesh(
    lathe(prof([[fr, handleL - 0.05], [fr, handleL + 0.4], [fr * 0.92, handleL + ferL * 0.6], [fr * (o.flat ? 0.75 : 0.62), handleL + ferL], [0, handleL + ferL]], 0.08, 0.2), 64),
    o.ferruleMat ?? M.metal(o.ferrule ?? "#d8b45a", { rough: 0.22 }),
  );
  const hb = handleL + ferL;
  const tipR = fr * (o.flat ? 0.75 : 0.62);
  const hairs = mesh(
    lathe(prof([[tipR * 0.98, hb - 0.05], [tipR * 1.12, hb + hairL * 0.35], [tipR * 0.8, hb + hairL * 0.75], [0.0, hb + hairL]], [0, 0.4, 0.5, 0], 0.08, 8), 64),
    M.satin(o.hair ?? "#e7c8a0", { rough: 0.6, clearcoat: 0, extra: { sheen: 0.6, sheenColor: new THREE.Color("#fff1d6") } }),
  );
  if (o.flat) hairs.scale.set(1.5, 1, 0.55);
  return group([handle, ferrule, hairs]);
}

/* ---------------------------------------------------------------- watercolour cakes in a tin */
export function watercolourPans(p) {
  const cols = p.art.colors;
  const n = Math.min(cols.length, 18);
  const perRow = Math.ceil(n / 2);
  const panW = 1.62,
    panD = 1.95,
    gap = 0.14;
  const innerW = perRow * panW + (perRow - 1) * gap;
  const w = innerW + 1.0,
    d = 2 * panD + gap + 0.8 + 1.5; // + brush channel at the front
  const h = 1.15;
  const tin = M.lacquer("#1d3a6e", { rough: 0.3, extra: { metalness: 0.15 } });
  const enamel = M.lacquer("#f7f7f4", { rough: 0.25 });
  const base = tray(w, d, h, 0.08, 0.5, tin, enamel, { rimMat: M.metal("#d9dcdf", { rough: 0.25 }) });
  // print on the front wall
  const frontPrint = canvasTexture(2048, 256, (ctx, W, H) => {
    text(ctx, p.art.label ?? "Camlin", W * 0.04, H * 0.66, { size: H * 0.5, weight: 800, color: "#ffffff", family: DISPLAY });
    text(ctx, "ARTIST WATER COLOURS · 18 CAKES", W * 0.96, H * 0.62, { size: H * 0.24, weight: 600, color: "rgba(255,255,255,0.85)", align: "right", spacing: 4 });
  });
  const fp = mesh(new THREE.PlaneGeometry(w - 1.2, (w - 1.2) / 8), M.print(frontPrint, { rough: 0.3, clearcoat: 0.8 }), { pos: [0, h * 0.5, d / 2 + 0.002], noCast: true });
  const parts = [base, fp];
  // half pans
  const panMat = M.plastic("#fbfbfb", { rough: 0.3, clearcoat: 0.3 });
  const r = rng(12);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / perRow),
      col = i % perRow;
    const x = -innerW / 2 + panW / 2 + col * (panW + gap);
    const z = -d / 2 + 0.4 + panD / 2 + row * (panD + gap);
    const pan = tray(panW, panD, 0.8, 0.07, 0.18, panMat, panMat, { lip: 0.03 });
    pan.position.set(x, 0.08, z);
    const c = cols[i];
    // cake: slightly domed / used centre via a bump-free rounded slab sitting below the rim
    const used = 0.08 + r() * 0.12;
    const cake = mesh(rbox(panW - 0.16, 0.62 - used, panD - 0.16, 0.06, 3), M.paint(c, { rough: 0.42 + r() * 0.15, clearcoat: 0.3 }));
    cake.position.set(x, 0.12, z);
    parts.push(pan, cake);
  }
  // brush lying in the front channel
  const b = brush({ length: 15.5, handleR: 0.26, handle: "#1d1d1f", ferrule: "#d6d8db", hair: "#2b2018" });
  const bl = layDown(b, 0);
  bl.position.set(-7.7, 0.12 + 0.26, d / 2 - 0.85);
  parts.push(bl);
  const baseG = group(parts);

  // lid: open, leaning back; inside is a white enamel mixing palette with stamped wells
  const lidH = 0.5,
    lidD = d - 1.5;
  const lid = tray(w, lidD, lidH, 0.08, 0.5, tin, enamel, { rimMat: M.metal("#d9dcdf", { rough: 0.25 }) });
  const lw = w - 0.2,
    ld = lidD - 0.2;
  const wellsDef = [];
  for (let i = 0; i < 6; i++) wellsDef.push({ x: -lw / 2 + 1.0 + i * ((lw - 2.0) / 5), z: -ld / 2 + 1.75, hw: 1.05, hd: 1.25, r: 0.45, depth: 0.16 });
  wellsDef.push({ x: -lw / 4 - 0.2, z: ld / 2 - 1.45, hw: lw / 4 - 0.6, hd: 0.95, r: 0.6, depth: 0.12 });
  wellsDef.push({ x: lw / 4 + 0.2, z: ld / 2 - 1.45, hw: lw / 4 - 0.6, hd: 0.95, r: 0.6, depth: 0.12 });
  const sdf = (x, z, wd) => {
    const qx = Math.abs(x - wd.x) - (wd.hw - wd.r),
      qz = Math.abs(z - wd.z) - (wd.hd - wd.r);
    return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - wd.r;
  };
  const hf = new THREE.PlaneGeometry(lw, ld, 320, 140).rotateX(-Math.PI / 2);
  const hp = hf.attributes.position;
  const cr = 0.4;
  for (let i = 0; i < hp.count; i++) {
    let x = hp.getX(i),
      z = hp.getZ(i);
    // round the plane's corners to follow the tray's inner wall
    const ex = Math.abs(x) - (lw / 2 - cr),
      ez = Math.abs(z) - (ld / 2 - cr);
    if (ex > 0 && ez > 0) {
      const l = Math.hypot(ex, ez);
      if (l > cr) {
        x = Math.sign(x) * (lw / 2 - cr + (ex / l) * cr);
        z = Math.sign(z) * (ld / 2 - cr + (ez / l) * cr);
        hp.setX(i, x);
        hp.setZ(i, z);
      }
    }
    let dep = 0;
    for (const wd of wellsDef) {
      const sd = sdf(x, z, wd);
      const t = THREE.MathUtils.smoothstep(-sd, -0.05, 0.35);
      dep = Math.max(dep, wd.depth * t);
    }
    hp.setY(i, -dep);
  }
  hf.computeVertexNormals();
  const residue = canvasTexture(1400, Math.round((1400 * ld) / lw), (ctx, W, H) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
    const toPx = (x, z) => [((x + lw / 2) / lw) * W, ((z + ld / 2) / ld) * H];
    ctx.filter = "blur(6px)";
    [
      [0, cols[7] ?? "#4cc9f0", 0.5],
      [2, cols[2] ?? "#e63946", 0.35],
      [4, cols[9] ?? "#2b9348", 0.4],
    ].forEach(([wi, c, a]) => {
      const wd = wellsDef[wi];
      const [px, pz] = toPx(wd.x, wd.z);
      ctx.globalAlpha = a;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(px, pz + H * 0.02, (wd.hw / lw) * W * 0.62, (wd.hd / ld) * H * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  });
  void residue;
  const floorTop = mesh(hf, M.lacquer("#f4f4f1", { rough: 0.2 }));
  floorTop.position.y = 0.27;
  const lidG = group([lid, floorTop]);
  // hinge at the back edge: rotate around x so the lid stands leaning back
  const hinge = group([lidG]);
  lidG.position.set(0, 0, -lidD / 2);
  hinge.rotation.x = deg(64);
  hinge.position.set(0, h, -d / 2);
  const g = group([baseG, hinge]);
  g.rotation.y = deg(-20);
  return { object: g };
}

void ground;
void sweep;
void circleSection;
void polygonSection;
void bounds;
void SANS;
void SERIF;
void shell;

/* ---------------------------------------------------------------- paint tubes */
const WC_NAMES = ["Lemon Yellow", "Orange", "Crimson", "Violet", "Cerulean", "Prussian Blue", "Viridian", "Sap Green", "Burnt Sienna", "Burnt Umber", "Ivory Black", "Chinese White"];
const AC_NAMES = ["Yellow", "Orange", "Magenta", "Violet", "Blue", "Emerald", "Cyan", "Navy", "Brown", "White", "Black", "Ochre"];

/** Aluminium paint tube along +Y: flat crimp at y≈0, shoulder + cap at the top. */
export function paintTube(c, o = {}) {
  const r = o.r ?? 0.85,
    Lb = o.len ?? 6.6;
  const rows = 90,
    segs = 96;
  const pos = [],
    uv = [],
    idx = [];
  for (let j = 0; j <= rows; j++) {
    const y = (j / rows) * Lb;
    const t = THREE.MathUtils.smoothstep(y, 0, Lb * 0.55);
    const a = r * (1 + 0.55 * (1 - t)); // width (z)
    const b = r * t + 0.05 * (1 - t); // thickness (x)
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2;
      pos.push(b * Math.cos(th), y, -a * Math.sin(th));
      uv.push(y / Lb, 1 - i / segs);
    }
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < segs; i++) {
      const A = j * (segs + 1) + i,
        B = A + 1,
        C = A + segs + 1,
        D = C + 1;
      idx.push(A, B, C, B, D, C);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const map = canvasTexture(2048, 1024, (ctx, W, H) => {
    ctx.fillStyle = o.base ?? "#f3f3f1";
    ctx.fillRect(0, 0, W, H);
    // colour band near the shoulder + swatch
    ctx.fillStyle = c;
    ctx.fillRect(W * 0.8, 0, W * 0.2, H);
    ctx.fillStyle = c;
    ctx.fillRect(W * 0.3, 0, W * 0.012, H);
    const row = H * 0.667;
    text(ctx, o.brand ?? "BRUSTRO", W * 0.33, row - H * 0.035, { size: H * 0.1, weight: 800, color: o.ink ?? "#1d2126", spacing: 6 });
    text(ctx, o.line ?? "Artists' Watercolour", W * 0.33, row + H * 0.06, { size: H * 0.065, weight: 500, color: "#3a3f46" });
    text(ctx, o.name ?? "", W * 0.33, row + H * 0.135, { size: H * 0.06, weight: 700, color: M.luminance(c) > 0.7 ? "#7a7f86" : c });
    text(ctx, o.ml ?? "12 ml", W * 0.77, row + H * 0.135, { size: H * 0.05, weight: 600, color: "#5b6168", align: "right" });
    // crimp-end print
    ctx.fillStyle = "#c9ccd0";
    ctx.fillRect(0, 0, W * 0.04, H);
  });
  const body = mesh(g, M.lacquer("#ffffff", { rough: 0.35, clearcoat: 0.6, extra: { map } }));
  const crimp = mesh(rbox(0.1, 0.9, 2 * r * 1.55, 0.04, 2, false), M.metal("#c9ccd0", { rough: 0.3 }), { pos: [0, -0.4, 0] });
  // ridges on the crimp
  const ridges = [];
  for (let i = 0; i < 5; i++) ridges.push(mesh(rbox(0.13, 0.05, 2 * r * 1.5, 0.02, 2, false), M.metal("#bfc3c8", { rough: 0.35 }), { pos: [0, -0.75 + i * 0.12, 0] }));
  const shoulder = mesh(lathe(prof([[r, Lb - 0.01], [r, Lb + 0.05], [0.5, Lb + 0.55], [0.45, Lb + 0.6], [0.45, Lb + 0.75]], [0, 0.02, 0.35, 0.05, 0], 0.06), 96), M.lacquer(c, { rough: 0.3 }));
  const capC = o.capColor ?? "#17181b";
  const cap = ribbed(Lb + 0.6, Lb + 2.0, 0.62, 18, M.plastic(capC, { rough: 0.35, clearcoat: 0.5 }), 0.03);
  const capTop = mesh(lathe(prof([[0, Lb + 1.95], [0.61, Lb + 1.95], [0.59, Lb + 2.08], [0, Lb + 2.1]], [0, 0.06, 0.08, 0], 0.03), 96), M.plastic(capC, { rough: 0.35, clearcoat: 0.5 }));
  return group([body, crimp, ...ridges, shoulder, cap, capTop]);
}

export function paintTubes(p, o = {}) {
  const cols = p.art.colors;
  const acrylic = /ACRYLIC/i.test(p.art.label ?? "");
  const pick = (acrylic ? [0, 2, 4, 5, 3, 1, 9] : [0, 2, 4, 6, 8, 5, 1]).slice(0, o.n ?? 7);
  const tubes = pick.map((i) =>
    paintTube(cols[i], {
      brand: acrylic ? "Camlin" : p.art.label ?? "BRUSTRO",
      line: acrylic ? "Acrylic Colour" : "Artists' Watercolour",
      name: (acrylic ? AC_NAMES : WC_NAMES)[i],
      ml: acrylic ? "15 ml" : "12 ml",
      capColor: acrylic ? cols[i] : "#17181b",
      base: acrylic ? "#ffffff" : "#f1f1ef",
      len: acrylic ? 7.2 : 6.6,
      r: acrylic ? 0.95 : 0.85,
    }),
  );
  const obj = fan(tubes, { gap: acrylic ? 2.9 : 2.65, dTheta: 6, stagger: [0, 1.2, 0.4, 1.6, 0.7, 1.3, 0.2], yaw: 34 });
  ground(obj);
  return { object: obj };
}

/* ---------------------------------------------------------------- oil pastels */
function pastelStick(c, len = 6.4, r = 0.52, label = "Camlin") {
  const wrap = canvasTexture(1024, 512, (ctx, W, H) => {
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.fillRect(W * 0.12, 0, W * 0.76, H * 0.06);
    text(ctx, label, W * 0.2, H * 0.71, { size: H * 0.13, weight: 800, color: M.luminance(c) > 0.5 ? "#1d1f22" : "#ffffff" });
    text(ctx, "OIL PASTELS", W * 0.5, H * 0.71, { size: H * 0.08, weight: 700, color: M.luminance(c) > 0.5 ? "#1d1f22" : "rgba(255,255,255,0.9)", spacing: 4 });
  });
  const paperMat = M.paper("#ffffff", { map: wrap, rough: 0.7 });
  const waxMat = M.paint(c, { rough: 0.5, clearcoat: 0.15 });
  const wrapper = mesh(lathe(prof([[r + 0.01, 0.5], [r + 0.012, len - 0.6]], 0, 0.3), 96, { uvSwap: true }), paperMat);
  const stick = mesh(lathe(prof([[0, 0], [r * 0.8, 0], [r, 0.18], [r, len - 0.2], [r * 0.75, len], [0, len]], [0, 0.12, 0.05, 0.05, 0.15, 0], 0.2), 64), waxMat);
  return group([stick, wrapper]);
}

export function oilPastels(p) {
  const cols = p.art.colors;
  const n = 12;
  const len = 6.4,
    r = 0.52;
  const w = n * (2 * r + 0.08) + 0.8,
    d = 2 * len + 1.6;
  const trayMat = M.plastic("#f4f4f2", { rough: 0.4, clearcoat: 0.2 });
  const parts = [tray(w, d, 1.0, 0.08, 0.4, trayMat, trayMat, { lip: 0.04 })];
  // divider rib between the two rows
  parts.push(mesh(rbox(w - 0.2, 0.7, 0.1, 0.04, 2), trayMat, { pos: [0, 0.05, 0] }));
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < n; i++) {
      const c = cols[(i + row * 5) % cols.length];
      const s = pastelStick(c, len, r, p.art.label ?? "Camlin");
      const l = layDown(s, 0);
      l.rotation.y = -Math.PI / 2; // along z
      l.position.set(-w / 2 + 0.4 + r + 0.04 + i * (2 * r + 0.08), 0.08 + r, row === 0 ? -0.25 - len : 0.25);
      parts.push(l);
    }
  // two loose sticks in front
  for (let i = 0; i < 2; i++) {
    const s = layDown(pastelStick(cols[(i * 3 + 2) % cols.length], len, r, p.art.label ?? "Camlin"), 0);
    s.rotation.y = deg(18 + i * 14);
    s.position.set(-2.5 + i * 3.4, r, d / 2 + 1.6 + i * 0.9);
    parts.push(s);
  }
  const g = group(parts);
  g.rotation.y = deg(-22);
  return { object: g };
}

/* ---------------------------------------------------------------- colour pencils */
export function colourPencil(c, o = {}) {
  return hexPencil({
    length: o.length ?? 17.5,
    acrossFlats: 0.74,
    cone: 2.0,
    lead: 0.55,
    leadR: 0.16,
    lead_color: c,
    leadProps: "rgb(0,140,0)",
    paint: (ctx, W, H, { pxOf, faceRow }) => {
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, W, H);
      // dipped end slightly darker
      ctx.fillStyle = M.shade(c, -0.18);
      ctx.fillRect(0, 0, pxOf(0.5), H);
      const row = faceRow(4);
      const ink = M.luminance(c) > 0.45 ? "#3b3324" : "#e6c77a";
      text(ctx, o.brand ?? "FABER-CASTELL", pxOf(2.2), row + 16, { size: 44, weight: 800, color: ink, spacing: 4 });
      text(ctx, o.line ?? "Classic Colour", pxOf(7.6), row + 16, { size: 42, weight: 600, color: ink });
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(pxOf(1.4), row - 16);
      ctx.lineTo(pxOf(1.85), row);
      ctx.lineTo(pxOf(1.4), row + 16);
      ctx.fill();
    },
  });
}

export function colourPencils(p, o = {}) {
  const cols = p.art.colors;
  const pick = [0, 2, 3, 5, 6, 8, 9, 11, 12, 14, 15, 16].slice(0, o.n ?? 12).map((i) => cols[i % cols.length]);
  const pencils = pick.map((c) => colourPencil(c, { brand: (p.art.label ?? "Faber-Castell").toUpperCase() }));
  const obj = fan(pencils, { gap: 0.9, dTheta: 2.4, stagger: [0, 1.1, 0.4, 1.6, 0.8, 1.9, 0.2, 1.3, 0.6, 1.7, 0.3, 1.0], yaw: 32 });
  ground(obj);
  return { object: obj };
}

/* ---------------------------------------------------------------- sketching tin */
export function lumograph(grade, blue = "#1f4fa3", dark = "#0d1b3e") {
  return hexPencil({
    length: 17.5,
    acrossFlats: 0.72,
    cone: 2.0,
    lead: 0.5,
    leadR: 0.1,
    paint: (ctx, W, H, { pxOf, faceRow }) => {
      ctx.fillStyle = blue;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, pxOf(0.55), H);
      ctx.fillStyle = "#e8edf5";
      ctx.fillRect(pxOf(0.55), 0, pxOf(0.06), H);
      const row = faceRow(4);
      text(ctx, "STAEDTLER", pxOf(2.0), row + 16, { size: 44, weight: 800, color: "#ffffff", spacing: 4 });
      text(ctx, "Mars Lumograph", pxOf(6.2), row + 16, { size: 42, weight: 600, color: "#ffffff" });
      text(ctx, grade, pxOf(11.0), row + 17, { size: 50, weight: 800, color: "#ffffff" });
    },
  });
}

export function sketchTin(p) {
  const [blue, dark, silver] = p.art.colors;
  const grades = ["6B", "5B", "4B", "3B", "2B", "B", "HB", "F", "H", "2H", "3H", "4H"];
  const n = 12;
  const pw = 0.86;
  const w = 19.0,
    d = n * pw + 0.9,
    h = 1.1;
  const tinOut = M.lacquer(blue, { rough: 0.3, extra: { metalness: 0.25 } });
  const tinIn = M.metal(silver, { rough: 0.35 });
  const base = tray(w, d, h, 0.07, 0.45, tinOut, tinIn, { rimMat: M.metal(silver, { rough: 0.25 }) });
  const parts = [base];
  for (let i = 0; i < n; i++) {
    const pc = layDown(lumograph(grades[i], blue, dark), 0);
    pc.position.set(-8.75, 0.07 + 0.36, -d / 2 + 0.45 + pw / 2 + i * pw);
    parts.push(pc);
  }
  // lid lying flat behind, printed face up
  const lidArt = canvasTexture(1900, Math.round((1900 * d) / w), (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, M.shade(blue, 0.08));
    g.addColorStop(1, M.shade(blue, -0.12));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = dark;
    ctx.fillRect(0, H * 0.72, W, H * 0.28);
    text(ctx, "STAEDTLER", W * 0.06, H * 0.27, { size: H * 0.13, weight: 800, color: "#ffffff", spacing: 8 });
    text(ctx, p.art.label ?? "Mars Lumograph", W * 0.06, H * 0.5, { size: H * 0.16, weight: 600, color: "#ffffff" });
    text(ctx, "12 DRAWING PENCILS · 6B – 4H", W * 0.06, H * 0.62, { size: H * 0.055, weight: 700, color: "rgba(255,255,255,0.8)", spacing: 4 });
    for (let i = 0; i < 12; i++) text(ctx, grades[i], W * (0.06 + i * 0.075), H * 0.88, { size: H * 0.06, weight: 700, color: "#ffffff" });
  });
  const lid = mesh(slab(w + 0.1, d + 0.1, 0.5, { r: 0.5, bevel: 0.2, bevelSegs: 6 }), [M.lacquer("#ffffff", { rough: 0.28, extra: { map: lidArt, metalness: 0.2 } }), tinOut]);
  lid.position.set(1.2, 0, -d - 1.4);
  lid.rotation.y = deg(4);
  const g = group([...parts, lid]);
  g.rotation.y = deg(-20);
  return { object: g };
}

/* ---------------------------------------------------------------- brush pens */
export function brushPens(p) {
  const cols = p.art.colors;
  const pens = cols.slice(0, 10).map((c, i) => {
    const L = 18.4,
      r = 0.56;
    const parts = [];
    const map = canvasTexture(2048, 512, (ctx, W, H) => {
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, W, H);
      const ink = "#2d3036";
      text(ctx, "Tombow", W * 0.2, H * 0.72, { size: 50, weight: 800, color: ink });
      text(ctx, `${p.art.label ?? "ABT"}  Dual Brush Pen`, W * 0.37, H * 0.72, { size: 40, weight: 600, color: ink });
      text(ctx, String(400 + i * 37), W * 0.75, H * 0.72, { size: 44, weight: 700, color: ink });
    });
    const body = M.satin("#ffffff", { rough: 0.45, clearcoat: 0.3, extra: { map } });
    parts.push(mesh(lathe(prof([[0.5, 2.6], [r, 2.8], [r, 14.0], [0.5, 14.2]], 0.05, 0.3), 128, { uvSwap: true }), body));
    const capMat = M.plastic(M.shade(c, -0.08), { rough: 0.3, clearcoat: 0.6 });
    // small back cap (fine tip) and large front cap (brush tip)
    parts.push(mesh(lathe(prof([[0, 0], [0.42, 0], [0.5, 0.3], [0.5, 2.9], [0.46, 3.0]], [0, 0.18, 0.08, 0, 0], 0.15), 96), capMat));
    parts.push(mesh(lathe(prof([[0.58, 13.9], [0.62, 14.1], [0.62, L - 0.7], [0.45, L], [0, L + 0.02]], [0, 0.04, 0.35, 0.2, 0], 0.2), 96), capMat));
    return group(parts);
  });
  const obj = fan(pens, { gap: 1.32, dTheta: 0, stagger: [0, 0.8, 0.3, 1.2, 0.5, 1.0, 0.1, 0.9, 0.4, 1.1], yaw: 30 });
  ground(obj);
  return { object: obj };
}

/* ---------------------------------------------------------------- brushes */
export function brushes(p, o = {}) {
  const [handle, ferrule, hair] = p.art.colors;
  const n = o.n ?? p.art.count ?? 5;
  const sizes = [0.22, 0.26, 0.3, 0.34, 0.38, 0.42, 0.46];
  const bs = [];
  for (let i = 0; i < n; i++) bs.push(brush({ length: 17.5 + i * 0.9, handleR: sizes[i] + 0.06, handle, ferrule, hair, hairL: 0.9 + i * 0.35 }));
  const obj = fan(bs, { gap: 1.15, dTheta: 3.4, stagger: [0, 0.6, 0.2, 0.9, 0.4, 0.7, 0.3], yaw: 30 });
  ground(obj);
  return { object: obj };
}

/* ---------------------------------------------------------------- poster colour jars */
export function posterJars(p) {
  const cols = p.art.colors;
  const parts = [];
  const R = 1.35,
    Hj = 2.3;
  const capMat = M.plastic("#f6f6f4", { rough: 0.35, clearcoat: 0.4 });
  cols.slice(0, 10).forEach((c, i) => {
    const row = Math.floor(i / 5),
      col = i % 5;
    const x = (col - 2) * (2 * R + 0.45) + (row ? R * 0.75 : -R * 0.2),
      z = -row * (2 * R + 0.7) + R;
    const jar = group();
    // translucent jar wall over the paint
    jar.add(mesh(lathe(prof([[0, 0], [R * 0.9, 0], [R, 0.25], [R, Hj - 0.2], [R * 0.86, Hj], [0, Hj]], [0, 0.2, 0.1, 0.1, 0.05, 0], 0.2), 96), M.lacquer(c, { rough: 0.12, ccRough: 0.04 })));
    jar.add(ribbed(Hj - 0.05, Hj + 0.95, R * 1.02, 24, capMat, 0.025));
    jar.add(mesh(lathe(prof([[0, Hj + 0.9], [R * 1.01, Hj + 0.9], [R * 0.98, Hj + 1.05], [0, Hj + 1.06]], [0, 0.1, 0.1, 0], 0.05), 96), capMat));
    const lab = printTex(1024, 256, (ctx, W, H) => {
      ctx.fillStyle = "rgba(255,255,255,0.96)";
      ctx.fillRect(0, H * 0.1, W, H * 0.8);
      text(ctx, p.art.label ?? "Camlin", W * 0.5, H * 0.52, { size: H * 0.36, weight: 800, color: c === "#111111" ? "#111" : c, align: "center", family: DISPLAY });
      text(ctx, "POSTER COLOUR · 15 ml", W * 0.5, H * 0.78, { size: H * 0.16, weight: 700, color: "#3a3f46", align: "center", spacing: 3 });
    });
    // wrap label around the front: use a partial cylinder (three's convention: θ=0 at +z)
    const lg = new THREE.CylinderGeometry(R + 0.006, R + 0.006, 0.95, 64, 1, true, -Math.PI * 0.42, Math.PI * 0.84);
    jar.add(mesh(lg, M.print(lab, { rough: 0.4, clearcoat: 0.3 }), { pos: [0, Hj * 0.48, 0], noCast: true }));
    jar.position.set(x, 0, z);
    jar.rotation.y = deg(18);
    parts.push(jar);
  });
  const g = group(parts);
  g.rotation.y = deg(-16);
  return { object: g, view: { camera: { elev: 36 } } };
}

/* ---------------------------------------------------------------- canvas boards */
export function canvasBoards(p) {
  const [cloth, back] = p.art.colors;
  const r = rng(21);
  const weave = canvasTexture(1024, 1024, (ctx, W, H) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, W, H);
    const step = 8;
    for (let y = 0; y < H; y += step)
      for (let x = 0; x < W; x += step) {
        const over = ((x + y) / step) % 2 === 0;
        const v = over ? 150 + r() * 40 : 90 + r() * 30;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
      }
  }, { data: true });
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  weave.repeat.set(16, 20);
  const w = 20.3,
    d = 25.4,
    t = 0.32;
  const top = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(cloth), roughness: 0.92, bumpMap: weave, bumpScale: 3.0, sheen: 0.3, sheenColor: new THREE.Color("#ffffff") });
  const side = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(M.shade(cloth, -0.04)), roughness: 0.9, bumpMap: weave, bumpScale: 0.8 });
  const kraft = canvasTexture(1400, 1750, (ctx, W, H) => {
    ctx.fillStyle = back;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = `rgba(${r() > 0.5 ? "255,250,240" : "90,70,40"},${0.04 + r() * 0.06})`;
      ctx.fillRect(r() * W, r() * H, 2 + r() * 10, 1 + r() * 2);
    }
    // printed back label
    ctx.fillStyle = "#fbf8f1";
    ctx.fillRect(W * 0.52, H * 0.66, W * 0.4, H * 0.27);
    text(ctx, "BRUSTRO", W * 0.56, H * 0.74, { size: H * 0.04, weight: 800, color: "#1d1f22", spacing: 6 });
    text(ctx, "CANVAS BOARD", W * 0.56, H * 0.79, { size: H * 0.024, weight: 700, color: "#3a3f46", spacing: 3 });
    text(ctx, "8 × 10 in · 20 × 25 cm", W * 0.56, H * 0.835, { size: H * 0.022, weight: 500, color: "#3a3f46" });
    text(ctx, "100% cotton · triple primed", W * 0.56, H * 0.875, { size: H * 0.02, weight: 500, color: "#6a6f77" });
  });
  const kraftMat = M.paper("#ffffff", { map: kraft, rough: 0.9 });
  const items = [];
  const back0 = mesh(slab(w, d, t, { r: 0.12, bevel: 0.08, bevelSegs: 4 }), [kraftMat, side], { pos: [3.2, 0, 3.6] });
  back0.rotation.y = deg(12);
  items.push(back0);
  for (let i = 1; i < 3; i++) {
    const b = mesh(slab(w, d, t, { r: 0.12, bevel: 0.08, bevelSegs: 4 }), [top, side], { pos: [i * 0.8 - 2.2, i * (t + 0.005), -i * 0.7 - 0.2] });
    b.rotation.y = deg(i * 4 - 8);
    items.push(b);
  }
  const g = group(items);
  g.rotation.y = deg(-22);
  return { object: g };
}

/* ---------------------------------------------------------------- willow charcoal */
export function charcoal(p) {
  const [c1, c2] = p.art.colors;
  const n = p.art.count ?? 6;
  const r = rng(33);
  const streak = canvasTexture(1024, 256, (ctx, W, H) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) {
      const v = Math.round(60 + r() * 140);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(r() * W, r() * H, 40 + r() * 300, 1 + r() * 3);
    }
  }, { data: true });
  const tone = canvasTexture(1024, 256, (ctx, W, H) => {
    ctx.fillStyle = "#3a3a3d";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 420; i++) {
      const v = Math.round(25 + r() * 70);
      ctx.fillStyle = `rgba(${v},${v},${v + 3},0.8)`;
      ctx.fillRect(r() * W, r() * H, 60 + r() * 380, 1 + r() * 4);
    }
  });
  const mat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color("#ffffff"), map: tone, roughness: 0.62, metalness: 0.25, bumpMap: streak, bumpScale: 3, sheen: 0.8, sheenColor: new THREE.Color("#9a9aa2"), sheenRoughness: 0.45 });
  void c1;
  void c2;
  const sticks = [];
  for (let i = 0; i < n; i++) {
    const L = 14 + r() * 1.6;
    const rad = 0.28 + r() * 0.18;
    const sec = [];
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * Math.PI * 2;
      const rr = 1 + 0.08 * Math.sin(a * 3 + i) + 0.05 * Math.sin(a * 7 + i * 2);
      sec.push([rr * Math.cos(a), rr * Math.sin(a)]);
    }
    const pr = [[0, 0]];
    for (let k = 0; k <= 60; k++) {
      const y = 0.05 + (k / 60) * (L - 0.1);
      pr.push([rad * (1 + 0.06 * Math.sin(y * 1.7 + i) + 0.04 * Math.sin(y * 5.3)), y]);
    }
    pr.push([0, L]);
    const geo = sweep(sec, pr, { uvSwap: true });
    // gentle bend
    const pos = geo.attributes.position;
    const bend = (r() - 0.5) * 0.5;
    for (let k = 0; k < pos.count; k++) {
      const y = pos.getY(k);
      pos.setX(k, pos.getX(k) + bend * Math.sin((y / L) * Math.PI));
    }
    geo.computeVertexNormals();
    sticks.push(mesh(geo, mat));
  }
  const obj = fan(sticks, { gap: 1.05, dTheta: 3.6, stagger: [0, 1.4, 0.5, 2.0, 0.9, 1.6], yaw: 30, roll: [0.3, 1.2, 2.2, 0.8, 1.7, 2.6] });
  ground(obj);
  return { object: obj };
}

/* ---------------------------------------------------------------- kneadable eraser */
function lump(w, h, d, seed, mat, o = {}) {
  const g = rbox(w, h, d, Math.min(w, h, d) * 0.45, 10, true);
  const pos = g.attributes.position;
  const r = rng(seed);
  const ph = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const n = 0.06 * Math.sin(x * 2.1 + ph[0]) * Math.cos(z * 1.7 + ph[1]) + 0.04 * Math.sin(y * 3.3 + x * 1.3 + ph[2]);
    const s = 1 + n;
    pos.setXYZ(i, x * s, Math.max(0, y * (1 + n * 0.6)), z * s);
    if (o.taper) {
      const t = THREE.MathUtils.clamp((x + w / 2) / w, 0, 1);
      const k = 1 - o.taper * t * t;
      pos.setY(i, pos.getY(i) * k);
      pos.setZ(i, pos.getZ(i) * k);
    }
  }
  g.computeVertexNormals();
  return mesh(g, mat);
}

export function kneadable(p) {
  const [grey, dark] = p.art.colors;
  const putty = M.rubber(grey, { rough: 0.62, sheen: 0.5 });
  const caseMat = M.plastic(dark, { rough: 0.35, clearcoat: 0.5 });
  const w = 5.6,
    d = 4.0;
  const base = tray(w, d, 1.0, 0.12, 0.6, caseMat, caseMat, { lip: 0.05 });
  const block = lump(w - 0.5, 1.15, d - 0.5, 3, putty);
  block.position.y = 0.12;
  // clear lid lying beside, printed
  const lidArt = printTex(1024, 768, (ctx, W, H) => {
    text(ctx, "FABER-CASTELL", W / 2, H * 0.45, { size: H * 0.11, weight: 800, color: "rgba(255,255,255,0.95)", align: "center", spacing: 6 });
    text(ctx, "Kneadable Art Eraser", W / 2, H * 0.62, { size: H * 0.08, weight: 500, color: "rgba(255,255,255,0.9)", align: "center" });
  });
  const lid = tray(w + 0.1, d + 0.1, 0.9, 0.1, 0.65, M.clear("#e8eef6", { opacity: 0.35, env: 2.4 }), M.clear("#e8eef6", { opacity: 0.3, env: 2.4 }), { lip: 0.05 });
  const lidPrint = mesh(flatPlane(w - 0.6, d - 0.6), M.print(lidArt, { rough: 0.2 }), { pos: [0, 0.101, 0], noCast: true });
  const lidG = group([lid, lidPrint]);
  lidG.rotation.y = deg(16);
  lidG.position.set(4.6, 0, -3.4);
  // a kneaded piece pulled into a point
  const piece = lump(3.6, 0.9, 1.5, 8, putty, { taper: 0.75 });
  piece.rotation.y = deg(-30);
  piece.position.set(-3.2, 0, 3.4);
  const g = group([base, block, lidG, piece]);
  g.rotation.y = deg(-12);
  return { object: g };
}
