/** Writing instruments: pens, pencils, markers, ink. */
import * as THREE from "three";
import { sweep, lathe, circleSection, polygonSection, mesh, group, layDown, ground, bounds } from "../lib/geo.js";
import { canvasTexture, text, SANS, DISPLAY } from "../lib/tex.js";
import * as M from "../lib/mat.js";
import { prof, flatCircleSection, fountainNib, metalTip, clip, hexPencil } from "./parts.js";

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
  const penObj = place(pen, { yaw: 38, roll: 0, x: 0.4, z: 0.9 });
  const capObj = place(capG, { yaw: 38, roll: 0 });
  // cap behind the pen, toward the barrel end, nose pointing the same way
  capObj.position.set(-2.9, capObj.position.y, -1.6);
  return { object: group([penObj, capObj]) };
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

export function pencilPack(p) {
  const n = Math.min(p.art.count ?? 7, 7);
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
