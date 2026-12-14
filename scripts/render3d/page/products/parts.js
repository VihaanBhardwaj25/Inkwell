/** Shared parts for writing instruments: nibs, tips, clips, pencils, caps. All built along +Y. */
import * as THREE from "three";
import { sweep, lathe, fillet, densify, circleSection, polygonSection, mesh, group, layDown } from "../lib/geo.js";
import { canvasTexture, text, SANS } from "../lib/tex.js";
import * as M from "../lib/mat.js";

/** Profile helper: points [[r, y]] → filleted + densified sweep profile. */
export function prof(pts, r = 0.04, step = 0.25, segs = 6) {
  return densify(fillet(pts, r, segs), step);
}

/** Circle section with a flat (anti-roll) on +x side at distance c (0..1), softly blended. */
export function flatCircleSection(n = 120, c = 0.86, k = 0.03) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const ca = Math.cos(a);
    let r = 1;
    if (ca > 0.05) {
      const rf = c / ca;
      r = -k * Math.log(Math.exp(-1 / k) + Math.exp(-rf / k));
    }
    pts.push([r * ca, r * Math.sin(a)]);
  }
  return pts;
}

/**
 * Thick curved sheet (nibs, clips). f(s, t) → [x, y, z] for s∈[0,1] (along), t∈[-1,1] (across);
 * the sheet is offset by `thick` along −normal. uv = ((t+1)/2, s) on the top surface.
 */
export function shell(f, ns, nt, thick, mats) {
  const pos = [],
    uv = [];
  const P = [];
  for (let j = 0; j <= ns; j++)
    for (let i = 0; i <= nt; i++) {
      const s = j / ns,
        t = (i / nt) * 2 - 1;
      P.push(new THREE.Vector3(...f(s, t)));
    }
  const W = nt + 1;
  const at = (j, i) => P[j * W + i];
  const nrm = (j, i) => {
    const a = at(Math.min(j + 1, ns), i).clone().sub(at(Math.max(j - 1, 0), i));
    const b = at(j, Math.min(i + 1, nt)).clone().sub(at(j, Math.max(i - 1, 0)));
    return b.cross(a).normalize();
  };
  const top = new THREE.BufferGeometry(),
    bot = new THREE.BufferGeometry(),
    rim = new THREE.BufferGeometry();
  const tp = [],
    bp = [],
    tuv = [],
    idx = [];
  for (let j = 0; j <= ns; j++)
    for (let i = 0; i <= nt; i++) {
      const p = at(j, i),
        n = nrm(j, i);
      tp.push(p.x, p.y, p.z);
      const q = p.clone().addScaledVector(n, -thick);
      bp.push(q.x, q.y, q.z);
      tuv.push(i / nt, j / ns);
    }
  for (let j = 0; j < ns; j++)
    for (let i = 0; i < nt; i++) {
      const a = j * W + i,
        b = a + 1,
        c = a + W,
        d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  top.setAttribute("position", new THREE.Float32BufferAttribute(tp, 3));
  top.setAttribute("uv", new THREE.Float32BufferAttribute(tuv, 2));
  top.setIndex(idx);
  top.computeVertexNormals();
  // orient: make sure normals point along f's "up"
  bot.setAttribute("position", new THREE.Float32BufferAttribute(bp, 3));
  bot.setAttribute("uv", new THREE.Float32BufferAttribute(tuv, 2));
  bot.setIndex(idx.slice().reverse());
  bot.computeVertexNormals();
  // rim around the outline
  const ring = [];
  for (let i = 0; i <= nt; i++) ring.push([0, i]);
  for (let j = 1; j <= ns; j++) ring.push([j, nt]);
  for (let i = nt - 1; i >= 0; i--) ring.push([ns, i]);
  for (let j = ns - 1; j >= 1; j--) ring.push([j, 0]);
  const rp = [],
    ridx = [];
  ring.forEach(([j, i]) => {
    const k = j * W + i;
    rp.push(tp[k * 3], tp[k * 3 + 1], tp[k * 3 + 2], bp[k * 3], bp[k * 3 + 1], bp[k * 3 + 2]);
  });
  const R = ring.length;
  for (let k = 0; k < R; k++) {
    const a = k * 2,
      b = a + 1,
      c = ((k + 1) % R) * 2,
      d = c + 1;
    ridx.push(a, c, b, b, c, d);
  }
  rim.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3));
  rim.setIndex(ridx);
  rim.computeVertexNormals();
  return group([mesh(top, mats.top), mesh(bot, mats.bottom ?? mats.top), mesh(rim, mats.edge ?? mats.top)]);
}

/** Engraved steel nib texture (smiley for Kakuno, plain otherwise). */
function nibTexture(o = {}) {
  return canvasTexture(512, 1024, (ctx, w, h) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    const cx = w / 2;
    // canvas y: 0 = tip (s=1), h = base (s=0)
    const sy = (s) => (1 - s) * h;
    // slit from tip to breather hole
    const hole = o.hole ?? 0.52;
    ctx.strokeStyle = "rgba(20,20,22,0.95)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, sy(1));
    ctx.lineTo(cx, sy(hole));
    ctx.stroke();
    ctx.fillStyle = "rgba(18,18,20,1)";
    ctx.beginPath();
    ctx.arc(cx, sy(hole), 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(60,60,64,0.75)";
    ctx.fillStyle = "rgba(60,60,64,0.75)";
    if (o.smiley) {
      // eyes + smile below the breather hole
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx, sy(hole - 0.03), 92, Math.PI * 0.18, Math.PI * 0.82);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx - 70, sy(hole - 0.03), 13, 0, Math.PI * 2);
      ctx.arc(cx + 70, sy(hole - 0.03), 13, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // decorative scroll lines
      ctx.lineWidth = 4;
      for (const d of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + d * 40, sy(hole - 0.02));
        ctx.quadraticCurveTo(cx + d * 150, sy(hole - 0.12), cx + d * 170, sy(0.1));
        ctx.stroke();
      }
    }
    ctx.save();
    ctx.translate(cx, sy(0.18));
    text(ctx, o.brand ?? "PILOT", 0, 0, { size: 58, weight: 700, color: "rgba(55,55,60,0.8)", align: "center", spacing: 6 });
    text(ctx, o.grade ?? "F", 0, 66, { size: 46, weight: 600, color: "rgba(55,55,60,0.8)", align: "center" });
    ctx.restore();
  });
}

/**
 * Steel fountain-pen nib + black feed, sitting on the pen axis starting at y = y0, pointing +Y.
 * r = section radius where the nib emerges, len = exposed length.
 */
export function fountainNib(y0, r, len, o = {}) {
  const tex = nibTexture(o);
  const steel = M.metal(o.color ?? "#d7d9dc", { rough: 0.16, extra: { map: tex, bumpMap: tex, bumpScale: 1.2 } });
  const steelB = M.metal("#c9ccd0", { rough: 0.25 });
  const halfW = (s) => {
    // shoulders then elegant taper to a rounded point
    const base = r * 0.98;
    if (s < 0.35) return base * (1 - 0.06 * s);
    const k = (s - 0.35) / 0.65;
    return Math.max(0.012, base * 0.98 * Math.pow(1 - Math.pow(k, 1.6), 0.9));
  };
  const nib = shell(
    (s, t) => {
      const R = r * (1.0 - 0.18 * s); // curvature flattens slightly to the tip
      const hw = halfW(s);
      const phi = (t * hw) / R;
      const lift = 0.04 * s * s; // gentle upward sweep at the tip
      return [R * Math.sin(phi), y0 + s * len, R * Math.cos(phi) - 0.0 + lift - r * 0.08];
    },
    64,
    24,
    0.022,
    { top: steel, bottom: steelB, edge: steelB },
  );
  // nib geometry above uses z as "up" around the axis: rotate so the nib's top faces object −x
  // (which becomes world +y after layDown).
  nib.rotation.y = -Math.PI / 2;
  // feed: black ribbed half-cylinder under the nib
  const feedMat = M.plastic("#17181b", { rough: 0.45, clearcoat: 0.2 });
  const feedLen = len * 0.78;
  const feed = mesh(
    lathe(
      prof(
        [
          [0, y0 - 0.2],
          [r * 0.82, y0 - 0.2],
          [r * 0.78, y0 + feedLen * 0.6],
          [r * 0.45, y0 + feedLen],
          [0, y0 + feedLen + 0.02],
        ],
        0.05,
        0.1,
      ),
      64,
    ),
    feedMat,
  );
  feed.scale.set(1, 1, 0.92);
  feed.position.x = r * 0.12;
  const fins = group();
  for (let i = 0; i < 9; i++) {
    const fy = y0 + 0.08 + i * (feedLen * 0.055);
    const fin = mesh(new THREE.CylinderGeometry(r * 0.8, r * 0.8, 0.035, 48, 1, false), feedMat, { pos: [r * 0.18, fy, 0] });
    fins.add(fin);
  }
  return group([nib, feed, fins]);
}

/** Conical writing tip: metal cone + ball / needle. */
export function metalTip(y0, rBase, len, o = {}) {
  const mat = o.mat ?? M.chrome();
  const pts = o.needle
    ? [
        [rBase, y0],
        [rBase * 0.95, y0 + len * 0.25],
        [rBase * 0.32, y0 + len * 0.62],
        [rBase * 0.16, y0 + len * 0.64],
        [rBase * 0.14, y0 + len],
        [0, y0 + len + 0.01],
      ]
    : [
        [rBase, y0],
        [rBase * 0.55, y0 + len * 0.7],
        [rBase * 0.22, y0 + len],
        [0, y0 + len + 0.01],
      ];
  return mesh(lathe(prof(pts, 0.02, 0.05, 4), 64), mat);
}

/** Pocket clip: curved strip lying along +Y on the −x side of a barrel of radius r. */
export function clip(y0, y1, r, o = {}) {
  const w = o.width ?? 0.36;
  const mat = o.mat ?? M.chrome();
  const L = y1 - y0;
  const g = shell(
    (s, t) => {
      const y = y0 + s * L;
      // rises from the cap, runs parallel, ends in a small rounded foot
      const h = r + 0.06 + 0.11 * Math.min(1, s * 6) - 0.07 * Math.max(0, (s - 0.86) / 0.14) ** 2;
      const x = t * w * 0.5 * (1 - 0.25 * Math.max(0, (s - 0.8) / 0.2) ** 2);
      return [-h, y, x];
    },
    40,
    8,
    0.05,
    { top: mat },
  );
  return g;
}

/**
 * Pencil texture in (length, around) space for a hex pencil laid down with layDown().
 * sharpen: { len (cone length), lead (lead length) }; faces: 6.
 */
export function hexPencil(o) {
  const L = o.length ?? 17.5;
  const af = o.acrossFlats ?? 0.72;
  const a = af / 2;
  const cone = o.cone ?? 2.0;
  const lead = o.lead ?? 0.55;
  const leadR = o.leadR ?? 0.1;
  const capLen = o.capLen ?? 0;
  const ferrule = o.ferrule ?? 0; // eraser-tipped pencils
  const section = polygonSection(6, o.round ?? 0.16, 8, 4, 0);
  const coneR = (y) => {
    const tip = L;
    const yc = tip - cone; // cone base
    if (y <= yc) return Infinity;
    const t = (y - yc) / (tip - yc); // 0..1
    // wood cone from full radius to lead radius, then the graphite point
    const woodEnd = tip - lead;
    if (y <= woodEnd) return (a / Math.cos(Math.PI / 6)) * (1 - (y - yc) / (woodEnd - yc)) + leadR * ((y - yc) / (woodEnd - yc));
    const k = (y - woodEnd) / lead;
    return Math.max(0.004, leadR * (1 - k) + 0.006 * k);
  };
  // profile (scale for the section) along length: tiny back fillet
  const back = 0.035;
  const pts = [[0, 0]];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    pts.push([a * (1 - back * 2.2) + a * back * 2.2 * Math.sin((t * Math.PI) / 2), back * (1 - Math.cos((t * Math.PI) / 2)) * 2]);
  }
  const ys = [];
  for (let y = 0.1; y < L - cone; y += 0.35) ys.push(y);
  for (let i = 0; i <= 70; i++) ys.push(L - cone + (cone * i) / 70);
  ys.sort((p, q) => p - q);
  for (const y of ys) if (y > pts[pts.length - 1][1] + 1e-4) pts.push([a, y]);
  const geo = sweep(section, pts, { clampR: coneR, uvSwap: true });

  // texture
  const TW = 4096,
    TH = 512;
  const yOf = (px) => (px / TW) * L;
  const pxOf = (y) => (y / L) * TW;
  const faceRow = (k) => ((2 * k + 1) / 12) * TH; // face centre rows
  const map = canvasTexture(TW, TH, (ctx) => {
    o.paint(ctx, TW, TH, { pxOf, faceRow, L });
    // wood + graphite: per column of "around" param compute where the cone cuts the hex
    const n = section.length;
    const lens = [0];
    for (let i = 1; i <= n; i++) lens.push(lens[i - 1] + Math.hypot(section[i % n][0] - section[i - 1][0], section[i % n][1] - section[i - 1][1]));
    const per = lens[n];
    const woodGrad = ctx.createLinearGradient(pxOf(L - cone), 0, pxOf(L - lead), 0);
    woodGrad.addColorStop(0, o.wood ?? "#d8b48a");
    woodGrad.addColorStop(1, o.woodTip ?? "#e6c9a4");
    for (let row = 0; row < TH; row++) {
      const p = row / TH; // around param (v = 1 - p, flipY)
      // find section radius at this param
      let i = 0;
      while (i < n && lens[i + 1] / per < p) i++;
      const q = section[i % n];
      const rs = Math.hypot(q[0], q[1]) * a;
      // solve coneR(y) = rs on the wood part
      const yc = L - cone,
        woodEnd = L - lead;
      const R0 = a / Math.cos(Math.PI / 6);
      const t = (R0 - rs) / (R0 - leadR);
      const yCut = yc + t * (woodEnd - yc);
      ctx.fillStyle = woodGrad;
      ctx.fillRect(pxOf(yCut) - 1, row, pxOf(woodEnd) - pxOf(yCut) + 2, 1);
    }
    // a thin darker line where lacquer ends (paint edge)
    ctx.fillStyle = o.lead_color ?? "#2c2d30";
    ctx.fillRect(pxOf(L - lead), 0, TW - pxOf(L - lead), TH);
  });
  map.anisotropy = 16;
  // one data texture drives clearcoat (R), roughness (G) and metalness (B)
  const props = canvasTexture(
    TW / 4,
    16,
    (ctx, w, h) => {
      const X = (y) => (pxOf(y) / TW) * w;
      ctx.fillStyle = "rgb(255,77,0)"; // lacquer: clearcoat 1, roughness .30
      ctx.fillRect(0, 0, w, h);
      if (o.propsPaint) o.propsPaint(ctx, w, h, { X });
      ctx.fillStyle = "rgb(0,200,0)"; // wood: matte, no coat
      ctx.fillRect(X(L - cone), 0, w, h);
      ctx.fillStyle = o.leadProps ?? "rgb(0,120,110)"; // graphite: semi-gloss, a bit metallic
      ctx.fillRect(X(L - lead), 0, w, h);
    },
    { data: true },
  );
  props.generateMipmaps = false;
  props.minFilter = THREE.LinearFilter;
  const mat = new THREE.MeshPhysicalMaterial({
    map,
    roughness: 1,
    roughnessMap: props,
    metalness: 1,
    metalnessMap: props,
    clearcoat: 0.6,
    clearcoatMap: props,
    clearcoatRoughness: 0.1,
  });
  void capLen;
  void ferrule;
  void faceRow;
  void circleSection;
  void SANS;
  return mesh(geo, mat);
}

/**
 * Curved print label wrapped on a round barrel (radius r) between y0..y1, centred on section
 * angle `center` (deg, 240 = faces the camera once laid down), spanning `span` degrees.
 * Canvas x runs along the barrel (y0 → y1), canvas up = towards smaller angles (screen-up).
 */
export function wrapLabel(r, y0, y1, center, span, tex, o = {}) {
  const nt = 24,
    ny = 2;
  const pos = [],
    uv = [],
    idx = [];
  const th0 = deg2rad(center - span / 2),
    th1 = deg2rad(center + span / 2);
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nt; i++) {
      const th = th0 + ((th1 - th0) * i) / nt,
        y = y0 + ((y1 - y0) * j) / ny;
      pos.push(r * Math.cos(th), y, -r * Math.sin(th));
      uv.push(j / ny, 1 - i / nt);
    }
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nt; i++) {
      const a = j * (nt + 1) + i,
        b = a + 1,
        c = a + nt + 1,
        d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = mesh(g, M.print(tex, { rough: o.rough ?? 0.35, clearcoat: o.clearcoat ?? 0.5, metalness: o.metalness ?? 0 }));
  m.userData.noCast = true;
  return m;
}
const deg2rad = (d) => (d * Math.PI) / 180;

/** Transparent print texture for wrapLabel / decals. draw(ctx, W, H). */
export function printTex(W, H, draw) {
  return canvasTexture(W, H, (ctx) => draw(ctx, W, H));
}

/** Simple filleted turned segment (cylinder/cone) between y0..y1. */
export function seg(y0, y1, r0, r1, mat, f = 0.04, segs = 96) {
  return mesh(
    lathe(
      prof(
        [
          [0, y0],
          [r0, y0],
          [r1, y1],
          [0, y1],
        ],
        [0, Math.min(f, r0 * 0.5), Math.min(f, r1 * 0.5), 0],
        Math.max(0.05, (y1 - y0) / 10),
        6,
      ),
      segs,
    ),
    mat,
  );
}

/** Ribbed grip: n shallow rings between y0..y1. */
export function ribbed(y0, y1, r, n, mat, depth = 0.025) {
  const pts = [
    [0, y0],
    [r - depth, y0],
  ];
  for (let i = 0; i <= n * 8; i++) {
    const t = i / (n * 8);
    const y = y0 + 0.02 + t * (y1 - y0 - 0.04);
    pts.push([r - depth * (0.5 - 0.5 * Math.cos(t * n * Math.PI * 2)), y]);
  }
  pts.push([r - depth, y1], [0, y1]);
  return mesh(lathe(pts, 96), mat);
}

/** Fan out objects built along +Y (back at y=0): backs ~`gap` apart, opening by dTheta (deg). */
export function fan(objs, { gap = 1.2, dTheta = 3, stagger = [], yaw = 30, roll = 0 } = {}) {
  const dt = deg2rad(dTheta);
  const D = gap / Math.max(dt, 1e-3);
  const n = objs.length;
  const items = objs.map((o, i) => {
    const g = layDown(o, Array.isArray(roll) ? roll[i] : roll);
    g.position.x = D + (stagger[i % (stagger.length || 1)] ?? 0);
    const f = group([g]);
    f.rotation.y = (i - (n - 1) / 2) * dt;
    if (dTheta === 0) {
      g.position.x = stagger[i % (stagger.length || 1)] ?? 0;
      f.position.z = (i - (n - 1) / 2) * gap;
    }
    return f;
  });
  const all = group(items);
  all.rotation.y = deg2rad(yaw);
  return all;
}
