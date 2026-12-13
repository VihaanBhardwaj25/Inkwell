/** CanvasTexture helpers: printed labels, scales, paper edges, grain. */
import * as THREE from "three";

export const SANS = "Inter";
export const DISPLAY = '"Inter Display"';
export const SERIF = '"DejaVu Serif"';
export const MONO = '"JetBrains Mono"';

export function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/**
 * Create a CanvasTexture of w×h pixels; draw(ctx, w, h) paints it.
 * opts.data = true → linear data texture (roughness/bump maps), else sRGB colour.
 */
export function canvasTexture(w, h, draw, opts = {}) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext("2d");
  draw(ctx, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = opts.data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 16;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  if (opts.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...opts.repeat);
  }
  if (opts.wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (opts.flipY === false) t.flipY = false;
  return t;
}

export const font = (weight, size, family = SANS) => `${weight} ${size}px ${family}`;

/** Draw text with optional letter spacing / max width fitting. Returns drawn width. */
export function text(ctx, str, x, y, o = {}) {
  const size = o.size ?? 40;
  ctx.save();
  ctx.font = font(o.weight ?? 600, size, o.family ?? SANS);
  ctx.fillStyle = o.color ?? "#111";
  ctx.textAlign = o.align ?? "left";
  ctx.textBaseline = o.baseline ?? "alphabetic";
  if (o.spacing) ctx.letterSpacing = `${o.spacing}px`;
  let w = ctx.measureText(str).width;
  if (o.maxWidth && w > o.maxWidth) {
    const s = o.maxWidth / w;
    ctx.translate(x, y);
    ctx.scale(s, 1);
    ctx.fillText(str, 0, 0);
    w = o.maxWidth;
  } else ctx.fillText(str, x, y);
  ctx.restore();
  return w;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/* ---------------------------------------------------------------- shared data textures */
let _grain, _brushed, _paperEdge;
function seeded(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
export const rng = seeded;

/** Subtle roughness variation (0.86..1) — keeps glossy surfaces from looking CG-perfect. */
export function grainTexture() {
  if (_grain) return _grain;
  const r = seeded(7);
  _grain = canvasTexture(
    256,
    256,
    (ctx, w, h) => {
      const img = ctx.createImageData(w, h);
      // value noise, two octaves
      const g = (n) => {
        const a = new Float32Array(n * n);
        for (let i = 0; i < a.length; i++) a[i] = r();
        return a;
      };
      const o1 = g(16),
        o2 = g(64);
      const samp = (a, n, x, y) => {
        const fx = (x / w) * n,
          fy = (y / h) * n;
        const x0 = Math.floor(fx) % n,
          y0 = Math.floor(fy) % n,
          x1 = (x0 + 1) % n,
          y1 = (y0 + 1) % n;
        const tx = fx - Math.floor(fx),
          ty = fy - Math.floor(fy);
        const sx = tx * tx * (3 - 2 * tx),
          sy = ty * ty * (3 - 2 * ty);
        return (a[y0 * n + x0] * (1 - sx) + a[y0 * n + x1] * sx) * (1 - sy) + (a[y1 * n + x0] * (1 - sx) + a[y1 * n + x1] * sx) * sy;
      };
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const v = 0.86 + 0.09 * samp(o1, 16, x, y) + 0.05 * samp(o2, 64, x, y);
          const i = (y * w + x) * 4;
          img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.round(v * 255);
          img.data[i + 3] = 255;
        }
      ctx.putImageData(img, 0, 0);
    },
    { data: true, repeat: [3, 3] },
  );
  _grain.userData.shared = true;
  return _grain;
}

export function brushedTexture() {
  if (_brushed) return _brushed;
  const r = seeded(11);
  _brushed = canvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = "#d8d8d8";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 2400; i++) {
        const y = r() * h,
          v = Math.round(180 + r() * 75);
        ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
        ctx.fillRect(0, y, w, 0.6 + r() * 1.2);
      }
    },
    { data: true, repeat: [1, 1] },
  );
  _brushed.userData.shared = true;
  return _brushed;
}

/** Stacked page edges: fine horizontal lines with fibre noise (u along edge, v across thickness). */
export function paperEdgeTexture(opts = {}) {
  const lines = opts.lines ?? 90;
  const r = seeded(opts.seed ?? 3);
  const t = canvasTexture(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = opts.base ?? "#f4f3ee";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < lines; i++) {
      const y = ((i + 0.5) / lines) * h + (r() - 0.5) * 1.2;
      const a = 0.1 + r() * 0.16;
      ctx.fillStyle = `rgba(120,116,108,${a})`;
      ctx.fillRect(0, y, w, Math.max(0.8, (h / lines) * 0.28));
    }
    // fibre speckle
    for (let i = 0; i < 2500; i++) {
      ctx.fillStyle = `rgba(150,145,135,${0.05 + r() * 0.08})`;
      ctx.fillRect(r() * w, r() * h, 1 + r() * 6, 1);
    }
  });
  return t;
}
