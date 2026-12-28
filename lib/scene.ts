import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BLOCK, isFull } from './blocks';
import { key, unkey, type Build, type Cell, type Vec } from './build';
import { layerOf, type View } from './layers';
import { DIRS, faceDepth, facePoint, faceRect, linkMask, partsOf } from './shapes';
import { ATLAS_H, ATLAS_W, getAtlas, texPos } from './textures';

const CH = 16;
const LIGHT = [0.72, 0.72, 1, 0.5, 0.86, 0.86].map((v) => v ** 2.2);
/** Show only layers up to this one. */
export interface Clip { view: View; layer: number }
interface Mats { solid: THREE.Material; blend: THREE.Material }

let mats: Mats | null = null;
function materials(): Mats {
  if (mats) return mats;
  const map = new THREE.CanvasTexture(getAtlas());
  map.colorSpace = THREE.SRGBColorSpace; map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestMipmapLinearFilter; map.generateMipmaps = true;
  return (mats = {
    solid: new THREE.MeshBasicMaterial({ map, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide }),
    blend: new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false }),
  });
}

class Buf {
  pos: number[] = []; uv: number[] = []; col: number[] = []; idx: number[] = [];
  mesh(m: THREE.Material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    return new THREE.Mesh(g, m);
  }
}

function meshCells(b: Build, cells: Iterable<[number, Cell]>, clip: Clip | null) {
  const solid = new Buf(), blend = new Buf();
  const at = (x: number, y: number, z: number) => {
    if (clip && b.inside(x, y, z) && layerOf(b.size, clip.view, [x, y, z]) > clip.layer) return undefined;
    return b.get(x, y, z);
  };
  const solidAt = (x: number, y: number, z: number) => { const c = at(x, y, z); return !!c && isFull(BLOCK.get(c.id)!); };
  for (const [k, c] of cells) {
    const [x, y, z] = unkey(k);
    if (clip && layerOf(b.size, clip.view, [x, y, z]) > clip.layer) continue;
    const def = BLOCK.get(c.id)!, out = def.blend ? blend : solid;
    for (const part of partsOf(c, linkMask(c, (dx, dy, dz) => at(x + dx, y + dy, z + dz)))) for (let f = 0; f < 6; f++) {
      const d = DIRS[f];
      if (def.shape === 'liquid' && f === 2 && at(x, y + 1, z)?.id === c.id) continue;
      if (faceDepth(part.box, f) < 0.001) {
        const n = at(x + d[0], y + d[1], z + d[2]);
        if (n && (isFull(BLOCK.get(n.id)!) || (n.id === c.id && ((def.shape === 'cube' && def.cat === 'Glass') || def.shape === 'liquid')))) continue;
      }
      const [u0, v0, u1, v1] = faceRect(part.box, f), [tx, ty] = texPos(part.tex[f]), base = out.pos.length / 3;
      const ao: number[] = [];
      for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) {
        const p = facePoint(part.box, f, u, v);
        out.pos.push(x + p[0], y + p[1], z + p[2]);
        out.uv.push((tx + u * 16) / ATLAS_W, 1 - (ty + (1 - v) * 16) / ATLAS_H);
        let l = LIGHT[f];
        if (def.shape === 'cube' || def.shape === 'log' || def.shape === 'front' || def.shape === 'piston' || def.shape === 'observer') {
          // Darken corners where blocks meet.
          const s = p.map((q, i) => (d[i] ? 0 : q > 0.5 ? 1 : -1)), t = [0, 1, 2].filter((i) => !d[i]);
          const o1 = [0, 0, 0], o2 = [0, 0, 0]; o1[t[0]] = s[t[0]]; o2[t[1]] = s[t[1]];
          const X = x + d[0], Y = y + d[1], Z = z + d[2];
          const a = solidAt(X + o1[0], Y + o1[1], Z + o1[2]), e = solidAt(X + o2[0], Y + o2[1], Z + o2[2]);
          const q = a && e ? 3 : +a + +e + +solidAt(X + o1[0] + o2[0], Y + o1[1] + o2[1], Z + o1[2] + o2[2]);
          ao.push(q); l *= [1, 0.74, 0.56, 0.42][q];
        } else ao.push(0);
        out.col.push(l, l, l);
      }
      if (ao[0] + ao[2] > ao[1] + ao[3]) out.idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
      else out.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  const m = materials(), g = new THREE.Group();
  if (solid.idx.length) g.add(solid.mesh(m.solid));
  if (blend.idx.length) { const t = blend.mesh(m.blend); t.renderOrder = 1; g.add(t); }
  return g;
}
const dispose = (g: THREE.Object3D) => g.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) o.geometry.dispose(); });

function floorGrid(size: Vec) {
  const g = new THREE.Group(), [w, , d] = size;
  const lines = (step: number, color: number, op: number) => {
    const p: number[] = [];
    for (let x = 0; x <= w; x++) if (x % step === 0 || x === w) p.push(x, 0, 0, x, 0, d);
    for (let z = 0; z <= d; z++) if (z % step === 0 || z === d) p.push(0, 0, z, w, 0, z);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: op })));
  };
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: 0xf3f6ee, side: THREE.DoubleSide }));
  plane.rotation.x = -Math.PI / 2; plane.position.set(w / 2, -0.02, d / 2); g.add(plane);
  lines(1, 0x4b5a45, 0.3); lines(5, 0x2c3a28, 0.65);
  return g;
}
function compass(size: Vec) {
  const g = new THREE.Group(), [w, , d] = size, s = Math.max(1.6, Math.min(5, Math.max(w, d) / 9));
  for (const [t, x, z] of [['N', w / 2, -s], ['S', w / 2, d + s], ['W', -s, d / 2], ['E', w + s, d / 2]] as [string, number, number][]) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d')!;
    q.font = '700 46px "Pixelify Sans", monospace'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = t === 'N' ? '#b3261a' : '#24301f'; q.fillText(t, 32, 34);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.01, z); g.add(m);
  }
  return g;
}
const SKY = 0xbcd6e6;

export interface Hit { cell: Vec; next: Vec; block: boolean }

/** The interactive 3D view. */
export class Stage {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(45, 1, 0.5, 2500);
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  clip: Clip | null = null;
  private chunks = new Map<number, THREE.Group>();
  private world = new THREE.Group();
  private ground = new THREE.Group();
  private box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0x10180e }));
  private sel = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0xd2301f }));
  private slice = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0xd2301f, transparent: true, opacity: 0.55 }));
  private frame = 0; private framed = false; private epoch = -1; private ro: ResizeObserver;

  constructor(private host: HTMLElement, private build: Build) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio)); this.renderer.setClearColor(SKY);
    host.appendChild(this.renderer.domElement);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.maxPolarAngle = Math.PI * 0.95; this.controls.minDistance = 2; this.controls.maxDistance = 700;
    this.controls.addEventListener('change', this.draw);
    this.scene.add(this.world, this.ground, this.box, this.sel, this.slice);
    this.box.visible = this.sel.visible = this.slice.visible = false;
    this.ro = new ResizeObserver(() => {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); if (!this.framed) { this.framed = true; this.home(); } this.render();
    });
    this.ro.observe(host);
    this.sync();
  }
  draw = () => { if (!this.frame) this.frame = requestAnimationFrame(() => { this.frame = 0; this.render(); }); };
  private render() { this.renderer.render(this.scene, this.camera); }

  home() {
    const [w, h, d] = this.build.size, r = Math.max(w, d, h * 1.1);
    // Very big builds are mostly tower, so look at the middle of them and come closer.
    const big = r > 128;
    this.controls.target.set(w / 2, big ? h * 0.42 : Math.min(h * 0.28, r * 0.25), d / 2);
    const k = (big ? 0.88 : 1.22) * (this.camera.aspect < 1.1 ? 1.1 / Math.max(this.camera.aspect, 0.5) : 1);
    this.camera.position.set(w / 2 + r * 0.8 * k, r * 0.82 * k, d / 2 + r * 1.15 * k); this.controls.update(); this.draw();
  }
  sync() {
    const b = this.build;
    if (this.epoch !== b.epoch) {
      this.epoch = b.epoch; dispose(this.ground); this.ground.clear(); this.ground.add(floorGrid(b.size), compass(b.size)); this.rebuild(); this.home();
    } else if (b.dirty.size) {
      const touched = new Set<number>();
      for (const k of b.dirty) { const [x, y, z] = unkey(k); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let l = -1; l < 2; l++) if (b.inside(x + i, y + j, z + l)) touched.add(key((x + i) >> 4, (y + j) >> 4, (z + l) >> 4)); }
      touched.forEach((c) => this.chunk(c));
    }
    b.dirty.clear(); this.draw();
  }
  private chunk(id: number) {
    const old = this.chunks.get(id); if (old) { dispose(old); this.world.remove(old); }
    const [cx, cy, cz] = unkey(id), list: [number, Cell][] = [];
    for (let y = cy * CH; y < cy * CH + CH; y++) for (let z = cz * CH; z < cz * CH + CH; z++) for (let x = cx * CH; x < cx * CH + CH; x++) { const k = key(x, y, z), c = this.build.cells.get(k); if (c) list.push([k, c]); }
    const g = meshCells(this.build, list, this.clip); this.chunks.set(id, g); this.world.add(g);
  }
  private rebuild() {
    this.chunks.forEach(dispose); this.chunks.clear(); this.world.clear();
    const ids = new Set<number>(); for (const k of this.build.cells.keys()) { const [x, y, z] = unkey(k); ids.add(key(x >> 4, y >> 4, z >> 4)); }
    ids.forEach((i) => this.chunk(i));
  }
  setClip(c: Clip | null) { if (JSON.stringify(c) === JSON.stringify(this.clip)) return; this.clip = c; this.rebuild(); this.draw(); }
  setSlice(v: View, layer: number) {
    const s = [...this.build.size] as Vec, p: Vec = [0, 0, 0], i = 'xyz'.indexOf(v.axis);
    p[i] = v.from ? s[i] - 1 - layer : layer; s[i] = 1; this.place(this.slice, p, s, 0.02); this.draw();
  }
  private place(m: THREE.LineSegments, p: Vec, s: Vec, grow: number) { m.visible = true; m.scale.set(s[0] + grow, s[1] + grow, s[2] + grow); m.position.set(p[0] + s[0] / 2, p[1] + s[1] / 2, p[2] + s[2] / 2); }
  cursor(a: Vec | null, b: Vec | null = a, red = false) {
    if (!a || !b) this.box.visible = false; else { const lo = a.map((v, i) => Math.min(v, b[i])) as Vec; this.place(this.box, lo, a.map((v, i) => Math.abs(v - b[i]) + 1) as Vec, 0.03); (this.box.material as THREE.LineBasicMaterial).color.set(red ? 0xd2301f : 0x10180e); }
    this.draw();
  }
  selection(a: Vec | null, b: Vec | null) { if (!a || !b) this.sel.visible = false; else this.place(this.sel, a, b.map((v, i) => v - a[i] + 1) as Vec, 0.06); this.draw(); }

  /** Walks through the grid along the mouse ray and stops at the first block or the floor. */
  pick(cx: number, cy: number): Hit | null {
    const r = this.renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2), this.camera);
    const O = ray.ray.origin.toArray() as Vec, D = ray.ray.direction.toArray() as Vec, s = this.build.size;
    let t = 0, out = Infinity;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(D[i]) < 1e-9) { if (O[i] < 0 || O[i] > s[i]) return null; continue; }
      const a = -O[i] / D[i], b = (s[i] - O[i]) / D[i]; t = Math.max(t, Math.min(a, b)); out = Math.min(out, Math.max(a, b));
    }
    if (t > out) return null;
    const p = O.map((v, i) => Math.floor(Math.min(s[i] - 1e-6, Math.max(0, v + D[i] * (t + 1e-6))))) as Vec;
    const step = D.map(Math.sign) as Vec, tm = D.map((d, i) => (d ? ((d > 0 ? p[i] + 1 : p[i]) - O[i]) / d : Infinity)) as Vec;
    let last: Vec = [...p] as Vec;
    while (this.build.inside(...p)) {
      const c = this.build.get(...p);
      if (c && !(this.clip && layerOf(s, this.clip.view, p) > this.clip.layer)) return { cell: [...p] as Vec, next: last, block: true };
      last = [...p] as Vec;
      const i = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : tm[1] < tm[2] ? 1 : 2;
      p[i] += step[i]; tm[i] += Math.abs(1 / D[i]);
    }
    return p[1] < 0 ? { cell: last, next: last, block: false } : null;
  }
  destroy() { cancelAnimationFrame(this.frame); this.ro.disconnect(); this.controls.dispose(); this.chunks.forEach(dispose); this.renderer.dispose(); this.renderer.domElement.remove(); }
}

/** Takes still pictures of the build for printing. */
export class Camera3D {
  private r: THREE.WebGLRenderer;
  /** Pass null as the background for a see-through picture. */
  constructor(private w: number, private h: number, back: number | null = 0xffffff) {
    this.r = new THREE.WebGLRenderer({ antialias: true, alpha: back === null, preserveDrawingBuffer: true });
    this.r.setSize(w, h, false); this.r.setClearColor(back ?? 0, back === null ? 0 : 1);
  }
  shot(b: Build, clip: Clip | null, from: 'corner' | View = 'corner', gray = false): string {
    const s = new THREE.Scene(), g = meshCells(b, b.cells, clip);
    let lo: Vec = [...b.size] as Vec, hi: Vec = [0, 0, 0];
    for (const k of b.cells.keys()) unkey(k).forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v + 1); });
    if (!b.cells.size) { lo = [0, 0, 0]; hi = [...b.size] as Vec; }
    s.add(g);
    // Look from the open side of the slices, so the newest layer is always visible.
    const sx = from !== 'corner' && from.axis === 'x' && from.from ? -1 : 1, sz = from !== 'corner' && from.axis === 'z' && from.from ? -1 : 1;
    const dir = new THREE.Vector3(0.8 * sx, 0.72, sz).normalize(), mid = new THREE.Vector3(...lo.map((v, i) => (v + hi[i]) / 2) as Vec);
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000); cam.position.copy(mid).addScaledVector(dir, 700); cam.lookAt(mid); cam.updateMatrixWorld();
    let mx = 0, my = 0;
    for (let i = 0; i < 8; i++) { const p = new THREE.Vector3(i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]).applyMatrix4(cam.matrixWorldInverse); mx = Math.max(mx, Math.abs(p.x)); my = Math.max(my, Math.abs(p.y)); }
    const k = Math.max(mx / this.w, my / this.h) * 1.05; cam.left = -k * this.w; cam.right = k * this.w; cam.top = k * this.h; cam.bottom = -k * this.h; cam.updateProjectionMatrix();
    this.r.render(s, cam); dispose(g);
    if (!gray) return this.r.domElement.toDataURL('image/png');
    const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; const x = c.getContext('2d')!; x.drawImage(this.r.domElement, 0, 0);
    const im = x.getImageData(0, 0, this.w, this.h), d = im.data; for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
    x.putImageData(im, 0, 0); return c.toDataURL('image/png');
  }
  destroy() { this.r.dispose(); this.r.forceContextLoss(); }
}
