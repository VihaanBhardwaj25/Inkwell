/** Kind → builder registry. Each builder takes the catalogue product and returns { object, view? }. */
import * as THREE from "three";
import { product } from "../catalog.js";
import * as W from "./writing.js";
import * as P from "./paper.js";
import * as A from "./art.js";
import * as S from "./school.js";

export const BUILDERS = {
  "fountain-pen": W.fountainPen,
  "pencil-pack": W.pencilPack,
  "notebook-stack": P.notebookStack,
  notebook: P.notebook,
  spiral: P.spiral,
  sketchbook: P.sketchbook,
  "watercolour-pad": P.watercolourPad,
  ream: P.ream,
  "long-book": P.longBook,
  "sticky-notes": P.stickyNotes,
  "graph-book": P.graphBook,
  "drawing-book": P.drawingBook,
  "craft-paper": P.craftPaper,
  journal: P.journal,
  "exam-pad": P.examPad,
  "watercolour-pans": A.watercolourPans,
  calculator: S.calculator,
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
