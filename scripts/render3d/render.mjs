/**
 * InkWell 3D product renders
 * ==========================
 *
 * Photoreal, Apple-style studio renders of the whole catalogue, made with three.js
 * inside headless Chromium (WebGL via SwiftShader) and encoded to WebP with sharp.
 * Everything is procedural: geometry + CanvasTextures for print + a generated studio
 * environment for reflections. No downloaded textures, HDRIs or models.
 *
 * Usage
 *   npm run render                          # everything (products, class lists, hero + category art)
 *   npm run render -- calculator kakuno     # subset: any slug substring, art kind, or job id
 *   npm run render -- products              # groups: products | class-lists | hero | placeholder
 *   npm run render -- cat-art hero-desk     # individual hero/category jobs
 *   npm run render -- kakuno --preview      # fast low-sample preview (same framing/lighting)
 *   npm run render -- kakuno --out /tmp/x   # write somewhere else instead of public/
 *   npm run render -- kakuno --png          # also keep the full-res PNG next to the WebP
 *   npm run render -- --list                # print the job ids and exit
 *   options: --samples N (accumulation samples, default 20), --ss X (supersampling, default 1.5;
 *            1.25 for the 2800 px hero), --workers N (parallel pages, default 3)
 *
 * Requirements: Playwright's Chromium (WebGL2 via SwiftShader is fine), sharp, three (devDependency).
 * A full run takes ~25–35 min on 4 CPU cores; single products take ~40–80 s each.
 *
 * Outputs (WebP with alpha, quality 88, transparent background + baked soft contact shadow)
 *   public/products/<slug>.webp        1600×1600   (+ placeholder.webp)
 *   public/class-lists/<slug>.webp     1600×1200
 *   public/hero/hero-desk.webp         2800×1400
 *   public/hero/cat-{writing,paper,art,school}.webp, public/hero/ai-kit.webp   1600×1200
 *
 * How it works
 *   render.mjs (this file)      CLI, job list from scripts/seed-data.ts, static server, Playwright, sharp
 *   page/index.html             import map (three + addons) and boot
 *   page/studio.js              renderer, studio environment (PMREM), key/fill/dome lights, contact
 *                               shadows, camera framing, progressive accumulation (jittered AA + area
 *                               light soft shadows + randomised dome light ≈ ambient occlusion)
 *   page/lib/{mat,geo,tex}.js   material library, geometry helpers (fillets, revolves, rounded slabs),
 *                               CanvasTexture printing (labels, scales, key legends …)
 *   page/products/*.js          one builder per art.kind (writing, paper, art, school)
 *   page/scenes.js              class-list, hero, category and "AI kit" compositions
 *
 * Each image is rendered at `ss`× resolution with N jittered samples accumulated in a float buffer,
 * tone-mapped (Khronos PBR Neutral) and downsampled with Lanczos by sharp.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const require = createRequire(path.join(ROOT, "package.json"));
const sharp = require("sharp");

let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  ({ chromium } = await import("playwright"));
}

const { PRODUCTS, CLASS_LISTS } = await import(path.join(ROOT, "scripts/seed-data.ts"));

/* ------------------------------------------------------------------ CLI */
const argv = process.argv.slice(2);
const opts = { filters: [], preview: false, out: null, png: false, samples: null, ss: null, workers: 3, list: false };
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--preview") opts.preview = true;
  else if (a === "--png") opts.png = true;
  else if (a === "--list") opts.list = true;
  else if (a === "--out") opts.out = argv[++i];
  else if (a === "--samples") opts.samples = +argv[++i];
  else if (a === "--ss") opts.ss = +argv[++i];
  else if (a === "--workers") opts.workers = +argv[++i];
  else opts.filters.push(a);
}

/* ------------------------------------------------------------------ jobs */
const catalog = PRODUCTS.map((p) => ({ slug: p.slug, name: p.name, brand: p.brand, category: p.category, art: p.art }));
const firstOfKind = (kind) => catalog.find((p) => p.art.kind === kind)?.slug;

const jobs = [];
for (const p of catalog) {
  jobs.push({ id: p.slug, group: "products", kind: p.art.kind, type: "product", slug: p.slug, w: 1600, h: 1600, dir: "public/products" });
}
jobs.push({ id: "placeholder", group: "placeholder", type: "placeholder", w: 1600, h: 1600, dir: "public/products" });
for (const cl of CLASS_LISTS) {
  jobs.push({
    id: cl.slug,
    group: "class-lists",
    type: "scene",
    scene: "class-list",
    slugs: cl.art.kinds.map(firstOfKind).filter(Boolean),
    listSlug: cl.slug,
    w: 1600,
    h: 1200,
    dir: "public/class-lists",
  });
}
jobs.push({ id: "hero-desk", group: "hero", type: "scene", scene: "hero-desk", w: 2800, h: 1400, dir: "public/hero" });
for (const c of ["writing", "paper", "art", "school"]) {
  jobs.push({ id: `cat-${c}`, group: "hero", type: "scene", scene: `cat-${c}`, w: 1600, h: 1200, dir: "public/hero" });
}
jobs.push({ id: "ai-kit", group: "hero", type: "scene", scene: "ai-kit", w: 1600, h: 1200, dir: "public/hero" });

const selected = opts.filters.length
  ? jobs.filter((j) =>
      opts.filters.some((f) => j.id === f || j.group === f || (f === "class" && j.group === "class-lists") || j.kind === f || j.id.includes(f)),
    )
  : jobs;

if (opts.list) {
  for (const j of jobs) console.log(`${j.group.padEnd(12)} ${j.id}`);
  process.exit(0);
}
if (!selected.length) {
  console.error(`[render3d] nothing matches ${opts.filters.join(" ")} (try --list)`);
  process.exit(1);
}

/* ------------------------------------------------------------------ static server */
const MIME = { ".js": "text/javascript", ".mjs": "text/javascript", ".html": "text/html", ".json": "application/json", ".css": "text/css" };
const mounts = [
  ["/three/", path.join(ROOT, "node_modules/three/")],
  ["/", path.join(HERE, "page/")],
];
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);
  if (url === "/catalog.json") {
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify({ products: catalog, classLists: CLASS_LISTS.map((c) => ({ slug: c.slug, kinds: c.art.kinds, tint: c.art.tint })) }));
  }
  for (const [prefix, dir] of mounts) {
    if (!url.startsWith(prefix)) continue;
    const file = path.join(dir, url.slice(prefix.length) || "index.html");
    if (!file.startsWith(dir)) break;
    return fs.readFile(file, (err, buf) => {
      if (err) {
        res.writeHead(404);
        return res.end("not found");
      }
      res.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream", "cache-control": "no-store" });
      res.end(buf);
    });
  }
  res.writeHead(404);
  res.end();
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/`;

/* ------------------------------------------------------------------ browser */
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl", "--disable-gpu-watchdog"],
});

async function newWorker() {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  page.on("console", (m) => {
    const t = m.text();
    if (/GPU stall|GL Driver Message/.test(t)) return;
    if (m.type() === "error" || m.type() === "warning" || (process.env.RENDER_VERBOSE && t.startsWith("[studio]"))) console.log(`  [page:${m.type()}] ${t}`);
  });
  page.on("pageerror", (e) => console.log(`  [pageerror] ${e.message}`));
  await page.goto(base + "index.html");
  await page.waitForFunction(() => window.__ready === true || window.__error, null, { timeout: 120000 });
  const err = await page.evaluate(() => window.__error);
  if (err) throw new Error(err);
  return page;
}

const t0 = Date.now();
const queue = [...selected];
const timings = [];
const failures = [];

async function runWorker(page) {
  while (queue.length) {
    const job = queue.shift();
    const ss = opts.ss ?? (opts.preview ? 1 : job.w > 2000 ? 1.25 : 1.5);
    const samples = opts.samples ?? (opts.preview ? 6 : 20);
    const tj = Date.now();
    try {
      const dataUrl = await page.evaluate(
        (j) => window.renderJob(j),
        { ...job, rw: Math.round(job.w * ss), rh: Math.round(job.h * ss), samples },
      );
      const png = Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");
      const outDir = opts.out ? path.resolve(opts.out) : path.join(ROOT, job.dir);
      fs.mkdirSync(outDir, { recursive: true });
      const out = path.join(outDir, `${job.id}.webp`);
      if (opts.png) fs.writeFileSync(out.replace(/\.webp$/, ".png"), png);
      await sharp(png)
        .resize(job.w, job.h, { kernel: "lanczos3", fit: "fill" })
        .webp({ quality: 88, alphaQuality: 100, effort: 6, smartSubsample: true })
        .toFile(out);
      const dt = (Date.now() - tj) / 1000;
      timings.push([job.id, dt]);
      console.log(`[render3d] ${job.id.padEnd(44)} ${dt.toFixed(1)}s  → ${path.relative(ROOT, out)}`);
    } catch (e) {
      failures.push(job.id);
      console.error(`[render3d] FAILED ${job.id}: ${e.message}`);
    }
  }
}

const nWorkers = Math.max(1, Math.min(opts.workers, selected.length));
const pages = await Promise.all(Array.from({ length: nWorkers }, newWorker));
await Promise.all(pages.map(runWorker));
await browser.close();
server.close();
const total = (Date.now() - t0) / 1000;
console.log(`[render3d] ${timings.length} image(s) in ${total.toFixed(1)}s${failures.length ? ` — FAILED: ${failures.join(", ")}` : ""}`);
if (failures.length) process.exit(1);
