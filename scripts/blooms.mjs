// Renders the watercolour ink blooms used behind the home hero (public/hero/bloom-*.webp).
// Each bloom is an SVG shape pushed through two layers of fractal-noise displacement (ragged,
// pooled edges), filled with a radial gradient that is darker at the rim, like real
// watercolour drying. sharp rasterises it with librsvg. Run: node scripts/blooms.mjs
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../public/hero");

const BLOOMS = [
  { name: "ink", hex: "#3A2FE6", seed: 3, main: { rx: 330, ry: 250, rot: -18 }, sat: { x: 300, y: 330, r: 130 } },
  { name: "rose", hex: "#EE3F72", seed: 11, main: { rx: 290, ry: 300, rot: 10 }, sat: { x: 690, y: 640, r: 115 } },
  { name: "saffron", hex: "#FFB81C", seed: 23, main: { rx: 340, ry: 230, rot: 24 }, sat: { x: 700, y: 330, r: 120 } },
  { name: "leaf", hex: "#0FA37A", seed: 41, main: { rx: 270, ry: 310, rot: -8 }, sat: { x: 320, y: 660, r: 105 } },
];

for (const b of BLOOMS) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">
  <defs>
    <radialGradient id="g" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${b.hex}" stop-opacity="0.32"/>
      <stop offset="60%" stop-color="${b.hex}" stop-opacity="0.5"/>
      <stop offset="88%" stop-color="${b.hex}" stop-opacity="0.82"/>
      <stop offset="100%" stop-color="${b.hex}" stop-opacity="0.95"/>
    </radialGradient>
    <filter id="f" x="-30%" y="-30%" width="160%" height="160%">
      <feTurbulence type="fractalNoise" baseFrequency="0.0055" numOctaves="4" seed="${b.seed}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="250" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="${b.seed + 5}" result="n2"/>
      <feDisplacementMap in="d" in2="n2" scale="20" xChannelSelector="R" yChannelSelector="G" result="d2"/>
      <feGaussianBlur in="d2" stdDeviation="2.2"/>
    </filter>
  </defs>
  <g filter="url(#f)">
    <ellipse cx="500" cy="500" rx="${b.main.rx}" ry="${b.main.ry}" transform="rotate(${b.main.rot} 500 500)" fill="url(#g)"/>
    <circle cx="${b.sat.x}" cy="${b.sat.y}" r="${b.sat.r}" fill="url(#g)" opacity="0.8"/>
  </g>
</svg>`;
  await sharp(Buffer.from(svg)).resize(900).webp({ quality: 82, alphaQuality: 88 }).toFile(path.join(OUT, `bloom-${b.name}.webp`));
  console.log(`bloom-${b.name}.webp`);
}
