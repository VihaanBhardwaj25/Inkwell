/** Art supplies: watercolour sets, tubes, pastels, pencils, brushes, canvases, charcoal … */
import * as THREE from "three";
import { slab, rbox, mesh, group, ground, flatPlane, lathe, sweep, circleSection, polygonSection, layDown, roundedRectShape, extrudeUp, bounds } from "../lib/geo.js";
import { canvasTexture, text, roundRect, rng, SANS, DISPLAY, SERIF } from "../lib/tex.js";
import * as M from "../lib/mat.js";
import { prof, shell } from "./parts.js";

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

  // lid: open, leaning back; inside is a white mixing palette with wells
  const lidH = 0.5;
  const wells = canvasTexture(1024, 512, (ctx, W, H) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) {
      const x = W * (0.06 + i * 0.152),
        y = H * 0.12;
      const g = ctx.createRadialGradient(x + W * 0.065, y + H * 0.36, 2, x + W * 0.065, y + H * 0.36, W * 0.08);
      g.addColorStop(0, "#202020");
      g.addColorStop(0.75, "#6a6a6a");
      g.addColorStop(1, "#808080");
      ctx.fillStyle = g;
      roundRect(ctx, x, y, W * 0.13, H * 0.76, W * 0.03);
      ctx.fill();
    }
  });
  wells.colorSpace = THREE.NoColorSpace;
  const lid = tray(w, d - 1.5, lidH, 0.08, 0.5, tin, M.lacquer("#f7f7f4", { rough: 0.22, extra: { bumpMap: wells, bumpScale: 3 } }), { rimMat: M.metal("#d9dcdf", { rough: 0.25 }) });
  // a touch of mixed colour in two wells
  const stain = canvasTexture(1024, 512, (ctx, W, H) => {
    ctx.filter = "blur(10px)";
    const blobs = [
      [0.125, cols[7] ?? "#4cc9f0"],
      [0.43, cols[2] ?? "#e63946"],
      [0.735, cols[9] ?? "#2b9348"],
    ];
    for (const [x, c] of blobs) {
      ctx.fillStyle = c;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(W * x, H * 0.55, W * 0.04, H * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const lidInnerW = w - 0.16,
    lidInnerD = d - 1.5 - 0.16;
  const st = mesh(flatPlane(lidInnerW, lidInnerD), M.print(stain, { rough: 0.3, clearcoat: 0.6 }), { pos: [0, 0.081, 0], noCast: true });
  const lidG = group([lid, st]);
  // hinge at the back edge: rotate around x so the lid stands leaning back
  const hinge = group([lidG]);
  lidG.position.set(0, 0, (d - 1.5) / 2);
  lidG.rotation.x = 0;
  hinge.rotation.x = deg(-72);
  hinge.position.set(0, h, -d / 2);
  // flip so the inside faces forward: lid built upside (inside up) then rotated about back edge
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
