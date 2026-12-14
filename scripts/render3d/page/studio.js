/**
 * The InkWell "studio": renderer, lighting rig, contact shadows, camera framing and
 * progressive accumulation. Builders (products/*.js, scenes.js) only produce Object3Ds
 * in centimetres, resting on the y = 0 ground plane; everything else happens here.
 */
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { buildProduct, buildPlaceholder } from "./products/index.js";
import { buildScene } from "./scenes.js";
import { setCatalog } from "./catalog.js";

/* Diffuse image-based light is scaled down: the randomised "dome" light supplies most of the
 * ambient term instead, because unlike IBL it casts (accumulated) shadows ≈ ambient occlusion. */
THREE.ShaderChunk.lights_fragment_maps = THREE.ShaderChunk.lights_fragment_maps.replace(
  "iblIrradiance += getIBLIrradiance( geometryNormal );",
  "iblIrradiance += IBL_DIFFUSE * getIBLIrradiance( geometryNormal );",
);
THREE.ShaderChunk.common = "#ifndef IBL_DIFFUSE\n#define IBL_DIFFUSE 0.6\n#endif\n" + THREE.ShaderChunk.common;

export const RIG = {
  exposure: 1.0,
  envIntensity: 1.0,
  key: { dir: [-0.55, 1.0, 0.5], intensity: 2.2, spread: 0.16 },
  dome: { intensity: 1.15, minElev: 0.25, lights: 2 },
  ground: { opacity: 0.0 },
  // ground shadow layers (heights/blur in units of the scene's footprint size)
  contact: [
    { height: 0.04, blur: 0.012, darkness: 0.85, opacity: 1.0 },
    { height: 0.25, blur: 0.035, darkness: 0.5, opacity: 1.0 },
    { height: 0.8, blur: 0.06, darkness: 0.3, opacity: 1.0, directional: true },
  ],
  camera: { fov: 22, elev: 30, azim: 0 },
};

let renderer, envMap, quadTone, quadOut, quadBlur, depthMat;

/* ------------------------------------------------------------------ studio environment */
function studioEnvironment() {
  const scene = new THREE.Scene();
  // Seamless studio sweep: bright ceiling, neutral walls, soft grey floor.
  const dome = new THREE.SphereGeometry(60, 96, 48);
  const pos = dome.attributes.position;
  const col = [];
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 60;
    let v;
    if (y > 0) v = 0.62 + 0.3 * Math.pow(y, 0.8);
    else v = 0.62 - 0.38 * Math.pow(-y, 0.55);
    col.push(v, v, v * 1.005);
  }
  dome.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  scene.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));

  const panel = (w, h, intensity, p, look, round = false) => {
    const g = round ? new THREE.CircleGeometry(w / 2, 64) : new THREE.PlaneGeometry(w, h);
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(intensity), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(...p);
    mesh.lookAt(...look);
    scene.add(mesh);
  };
  // big overhead softbox (slightly front-left, like the key light)
  panel(26, 18, 5.0, [-6, 26, 6], [0, 0, 0]);
  // tall strip lights left / right: long clean highlights along pens & tubes
  panel(5, 30, 6.0, [-28, 8, 6], [0, 4, 0]);
  panel(4, 26, 3.6, [26, 9, -8], [0, 4, 0]);
  // low front fill card and a back rim strip
  panel(36, 8, 1.4, [0, 5, 32], [0, 2, 0]);
  panel(30, 4, 2.4, [0, 14, -30], [0, 0, 0]);
  return scene;
}

/* ------------------------------------------------------------------ boot */
export async function boot() {
  const weights = ["300", "400", "500", "600", "700", "800"];
  await Promise.all(
    weights.flatMap((w) => [document.fonts.load(`${w} 64px Inter`), document.fonts.load(`${w} 64px "Inter Display"`)]),
  );
  await document.fonts.load(`700 64px "DejaVu Serif"`).catch(() => {});
  const cat = await (await fetch("/catalog.json")).json();
  setCatalog(cat);

  const canvas = document.createElement("canvas");
  document.body.appendChild(canvas);
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; // tone mapping happens in the accumulation pass
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = true;

  const pmrem = new THREE.PMREMGenerator(renderer);
  envMap = pmrem.fromScene(studioEnvironment(), 0.035, 0.1, 200).texture;
  pmrem.dispose();

  quadTone = new FullScreenQuad(
    new THREE.ShaderMaterial({
      uniforms: { tScene: { value: null }, tPrev: { value: null }, weight: { value: 1 }, toneMappingExposure: { value: 1 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: /* glsl */ `
        precision highp float;
        uniform sampler2D tScene; uniform sampler2D tPrev; uniform float weight;
        varying vec2 vUv;
        #include <tonemapping_pars_fragment>
        void main() {
          vec4 c = texture2D(tScene, vUv);
          float a = clamp(c.a, 0.0, 1.0);
          vec3 rgb = a > 1e-4 ? max(c.rgb, 0.0) / max(c.a, 1e-4) : vec3(0.0);
          rgb = NeutralToneMapping(rgb);
          rgb = sRGBTransferOETF(vec4(rgb, 1.0)).rgb;
          vec4 s = vec4(rgb * a, a);
          vec4 prev = texture2D(tPrev, vUv);
          gl_FragColor = mix(prev, s, weight);
        }`,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
      toneMapped: false,
    }),
  );
  quadOut = new FullScreenQuad(
    new THREE.ShaderMaterial({
      uniforms: { tAccum: { value: null } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `precision highp float; uniform sampler2D tAccum; varying vec2 vUv;
        void main(){ vec4 c = texture2D(tAccum, vUv); c.a = clamp(c.a, 0.0, 1.0); c.rgb = clamp(c.rgb, 0.0, c.a); gl_FragColor = c; }`,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
      toneMapped: false,
    }),
  );
  quadBlur = new FullScreenQuad(
    new THREE.ShaderMaterial({
      uniforms: { tSrc: { value: null }, dir: { value: new THREE.Vector2() }, sigma: { value: 1 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: /* glsl */ `
        precision highp float;
        uniform sampler2D tSrc; uniform vec2 dir; uniform float sigma; varying vec2 vUv;
        void main(){
          vec4 sum = vec4(0.0); float wsum = 0.0;
          for (int i = -16; i <= 16; i++) {
            float x = float(i) / 16.0 * 3.0;          // ±3σ
            float w = exp(-0.5 * x * x);
            sum += texture2D(tSrc, vUv + dir * x * sigma) * w; wsum += w;
          }
          gl_FragColor = sum / wsum;
        }`,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
    }),
  );
  depthMat = new THREE.ShaderMaterial({
    uniforms: { height: { value: 1 }, darkness: { value: 1 }, shear: { value: new THREE.Vector2() } },
    vertexShader: `uniform vec2 shear; varying float vY;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; w.xz -= shear * max(w.y, 0.0); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `precision highp float; uniform float height; uniform float darkness; varying float vY;
      void main(){ float t = clamp(1.0 - vY / height, 0.0, 1.0); float v = darkness * t * t; gl_FragColor = vec4(v); }`,
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.MaxEquation,
    blendEquationAlpha: THREE.MaxEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  });

  window.renderJob = renderJob;
  console.log("[studio] ready", renderer.capabilities.maxSamples);
}

/* ------------------------------------------------------------------ helpers */
const halton = (i, b) => {
  let f = 1,
    r = 0;
  while (i > 0) {
    f /= b;
    r += f * (i % b);
    i = Math.floor(i / b);
  }
  return r;
};

function sceneBounds(root) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh || !o.visible || o.userData.noBounds) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
  });
  return box;
}

/** Frame the content: scale + shift the projection so the projected bounds fill `fill` of the frame. */
function frameCamera(camera, root, fill, aspect, bias = [0, 0]) {
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
  const v = new THREE.Vector3();
  let x0 = Infinity,
    x1 = -Infinity,
    y0 = Infinity,
    y1 = -Infinity;
  root.traverse((o) => {
    if (!o.isMesh || !o.visible || o.userData.noBounds) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).project(camera);
      if (v.x < x0) x0 = v.x;
      if (v.x > x1) x1 = v.x;
      if (v.y < y0) y0 = v.y;
      if (v.y > y1) y1 = v.y;
    }
  });
  const w = x1 - x0,
    h = y1 - y0;
  const s = Math.min((2 * fill[0]) / w, (2 * fill[1]) / h);
  const cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2;
  const e = camera.projectionMatrix.elements;
  e[0] *= s;
  e[5] *= s;
  e[8] = s * cx - bias[0];
  e[9] = s * cy - bias[1];
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  return { w: (w * s) / 2, h: (h * s) / 2 };
}

function disposeTree(root) {
  const mats = new Set(),
    texs = new Set();
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m));
  });
  for (const m of mats) {
    for (const k in m) if (m[k] && m[k].isTexture) texs.add(m[k]);
    m.dispose();
  }
  for (const t of texs) if (!t.userData.shared) t.dispose();
}

/* ------------------------------------------------------------------ contact shadows */
function makeContactShadows(root, bounds, layers, scale, lightDir) {
  const group = new THREE.Group();
  const size = new THREE.Vector3();
  bounds.getSize(size);
  const center = new THREE.Vector3();
  bounds.getCenter(center);
  const ext = Math.max(size.x, size.z);
  const pad = ext * 0.35 + 2;
  const shear = new THREE.Vector2(lightDir.x / lightDir.y, lightDir.z / lightDir.y);
  const W = size.x + pad * 2 + Math.abs(shear.x) * size.y * 2,
    D = size.z + pad * 2 + Math.abs(shear.y) * size.y * 2;
  const res = 1024;
  const rx = Math.round(res * Math.min(1, W / D)),
    ry = Math.round(res * Math.min(1, D / W));
  const cam = new THREE.OrthographicCamera(-W / 2, W / 2, D / 2, -D / 2, 0.01, 1000);
  cam.position.set(center.x, 500, center.z);
  cam.rotation.set(-Math.PI / 2, 0, 0);
  cam.updateMatrixWorld(true);

  const holder = new THREE.Scene();
  holder.overrideMaterial = depthMat;
  const parent = root.parent;
  holder.add(root);
  const prevClear = renderer.getClearAlpha();
  const pc = new THREE.Color();
  renderer.getClearColor(pc);

  layers.forEach((L, idx) => {
    const rtA = new THREE.WebGLRenderTarget(rx, ry, { type: THREE.HalfFloatType, depthBuffer: false });
    const rtB = rtA.clone();
    depthMat.uniforms.height.value = L.height * scale;
    depthMat.uniforms.darkness.value = L.darkness;
    if (L.directional) depthMat.uniforms.shear.value.copy(shear);
    else depthMat.uniforms.shear.value.set(0, 0);
    renderer.setRenderTarget(rtA);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    // opaque casters at full darkness, clear plastics/glass faint; decals and noCast parts skipped
    const meshes = [];
    root.traverse((o) => o.isMesh && meshes.push([o, o.visible]));
    const isClear = (o) => {
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      return m && m.transparent && m.opacity < 0.75;
    };
    renderer.autoClear = false;
    for (const pass of [0, 1]) {
      for (const [o, vis] of meshes) o.visible = vis && !o.userData.noCast && (pass === 0 ? !isClear(o) : isClear(o));
      depthMat.uniforms.darkness.value = L.darkness * (pass === 0 ? 1 : 0.28);
      renderer.render(holder, cam);
    }
    renderer.autoClear = true;
    for (const [o, vis] of meshes) o.visible = vis;
    // blur (σ in world units → uv units), two iterations for a smooth falloff
    const sx = (L.blur * scale) / W,
      sy = (L.blur * scale) / D;
    const m = quadBlur.material;
    for (let it = 0; it < 2; it++) {
      m.uniforms.tSrc.value = rtA.texture;
      m.uniforms.dir.value.set(1, 0);
      m.uniforms.sigma.value = sx / 3 / Math.SQRT2;
      renderer.setRenderTarget(rtB);
      quadBlur.render(renderer);
      m.uniforms.tSrc.value = rtB.texture;
      m.uniforms.dir.value.set(0, 1);
      m.uniforms.sigma.value = sy / 3 / Math.SQRT2;
      renderer.setRenderTarget(rtA);
      quadBlur.render(renderer);
    }
    rtB.dispose();
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: rtA.texture, transparent: true, depthWrite: false, opacity: L.opacity }),
    );
    plane.position.set(center.x, 0.002 + idx * 0.001, center.z);
    plane.renderOrder = -10 + idx;
    plane.userData.noBounds = true;
    plane.userData.rt = rtA;
    group.add(plane);
  });
  renderer.setRenderTarget(null);
  renderer.setClearColor(pc, prevClear);
  if (parent) parent.add(root);
  return group;
}

/* ------------------------------------------------------------------ render */
async function renderJob(job) {
  const t0 = performance.now();
  let built;
  if (job.type === "product") built = await buildProduct(job.slug);
  else if (job.type === "placeholder") built = await buildPlaceholder();
  else built = await buildScene(job.scene, job);
  const { object, view = {} } = built;

  const scene = new THREE.Scene();
  scene.environment = envMap;
  scene.environmentIntensity = (view.envIntensity ?? 1) * RIG.envIntensity;
  const root = new THREE.Group();
  root.add(object);
  scene.add(root);

  // sit on the ground
  let bounds = sceneBounds(root);
  if (!view.keepY) {
    root.position.y -= bounds.min.y;
    bounds = sceneBounds(root);
  }
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = !o.userData.noCast && !(o.material && o.material.transparent && o.material.depthWrite === false);
      o.receiveShadow = !o.userData.noReceive;
    }
  });

  const size = new THREE.Vector3();
  bounds.getSize(size);
  const center = new THREE.Vector3();
  bounds.getCenter(center);
  const radius = size.length() / 2;
  const scale = Math.max(size.x, size.z, size.y * 0.8); // shadow scale reference

  // camera
  const W = job.rw,
    H = job.rh,
    aspect = W / H;
  const cfg = { ...RIG.camera, ...(view.camera || {}) };
  const camera = new THREE.PerspectiveCamera(cfg.fov, aspect, radius * 0.05, radius * 40);
  const el = THREE.MathUtils.degToRad(cfg.elev),
    az = THREE.MathUtils.degToRad(cfg.azim);
  const dist = (radius / Math.sin(THREE.MathUtils.degToRad(cfg.fov) / 2)) * 1.15;
  const target = center.clone();
  if (view.target) target.set(...view.target);
  camera.position.set(target.x + dist * Math.cos(el) * Math.sin(az), target.y + dist * Math.sin(el), target.z + dist * Math.cos(el) * Math.cos(az));
  camera.lookAt(target);
  const fill = view.fill || (aspect >= 1.3 ? [0.8, 0.76] : [0.78, 0.74]);
  frameCamera(camera, root, fill, aspect, view.bias || [0, 0.0]);
  const baseProj = camera.projectionMatrix.clone();

  // contact shadows
  const contactLayers = view.contact || RIG.contact;
  const keyDirForShadow = new THREE.Vector3(...(view.keyDir || RIG.key.dir)).normalize();
  const shadows = makeContactShadows(root, bounds, contactLayers, scale * (view.shadowScale ?? 1), keyDirForShadow);
  scene.add(shadows);

  // ground plane catching the key/dome light shadows
  const groundMat = new THREE.ShadowMaterial({ opacity: view.groundOpacity ?? RIG.ground.opacity, transparent: true, depthWrite: false });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(scale * 6, scale * 6).rotateX(-Math.PI / 2), groundMat);
  ground.position.set(center.x, 0, center.z);
  ground.receiveShadow = true;
  ground.renderOrder = -20;
  ground.userData.noBounds = true;
  scene.add(ground);

  // lights
  const key = new THREE.DirectionalLight(0xffffff, (view.keyIntensity ?? 1) * RIG.key.intensity);
  const keyDir = new THREE.Vector3(...(view.keyDir || RIG.key.dir)).normalize();
  key.castShadow = true;
  const shadowSize = view.shadowMapSize || 2048;
  const setupShadow = (light) => {
    light.shadow.mapSize.set(shadowSize, shadowSize);
    const sc = light.shadow.camera;
    sc.left = -radius * 1.2;
    sc.right = radius * 1.2;
    sc.top = radius * 1.2;
    sc.bottom = -radius * 1.2;
    sc.near = 0.1;
    sc.far = radius * 6;
    light.shadow.bias = -0.0004;
    light.shadow.normalBias = radius * 0.0015;
    light.shadow.radius = 1.5;
    light.target.position.copy(center);
    scene.add(light.target);
    scene.add(light);
  };
  setupShadow(key);
  const domes = [];
  const nDome = view.domeLights ?? RIG.dome.lights;
  for (let i = 0; i < nDome; i++) {
    const d = new THREE.DirectionalLight(0xffffff, ((view.domeIntensity ?? 1) * RIG.dome.intensity) / nDome);
    d.castShadow = true;
    setupShadow(d);
    domes.push(d);
  }

  // render targets
  const rtScene = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 0 });
  const acc = [
    new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false }),
    new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false }),
  ];
  renderer.setSize(W, H, false);
  renderer.setClearColor(0x000000, 0);
  quadTone.material.uniforms.toneMappingExposure.value = (view.exposure ?? 1) * RIG.exposure;

  const N = Math.max(1, job.samples | 0);
  const tmp = new THREE.Vector3(),
    u = new THREE.Vector3(),
    w = new THREE.Vector3();
  // tangent frame around the key direction
  u.crossVectors(keyDir, new THREE.Vector3(0, 0, 1)).normalize();
  w.crossVectors(keyDir, u).normalize();
  for (let i = 0; i < N; i++) {
    // sub-pixel jitter (Halton 2,3)
    const jx = halton(i + 1, 2) - 0.5,
      jy = halton(i + 1, 3) - 0.5;
    camera.projectionMatrix.copy(baseProj);
    camera.projectionMatrix.elements[8] += (2 * jx) / W;
    camera.projectionMatrix.elements[9] += (2 * jy) / H;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    // area key light: jitter direction on a disc
    const r = Math.sqrt(halton(i + 1, 5)) * RIG.key.spread * (view.keySpread ?? 1),
      th = halton(i + 1, 7) * Math.PI * 2;
    tmp.copy(keyDir).addScaledVector(u, r * Math.cos(th)).addScaledVector(w, r * Math.sin(th)).normalize();
    key.position.copy(center).addScaledVector(tmp, radius * 3);
    // dome lights: cosine-weighted upper hemisphere
    domes.forEach((d, k) => {
      const idx = i * nDome + k + 1;
      const r1 = halton(idx, 11),
        r2 = halton(idx, 13);
      const minE = RIG.dome.minElev;
      const ct = Math.sqrt(minE * minE + (1 - minE * minE) * (1 - r1));
      const st = Math.sqrt(1 - ct * ct),
        ph = r2 * Math.PI * 2;
      tmp.set(st * Math.cos(ph), ct, st * Math.sin(ph));
      d.position.copy(center).addScaledVector(tmp, radius * 3);
    });

    renderer.setRenderTarget(rtScene);
    renderer.clear();
    renderer.render(scene, camera);

    const m = quadTone.material;
    m.uniforms.tScene.value = rtScene.texture;
    m.uniforms.tPrev.value = acc[0].texture;
    m.uniforms.weight.value = 1 / (i + 1);
    renderer.setRenderTarget(acc[1]);
    quadTone.render(renderer);
    acc.reverse();
    if (i % 4 === 3) await new Promise((r) => setTimeout(r, 0));
  }
  renderer.setRenderTarget(null);
  renderer.clear();
  quadOut.material.uniforms.tAccum.value = acc[0].texture;
  quadOut.render(renderer);
  const url = renderer.domElement.toDataURL("image/png");

  // cleanup
  rtScene.dispose();
  acc.forEach((a) => a.dispose());
  shadows.children.forEach((p) => {
    p.userData.rt.dispose();
    p.geometry.dispose();
    p.material.dispose();
  });
  ground.geometry.dispose();
  groundMat.dispose();
  key.shadow.map?.dispose();
  domes.forEach((d) => d.shadow.map?.dispose());
  disposeTree(root);
  renderer.renderLists.dispose();
  console.log(`[studio] ${job.id}: ${N} samples ${W}x${H} in ${((performance.now() - t0) / 1000).toFixed(1)}s`);
  return url;
}
