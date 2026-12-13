/** Geometry helpers: filleted profiles, swept sections (pens, pencils), rounded slabs, decals. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const V2 = THREE.Vector2;

/**
 * Round the corners of an open polyline. pts: [[x,y],...]; r: radius for every interior corner
 * (number or array aligned with pts, 0 = sharp). Returns [[x,y],...] with arcs.
 */
export function fillet(pts, r = 0.1, segs = 8) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const rad = Array.isArray(r) ? r[i] ?? 0 : r;
    const p = new V2(...pts[i]),
      a = new V2(...pts[i - 1]),
      b = new V2(...pts[i + 1]);
    const da = a.clone().sub(p),
      db = b.clone().sub(p);
    const la = da.length(),
      lb = db.length();
    if (!rad || la < 1e-6 || lb < 1e-6) {
      out.push(pts[i]);
      continue;
    }
    da.divideScalar(la);
    db.divideScalar(lb);
    const ang = Math.acos(THREE.MathUtils.clamp(da.dot(db), -1, 1));
    if (ang > Math.PI - 1e-3) {
      out.push(pts[i]);
      continue;
    }
    let t = rad / Math.tan(ang / 2);
    t = Math.min(t, la * 0.5, lb * 0.5);
    const rr = t * Math.tan(ang / 2);
    const p1 = p.clone().addScaledVector(da, t),
      p2 = p.clone().addScaledVector(db, t);
    const bis = da.clone().add(db).normalize();
    const c = p.clone().addScaledVector(bis, Math.sqrt(t * t + rr * rr));
    let a1 = Math.atan2(p1.y - c.y, p1.x - c.x),
      a2 = Math.atan2(p2.y - c.y, p2.x - c.x);
    let d = a2 - a1;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    for (let k = 0; k <= segs; k++) {
      const an = a1 + (d * k) / segs;
      out.push([c.x + rr * Math.cos(an), c.y + rr * Math.sin(an)]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Densify a polyline so straight runs get intermediate rings (smoother normals / texture). */
export function densify(pts, maxStep) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1],
      [x1, y1] = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / maxStep));
    for (let k = 1; k <= n; k++) out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
  }
  return out;
}

/* ------------------------------------------------------------------ sections */
export function circleSection(n = 96) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([Math.cos(a), Math.sin(a)]);
  }
  return pts;
}
/**
 * Rounded regular polygon with apothem 1 (across-flats = 2). rc = corner radius (same units).
 * rot = rotation (radians). First face centre sits at angle rot.
 */
export function polygonSection(sides, rc = 0.15, segsCorner = 10, flatSegs = 6, rot = 0) {
  const pts = [];
  const R = 1 / Math.cos(Math.PI / sides); // circumradius
  const cd = (1 - rc) / Math.cos(Math.PI / sides); // corner arc centre distance
  for (let k = 0; k < sides; k++) {
    const faceA = rot + (k / sides) * Math.PI * 2; // face centre direction
    const c0 = faceA - Math.PI / sides,
      c1 = faceA + Math.PI / sides; // corners around this face
    // flat from end of corner c0 arc to start of corner c1 arc
    const p0 = [cd * Math.cos(c0) + rc * Math.cos(faceA), cd * Math.sin(c0) + rc * Math.sin(faceA)];
    const p1 = [cd * Math.cos(c1) + rc * Math.cos(faceA), cd * Math.sin(c1) + rc * Math.sin(faceA)];
    for (let i = 0; i < flatSegs; i++) {
      const t = i / flatSegs;
      pts.push([p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t]);
    }
    // corner arc around c1
    const cx = cd * Math.cos(c1),
      cy = cd * Math.sin(c1);
    const nextFace = faceA + (Math.PI * 2) / sides;
    for (let i = 0; i < segsCorner; i++) {
      const a = faceA + ((nextFace - faceA) * i) / segsCorner;
      pts.push([cx + rc * Math.cos(a), cy + rc * Math.sin(a)]);
    }
  }
  void R;
  return pts;
}

/**
 * Sweep a closed cross-section along Y with a radial scale profile.
 * profile: [[s, y], ...] bottom→top (s = scale applied to the section).
 * clampR(y): optional max radius at height y (sharpened cones cut through hex barrels).
 * Returns indexed geometry with uv (u around section by arc length, v = (y - y0)/(y1 - y0)).
 */
export function sweep(section, profile, opts = {}) {
  const n = section.length;
  // arc-length param around section
  const lens = [0];
  for (let i = 1; i <= n; i++) {
    const a = section[i - 1],
      b = section[i % n];
    lens.push(lens[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const L = lens[n];
  const y0 = profile[0][1],
    y1 = profile[profile.length - 1][1];
  const pos = [],
    uv = [],
    idx = [];
  const cols = n + 1;
  for (let j = 0; j < profile.length; j++) {
    const [s, y] = profile[j];
    const cr = opts.clampR ? opts.clampR(y) : Infinity;
    for (let i = 0; i <= n; i++) {
      const p = section[i % n];
      let x = p[0] * s,
        z = p[1] * s;
      const r = Math.hypot(x, z);
      if (r > cr && r > 1e-9) {
        x *= cr / r;
        z *= cr / r;
      }
      // section x → world x, section y → world -z  (so u runs counter-clockwise seen from +y)
      pos.push(x, y, -z);
      const vv = (y - y0) / (y1 - y0 || 1);
      // uvSwap: u = along the length, v = 1 − around (text drawn left→right along the barrel reads
      // correctly once the object is laid down along +X with layDown()).
      if (opts.uvSwap) uv.push(vv, 1 - lens[i] / L);
      else uv.push(lens[i] / L, vv);
    }
  }
  for (let j = 0; j < profile.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = j * cols + i,
        b = a + 1,
        c = a + cols,
        d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // weld seam normals and fix poles
  const nrm = g.attributes.normal;
  const tmp = new THREE.Vector3(),
    t2 = new THREE.Vector3();
  for (let j = 0; j < profile.length; j++) {
    const a = j * cols,
      b = j * cols + n;
    tmp.fromBufferAttribute(nrm, a).add(t2.fromBufferAttribute(nrm, b)).normalize();
    nrm.setXYZ(a, tmp.x, tmp.y, tmp.z);
    nrm.setXYZ(b, tmp.x, tmp.y, tmp.z);
    if (profile[j][0] < 1e-6) {
      const dir = j === 0 ? -1 : j === profile.length - 1 ? 1 : 0;
      if (dir) for (let i = 0; i <= n; i++) nrm.setXYZ(j * cols + i, 0, dir, 0);
    }
  }
  return g;
}

/** Lathe from a [[r, y]] profile with a round section (convenience). */
export const lathe = (profile, segs = 96, opts = {}) => sweep(circleSection(segs), profile, opts);

/* ------------------------------------------------------------------ slabs & boxes */
export function roundedRectShape(w, d, r) {
  const s = new THREE.Shape();
  r = Math.min(r, w / 2 - 1e-4, d / 2 - 1e-4);
  const x = -w / 2,
    y = -d / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + d - r);
  s.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + d);
  s.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/**
 * Extrude a 2D shape (in the XZ plane, shape +y = world −z) upward to height h with a rounded
 * bevel. Base at y = 0. Material index 0 = top cap (uv normalised to the w×d bounding box,
 * v = 1 at the far/−z edge), index 1 = sides + bottom (sides: u = perimeter param, v = y / h).
 */
export function extrudeUp(shape, h, o = {}) {
  const bevel = Math.min(o.bevel ?? 0.05, h / 2 - 1e-4);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(1e-4, h - 2 * bevel),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: o.bevelSegs ?? 5,
    curveSegments: o.curveSegs ?? 24,
    steps: 1,
  });
  g.translate(0, 0, bevel);
  g.rotateX(-Math.PI / 2); // z(extrude) → y up ; shape y → −z
  g.computeBoundingBox();
  const bb = g.boundingBox;
  const pos = g.attributes.position,
    uv = g.attributes.uv;
  const capCount = g.groups[0].count;
  const w = bb.max.x - bb.min.x,
    d = bb.max.z - bb.min.z;
  // ExtrudeGeometry is non-indexed; group 0 is first `capCount` verts
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    if (i < capCount) uv.setXY(i, (x - bb.min.x) / w, 1 - (z - bb.min.z) / d);
    else uv.setXY(i, (x - bb.min.x + (bb.max.z - z)) / (w + d), y / h);
  }
  uv.needsUpdate = true;
  // regroup: 0 = top cap, 1 = sides (+ bottom cap, rarely visible)
  const half = capCount / 2;
  const side = g.groups[1];
  g.clearGroups();
  g.addGroup(half, half, 0);
  g.addGroup(0, half, o.bottomIndex ?? 1);
  g.addGroup(side.start, side.count, 1);
  return g;
}

/** Rounded slab (notebooks, boards, covers): plan w×d with plan corner radius r, height h. */
export const slab = (w, d, h, o = {}) => extrudeUp(roundedRectShape(w, d, o.r ?? 0.3), h, o);

/** RoundedBoxGeometry with base at y = 0 (if base). */
export function rbox(w, h, d, r = 0.1, segs = 4, base = true) {
  const g = new RoundedBoxGeometry(w, h, d, segs, Math.min(r, w / 2, h / 2, d / 2) * 0.999);
  if (base) g.translate(0, h / 2, 0);
  return g;
}

/** Remap a geometry's uv into a sub-rect of an atlas. */
export function uvRect(g, u0, v0, u1, v1) {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  uv.needsUpdate = true;
  return g;
}

/** Flat decal plane lying on y (facing +y), top of texture towards −z. */
export function flatPlane(w, d) {
  return new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
}

/** Partial open cylinder for wrap-around prints. Axis along Y, centred on y = 0. */
export function wrapCyl(r, len, thetaStart, thetaLen, segs = 48) {
  return new THREE.CylinderGeometry(r, r, len, segs, 1, true, thetaStart, thetaLen);
}

/* ------------------------------------------------------------------ object helpers */
export function mesh(geo, mat, o = {}) {
  const m = new THREE.Mesh(geo, mat);
  if (o.pos) m.position.set(...o.pos);
  if (o.rot) m.rotation.set(...o.rot);
  if (o.scale) typeof o.scale === "number" ? m.scale.setScalar(o.scale) : m.scale.set(...o.scale);
  if (o.noCast) m.userData.noCast = true;
  if (o.noBounds) m.userData.noBounds = true;
  if (o.order != null) m.renderOrder = o.order;
  return m;
}
export function group(children = [], o = {}) {
  const g = new THREE.Group();
  children.forEach((c) => c && g.add(c));
  if (o.pos) g.position.set(...o.pos);
  if (o.rot) g.rotation.set(...o.rot);
  if (o.scale) typeof o.scale === "number" ? g.scale.setScalar(o.scale) : g.scale.set(...o.scale);
  return g;
}

/** Lay an object built along +Y down on the ground along +X, rolled by `roll` around its axis. */
export function layDown(obj, roll = 0) {
  const inner = new THREE.Group();
  inner.add(obj);
  inner.rotation.y = roll; // roll around own axis (still vertical here)
  const outer = new THREE.Group();
  outer.add(inner);
  outer.rotation.z = -Math.PI / 2; // +Y → +X
  const g = new THREE.Group();
  g.add(outer);
  return g;
}

/** Rest an object on y=0 (by its world bounding box). */
export function ground(obj) {
  obj.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(obj, true);
  obj.position.y -= b.min.y;
  return obj;
}
export function bounds(obj) {
  obj.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(obj, true);
}
