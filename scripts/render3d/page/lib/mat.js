/** Physically based material library. Colours are sRGB hex strings (converted to linear by three). */
import * as THREE from "three";
import { grainTexture, brushedTexture } from "./tex.js";

export const col = (c) => (c instanceof THREE.Color ? c.clone() : new THREE.Color(c));

/** Mix two sRGB colours (t = 0 → a). Returns hex string. */
export function mix(a, b, t) {
  const A = col(a),
    B = col(b);
  return "#" + A.lerp(B, t).getHexString();
}
export const shade = (c, t) => (t >= 0 ? mix(c, "#ffffff", t) : mix(c, "#000000", -t));
export const luminance = (c) => {
  const k = col(c);
  return 0.2126 * k.r + 0.7152 * k.g + 0.0722 * k.b; // linear
};

const phys = (p) => new THREE.MeshPhysicalMaterial(p);

/** Glossy injection-moulded plastic with a thin clear coat. */
export function plastic(color, o = {}) {
  return phys({
    color: col(color),
    roughness: o.rough ?? 0.34,
    metalness: 0,
    clearcoat: o.clearcoat ?? 0.55,
    clearcoatRoughness: o.ccRough ?? 0.1,
    roughnessMap: o.grain === false ? null : grainTexture(),
    specularIntensity: o.spec ?? 1,
    ...o.extra,
  });
}
/** Satin / semi-matte plastic (calculator body, sharpener, eraser sleeves). */
export function satin(color, o = {}) {
  return phys({
    color: col(color),
    roughness: o.rough ?? 0.55,
    metalness: 0,
    clearcoat: o.clearcoat ?? 0.15,
    clearcoatRoughness: 0.35,
    roughnessMap: grainTexture(),
    ...o.extra,
  });
}
/** Soft rubber / elastomer (grips, erasers). */
export function rubber(color, o = {}) {
  return phys({
    color: col(color),
    roughness: o.rough ?? 0.72,
    metalness: 0,
    sheen: o.sheen ?? 0.35,
    sheenRoughness: 0.6,
    sheenColor: col("#ffffff"),
    roughnessMap: grainTexture(),
    ...o.extra,
  });
}
/** Brushed / bead-blasted metal. */
export function metal(color = "#c9ccd1", o = {}) {
  return phys({
    color: col(color),
    metalness: 1,
    roughness: o.rough ?? 0.3,
    roughnessMap: o.brushed ? brushedTexture() : grainTexture(),
    anisotropy: o.brushed ? 0.6 : 0,
    anisotropyRotation: o.anisoRot ?? 0,
    clearcoat: o.clearcoat ?? 0,
    clearcoatRoughness: 0.1,
    ...o.extra,
  });
}
export const chrome = (o = {}) => metal("#eceef0", { rough: 0.08, ...o });
export const steel = (o = {}) => metal("#d3d6da", { rough: 0.22, ...o });
export const gold = (o = {}) => metal("#e3b866", { rough: 0.24, ...o });

/** Painted / lacquered surface (pencils, tins). */
export function lacquer(color, o = {}) {
  return phys({
    color: col(color),
    roughness: o.rough ?? 0.28,
    metalness: o.metalness ?? 0,
    clearcoat: o.clearcoat ?? 0.85,
    clearcoatRoughness: o.ccRough ?? 0.06,
    roughnessMap: grainTexture(),
    ...o.extra,
  });
}
/** Uncoated paper / card. */
export function paper(color = "#f7f6f1", o = {}) {
  return new THREE.MeshStandardMaterial({
    color: col(color),
    roughness: o.rough ?? 0.92,
    metalness: 0,
    map: o.map || null,
    bumpMap: o.bumpMap || null,
    bumpScale: o.bumpScale ?? 0.6,
    roughnessMap: o.roughnessMap || null,
    side: o.side ?? THREE.FrontSide,
    ...o.extra,
  });
}
/** Laminated / coated card (notebook covers, boxes). */
export function coated(color, o = {}) {
  return phys({
    color: col(color),
    roughness: o.rough ?? 0.42,
    clearcoat: o.clearcoat ?? 0.6,
    clearcoatRoughness: o.ccRough ?? 0.14,
    map: o.map || null,
    roughnessMap: o.roughnessMap || grainTexture(),
    ...o.extra,
  });
}
/** Wood (cedar) for sharpened pencils / brush handles when untextured. */
export const wood = (color = "#d9b48a", o = {}) =>
  phys({ color: col(color), roughness: o.rough ?? 0.7, map: o.map || null, roughnessMap: grainTexture(), ...o.extra });
export const graphite = (o = {}) => phys({ color: col(o.color ?? "#3a3b3e"), metalness: 0.55, roughness: 0.42, ...o.extra });

/** Glass via transmission. */
export function glass(o = {}) {
  return phys({
    color: col(o.color ?? "#ffffff"),
    metalness: 0,
    roughness: o.rough ?? 0.03,
    transmission: 1,
    ior: o.ior ?? 1.5,
    thickness: o.thickness ?? 0.4,
    attenuationColor: col(o.attenuation ?? "#ffffff"),
    attenuationDistance: o.attenuationDistance ?? 50,
    specularIntensity: 1,
    envMapIntensity: o.env ?? 1.3,
    ...o.extra,
  });
}
/** Clear / tinted plastic seen against a transparent background: alpha-blended, glossy. */
export function clear(color = "#ffffff", o = {}) {
  return phys({
    color: col(color),
    metalness: 0,
    roughness: o.rough ?? 0.06,
    transparent: true,
    opacity: o.opacity ?? 0.35,
    depthWrite: o.depthWrite ?? false,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMapIntensity: o.env ?? 2.2,
    side: o.side ?? THREE.FrontSide,
    ...o.extra,
  });
}
/** Overlay print (decal): transparent map on top of a surface. Matches the substrate's finish. */
export function print(map, o = {}) {
  return phys({
    map,
    transparent: true,
    depthWrite: false,
    roughness: o.rough ?? 0.4,
    metalness: o.metalness ?? 0,
    clearcoat: o.clearcoat ?? 0.3,
    clearcoatRoughness: o.ccRough ?? 0.12,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    ...o.extra,
  });
}
/** Wet / glossy paint, pans, pastels. */
export const paint = (color, o = {}) =>
  phys({ color: col(color), roughness: o.rough ?? 0.5, clearcoat: o.clearcoat ?? 0.25, clearcoatRoughness: 0.3, roughnessMap: grainTexture(), ...o.extra });
export const fabric = (color, o = {}) =>
  phys({ color: col(color), roughness: 0.95, sheen: 0.8, sheenRoughness: 0.55, sheenColor: col(shade(color, 0.35)), map: o.map || null, bumpMap: o.bumpMap || null, bumpScale: o.bumpScale ?? 1, ...o.extra });
