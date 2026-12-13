import "server-only";
import { ART_MANIFEST } from "./art-manifest";

/** Studio illustrations shipped in /public, offered to admins when adding products and class lists. */
export async function getGallery(): Promise<string[]> {
  return ART_MANIFEST.products.map((f) => `/products/${f}`);
}

export async function getClassListGallery(): Promise<string[]> {
  return [...ART_MANIFEST.classLists.map((f) => `/class-lists/${f}`), ...ART_MANIFEST.products.map((f) => `/products/${f}`)];
}
