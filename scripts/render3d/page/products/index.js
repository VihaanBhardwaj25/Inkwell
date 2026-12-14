/** Kind → builder registry. Each builder takes the catalogue product and returns { object, view? }. */
import * as THREE from "three";
import { product } from "../catalog.js";
import * as W from "./writing.js";
import * as P from "./paper.js";
import * as A from "./art.js";
import * as S from "./school.js";
import { placeholder } from "./placeholder.js";

export const BUILDERS = {
  // writing
  rollerball: W.rollerball,
  "fountain-pen": W.fountainPen,
  "gel-pen": W.gelPen,
  "pen-pack": W.penPack,
  "pencil-pack": W.pencilPack,
  highlighters: W.highlighters,
  fineliners: W.fineliners,
  "mech-pencil": W.mechPencil,
  "ink-bottle": W.inkBottle,
  // paper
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
  // art
  "watercolour-pans": A.watercolourPans,
  "paint-tubes": A.paintTubes,
  "oil-pastels": A.oilPastels,
  "colour-pencils": A.colourPencils,
  "sketch-tin": A.sketchTin,
  "brush-pens": A.brushPens,
  brushes: A.brushes,
  "poster-jars": A.posterJars,
  canvas: A.canvasBoards,
  charcoal: A.charcoal,
  kneadable: A.kneadable,
  // school
  "geometry-box": S.geometryBox,
  erasers: S.erasers,
  sharpener: S.sharpeners,
  ruler: S.ruler,
  "glue-stick": S.glueSticks,
  scissors: S.scissors,
  calculator: S.calculator,
  stapler: S.stapler,
  "exam-pad": P.examPad,
  "pencil-pouch": S.pencilPouch,
  crayons: S.crayons,
  "correction-tape": S.correctionTapes,
};

/** Build a catalogue product by slug. */
export async function buildProduct(slug, opts = {}) {
  const p = product(slug);
  const fn = BUILDERS[p.art.kind];
  if (!fn) throw new Error(`no builder for kind ${p.art.kind}`);
  const out = await fn(p, opts);
  return out.isObject3D ? { object: out } : out;
}

export async function buildPlaceholder() {
  return placeholder();
}
