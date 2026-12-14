/** Neutral placeholder: a blank, very light notebook-and-pencil silhouette (no branding). */
import * as THREE from "three";
import { slab, mesh, group, layDown } from "../lib/geo.js";
import * as M from "../lib/mat.js";
import { seg } from "./parts.js";
import { book } from "./paper.js";

export function placeholder() {
  const light = M.satin("#eceef1", { rough: 0.55, clearcoat: 0.1 });
  const nb = book({ w: 15, d: 21, t: 0.7, cover: light, coverSide: light, spine: "tape", spineMat: M.satin("#e2e5e9", { rough: 0.6 }), pageColor: "#f4f5f7" });
  nb.rotation.y = THREE.MathUtils.degToRad(-22);
  const pencil = layDown(group([seg(0, 13, 0.36, 0.36, M.satin("#e6e8ec", { rough: 0.5 }), 0.05), mesh(new THREE.ConeGeometry(0.36, 1.8, 48).translate(0, 13.9, 0), M.satin("#eef0f3"))]), 0);
  pencil.rotation.y = THREE.MathUtils.degToRad(28);
  pencil.position.set(-4.5, 0.9 + 0.36, 3.5);
  void slab;
  return { object: group([nb, pencil]), view: { contact: [{ height: 0.04, blur: 0.012, darkness: 0.45, opacity: 1 }, { height: 0.25, blur: 0.035, darkness: 0.22, opacity: 1 }] } };
}
