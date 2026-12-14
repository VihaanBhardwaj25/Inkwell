/**
 * Composite scenes: class-list "what's in the kit" shots, the home hero, category tiles and the
 * floating AI kit. Items are the same product builders as the catalogue (real-world cm scale), so
 * relative sizes are consistent. Positions are the item's footprint centre on the ground (x right,
 * z towards the camera); `rot` replaces the builder's own yaw; `on` stacks onto another item.
 */
import * as THREE from "three";
import { BUILDERS } from "./products/index.js";
import { product, firstOfKind, catalog } from "./catalog.js";
import { bounds } from "./lib/geo.js";

const deg = THREE.MathUtils.degToRad;

async function item(spec, placed) {
  const p = spec.slug ? product(spec.slug) : firstOfKind(spec.kind);
  if (!p) throw new Error(`no product for ${spec.kind || spec.slug}`);
  const out = await BUILDERS[p.art.kind](p, spec.opts || {});
  const obj = out.isObject3D ? out : out.object;
  if (spec.rot != null) obj.rotation.y = deg(spec.rot);
  const tiltG = new THREE.Group();
  tiltG.add(obj);
  if (spec.tilt) tiltG.rotation.set(deg(spec.tilt[0]), 0, deg(spec.tilt[1]));
  const wrap = new THREE.Group();
  wrap.add(tiltG);
  const b = bounds(wrap);
  const c = b.getCenter(new THREE.Vector3());
  tiltG.position.set(-c.x, -b.min.y, -c.z);
  let y = spec.y ?? 0;
  if (spec.on != null) {
    const under = bounds(placed[spec.on]);
    y += under.max.y + 0.01;
  }
  wrap.position.set(spec.x ?? 0, y, spec.z ?? 0);
  if (spec.scale) wrap.scale.setScalar(spec.scale);
  return wrap;
}

async function compose(specs) {
  const placed = [];
  for (const s of specs) placed.push(await item(s, placed));
  const g = new THREE.Group();
  placed.forEach((o) => g.add(o));
  return g;
}

/* Class lists: resolved from art.kinds (first product of each kind). */
const CLASS_LAYOUTS = {
  "class-5-kit": [
    { kind: "notebook-stack", x: -8, z: -4, rot: -8 },
    { kind: "scissors", x: -8.5, z: -2.5, rot: 32, on: 0 },
    { kind: "ruler", x: 2, z: 15.5, rot: -4 },
    { kind: "pencil-pack", x: 14.5, z: -6, rot: 62, opts: { n: 5 } },
    { kind: "crayons", x: 16, z: 6.5, rot: 24, opts: { n: 8 } },
  ],
  "class-8-art-geometry-kit": [
    { kind: "geometry-box", x: -10, z: -4, rot: -10, opts: { compact: true } },
    { kind: "colour-pencils", x: 11, z: -7, rot: 58, opts: { n: 9 } },
    { kind: "oil-pastels", x: 12, z: 9, rot: 14 },
    { kind: "poster-jars", x: -8, z: 13, rot: -4 },
  ],
  "class-10-board-exam-kit": [
    { kind: "calculator", x: -9, z: -1, rot: -14 },
    { kind: "geometry-box", x: 10, z: -9, rot: 6, opts: { compact: true } },
    { kind: "highlighters", x: 12, z: 8, rot: 30 },
    { kind: "pen-pack", x: -5, z: 14.5, rot: 6, opts: { n: 4 } },
  ],
  "college-sketching-starter-kit": [
    { kind: "sketchbook", x: -6, z: -5, rot: -10 },
    { kind: "sketch-tin", x: 20, z: 0, rot: 22 },
    { kind: "charcoal", x: -10, z: 15.5, rot: 12 },
    { kind: "mech-pencil", x: 7, z: 15, rot: 18 },
  ],
  "college-engineering-science-kit": [
    { slug: "classmate-engineering-drawing-book-a3", x: -9, z: -3, rot: -8, scale: 0.8 },
    { slug: "casio-fx-991es-plus-scientific-calculator", x: 17, z: -6, rot: 14 },
    { slug: "staedtler-pigment-liner-set-6", x: 15, z: 11, rot: 26 },
    { slug: "uniball-kuru-toga-mechanical-pencil-05", x: -6, z: 16, rot: 8 },
  ],
  "college-commerce-kit": [
    { slug: "casio-mj-12d-business-calculator", x: -11, z: -2, rot: -12 },
    { slug: "navneet-youva-accounts-register", x: 10, z: -6, rot: 8 },
    { slug: "faber-castell-textliner-pastel-6", x: 13, z: 11, rot: 28 },
    { slug: "pilot-g2-gel-pen-07-black-3", x: -6, z: 15, rot: 6 },
  ],
  "college-arts-humanities-kit": [
    { slug: "kokuyo-campus-binder-notebook-b5", x: -9, z: -4, rot: -10 },
    { slug: "classmate-pulse-journal-dotted-a5", x: 13, z: -6, rot: 14 },
    { slug: "kokuyo-campus-flag-notes", x: -9, z: 15, rot: -6 },
    { slug: "faber-castell-textliner-pastel-6", x: 10, z: 12, rot: 24 },
  ],
};

const SCENES = {
  "hero-desk": {
    items: [
      { kind: "notebook-stack", x: -1, z: -3, rot: -16, opts: { n: 2 } },
      { kind: "fountain-pen", x: -0.5, z: -2, rot: 12, on: 0 },
      { kind: "colour-pencils", x: 22, z: -4, rot: 50, opts: { n: 9 } },
      { slug: "staedtler-noris-hb-pencils-12", x: 15, z: 11.5, rot: 8, opts: { n: 3 } },
      { kind: "watercolour-pans", x: -23, z: -6, rot: 16 },
      { kind: "paint-tubes", x: -17, z: 10.5, rot: -24, opts: { n: 4 } },
      { kind: "ink-bottle", x: 11, z: -15, rot: -24 },
    ],
    view: { camera: { elev: 19, fov: 20 }, fill: [0.84, 0.76] },
  },
  "cat-writing": {
    items: [
      { kind: "pencil-pack", x: -2, z: -6, rot: 20, opts: { n: 4 } },
      { kind: "fountain-pen", x: -3, z: 5, rot: 22 },
      { kind: "rollerball", x: 4, z: 12, rot: 18 },
      { kind: "ink-bottle", x: 14, z: -5, rot: -28 },
    ],
    view: { camera: { elev: 30 } },
  },
  "cat-paper": {
    items: [
      { kind: "notebook-stack", x: -8, z: -3, rot: -12, opts: { n: 2 } },
      { kind: "journal", x: 14, z: -6, rot: 18 },
      { kind: "sticky-notes", x: 11, z: 12, rot: 12, opts: { n: 3 } },
    ],
    view: { camera: { elev: 32 } },
  },
  "cat-art": {
    items: [
      { kind: "watercolour-pans", x: -6, z: -7, rot: -10 },
      { kind: "paint-tubes", x: 12, z: 3, rot: 10, opts: { n: 4 } },
      { kind: "brushes", x: -3, z: 7.5, rot: 12, opts: { n: 3 } },
    ],
    view: { camera: { elev: 32 } },
  },
  "cat-school": {
    items: [
      { kind: "calculator", x: -9, z: -2, rot: -16 },
      { kind: "geometry-box", x: 9, z: -8, rot: 8, opts: { compact: true } },
      { kind: "scissors", x: 9, z: 9, rot: 24 },
    ],
    view: { camera: { elev: 32 } },
  },
  "ai-kit": {
    // floating, slightly exploded kit (for the black section): keepY so items hover
    items: [
      { kind: "notebook-stack", x: 0, z: 0, y: 1.0, rot: -18, tilt: [12, -10], opts: { n: 1 } },
      { kind: "calculator", x: 17, z: -8, y: 11.0, rot: -26, tilt: [26, 18] },
      { kind: "fountain-pen", x: -17, z: 13, y: 8.0, rot: 30, tilt: [-14, 20] },
      { kind: "sticky-notes", x: -19, z: -11, y: 13.0, rot: 14, tilt: [-22, -20], opts: { n: 2 } },
      { kind: "highlighters", x: 16, z: 13, y: 4.0, rot: -14, tilt: [14, 26], opts: { n: 2 } },
      { kind: "mech-pencil", x: 1, z: -21, y: 19, rot: 34, tilt: [22, -14] },
    ],
    view: {
      keepY: true,
      camera: { elev: 24, fov: 22 },
      fill: [0.82, 0.78],
      contact: [{ height: 0.6, blur: 0.05, darkness: 0.22, opacity: 1 }],
    },
  },
};

export async function buildScene(name, job = {}) {
  if (name === "class-list") {
    const slug = job.listSlug;
    let specs = CLASS_LAYOUTS[slug];
    if (!specs) {
      const cl = catalog().classLists.find((c) => c.slug === slug);
      specs = (cl?.kinds || []).map((kind, i) => ({ kind, x: (i % 3) * 18 - 18, z: Math.floor(i / 3) * 16 - 8 }));
    }
    return { object: await compose(specs), view: { camera: { elev: 40 }, fill: [0.82, 0.78] } };
  }
  const sc = SCENES[name];
  if (!sc) throw new Error(`unknown scene ${name}`);
  return { object: await compose(sc.items), view: sc.view || {} };
}
