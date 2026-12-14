/** Writing instruments: pens, pencils, markers, ink. */
import * as THREE from "three";
import { sweep, lathe, circleSection, polygonSection, mesh, group, layDown, ground, bounds } from "../lib/geo.js";
import { canvasTexture, text, SANS, DISPLAY } from "../lib/tex.js";
import * as M from "../lib/mat.js";
import { prof, flatCircleSection, fountainNib, metalTip, clip, hexPencil, wrapLabel, printTex, seg, ribbed, fan, shell } from "./parts.js";

const deg = THREE.MathUtils.degToRad;

/** Place a pen-like object (built along +Y) on the ground with yaw (deg) and roll. */
function place(obj, { yaw = 0, roll = 0, x = 0, z = 0 } = {}) {
  const g = layDown(obj, roll);
  g.rotation.y = deg(yaw);
  g.position.set(x, 0, z);
  ground(g);
  return g;
}

/** Barrel print texture (uvSwap layout: x = along length, y = around). */
function barrelPrint(len, draw, o = {}) {
  const W = o.w ?? 2048,
    H = o.h ?? 512;
  return canvasTexture(W, H, (ctx) => {
    ctx.fillStyle = o.bg ?? "#ffffff";
    ctx.fillRect(0, 0, W, H);
    draw(ctx, W, H, { px: (y) => (y / len) * W });
  });
}

/* ---------------------------------------------------------------- fountain pen (Kakuno) */
export function fountainPen(p) {
  const [bodyC, capC] = p.art.colors;
  const label = p.art.label ?? "KAKUNO";
  // --- barrel: rounded hexagon, gently tapering to a domed end
  const L = 8.7;
  const a = 0.6; // apothem
  const hex = polygonSection(6, 0.2, 10, 4, 0);
  const barrelProfile = prof(
    [
      [0, 0],
      [a * 0.86, 0],
      [a * 0.92, 0.9],
      [a, 3.2],
      [a, L - 0.25],
      [a * 0.9, L],
      [0.0, L],
    ],
    [0, 0.32, 0.4, 0, 0.12, 0.08, 0],
    0.18,
    10,
  );
  const print = barrelPrint(
    L,
    (ctx, W, H, { px }) => {
      // face at 240° (row 0.75H) faces the camera
      const row = 0.75 * H;
      text(ctx, label.toLowerCase(), px(4.9), row + 16, { size: 52, weight: 500, color: "#e8ecf2", align: "center", spacing: 3, family: SANS });
      text(ctx, "PILOT", px(2.0), row + 12, { size: 34, weight: 700, color: "rgba(232,236,242,0.85)", align: "center", spacing: 6 });
    },
    { bg: bodyC },
  );
  const bodyMat = M.plastic("#ffffff", { rough: 0.3, clearcoat: 0.7, ccRough: 0.08, extra: { map: print } });
  const barrel = mesh(sweep(hex, barrelProfile, { uvSwap: true }), bodyMat);

  // --- grip section: soft triangular profile with a flared lip, turned 60° so the nib faces the camera
  const gripMat = M.plastic(M.shade(bodyC, 0.04), { rough: 0.42, clearcoat: 0.35 });
  const tri = polygonSection(3, 0.62, 16, 4, Math.PI);
  const gripProfile = prof(
    [
      [0.47, L - 0.3],
      [0.5, L + 0.05],
      [0.47, L + 1.6],
      [0.43, L + 2.12],
      [0.5, L + 2.32],
      [0.44, L + 2.45],
      [0.3, L + 2.45],
    ],
    [0, 0.06, 0.3, 0.1, 0.08, 0.04, 0],
    0.08,
    8,
  );
  const grip = mesh(sweep(tri, gripProfile), gripMat);
  // shoulder ring that closes the barrel onto the grip
  const ring = mesh(
    lathe(prof([[0.0, L - 0.02], [0.52, L - 0.02], [0.53, L + 0.04], [0.5, L + 0.1]], 0.02, 0.05), 96),
    M.plastic(M.shade(bodyC, -0.25), { rough: 0.45 }),
  );
  const nib = fountainNib(L + 2.1, 0.4, 2.35, { smiley: true, brand: "PILOT", grade: "F" });
  const front = group([grip, nib]);
  front.rotation.y = Math.PI / 3;
  const pen = group([barrel, ring, front]);

  // --- cap: round with an anti-roll flat, domed top, dark inner cap in the mouth
  const CL = 5.9,
    cr = 0.72;
  const capSec = flatCircleSection(144, 0.84, 0.04);
  const capProfile = prof(
    [
      [0.6, 0.0],
      [cr * 0.97, 0.0],
      [cr, 0.4],
      [cr, CL - 0.9],
      [cr * 0.82, CL - 0.08],
      [0, CL],
    ],
    [0, 0.05, 0.1, 0.5, 0.35, 0],
    0.18,
    10,
  );
  const capPrint = barrelPrint(
    CL,
    (ctx, W, H, { px }) => {
      text(ctx, "PILOT", px(CL - 2.2), 0.72 * H + 14, { size: 40, weight: 700, color: "rgba(255,255,255,0.9)", align: "center", spacing: 10 });
    },
    { bg: capC, w: 1024, h: 512 },
  );
  const capMat = M.plastic("#ffffff", { rough: 0.28, clearcoat: 0.8, ccRough: 0.06, extra: { map: capPrint } });
  const cap = mesh(sweep(capSec, capProfile, { uvSwap: true }), capMat);
  // cavity (profile top→bottom so normals face inward)
  const cavity = mesh(
    lathe(prof([[0, 2.6], [0.5, 2.6], [0.56, 0.3], [0.6, 0.0]], 0.15, 0.2), 96),
    M.satin(M.shade(capC, -0.55), { rough: 0.7 }),
  );
  const capG = group([cap, cavity]);

  // flats: barrel lies on its 0° face; cap lies on its flat (+x side → down)
  const penObj = place(pen, { yaw: 44, roll: 0, x: 0.4, z: 0.9 });
  const capObj = place(capG, { yaw: 44, roll: 0 });
  // cap behind the pen, toward the barrel end, nose pointing the same way
  capObj.position.set(-2.6, capObj.position.y, -2.0);
  return { object: group([penObj, capObj]), view: { fill: [0.82, 0.78] } };
}

/* ---------------------------------------------------------------- pencils */
function noris(ctx, W, H, { pxOf, faceRow, L }, colors, label) {
  const [yellow, black, endC] = [colors[0], colors[1], "#c8202a"];
  ctx.fillStyle = yellow;
  ctx.fillRect(0, 0, W, H);
  // black bands centred on every edge (between faces)
  for (let k = 0; k <= 6; k++) {
    const r = (k / 6) * H;
    ctx.fillStyle = black;
    ctx.fillRect(0, r - H * 0.028, W, H * 0.056);
  }
  // red dipped end cap
  ctx.fillStyle = endC;
  ctx.fillRect(0, 0, pxOf(0.55), H);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(pxOf(0.55) - 2, 0, 3, H);
  // print on the face toward the camera (face 4)
  const row = faceRow(4);
  text(ctx, "STAEDTLER", pxOf(2.4), row + 17, { size: 50, weight: 800, color: "#151515", spacing: 3 });
  text(ctx, `${label ?? "Noris"}`, pxOf(6.6), row + 17, { size: 52, weight: 700, color: "#151515" });
  text(ctx, "HB", pxOf(9.2), row + 17, { size: 50, weight: 800, color: "#151515" });
  text(ctx, "2", pxOf(10.2), row + 17, { size: 44, weight: 700, color: "#151515" });
  text(ctx, "Made in Germany", pxOf(11.2), row + 15, { size: 30, weight: 500, color: "#151515" });
  void L;
}
function apsara(ctx, W, H, { pxOf, faceRow }, colors, label) {
  const [black, gold] = [colors[0], colors[1]];
  ctx.fillStyle = black;
  ctx.fillRect(0, 0, W, H);
  // fine gold pin-stripe near each edge
  for (let k = 0; k <= 6; k++) {
    const r = (k / 6) * H;
    ctx.fillStyle = "rgba(201,162,39,0.0)";
    ctx.fillRect(0, r - 2, W, 4);
  }
  // end: gold dipped band + black cap
  ctx.fillStyle = gold;
  ctx.fillRect(pxOf(0.0), 0, pxOf(0.45), H);
  ctx.fillStyle = black;
  ctx.fillRect(pxOf(0.45), 0, pxOf(0.12), H);
  const row = faceRow(4);
  text(ctx, (label ?? "APSARA").toUpperCase(), pxOf(2.2), row + 18, { size: 54, weight: 800, color: gold, spacing: 6 });
  text(ctx, "Platinum", pxOf(6.0), row + 18, { size: 50, weight: 600, color: gold });
  text(ctx, "EXTRA DARK", pxOf(8.7), row + 16, { size: 40, weight: 700, color: gold, spacing: 3 });
}

export function makePencil(p, o = {}) {
  const isNoris = /noris/i.test(p.art.label ?? "") || p.art.colors[0].toLowerCase() === "#f2c230";
  const goldText = !isNoris;
  return hexPencil({
    length: o.length ?? 17.5,
    acrossFlats: 0.72,
    cone: o.cone ?? 2.05,
    lead: 0.5,
    leadR: 0.1,
    paint: (ctx, W, H, h) => (isNoris ? noris(ctx, W, H, h, p.art.colors, "Noris") : apsara(ctx, W, H, h, p.art.colors, p.art.label)),
    propsPaint: goldText
      ? (ctx, w, h, { X }) => {
          // gold end band is metallic foil
          ctx.fillStyle = "rgb(0,70,230)";
          ctx.fillRect(0, 0, X(0.45), h);
        }
      : null,
  });
}

export function pencilPack(p, o = {}) {
  const n = o.n ?? Math.min(p.art.count ?? 7, 7);
  const items = [];
  // fanned from a virtual pivot behind the pencils: backs ~touching, tips spread
  const dTheta = deg(2.9);
  const D = 0.9 / dTheta;
  const stagger = [0.0, 1.5, 0.55, 2.2, 0.9, 1.8, 0.3];
  for (let i = 0; i < n; i++) {
    const pencil = makePencil(p);
    const g = layDown(pencil, 0);
    g.position.x = D + stagger[i % 7];
    const fan = group([g]);
    fan.rotation.y = (i - (n - 1) / 2) * dTheta;
    items.push(fan);
  }
  const all = group(items);
  all.rotation.y = deg(30);
  ground(all);
  return { object: all };
}

/* ---------------------------------------------------------------- pens */
/** Print helper for wrap labels: transparent canvas, text along x. */
function labelTex(W, H, draw) {
  return printTex(W, H, (ctx) => draw(ctx, W, H));
}

/** Pilot V7: clear barrel showing the ink + feeder comb, needle tip, cap posted on the back. */
export function rollerball(p) {
  const [ink, grey] = p.art.colors;
  const parts = [];
  const blue = M.plastic(ink, { rough: 0.28, clearcoat: 0.7 });
  // end plug
  parts.push(mesh(lathe(prof([[0, 0], [0.38, 0], [0.47, 0.3], [0.47, 0.6]], [0, 0.12, 0.08, 0], 0.08), 96), blue));
  // ink reservoir (seen through the barrel)
  parts.push(seg(0.55, 7.9, 0.37, 0.37, M.lacquer(M.shade(ink, -0.25), { rough: 0.1, ccRough: 0.04 }), 0.06));
  // free-ink feeder comb
  const combMat = M.plastic(grey, { rough: 0.3, clearcoat: 0.3 });
  for (let i = 0; i < 12; i++) parts.push(seg(7.95 + i * 0.13, 8.02 + i * 0.13, 0.41, 0.41, combMat, 0.01, 64));
  parts.push(seg(7.9, 9.65, 0.2, 0.2, combMat, 0.02, 48));
  // clear barrel
  const clearMat = M.clear("#ffffff", { opacity: 0.12, env: 3.0 });
  parts.push(mesh(lathe(prof([[0.47, 0.45], [0.5, 0.6], [0.49, 9.7], [0.47, 9.7]], 0.04, 0.3), 128), clearMat));
  // front cone (smoky grey translucent → opaque here) + needle tip
  parts.push(mesh(lathe(prof([[0, 9.6], [0.47, 9.6], [0.47, 9.9], [0.3, 11.0], [0.2, 11.45], [0, 11.45]], [0, 0.03, 0.15, 0.4, 0.04, 0], 0.1), 96), M.plastic("#b8c0cc", { rough: 0.25, clearcoat: 0.6 })));
  parts.push(metalTip(11.4, 0.17, 0.75, { needle: true }));
  // white print on the clear barrel
  const tx = labelTex(2048, 256, (ctx, W, H) => {
    text(ctx, "PILOT", W * 0.05, H * 0.66, { size: H * 0.5, weight: 800, color: "#ffffff", spacing: 10 });
    text(ctx, "V7  Hi-Tecpoint  0.7", W * 0.34, H * 0.66, { size: H * 0.42, weight: 600, color: "#ffffff", spacing: 3 });
  });
  parts.push(wrapLabel(0.503, 2.5, 7.9, 240, 60, tx));
  // posted cap with chrome clip
  const cap = mesh(lathe(prof([[0, -3.0], [0.45, -3.0], [0.6, -2.6], [0.6, 2.2], [0.53, 2.25], [0.5, 2.2]], [0, 0.2, 0.25, 0.03, 0.02, 0], 0.2), 128), blue);
  const capRing = seg(1.85, 2.2, 0.605, 0.605, M.chrome(), 0.02);
  parts.push(cap, capRing, clip(-2.4, 1.3, 0.6, { width: 0.34 }));
  const pen = group(parts);
  return { object: place(pen, { yaw: 48, roll: 0 }), view: { fill: [0.84, 0.8] } };
}

/** Uni-ball Signo UM-120: black barrel, ribbed grip, silver trim; cap lying beside. */
export function gelPen(p) {
  const [body, trim] = p.art.colors;
  const black = M.plastic(body, { rough: 0.22, clearcoat: 0.9, ccRough: 0.04 });
  const silver = M.metal(trim, { rough: 0.2 });
  const parts = [];
  parts.push(mesh(lathe(prof([[0, 0], [0.4, 0], [0.5, 0.3], [0.5, 8.6], [0.48, 8.8]], [0, 0.14, 0.1, 0.02, 0], 0.25), 128), black));
  parts.push(seg(8.75, 9.15, 0.5, 0.5, silver, 0.02));
  parts.push(ribbed(9.1, 11.6, 0.47, 14, M.rubber("#2a2c31", { rough: 0.6 }), 0.03));
  parts.push(mesh(lathe(prof([[0, 11.55], [0.45, 11.55], [0.36, 12.3], [0.2, 12.65], [0, 12.65]], [0, 0.04, 0.2, 0.04, 0], 0.08), 96), black));
  parts.push(metalTip(12.6, 0.18, 0.55));
  const tx = labelTex(2048, 256, (ctx, W, H) => {
    text(ctx, "uni-ball", W * 0.06, H * 0.64, { size: H * 0.46, weight: 700, color: "#d9dce2" });
    text(ctx, "SIGNO  UM-120  0.7", W * 0.32, H * 0.64, { size: H * 0.4, weight: 600, color: "#d9dce2", spacing: 4 });
  });
  parts.push(wrapLabel(0.503, 1.4, 7.6, 240, 56, tx));
  const pen = group(parts);
  // cap
  const capParts = [
    mesh(lathe(prof([[0.5, 0.0], [0.58, 0.0], [0.6, 0.3], [0.6, 5.0], [0.45, 5.5], [0, 5.55]], [0, 0.03, 0.05, 0.4, 0.25, 0], 0.2), 128), black),
    seg(0.0, 0.35, 0.605, 0.605, silver, 0.02),
    mesh(new THREE.CircleGeometry(0.5, 48).rotateX(Math.PI / 2), M.satin("#0d0e10"), { pos: [0, 0.4, 0] }),
    clip(0, 4.0, 0.6, { width: 0.3, mat: silver }),
  ];
  // clip rises from the cap's closed end
  capParts[3].rotation.x = Math.PI;
  capParts[3].position.y = 5.0;
  const capG = group(capParts);
  capG.rotation.z = 0;
  const penObj = place(pen, { yaw: 44, x: 0.5, z: 0.8 });
  const capObj = place(capG, { yaw: 44 });
  capObj.position.set(-3.2, capObj.position.y, -2.2);
  ground(capObj);
  return { object: group([penObj, capObj]), view: { fill: [0.82, 0.78] } };
}

/** Capped stick pen for packs. o: { r, L, capLen, section, barrel, cap, end, print, grip } */
function cappedPen(o) {
  const L = o.L ?? 14.4,
    r = o.r ?? 0.46,
    capLen = o.capLen ?? 5.4;
  const parts = [];
  const sec = o.section === "tri" ? polygonSection(3, 0.55, 16, 6, Math.PI) : o.section === "oval" ? flatCircleSection(128, 0.9, 0.06) : circleSection(128);
  const barrelEnd = L - capLen + 0.25;
  const bprof = prof(
    [
      [0, 0],
      [r * 0.7, 0],
      [r, 0.35],
      [r, barrelEnd - 0.1],
      [r * 0.92, barrelEnd],
      [0, barrelEnd],
    ],
    [0, 0.15, 0.12, 0.05, 0, 0],
    0.2,
    8,
  );
  const barrelMat = o.barrelMat ?? M.plastic(o.barrel, { rough: 0.3, clearcoat: 0.6 });
  parts.push(mesh(sweep(sec, bprof, { uvSwap: true }), o.barrelMap ? M.plastic("#ffffff", { rough: 0.3, clearcoat: 0.6, extra: { map: o.barrelMap } }) : barrelMat));
  if (o.end) parts.push(mesh(lathe(prof([[0, -0.15], [r * 0.6, -0.15], [r * 0.82, 0.25], [r * 0.8, 0.45], [0, 0.45]], [0, 0.1, 0.06, 0, 0], 0.05), 96), M.plastic(o.end, { rough: 0.3, clearcoat: 0.6 })));
  const cr = r + 0.07;
  const capSec = o.section === "tri" ? polygonSection(3, 0.55, 16, 6, Math.PI) : o.section === "oval" ? flatCircleSection(128, 0.9, 0.06) : circleSection(128);
  const cs = o.section === "tri" ? 1.0 : 1;
  const cprof = prof(
    [
      [cr * 0.92 * cs, L - capLen],
      [cr * cs, L - capLen + 0.25],
      [cr * cs, L - 0.6],
      [cr * 0.7 * cs, L],
      [0, L + 0.02],
    ],
    [0, 0.05, 0.4, 0.2, 0],
    0.2,
    8,
  );
  const capMat = M.plastic(o.cap, { rough: 0.26, clearcoat: 0.75, ccRough: 0.06 });
  parts.push(mesh(sweep(capSec, cprof, { uvSwap: true }), o.capMap ? M.plastic("#ffffff", { rough: 0.26, clearcoat: 0.75, extra: { map: o.capMap } }) : capMat));
  if (o.clip !== false) {
    // clip rising from near the cap top, running back toward the barrel
    const c = clip(0, capLen - 1.2, cr * cs, { width: o.clipW ?? 0.32, mat: o.clipMat ?? capMat });
    c.rotation.x = Math.PI; // flip so it rises from the cap's closed end
    c.position.y = L - 0.5;
    parts.push(c);
  }
  if (o.extra) o.extra.forEach((e) => parts.push(e));
  return group(parts);
}

export function penPack(p, o = {}) {
  const cols = p.art.colors;
  const n = o.n ?? Math.min(p.art.count ?? cols.length, 7);
  const label = p.art.label ?? "";
  const pens = [];
  for (let i = 0; i < n; i++) {
    const c = cols[i % cols.length];
    let pen;
    if (/GRIP/i.test(label)) {
      // triangular barrel with grip dots
      const L = 14.6,
        capLen = 5.2;
      const map = canvasTexture(2048, 512, (ctx, W, H) => {
        ctx.fillStyle = c;
        ctx.fillRect(0, 0, W, H);
        const px = (y) => (y / (L - capLen + 0.25)) * W;
        // grip dots near the tip end (just behind the cap)
        ctx.fillStyle = M.shade(c, 0.35);
        for (let x = px(5.6); x < px(9.2); x += 26) for (let y = 10; y < H; y += 26) {
          ctx.beginPath();
          ctx.arc(x + ((y / 26) % 2) * 13, y, 7, 0, Math.PI * 2);
          ctx.fill();
        }
        text(ctx, "FABER-CASTELL", px(0.9), H * 0.78, { size: 34, weight: 700, color: "rgba(255,255,255,0.9)", spacing: 3 });
        text(ctx, "GRIP X5", px(3.4), H * 0.78, { size: 36, weight: 800, color: "rgba(255,255,255,0.9)" });
      });
      pen = cappedPen({ L, capLen, r: 0.5, section: "tri", barrelMap: map, cap: c, end: c });
    } else if (/FRIXION/i.test(label)) {
      const L = 15.2,
        capLen = 5.6;
      const map = canvasTexture(2048, 512, (ctx, W, H) => {
        ctx.fillStyle = M.mix(c, "#ffffff", 0.08);
        ctx.fillRect(0, 0, W, H);
        const px = (y) => (y / (L - capLen + 0.25)) * W;
        ctx.fillStyle = "#3b3f45";
        ctx.fillRect(px(6.0), 0, W, H);
        text(ctx, "PILOT", px(0.9), H * 0.7, { size: 40, weight: 800, color: "#ffffff", spacing: 6 });
        text(ctx, "FriXion ball  0.7", px(2.4), H * 0.7, { size: 40, weight: 600, color: "#ffffff" });
      });
      const eraser = mesh(lathe(prof([[0, L - 0.2], [0.42, L - 0.2], [0.42, L + 0.5], [0.3, L + 0.75], [0, L + 0.78]], [0, 0.02, 0.15, 0.1, 0], 0.08), 96), M.rubber(M.shade(c, 0.05), { rough: 0.8 }));
      pen = cappedPen({ L, capLen, r: 0.48, barrelMap: map, cap: c, end: c, clipMat: M.plastic(M.shade(c, -0.1), { rough: 0.3 }), extra: [eraser] });
    } else {
      // Cello Butterflow: frosted white barrel, blue cap / end, chrome clip
      const L = 14.3,
        capLen = 5.0;
      const map = canvasTexture(2048, 512, (ctx, W, H) => {
        ctx.fillStyle = cols[1] ?? "#f4f4f2";
        ctx.fillRect(0, 0, W, H);
        const px = (y) => (y / (L - capLen + 0.25)) * W;
        ctx.fillStyle = c;
        ctx.fillRect(px(6.3), 0, W, H); // rubber grip zone in cap colour
        text(ctx, "Cello", px(1.0), H * 0.72, { size: 48, weight: 800, color: c });
        text(ctx, label || "BUTTERFLOW", px(2.5), H * 0.72, { size: 40, weight: 700, color: "#30343a", spacing: 4 });
      });
      pen = cappedPen({ L, capLen, r: 0.45, barrelMap: map, barrel: cols[1], cap: c, end: c, clipMat: M.chrome() });
    }
    pens.push(pen);
  }
  const gap = /GRIP/i.test(label) ? 1.25 : 1.15;
  const obj = fan(pens, { gap, dTheta: n > 4 ? 3.2 : 5, stagger: [0, 1.2, 0.4, 1.8, 0.7, 1.5], yaw: 32 });
  ground(obj);
  return { object: obj };
}

export function highlighters(p, o = {}) {
  const cols = p.art.colors;
  const pens = cols.slice(0, o.n ?? 5).map((c) => {
    const L = 12.4,
      capLen = 4.2;
    const map = canvasTexture(2048, 512, (ctx, W, H) => {
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, W, H);
      const px = (y) => (y / (L - capLen + 0.25)) * W;
      text(ctx, "FABER-CASTELL", px(0.9), H * 0.71, { size: 36, weight: 700, color: "#1d1f22", spacing: 3 });
      text(ctx, p.art.label ?? "TEXTLINER", px(3.8), H * 0.71, { size: 46, weight: 800, color: "#1d1f22", spacing: 2 });
      text(ctx, "48", px(6.9), H * 0.71, { size: 46, weight: 800, color: "#1d1f22" });
    });
    return cappedPen({ L, capLen, r: 0.62, section: "oval", barrelMap: map, cap: c, end: M.shade(c, -0.12), clipW: 0.4 });
  });
  const obj = fan(pens, { gap: 1.5, dTheta: pens.length > 1 ? 4 : 0, stagger: [0, 1.0, 0.3, 1.4, 0.6], yaw: 30, roll: 0 });
  ground(obj);
  return { object: obj };
}

export function fineliners(p) {
  const cols = p.art.colors;
  const pens = cols.slice(0, 10).map((c, i) => {
    const L = 15.4,
      capLen = 4.0;
    const map = canvasTexture(2048, 512, (ctx, W, H) => {
      ctx.fillStyle = "#8d949d";
      ctx.fillRect(0, 0, W, H);
      const px = (y) => (y / (L - capLen + 0.25)) * W;
      ctx.fillStyle = c;
      ctx.fillRect(px(10.2), 0, W, H); // colour-coded grip end under the cap
      text(ctx, "STAEDTLER", px(1.0), H * 0.78, { size: 38, weight: 800, color: "#ffffff", spacing: 4 });
      text(ctx, `${p.art.label?.toLowerCase() ?? "triplus"} fineliner 0.3`, px(4.1), H * 0.78, { size: 38, weight: 600, color: "rgba(255,255,255,0.9)" });
    });
    void i;
    return cappedPen({ L, capLen, r: 0.42, section: "tri", barrelMap: map, cap: c, end: c, clipW: 0.26 });
  });
  const obj = fan(pens, { gap: 0.98, dTheta: 2.2, stagger: [0, 0.6, 0.2, 0.9, 0.4, 1.1, 0.1, 0.7, 0.3, 1.0], yaw: 30 });
  ground(obj);
  return { object: obj };
}

/** Tombow MONO graph: shake mechanical pencil with tri-colour MONO clip and twist eraser. */
export function mechPencil(p) {
  const [navy, white, blue] = p.art.colors;
  const body = M.plastic(navy, { rough: 0.24, clearcoat: 0.85, ccRough: 0.05 });
  const parts = [];
  // eraser + white end cap
  parts.push(mesh(lathe(prof([[0, -0.6], [0.2, -0.6], [0.27, -0.4], [0.27, 0.1]], [0, 0.12, 0.04, 0], 0.05), 64), M.rubber("#f4f4f2", { rough: 0.8 })));
  parts.push(mesh(lathe(prof([[0.27, 0.0], [0.42, 0.0], [0.45, 0.2], [0.45, 2.2], [0.44, 2.3]], [0, 0.06, 0.05, 0, 0], 0.15), 96), M.plastic(white, { rough: 0.25, clearcoat: 0.8 })));
  // barrel
  parts.push(mesh(lathe(prof([[0.44, 2.25], [0.45, 2.3], [0.45, 9.2], [0.44, 9.3]], [0, 0.02, 0.02, 0], 0.3), 128), body));
  // grip: rubber with fine rings
  parts.push(ribbed(9.25, 12.0, 0.45, 22, M.rubber("#22252b", { rough: 0.55 }), 0.02));
  // chrome cone + sliding sleeve
  parts.push(mesh(lathe(prof([[0, 11.95], [0.42, 11.95], [0.34, 12.6], [0.16, 13.2], [0, 13.2]], [0, 0.03, 0.2, 0.03, 0], 0.06), 96), M.chrome()));
  parts.push(seg(13.15, 13.55, 0.06, 0.06, M.steel(), 0.01, 32));
  parts.push(seg(13.5, 13.62, 0.028, 0.028, M.graphite(), 0.005, 24));
  // MONO clip with blue/white/black stripes
  const stripe = canvasTexture(256, 1024, (ctx, W, H) => {
    ctx.fillStyle = "#f2f2f0";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = blue;
    ctx.fillRect(0, H * 0.45, W, H * 0.12);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, H * 0.57, W, H * 0.12);
    ctx.fillStyle = "#16171a";
    ctx.fillRect(0, H * 0.69, W, H * 0.12);
  });
  parts.push(clip(0.5, 5.2, 0.45, { width: 0.42, mat: M.plastic("#ffffff", { rough: 0.25, clearcoat: 0.7, extra: { map: stripe } }) }));
  const tx = labelTex(2048, 256, (ctx, W, H) => {
    text(ctx, (p.art.label ?? "MONO graph").replace("graph", ""), W * 0.05, H * 0.68, { size: H * 0.55, weight: 800, color: "#ffffff", spacing: 6 });
    text(ctx, "graph", W * 0.31, H * 0.68, { size: H * 0.55, weight: 500, color: "#ffffff" });
    text(ctx, "Tombow  0.5", W * 0.62, H * 0.66, { size: H * 0.38, weight: 600, color: "rgba(255,255,255,0.8)", spacing: 3 });
  });
  parts.push(wrapLabel(0.452, 4.2, 8.6, 240, 52, tx));
  return { object: place(group(parts), { yaw: 48 }), view: { fill: [0.84, 0.8] } };
}

/** Camlin ink bottle: square glass bottle, royal-blue ink, cream screw cap and paper label. */
export function inkBottle(p) {
  const [ink, cream] = p.art.colors;
  const parts = [];
  const sq = polygonSection(4, 0.32, 14, 6, 0);
  const a = 2.35; // half-width (apothem)
  const H = 6.4;
  // glass shell
  const shellProf = prof(
    [
      [0, 0],
      [a * 0.94, 0],
      [a, 0.3],
      [a, H * 0.74],
      [a * 0.44, H * 0.91],
      [0, H * 0.91],
    ],
    [0, 0.25, 0.3, 0.9, 0.3, 0],
    0.2,
    10,
  );
  const glassMat = M.clear("#f6f9fc", { opacity: 0.08, env: 2.2, rough: 0.03 });
  parts.push(seg(H * 0.88, H + 0.05, 1.0, 1.0, M.clear("#f6f9fc", { opacity: 0.25, env: 3 }), 0.05));
  const glass = mesh(sweep(sq, shellProf), glassMat);
  // thick glass base (lightly green tinted, more opaque)
  const base = mesh(sweep(sq, prof([[0, 0.02], [a * 0.92, 0.02], [a * 0.96, 0.28], [a * 0.95, 0.55], [0, 0.55]], [0, 0.2, 0.1, 0.05, 0], 0.1)), M.clear("#dfece8", { opacity: 0.55, env: 2.2 }));
  // ink volume
  const inkMat = M.lacquer("#0e1862", { rough: 0.2, clearcoat: 0.25, ccRough: 0.12, extra: { envMapIntensity: 0.6 } });
  const inkBody = mesh(sweep(sq, prof([[0, 0.56], [a * 0.93, 0.56], [a * 0.95, 0.8], [a * 0.95, H * 0.66], [0, H * 0.66]], [0, 0.15, 0.1, 0.04, 0], 0.2)), inkMat);
  parts.push(inkBody, base, glass);
  // cap: ribbed cream screw cap
  const capMat = M.plastic(cream, { rough: 0.4, clearcoat: 0.25 });
  parts.push(ribbed(H - 0.05, H + 1.35, 1.12, 26, capMat, 0.035));
  parts.push(mesh(lathe(prof([[0, H + 1.3], [1.1, H + 1.3], [1.08, H + 1.45], [0, H + 1.45]], [0, 0.1, 0.1, 0], 0.05), 96), capMat));
  // paper label on the front face
  const lab = canvasTexture(1024, 1024, (ctx, W, Hh) => {
    ctx.fillStyle = cream;
    ctx.fillRect(0, 0, W, Hh);
    ctx.fillStyle = ink;
    ctx.fillRect(0, Hh * 0.62, W, Hh * 0.38);
    text(ctx, p.art.label ?? "Camlin", W / 2, Hh * 0.24, { size: Hh * 0.2, weight: 800, color: ink, align: "center", family: DISPLAY });
    text(ctx, "FOUNTAIN PEN INK", W / 2, Hh * 0.38, { size: Hh * 0.062, weight: 700, color: "#30343a", align: "center", spacing: 6 });
    ctx.fillStyle = "#30343a";
    ctx.fillRect(W * 0.3, Hh * 0.44, W * 0.4, 3);
    text(ctx, "Royal Blue", W / 2, Hh * 0.55, { size: Hh * 0.1, weight: 500, color: "#30343a", align: "center", family: '"DejaVu Serif"' });
    text(ctx, "60 ml", W / 2, Hh * 0.84, { size: Hh * 0.1, weight: 700, color: "#ffffff", align: "center" });
  });
  const labW = 3.4,
    labH = 3.3;
  const labMesh = mesh(new THREE.PlaneGeometry(labW, labH), M.paper("#ffffff", { map: lab, rough: 0.75 }));
  // front face normal: after the 45° rotation the faces point at ±x/±z diagonals; put the label on +z-ish face
  const faceDir = new THREE.Vector3(0, 0, 1);
  labMesh.position.set(faceDir.x * (a + 0.012), H * 0.37, faceDir.z * (a + 0.012));
  labMesh.lookAt(faceDir.x * 10, H * 0.37, faceDir.z * 10);
  labMesh.userData.noCast = true;
  parts.push(labMesh);
  const g = group(parts);
  g.rotation.y = deg(-28);
  return { object: g, view: { camera: { elev: 24 }, fill: [0.7, 0.76] } };
}
