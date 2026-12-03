import * as THREE from 'three';
import { RoomEnvironment } from '../../gioco/vendor/three/addons/environments/RoomEnvironment.js';

const OLD_TAGS = ['sassuolo', 'MO41', 'zeta', 'krm', 'unimore', 'oak', 'ENDE', 'sbk'];

/* brick layout measured on the texture: 14 courses and 5 bricks per tile, running bond */
const TILE_W = 14 / 4.6, TILE_H = 9 / 2.95, WALL_W = 20, WALL_H = 12, DEPTH = 0.3;
const REP_X = WALL_W / TILE_W, REP_Y = WALL_H / TILE_H;
const COURSE_PX = 1024 / 14, ROW0_PX = 17, BRICK_PX = 204.8, JOINT0_PX = 86;

/* hammer blows from behind: x, y, radius, scroll progress */
const BLOWS = [
  [2.1, -1.9, .55, .10], [-2.4, -2.2, .65, .16], [0.0, -2.6, .8, .22], [4.0, 0.3, .85, .28],
  [-4.2, 0.6, .9, .34], [1.0, 2.5, .95, .40], [-1.6, 2.7, 1.0, .46], [2.9, 1.2, 1.1, .52],
  [-0.6, 0.5, 1.25, .58], [4.4, -2.4, 1.2, .64], [-4.6, -2.0, 1.3, .70], [1.6, -0.3, 1.4, .76]
];
const COLLAPSE = .82;

/* one cell per brick, cut along the middle of the mortar joints so neighbours tile seamlessly */
function buildCells() {
  const cells = [];
  const yAt = (k, c) => -WALL_H / 2 + (k + 1 - (ROW0_PX + c * COURSE_PX) / 1024) * TILE_H;
  for (let k = -1; k <= Math.ceil(REP_Y); k++) for (let c = 0; c < 14; c++) {
    let y1 = yAt(k, c), y0 = yAt(k, c + 1);
    if (y0 >= WALL_H / 2 || y1 <= -WALL_H / 2) continue;
    y1 = Math.min(y1, WALL_H / 2); y0 = Math.max(y0, -WALL_H / 2);
    const phase = JOINT0_PX + (c % 2) * BRICK_PX / 2, xs = [];
    for (let t = -1; t <= Math.ceil(REP_X) + 1; t++) for (let b = 0; b < 5; b++) xs.push(-WALL_W / 2 + ((phase + b * BRICK_PX) / 1024 + t) * TILE_W);
    xs.sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i++) {
      let x0 = xs[i], x1 = xs[i + 1];
      if (x1 <= -WALL_W / 2 || x0 >= WALL_W / 2) continue;
      x0 = Math.max(x0, -WALL_W / 2); x1 = Math.min(x1, WALL_W / 2);
      cells.push({ x0, x1, y0, y1 });
    }
  }
  return cells;
}

/* map every instance's 0..1 uv onto its own patch of the wall */
function cellify(mat, key) {
  mat.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute vec4 cellUV;\n' + sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      vec2 cuv = cellUV.xy + uv * cellUV.zw;
      #ifdef USE_MAP
        vMapUv = ( mapTransform * vec3( cuv, 1.0 ) ).xy;
      #endif
      #ifdef USE_NORMALMAP
        vNormalMapUv = ( normalMapTransform * vec3( cuv, 1.0 ) ).xy;
      #endif
      #ifdef USE_AOMAP
        vAoMapUv = ( aoMapTransform * vec3( cuv, 1.0 ) ).xy;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv = ( roughnessMapTransform * vec3( cuv, 1.0 ) ).xy;
      #endif
    `);
  };
  mat.customProgramCacheKey = () => key;
}

export function mount(canvas, opts) {
  const W = opts.width || 1280, H = opts.height || 800;
  const FD = opts.fontDisplay || 'Archivo', FT = opts.fontTag || '"Permanent Marker"';
  const CW = 2048, CH = Math.round(CW * WALL_H / WALL_W), PX = CW / WALL_W;
  let color = opts.color || '#f4f0e6', spread = opts.spread || 34, drips = opts.drips !== false;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.maxDpr || 1.75));
  renderer.setSize(W, H, false);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !opts.lite;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;

  const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 100);
  camera.position.set(0, 0, 10);

  const sun = new THREE.DirectionalLight('#fff3e2', 2.6);
  sun.position.set(-5, 6, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 8, bottom: -8, near: 1, far: 30 });
  sun.shadow.bias = -0.0006;
  scene.add(sun);
  scene.add(new THREE.HemisphereLight('#cfd6e0', '#3b3128', 0.4));
  /* the light of the page behind leaks through the holes */
  const leak = new THREE.PointLight('#fff4e0', 0, 9, 1.6); leak.position.set(0, 0, -1.6); scene.add(leak);

  const manager = new THREE.LoadingManager();
  let ready = false;
  manager.onLoad = () => { ready = true; if (opts.onReady) opts.onReady(); };
  const loader = new THREE.TextureLoader(manager);
  const tex = (url, srgb) => {
    const t = loader.load(url);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(REP_X, REP_Y); t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const diff = tex(opts.urls.diff, true), nor = tex(opts.urls.nor, false), arm = tex(opts.urls.arm, false);
  const wallMat = new THREE.MeshStandardMaterial({ map: diff, normalMap: nor, aoMap: arm, roughnessMap: arm, roughness: 1, normalScale: new THREE.Vector2(1.4, 1.4) });
  cellify(wallMat, 'cell-wall');

  /* paint canvas */
  const paint = document.createElement('canvas'); paint.width = CW; paint.height = CH;
  const pc = paint.getContext('2d');
  const paintTex = new THREE.CanvasTexture(paint); paintTex.colorSpace = THREE.SRGBColorSpace; paintTex.anisotropy = 8;
  const paintMat = new THREE.MeshStandardMaterial({ map: paintTex, transparent: true, normalMap: nor, normalScale: new THREE.Vector2(1.1, 1.1), roughness: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  cellify(paintMat, 'cell-paint');

  /* bricks */
  const cells = buildCells(), N = cells.length;
  const cellUV = new Float32Array(N * 4);
  cells.forEach((c, i) => cellUV.set([(c.x0 + WALL_W / 2) / WALL_W, (c.y0 + WALL_H / 2) / WALL_H, (c.x1 - c.x0) / WALL_W, (c.y1 - c.y0) / WALL_H], i * 4));
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  boxGeo.setAttribute('cellUV', new THREE.InstancedBufferAttribute(cellUV, 4));
  const faceGeo = new THREE.PlaneGeometry(1, 1); faceGeo.translate(0, 0, 0.5);
  faceGeo.setAttribute('cellUV', new THREE.InstancedBufferAttribute(cellUV, 4));
  const wall = new THREE.InstancedMesh(boxGeo, wallMat, N); wall.castShadow = true; wall.receiveShadow = true;
  const face = new THREE.InstancedMesh(faceGeo, paintMat, N); face.receiveShadow = true; face.renderOrder = 1;
  wall.frustumCulled = face.frustumCulled = false;
  scene.add(wall, face);

  let seed2 = 11;
  const rnd2 = () => (seed2 = seed2 * 16807 % 2147483647) / 2147483647;
  const B = cells.map(c => {
    const cx = (c.x0 + c.x1) / 2, cy = (c.y0 + c.y1) / 2;
    let t = 9, near = null, gap = 9;
    for (const [bx, by, R, p] of BLOWS) {
      const d = Math.hypot(cx - bx, (cy - by) * 1.15), r = R * (.8 + rnd2() * .4);
      if (d < r && p + d * .004 < t) { t = p + d * .004; near = [bx, by, 1]; }
      if (d - r < gap) { gap = d - r; if (!near || near[2] === 0) near = [bx, by, 0]; }
    }
    const collapse = t > 1;
    if (collapse) t = COLLAPSE + Math.min(.13, Math.max(0, gap) * .018 + rnd2() * .02);
    return {
      hx: cx, hy: cy, w: c.x1 - c.x0, h: c.y1 - c.y0, t, collapse, near,
      st: 0, p: new THREE.Vector3(cx, cy, -DEPTH / 2), v: new THREE.Vector3(), r: new THREE.Euler(), av: new THREE.Vector3(), loose: 0
    };
  });
  /* bricks next to a hole get pushed out a little, as if the blow loosened them */
  for (const b of B) {
    b.ring = [];
    BLOWS.forEach(([bx, by, R, p], k) => { const d = Math.hypot(b.hx - bx, b.hy - by); if (d < R * 1.7 && b.t > p) b.ring.push([p, (R * 1.7 - d) / (R * .7)]); });
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc3 = new THREE.Vector3();
  function writeBrick(i) {
    const b = B[i];
    if (b.st === 3) Sc3.set(0, 0, 0); else Sc3.set(b.w, b.h, DEPTH);
    Q.setFromEuler(b.r); M.compose(b.p, Q, Sc3);
    wall.setMatrixAt(i, M); face.setMatrixAt(i, M);
  }
  for (let i = 0; i < N; i++) writeBrick(i);

  /* hammer: sledge head and handle, punching through from behind */
  const hammer = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: '#2a2c30', metalness: .85, roughness: .35 });
  const headM = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.9), steel); headM.position.z = -0.45; headM.castShadow = true;
  const faceRing = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.06), new THREE.MeshStandardMaterial({ color: '#8d9096', metalness: 1, roughness: .25 })); faceRing.position.z = -0.03;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 3.2, 16), new THREE.MeshStandardMaterial({ color: '#a77b4f', roughness: .7 }));
  handle.rotation.x = Math.PI / 2; handle.position.set(0, -0.05, -2.4); handle.castShadow = true;
  hammer.add(headM, faceRing, handle); hammer.visible = false; scene.add(hammer);
  let swing = null;

  /* dust */
  const DN = 700, dPos = new Float32Array(DN * 3), dVel = new Float32Array(DN * 3), dLife = new Float32Array(DN);
  const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const puff = document.createElement('canvas'); puff.width = puff.height = 64;
  { const g = puff.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
  const dMat = new THREE.PointsMaterial({ color: '#cfc3b1', size: 0.16, map: new THREE.CanvasTexture(puff), transparent: true, opacity: .55, depthWrite: false });
  const dust = new THREE.Points(dGeo, dMat); dust.frustumCulled = false; scene.add(dust);
  let dHead = 0; for (let i = 0; i < DN; i++) dPos[i * 3 + 2] = -50;
  function burst(x, y, n, strong) {
    for (let k = 0; k < n; k++) {
      const i = dHead = (dHead + 1) % DN, a = Math.random() * 6.283, s = Math.random() * (strong ? 2.6 : 1);
      dPos[i * 3] = x + Math.cos(a) * .2; dPos[i * 3 + 1] = y + Math.sin(a) * .2; dPos[i * 3 + 2] = .05;
      dVel[i * 3] = Math.cos(a) * s; dVel[i * 3 + 1] = Math.sin(a) * s * .7 + .3; dVel[i * 3 + 2] = .6 + Math.random() * (strong ? 2.4 : .8);
      dLife[i] = 1 + Math.random() * .8;
    }
  }

  /* helpers */
  const toC = (wx, wy) => [(wx + WALL_W / 2) * PX, (WALL_H / 2 - wy) * PX];
  const toW = (cx, cy) => [cx / PX - WALL_W / 2, WALL_H / 2 - cy / PX];
  const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  let seed = 9;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function roughRect(c, x, y, w, h, j) {
    c.beginPath(); c.moveTo(x, y);
    for (let i = 1; i <= 10; i++) c.lineTo(x + w * i / 10, y + (rnd() - .5) * j);
    for (let i = 1; i <= 6; i++) c.lineTo(x + w + (rnd() - .5) * j, y + h * i / 6);
    for (let i = 9; i >= 0; i--) c.lineTo(x + w * i / 10, y + h + (rnd() - .5) * j);
    for (let i = 5; i >= 1; i--) c.lineTo(x + (rnd() - .5) * j, y + h * i / 6);
    c.closePath(); c.fill();
  }
  function flag(cx, cy, w) {
    const h = w * 2 / 3;
    const f = document.createElement('canvas'); f.width = Math.ceil(w); f.height = Math.ceil(h);
    const g = f.getContext('2d');
    for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#f2eee4' : '#d8182f'; g.fillRect(0, i * h / 5, w, h / 5 + 1); }
    g.fillStyle = '#1f4bb4'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * .45, h / 2); g.lineTo(0, h); g.closePath(); g.fill();
    g.fillStyle = '#f2eee4'; g.beginPath();
    const sx = w * .15, sy = h / 2, R = h * .13;
    for (let i = 0; i < 10; i++) { const r = i % 2 ? R * .42 : R, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); }
    g.closePath(); g.fill();
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .7})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); }
    pc.save(); pc.translate(cx, cy); pc.rotate(-0.06);
    for (let i = 0; i < 900; i++) {
      pc.fillStyle = rgba(['#d8182f', '#1f4bb4', '#f2eee4'][i % 3], .2);
      const a = Math.random() * 6.283, r = Math.abs(gauss()) * 14;
      const ex = (Math.random() - .5) * w, ey = Math.random() < .5 ? -h / 2 : h / 2;
      pc.fillRect(ex + Math.cos(a) * r, ey + Math.sin(a) * r, 1.4, 1.4);
    }
    pc.drawImage(f, -w / 2, -h / 2); pc.restore();
  }
  function oldWall() {
    seed = 9;
    pc.clearRect(0, 0, CW, CH);
    for (let i = 0; i < 16; i++) {
      const x = rnd() * CW, y = rnd() * CH, s = 30 + rnd() * 70;
      pc.save(); pc.translate(x, y); pc.rotate((rnd() - .6) * .5);
      pc.font = `${s}px ${FT}, cursive`;
      const col = ['#111111', '#1d3f9a', '#2a5bd7', '#3a1418', '#2f5f2d'][Math.floor(rnd() * 5)];
      pc.fillStyle = rgba(col, .5 + rnd() * .3); pc.shadowColor = col; pc.shadowBlur = s * .05;
      pc.fillText(OLD_TAGS[i % OLD_TAGS.length], 0, 0); pc.restore();
    }
    for (let i = 0; i < 6; i++) { pc.fillStyle = rgba(['#8c8780', '#6f6a63', '#9a958d'][i % 3], .93); roughRect(pc, rnd() * CW * .9, rnd() * CH * .9, 120 + rnd() * 260, 50 + rnd() * 120, 14); }
    pc.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 9000; i++) { pc.fillStyle = `rgba(0,0,0,${rnd() * .5})`; pc.fillRect(rnd() * CW, rnd() * CH, 1 + rnd() * 3, 1 + rnd() * 3); }
    pc.globalCompositeOperation = 'source-over';
    const [fx, fy] = toC(4.3, -1.75); flag(fx, fy, 1.4 * PX);
    paintTex.needsUpdate = true;
  }

  /* name stencil: Archivo 900 at its widest */
  const mask = document.createElement('canvas'); mask.width = CW; mask.height = CH;
  const mc = mask.getContext('2d');
  const tmp = document.createElement('canvas'); tmp.width = CW; tmp.height = CH;
  const tc = tmp.getContext('2d');
  if ('fontStretch' in mc) mc.fontStretch = 'ultra-expanded';
  let fs = 3 * PX; mc.font = `900 ${fs}px ${FD}, "Arial Black", sans-serif`;
  const nameW = Math.min(9.4, 0.728 * 10 * (W / H) * 0.84);
  fs = fs * (nameW * PX) / mc.measureText('oakvx').width; mc.font = `900 ${fs}px ${FD}, "Arial Black", sans-serif`;
  const tw = mc.measureText('oakvx').width;
  const [tx, ty] = toC(-tw / PX / 2 - 0.15, 0.2);
  mc.fillStyle = '#000'; mc.fillText('oakvx', tx, ty);
  const box = { x: tx, y: ty - fs * .74, w: tw, h: fs * .76 };

  /* the can writes each letter along its strokes, the way a writer would, not in a zigzag */
  const strokePlan = (() => {
    const word = 'oakvx', xh = mc.measureText('x').actualBoundingBoxAscent, t = fs * .2;
    const plan = [];
    const ell = (cx, cy, rx, ry, a0, turn, n = 40) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + turn * i / n; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; };
    const add = (pts) => plan.push(pts);
    for (let i = 0; i < word.length; i++) {
      const ch = word[i], left = tx + mc.measureText(word.slice(0, i)).width, m = mc.measureText(ch);
      const x0 = left - m.actualBoundingBoxLeft, x1 = left + m.actualBoundingBoxRight;
      const yb = ty + m.actualBoundingBoxDescent, yt = ty - m.actualBoundingBoxAscent, yx = ty - xh;
      const cx = (x0 + x1) / 2, w = x1 - x0, h = t / 2;
      if (ch === 'o') add(ell(cx, (yx + yb) / 2, w / 2 - h, (yb - yx) / 2 - h, -Math.PI / 2, -Math.PI * 2.15));
      else if (ch === 'a') {
        const top = ell(cx, yx + (yb - yx) * .42, w / 2 - h, (yb - yx) * .42 - h, Math.PI * 1.08, Math.PI * .92, 18);
        add([...top, [x1 - h, yb - h * .4]]);
        add(ell(x0 + w * .44, yb - (yb - yx) * .3, w * .44 - h, (yb - yx) * .3 - h * .7, 0, -Math.PI * 2.1));
      } else if (ch === 'k') {
        add([[x0 + h, yt + h * .5], [x0 + h, yb - h * .4]]);
        add([[x1 - h, yx + h * .6], [x0 + t * 1.1, yb - (yb - yx) * .45], [x0 + t * 1.3, yb - (yb - yx) * .55], [x1 - h * .8, yb - h * .4]]);
      } else if (ch === 'v') add([[x0 + h, yx + h * .6], [cx, yb - h * .5], [x1 - h, yx + h * .6]]);
      else if (ch === 'x') { add([[x0 + h, yx + h * .6], [x1 - h, yb - h * .5]]); add([[x1 - h, yx + h * .6], [x0 + h, yb - h * .5]]); }
      else { const o = []; for (let k = 0; k <= 6; k++) o.push([x0 + w * k / 6, k % 2 ? yb - h : yx + h]); add(o); }
    }
    /* one timeline: drawing at writing speed, the moves between strokes quicker and with the nozzle released */
    const DRAW = 1.15, MOVE = 3.2, keys = [];
    let time = 0, prev = null;
    for (const stroke of plan) {
      const dense = [];
      for (let j = 0; j < stroke.length - 1; j++) {
        const [ax, ay] = stroke[j], [bx, by] = stroke[j + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 6));
        for (let k = 0; k < n; k++) dense.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n]);
      }
      dense.push(stroke[stroke.length - 1]);
      if (prev) { time += Math.hypot(dense[0][0] - prev[0], dense[0][1] - prev[1]) / MOVE + 60; }
      keys.push({ t: time, x: dense[0][0], y: dense[0][1], pen: false });
      for (let j = 1; j < dense.length; j++) {
        time += Math.hypot(dense[j][0] - dense[j - 1][0], dense[j][1] - dense[j - 1][1]) / DRAW;
        keys.push({ t: time, x: dense[j][0], y: dense[j][1], pen: true });
      }
      prev = dense[dense.length - 1];
    }
    return { keys, D: time + 120, r: t * .62 };
  })();
  /* the finished piece: black block shadow and outline, then a clean fill on top, so it reads on red brick */
  function piece() {
    const ow = fs * .075, dx = fs * .05, dy = fs * .06;
    tc.globalCompositeOperation = 'source-over'; tc.clearRect(0, 0, CW, CH);
    if ('fontStretch' in tc) tc.fontStretch = 'ultra-expanded';
    tc.font = mc.font; tc.lineJoin = 'round'; tc.miterLimit = 2;
    tc.fillStyle = tc.strokeStyle = '#0d0d0d'; tc.lineWidth = ow * 2;
    for (let k = 0; k <= 6; k++) { tc.strokeText('oakvx', tx + dx * k / 6, ty + dy * k / 6); }
    tc.fillText('oakvx', tx + dx, ty + dy);
    tc.fillStyle = color; tc.fillText('oakvx', tx, ty);
    return tmp;
  }
  function tinted() { tc.globalCompositeOperation = 'source-over'; tc.clearRect(0, 0, CW, CH); tc.fillStyle = color; tc.fillRect(0, 0, CW, CH); tc.globalCompositeOperation = 'destination-in'; tc.drawImage(mask, 0, 0); tc.globalCompositeOperation = 'source-over'; return tmp; }

  /* spray can */
  const can = new THREE.Group();
  const chrome = new THREE.MeshPhysicalMaterial({ color: '#d8d8d8', metalness: 1, roughness: .22 });
  const label = document.createElement('canvas'); label.width = 1024; label.height = 512;
  const lc = label.getContext('2d');
  const labelTex = new THREE.CanvasTexture(label); labelTex.colorSpace = THREE.SRGBColorSpace; labelTex.anisotropy = 8;
  function drawLabel() {
    lc.fillStyle = color; lc.fillRect(0, 0, 1024, 512);
    const g = lc.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, 'rgba(0,0,0,.25)'); g.addColorStop(.12, 'rgba(0,0,0,0)'); g.addColorStop(.88, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.3)');
    lc.fillStyle = g; lc.fillRect(0, 0, 1024, 512);
    lc.fillStyle = '#111'; lc.fillRect(0, 330, 1024, 34);
    lc.save(); lc.translate(512, 290); lc.textAlign = 'center';
    lc.fillStyle = color === '#111111' ? '#f2eee4' : '#111';
    if ('fontStretch' in lc) lc.fontStretch = 'ultra-expanded';
    lc.font = `900 150px ${FD}, "Arial Black", sans-serif`; lc.fillText('oakvx', 0, 0);
    if ('fontStretch' in lc) lc.fontStretch = 'normal';
    lc.font = `700 34px ${FD}, sans-serif`; lc.fillText('400 ML · MATT', 0, 130);
    const fw = 90, fh = 60, fx = 240, fy = -170;
    for (let i = 0; i < 5; i++) { lc.fillStyle = i % 2 ? '#f2eee4' : '#d8182f'; lc.fillRect(fx, fy + i * fh / 5, fw, fh / 5); }
    lc.fillStyle = '#1f4bb4'; lc.beginPath(); lc.moveTo(fx, fy); lc.lineTo(fx + fw * .45, fy + fh / 2); lc.lineTo(fx, fy + fh); lc.closePath(); lc.fill();
    lc.restore();
    labelTex.needsUpdate = true;
  }
  const lathe = (pts, mat) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 64), mat); m.castShadow = true; return m; };
  const body = new THREE.MeshPhysicalMaterial({ map: labelTex, metalness: .25, roughness: .32, clearcoat: 1, clearcoatRoughness: .12 });
  can.add(lathe([[0.001, 0], [0.13, 0], [0.155, 0.012], [0.16, 0.035], [0.16, 0.06]], chrome));
  can.add(lathe([[0.16, 0.06], [0.16, 0.6]], body));
  can.add(lathe([[0.16, 0.6], [0.158, 0.635], [0.14, 0.69], [0.105, 0.735], [0.062, 0.765], [0.046, 0.772], [0.046, 0.79], [0.001, 0.792]], chrome));
  const rimT = new THREE.Mesh(new THREE.TorusGeometry(0.159, 0.007, 10, 64), chrome); rimT.rotation.x = Math.PI / 2; rimT.position.y = 0.6; can.add(rimT);
  const plastic = new THREE.MeshStandardMaterial({ color: '#f1f1f1', roughness: .45 });
  const act = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.06, 32), plastic); act.position.y = 0.82; act.castShadow = true; can.add(act);
  const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.038, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), plastic); capTop.position.y = 0.85; can.add(capTop);
  const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.03, 16), new THREE.MeshStandardMaterial({ color: '#0d0d0d', roughness: .6 }));
  noz.rotation.x = Math.PI / 2; noz.position.set(0, 0.835, 0.04); can.add(noz);
  const tip = new THREE.Object3D(); tip.position.set(0, 0.835, 0.06); can.add(tip);
  can.scale.setScalar(2.3); scene.add(can);

  /* mist */
  const MN = 260, mPos = new Float32Array(MN * 3), mVel = new Float32Array(MN * 3), mLife = new Float32Array(MN);
  const mGeo = new THREE.BufferGeometry(); mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  const mMat = new THREE.PointsMaterial({ color, size: 0.028, transparent: true, opacity: .55, depthWrite: false });
  const mist = new THREE.Points(mGeo, mMat); mist.frustumCulled = false; scene.add(mist);
  let mHead = 0; for (let i = 0; i < MN; i++) mPos[i * 3 + 2] = -50;

  /* input */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const S = new THREE.Vector3(1.5, -0.2, 0), Sc = S.clone(), canPos = new THREE.Vector3();
  let lastNow = 0, fill = 0, down = false, last = null, demo = null, heat = {}, drops = [], tilt = 0, raf = 0, alive = true;
  let paused = false, auto = null, prog = 0, progT = 0, lastProg = 0, shake = 0, canFall = null;
  const planeWall = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  function fromEvent(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); ray.ray.intersectPlane(planeWall, S);
  }
  const host = opts.host || canvas;
  const skip = e => e.target.closest && e.target.closest('button, a, input, [data-pass]');
  const onDown = e => { if (skip(e) || prog > .05) return; demo = null; fromEvent(e); down = true; last = null; };
  const onMove = e => { fromEvent(e); };
  const onUp = () => { down = false; last = null; };
  const onWheel = e => {
    if (opts.passScroll && opts.passScroll(e.deltaY, progT)) return;
    e.preventDefault(); progT = Math.min(1, Math.max(0, progT + e.deltaY * 0.0007));
  };
  const onKey = e => {
    const dn = ['ArrowDown', 'PageDown', ' '].includes(e.key), up = ['ArrowUp', 'PageUp'].includes(e.key);
    if (!dn && !up) return;
    if (opts.passScroll && opts.passScroll(dn ? 1 : -1, progT)) return;
    progT = Math.min(1, Math.max(0, progT + (dn ? .06 : -.06))); e.preventDefault();
  };
  host.addEventListener('pointerdown', onDown); host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerup', onUp); host.addEventListener('pointerleave', onUp);
  if (!opts.externalScroll) { host.addEventListener('wheel', onWheel, { passive: false }); host.addEventListener('keydown', onKey); }

  function spray(cx, cy, k) {
    const R = demo ? Math.max(spread * 1.3, strokePlan.r) : spread * 1.3, lx = last ? last[0] : cx, ly = last ? last[1] : cy;
    const steps = Math.max(1, Math.ceil(Math.hypot(cx - lx, cy - ly) / 5));
    tc.globalCompositeOperation = 'source-over'; tc.clearRect(0, 0, CW, CH); tc.fillStyle = color;
    for (let s = 1; s <= steps; s++) {
      const x = lx + (cx - lx) * s / steps, y = ly + (cy - ly) * s / steps;
      for (let i = 0; i < 55 * k; i++) { const a = Math.random() * 6.283, r = Math.abs(gauss()) * R, z = .8 + Math.random() * 1.6; tc.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, z, z); }
      pc.fillStyle = rgba(color, .42);
      for (let i = 0; i < 24 * k; i++) { const a = Math.random() * 6.283, r = Math.abs(gauss()) * R * .75; pc.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.5, 1.5); }
      pc.fillStyle = rgba(color, .14);
      for (let i = 0; i < 12; i++) { const a = Math.random() * 6.283, r = Math.abs(gauss()) * R * 1.8; pc.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.3, 1.3); }
    }
    tc.globalCompositeOperation = 'destination-in'; tc.drawImage(mask, 0, 0); pc.drawImage(tmp, 0, 0);
    last = [cx, cy];
    if (drips) {
      const key = Math.round(cx / 26) + ':' + Math.round(cy / 26);
      heat[key] = (heat[key] || 0) + 1;
      if (heat[key] > 38 && Math.random() < .08) { heat[key] = 0; drops.push({ x: cx + gauss() * R * .4, y: cy + R * .3, len: 0, max: 40 + Math.random() * 140, w: 2.2 + Math.random() * 2.6, col: color }); }
    }
  }
  function emitMist(from, to) {
    for (let n = 0; n < 9; n++) {
      const i = mHead = (mHead + 1) % MN;
      mPos[i * 3] = from.x; mPos[i * 3 + 1] = from.y; mPos[i * 3 + 2] = from.z;
      const d = to.clone().sub(from).multiplyScalar(1 / 14);
      mVel[i * 3] = d.x + gauss() * .03; mVel[i * 3 + 1] = d.y + gauss() * .03; mVel[i * 3 + 2] = d.z; mLife[i] = 14;
    }
  }
  function blow(k) {
    const [bx, by] = BLOWS[k];
    swing = { t0: performance.now(), x: bx + (Math.random() - .5) * .2, y: by + (Math.random() - .5) * .2, rz: (Math.random() - .5) * .5 };
    shake = .09 + k * .004;
    burst(bx, by, 90, true);
  }

  const off = new THREE.Vector3(.75, -1.45, 0), tipW = new THREE.Vector3(), offT = new THREE.Vector3();
  function frame() {
    if (!alive || paused) { raf = 0; return; }
    const now = performance.now(), dt = lastNow ? Math.min(64, now - lastNow) : 16, s = dt / 1000; lastNow = now;
    if (fill) { const k = Math.min(1, (now - fill) / 350); pc.globalAlpha = .25; pc.drawImage(tinted(), 0, 0); pc.globalAlpha = 1; paintTex.needsUpdate = true; if (k >= 1) { pc.drawImage(piece(), 0, 0); fill = 0; } }
    if (demo) {
      const el = Math.max(0, now - demo.t0), K = strokePlan.keys;
      if (el >= strokePlan.D) {
        demo = null; down = false; last = null; fill = now;
        for (let i = 0; i < 10; i++) drops.push({ x: box.x + Math.random() * box.w, y: box.y + box.h * (.86 + Math.random() * .1), len: 0, max: 30 + Math.random() * 120, w: 2.6 + Math.random() * 2.6, col: color });
        if (opts.onSprayed) opts.onSprayed();
      } else {
        while (demo.i < K.length - 1 && K[demo.i + 1].t <= el) demo.i++;
        const a = K[demo.i], b = K[Math.min(K.length - 1, demo.i + 1)], f = b.t > a.t ? Math.min(1, (el - a.t) / (b.t - a.t)) : 1;
        const [wx, wy] = toW(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f);
        S.set(wx, wy, 0); Sc.copy(S);
        const pen = b.pen;
        if (!pen && down) last = null;
        down = pen;
      }
    }

    if (auto) { const u = Math.min(1, (now - auto.t0) / auto.ms); progT = Math.pow(u, 1.35); if (u >= 1) auto = null; }
    prog += (progT - prog) * Math.min(1, dt / 90);
    if (Math.abs(progT - prog) < .0005) prog = progT;
    if (prog > lastProg) { let hit = -1; BLOWS.forEach((b, k) => { if (lastProg < b[3] && prog >= b[3]) hit = k; }); if (hit >= 0) blow(hit); }
    if (lastProg < COLLAPSE && prog >= COLLAPSE) { shake = .14; for (let k = 0; k < 6; k++) burst((Math.random() - .5) * 10, -3 + Math.random() * 2, 40, false); }
    lastProg = prog;

    /* bricks */
    let moving = false;
    for (let i = 0; i < N; i++) {
      const b = B[i];
      if (b.st === 0 && prog >= b.t) {
        b.st = 1;
        const [bx, by] = b.near || [0, 0];
        V.set(b.hx - bx, b.hy - by, 0); const d = V.length() || 1; V.multiplyScalar(1 / d);
        if (b.collapse) b.v.set(V.x * .4 + (Math.random() - .5) * .6, Math.random() * .6, .4 + Math.random() * 1.6);
        else b.v.set(V.x * (1.2 + Math.random() * 2.2), V.y * (1 + Math.random() * 1.6) + 1 + Math.random() * 2, 2.6 + Math.random() * 4.2 - d * .6);
        b.av.set((Math.random() - .5) * (b.collapse ? 3 : 9), (Math.random() - .5) * (b.collapse ? 2 : 7), (Math.random() - .5) * (b.collapse ? 2 : 6));
      }
      if (b.st !== 0 && b.st !== 2 && prog < b.t - .002) { if (b.st === 3) b.p.set(b.hx, b.hy - 2, 2); b.st = 2; }
      if (b.st === 1) {
        b.v.y -= 13 * s; b.p.addScaledVector(b.v, s);
        b.r.x += b.av.x * s; b.r.y += b.av.y * s; b.r.z += b.av.z * s;
        if (b.p.y < -9 || b.p.z > 9.5) b.st = 3; // caduto fuori campo: nascosto, torna solo se si risale (prog scende)
        writeBrick(i); moving = true;
      } else if (b.st === 2) {
        const k = 1 - Math.exp(-dt / 70);
        b.p.x += (b.hx - b.p.x) * k; b.p.y += (b.hy - b.p.y) * k; b.p.z += (-DEPTH / 2 - b.p.z) * k;
        b.r.x *= 1 - k; b.r.y *= 1 - k; b.r.z *= 1 - k;
        if (Math.abs(b.p.x - b.hx) + Math.abs(b.p.y - b.hy) + Math.abs(b.p.z + DEPTH / 2) < .004) { b.st = 0; b.p.set(b.hx, b.hy, -DEPTH / 2); b.r.set(0, 0, 0); }
        writeBrick(i); moving = true;
      } else if (b.st === 0) {
        let lo = 0; for (const [p, f] of b.ring) if (prog >= p) lo = Math.max(lo, Math.min(1, f));
        if (lo !== b.loose) {
          b.loose = lo; const j = (i * 7919 % 100) / 100;
          b.p.set(b.hx, b.hy, -DEPTH / 2 + lo * (.03 + j * .07));
          b.r.set(lo * (j - .5) * .12, lo * (.5 - j) * .1, lo * (j - .5) * .08);
          writeBrick(i); moving = true;
        }
      }
    }
    if (moving) { wall.instanceMatrix.needsUpdate = true; face.instanceMatrix.needsUpdate = true; }
    leak.intensity = Math.min(1, prog * 2.2) * 26;

    /* hammer swing: in fast, a beat, out slow */
    if (swing) {
      const u = (now - swing.t0) / 700;
      if (u >= 1) { swing = null; hammer.visible = false; }
      else {
        const z = u < .14 ? -1.6 + (u / .14) ** 2 * 2.15 : u < .3 ? .55 : .55 - ((u - .3) / .7) ** 1.4 * 3.4;
        hammer.visible = true; hammer.position.set(swing.x, swing.y, z); hammer.rotation.set(.04, -.05, swing.rz);
      }
    }

    /* camera: small push in, shake on every blow */
    shake *= Math.exp(-dt / 110);
    camera.position.set((Math.random() - .5) * shake, (Math.random() - .5) * shake, 10 - prog * .9);
    camera.lookAt(0, 0, 0);

    /* can: sprays, then gets knocked off when the first blow lands */
    if (prog > .09 && !canFall) canFall = { v: new THREE.Vector3(1.2, 1.5, 3) };
    if (prog < .05 && canFall) canFall = null;
    if (canFall) {
      canFall.v.y -= 13 * s; can.position.addScaledVector(canFall.v, s); can.rotation.z -= 4 * s; can.rotation.x += 2 * s;
      can.visible = can.position.y > -8;
    } else {
      can.visible = true;
      if (!demo) Sc.lerp(S, .3);
      offT.set(Sc.x > 3.2 ? -.8 : .75, Sc.y < -1.2 ? .55 : -1.45, 0); off.lerp(offT, .08);
      canPos.set(Sc.x * .825, Sc.y * .825, 1.75).add(off);
      tilt += (Math.max(-.45, Math.min(.45, (S.x - Sc.x) * 1.2)) - tilt) * .15;
      const sh = down ? Math.sin(now / 22) * .045 : 0;
      can.position.copy(canPos);
      const aim = Sc.clone().sub(canPos);
      can.rotation.set(-0.12 + sh, Math.atan2(aim.x, aim.z) + tilt * .6, tilt * .35 + sh);
      if (down && prog < .05) { const [cx, cy] = toC(Sc.x, Sc.y); spray(cx, cy, Math.min(4, Math.max(1, dt / 16))); tip.getWorldPosition(tipW); emitMist(tipW, Sc); paintTex.needsUpdate = true; }
    }
    if (drops.length) {
      for (const d of drops) {
        const nl = Math.min(d.max, d.len + .7 + (d.max - d.len) * .02);
        pc.strokeStyle = pc.fillStyle = d.col; pc.lineCap = 'round'; pc.lineWidth = d.w;
        pc.beginPath(); pc.moveTo(d.x, d.y + d.len); pc.lineTo(d.x, d.y + nl); pc.stroke(); d.len = nl;
        if (d.len >= d.max) { pc.beginPath(); pc.arc(d.x, d.y + d.len, d.w * .95, 0, 6.283); pc.fill(); }
      }
      drops = drops.filter(d => d.len < d.max); paintTex.needsUpdate = true;
    }
    for (let i = 0; i < MN; i++) if (mLife[i] > 0) { mLife[i]--; mPos[i * 3] += mVel[i * 3]; mPos[i * 3 + 1] += mVel[i * 3 + 1]; mPos[i * 3 + 2] += mVel[i * 3 + 2]; if (mLife[i] <= 0) mPos[i * 3 + 2] = -50; }
    mGeo.attributes.position.needsUpdate = true;
    for (let i = 0; i < DN; i++) if (dLife[i] > 0) {
      dLife[i] -= s; dVel[i * 3 + 1] -= .6 * s;
      const damp = Math.exp(-s * 1.8); dVel[i * 3] *= damp; dVel[i * 3 + 1] *= damp; dVel[i * 3 + 2] *= damp;
      dPos[i * 3] += dVel[i * 3] * s; dPos[i * 3 + 1] += dVel[i * 3 + 1] * s; dPos[i * 3 + 2] += dVel[i * 3 + 2] * s;
      if (dLife[i] <= 0) dPos[i * 3 + 2] = -50;
    }
    dGeo.attributes.position.needsUpdate = true;
    if (opts.onProgress) opts.onProgress(prog);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }

  oldWall(); drawLabel();
  raf = requestAnimationFrame(frame);

  return {
    isReady: () => ready,
    start() { demo = { t0: performance.now(), i: 0 }; },
    setColor(c) { color = c; mMat.color.set(c); drawLabel(); },
    setSpread(v) { spread = v; },
    setDrips(v) { drips = v; },
    go(p) { progT = Math.min(1, Math.max(0, p)); },
    play(ms) { if (demo) { demo = null; down = false; last = null; fill = performance.now(); } auto = { t0: performance.now(), ms: ms || 2800 }; },
    resize(w, h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    pause(v) { paused = !!v; if (!paused && !raf && alive) { lastNow = 0; raf = requestAnimationFrame(frame); } },
    progress: () => progT,
    respray() {
      progT = prog = lastProg = 0; canFall = null; swing = null; hammer.visible = false;
      for (let i = 0; i < N; i++) { const b = B[i]; b.st = 0; b.loose = 0; b.p.set(b.hx, b.hy, -DEPTH / 2); b.r.set(0, 0, 0); writeBrick(i); }
      wall.instanceMatrix.needsUpdate = face.instanceMatrix.needsUpdate = true;
      oldWall(); drops = []; heat = {}; demo = { t0: performance.now(), i: 0 };
    },
    dispose() {
      alive = false; cancelAnimationFrame(raf);
      host.removeEventListener('pointerdown', onDown); host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerup', onUp); host.removeEventListener('pointerleave', onUp);
      host.removeEventListener('wheel', onWheel); host.removeEventListener('keydown', onKey);
      renderer.dispose();
    }
  };
}
