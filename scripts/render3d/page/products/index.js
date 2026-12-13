/** Kind → builder registry. Each builder takes the catalogue product and returns { object, view? }. */
import * as THREE from "three";
import { product } from "../catalog.js";
import * as W from "./writing.js";

export const BUILDERS = {
  "fountain-pen": W.fountainPen,
  "pencil-pack": W.pencilPack,
};

export async function buildProduct(slug) {
  const p = product(slug);
  const fn = BUILDERS[p.art.kind];
  if (!fn) throw new Error(`no builder for kind ${p.art.kind}`);
  const out = await fn(p);
  return out.isObject3D ? { object: out } : out;
}

export async function buildPlaceholder() {
  return { object: new THREE.Group() };
}
