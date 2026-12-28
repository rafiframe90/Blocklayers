import type { Build } from './build';
type V3 = [number, number, number];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: V3, b: V3): V3 => add(a, b, -1);
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const unit = (a: V3): V3 => { const n = len(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const rnd = (x: number, y: number, z: number, s = 0) => { let h = (x * 374761393 + y * 668265263 + z * 1274126177 + s * 974634777) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** A smooth curve through points of any length. */
function curve(pts: number[][], step: number) {
  const out: number[][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
    for (let t = 0; t < 1; t += step) out.push(b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
  }
  out.push(pts[pts.length - 1]); return out;
}
/** Distance to the nearest edge between "cracked" cells, for glowing cracks. */
export function crack(p: V3, size: number, seed: number) {
  const q: V3 = [p[0] / size, p[1] / size, p[2] / size], c = q.map(Math.floor); let a = 9, b = 9;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) {
    const X = c[0] + i, Y = c[1] + j, Z = c[2] + k, d = Math.hypot(X + rnd(X, Y, Z, seed) - q[0], Y + rnd(X, Y, Z, seed + 1) - q[1], Z + rnd(X, Y, Z, seed + 2) - q[2]);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return (b - a) * size;
}

/** Colours go from light to dark. */
export interface Skin { hide: string[]; belly: string[]; seam: string; glow: string[]; wing: string[]; horn: string[]; claw: string; eye: string; mouth: string; seed: number }
export interface Perch {
  b: Build; put: (x: number, y: number, z: number, id: string) => void;
  /** Middle of the perch and its floor height, the way the dragon looks, and how big it is. */
  x: number; z: number; floor: number; ground: number; facing: number; scale: number;
  /** The tail as points: blocks behind the middle, height, blocks to the side. */
  tail: V3[];
  free: (x: number, y: number, z: number) => boolean;
}
const SKIN = 1, HORN = 2, CLAW = 3, ARM = 4, MOUTH = 5, HEAD = 6;

/** A big dragon that stands on top of a tower, with its tail hanging over the edge. */
export function dragon(o: Perch, skin: Skin) {
  const { b, scale: S } = o, [SX, SY, SZ] = b.size, FAR = 99;
  const D = new Float32Array(SX * SY * SZ).fill(FAR), K = new Uint8Array(SX * SY * SZ), I = (x: number, y: number, z: number) => x + z * SX + y * SX * SZ;
  // The dragon's own directions: a forwards, u up, c to the side. Its feet are centred on the perch, so it stands in balance.
  const phi = o.facing, fw: V3 = [Math.cos(phi), 0, Math.sin(phi)], sd: V3 = [-Math.sin(phi), 0, Math.cos(phi)], O: V3 = add([o.x, o.floor + 0.5 + 5.5 * S, o.z], fw, -2 * S);
  const at = (a: number, u: number, c: number): V3 => [fw[0] * a + sd[0] * c, u, fw[2] * a + sd[2] * c];
  const world = (p: V3): V3 => add(O, p, S), local = (p: V3): V3 => { const d = sub(p, O); return [dot(d, fw) / S, d[1] / S, dot(d, sd) / S]; };

  /** Adds a rounded bone from p to q and melts it into what is there. */
  const bone = (p0: V3, q0: V3, s0: number, s1: number, tag: number, k0 = 3) => {
    const p = world(p0), q = world(q0), r0 = Math.max(0.6, s0 * S), r1 = Math.max(0.5, s1 * S), k = k0 * S;
    const w = Math.max(r0, r1) + k + 1, pq = sub(q, p), L = dot(pq, pq) || 1;
    const lo = [0, 1, 2].map((i) => Math.max(0, Math.floor(Math.min(p[i], q[i]) - w))), hi = [0, 1, 2].map((i) => Math.min(b.size[i] - 1, Math.ceil(Math.max(p[i], q[i]) + w)));
    for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) for (let x = lo[0]; x <= hi[0]; x++) {
      const dx = x - p[0], dy = y - p[1], dz = z - p[2], t = Math.max(0, Math.min(1, (dx * pq[0] + dy * pq[1] + dz * pq[2]) / L));
      const d = Math.hypot(dx - pq[0] * t, dy - pq[1] * t, dz - pq[2] * t) - (r0 + (r1 - r0) * t); if (d > k + 1) continue;
      const i = I(x, y, z), e = D[i]; if (d < e) K[i] = tag;
      const h = Math.max(k - Math.abs(d - e), 0) / k; D[i] = Math.min(d, e) - (h * h * k) / 4;
    }
  };
  const chain = (pts: V3[], r: number[], tag: number, k = 3) => { for (let i = 1; i < pts.length; i++) bone(pts[i - 1], pts[i], r[i - 1], r[i], tag, k); };

  // ---- Trunk and neck ----
  const back: { p: V3; r: number }[] = [];
  const neck = curve([[10, 30, 0, 8.2], [15, 38, 0, 7.2], [15.5, 46, -0.5, 6], [12, 54, -1.5, 5.2], [10.5, 61, -2.5, 4.7], [13, 67, -3.6, 4.4], [18, 70.5, -4.6, 4.5]], 0.25);
  for (let i = 1; i < neck.length; i++) { const p = neck[i - 1], q = neck[i]; bone(at(p[0], p[1], p[2]), at(q[0], q[1], q[2]), p[3], q[3], SKIN, 4); }
  chain([at(8, 28, 0), at(1, 24.5, 0), at(-8, 19.5, 0)], [10.2, 8.4, 8.8], SKIN, 5);
  bone(at(10, 26, 0), at(8, 33, 0), 9.2, 8, SKIN, 5);
  for (let i = neck.length - 3; i >= 0; i--) back.push({ p: at(neck[i][0], neck[i][1], neck[i][2]), r: neck[i][3] });
  for (const [a, u, r] of [[4, 30, 9.4], [0, 25.5, 8.6], [-5, 21.5, 8.8], [-10, 19, 8.4]]) back.push({ p: at(a, u, 0), r });

  // ---- Legs ----
  const toes = (p: V3, dir: V3, r: number, size: number) => {
    const side = unit(cross([0, 1, 0], dir));
    for (const j of [-1.15, -0.4, 0.4, 1.15]) {
      const d = unit(add(dir, side, j * 0.62)), k = add(add(p, d, size * 0.62), [0, 1, 0], 0.7), t = add(add(p, d, size), [0, 1, 0], -0.5);
      bone(p, k, r, r * 0.78, SKIN, 1.5); bone(k, t, r * 0.78, r * 0.62, SKIN, 1); bone(t, add(add(t, d, size * 0.42), [0, 1, 0], -1), 1.1, 0.45, CLAW, 0.4);
    }
  };
  for (const s of [1, -1]) {
    // Front leg: straight down from the chest, holding the edge of the perch.
    const f = s > 0 ? 1.5 : -1;
    chain([at(7, 29, s * 7), at(8, 23, s * 9.6), at(4.5 + f, 12.5, s * 10.8), at(9 + f, 2.5, s * 9.8), at(11 + f, -2.7, s * 9.8)], [7, 6, 4.3, 3.1, 3], SKIN, 3.5);
    toes(at(11.5 + f, -3.2, s * 9.8), unit(add(fw, sd, s * 0.12)), 1.9, 6);
    // Back leg: thigh forward, heel back, paw right under the hip.
    chain([at(-9, 19, s * 6.5), at(-7, 18, s * 9.5), at(-0.5, 10.5, s * 12)], [8.4, 8, 5], SKIN, 4);
    chain([at(-0.5, 10.5, s * 12), at(-12, 2.8, s * 11.6), at(-8.5, -2.9, s * 11.6)], [4.8, 3.1, 2.8], SKIN, 2);
    toes(at(-8, -3.2, s * 11.6), unit(add(fw, sd, s * 0.2)), 1.9, 6);
  }

  // ---- Tail: straight back off the hips, then over the edge and down ----
  const tail: V3[] = [], tr: number[] = [];
  {
    const knots: V3[] = [at(-7, 19, 0), at(-14, 18, 0), ...o.tail.map(([d, y, c]): V3 => { const p = add(add([o.x, y, o.z], fw, -d), sd, c); return [(p[0] - O[0]) / S, (p[1] - O[1]) / S, (p[2] - O[2]) / S]; })];
    const pts = curve(knots, 0.2); let far = 0; const run = pts.map((p, i) => (far += i ? len(sub(p as V3, pts[i - 1] as V3)) : 0));
    pts.forEach((p, i) => { tail.push(p as V3); tr.push(Math.max(0.9, 8.2 * Math.pow(1 - run[i] / far, 0.85))); });
    chain(tail, tr, SKIN, 2.5); tail.forEach((p, i) => { if (i > 5) back.push({ p, r: tr[i] }); });
    // Blade on the tip.
    const T = tail[tail.length - 1], t = unit(sub(T, tail[tail.length - 4])), up: V3 = [0, 1, 0];
    for (const s of [-1, 1]) { const w = add(add(T, t, -1), up, s * 4.2 + 1); bone(add(T, t, -5), w, 1, 0.9, HORN, 0.6); bone(w, add(T, t, 6), 0.9, 0.5, HORN, 0.6); } bone(T, add(T, t, 6), 1.3, 0.6, HORN, 0.6);
  }

  // ---- Spikes, from the back of the head to the end of the tail ----
  {
    let gap = 0; for (let i = 1; i < back.length - 3; i++) {
      const { p, r } = back[i]; gap += len(sub(p, back[i - 1].p)); const h = 1.8 + r * 0.7; if (gap < 2.6 + r * 0.5) continue; gap = 0;
      const t = unit(sub(back[i + 1].p, back[i - 1].p)), neckTop = i < neck.length; let n: V3 = add([0, neckTop ? 0.75 : 1, 0], fw, -1); n = unit(add(n, t, -dot(n, t)));
      bone(add(p, n, r - 0.8), add(add(p, n, r + h), t, h * 0.55), 1.1 + r * 0.09, 0.35, HORN, 0.5);
    }
  }

  // ---- Head ----
  const eyes: V3[] = [], dark: V3[] = [];
  const hy = phi - 0.3, hf = unit([Math.cos(hy), -0.14, Math.sin(hy)]), hr = unit(cross(hf, [0, 1, 0])), hu = cross(hr, hf), H = at(20, 71.5, -5);
  const hp = (a: number, u: number, c: number): V3 => add(add(add(H, hf, a), hu, u), hr, c);
  {
    bone(hp(-1, 0.6, 0), hp(3.5, 0.8, 0), 5, 4.6, HEAD, 3);
    for (const c of [-1, 1]) { bone(hp(3, 0.4, c * 1.8), hp(16.5, -1.2, c * 1.5), 3.4, 1.9, HEAD, 1.5); bone(hp(0.5, 3.8, c * 3.2), hp(8, 2.6, c * 2.7), 1.7, 1, HEAD, 1); bone(hp(16.4, 0.7, c * 1.6), hp(17.4, 0.4, c * 1.7), 1.2, 1, HEAD, 0.8); bone(hp(-1, -3, c * 3.4), hp(2.5, -4, c * 3.2), 2.8, 2.2, HEAD, 1.5); }
    bone(hp(2, 2.4, 0), hp(15, 0.6, 0), 2.2, 1.6, HEAD, 1.5);
    for (const c of [-1, 1]) bone(hp(0.5, -4.6, c * 2), hp(13.5, -8.4, c * 1.1), 2, 1.3, HEAD, 0.8);
    bone(hp(3, -4.4, 0), hp(11, -6.4, 0), 1.1, 0.8, MOUTH, 0.3);
    for (const c of [-1, 1]) {
      for (const [a, l] of [[5, 1.6], [7.8, 1.8], [10.6, 1.8], [13.4, 2.6], [16, 2.6]]) bone(hp(a, -2.6, c * (3.9 - a * 0.09)), hp(a, -2.8 - l, c * (3.8 - a * 0.09)), 0.75, 0.4, CLAW, 0.2);
      for (const [a, l] of [[5.5, 1.4], [8.5, 1.5], [11.8, 2.4]]) bone(hp(a, -4.6 - a * 0.2, c * (3 - a * 0.1)), hp(a, -4.4 - a * 0.2 + l, c * (3.1 - a * 0.1)), 0.7, 0.4, CLAW, 0.2);
      // Two long horns that sweep back, and smaller ones below.
      const h = curve([[-1, 4, c * 2.8, 2], [-7, 7.6, c * 4.4, 1.7], [-13, 9.4, c * 6, 1.3], [-19, 13.4, c * 6.4, 0.45]], 0.25); for (let i = 1; i < h.length; i++) bone(hp(h[i - 1][0], h[i - 1][1], h[i - 1][2]), hp(h[i][0], h[i][1], h[i][2]), h[i - 1][3], h[i][3], HORN, 0.5);
      for (const [u, l, w] of [[2, 8, 5.4], [-1.2, 7, 6], [-4, 5.5, 5.4]]) bone(hp(-1.5, u, c * 4), hp(-1.5 - l, u + 1, c * (w + 1.6)), 1.25, 0.4, HORN, 0.5);
      for (const a of [3.6, 4.6, 5.4]) eyes.push(hp(a, 2.1, c * 4.4), hp(a, 1.3, c * 4.7)); dark.push(hp(17.8, 0.8, c * 1.8));
    }
    for (const a of [-2.5, 0.5, 3.5]) bone(hp(a, 4, 0), hp(a - 2.4, 7.4 - a * 0.3, 0), 1.2, 0.4, HORN, 0.5);
    bone(hp(12.5, -8.6, 0), hp(12, -11, 0), 1, 0.4, HORN, 0.4);
  }

  // ---- Wings: arm, wrist, four long fingers, skin in between ----
  const skinOf = new Map<number, number>(); // spot -> how far out, 0 to 1
  for (const s of [1, -1]) {
    const J = (a: number, u: number, c: number) => at(a, u, s * c), sh = J(1, 33, 6), el = J(-10, 48, 15), wr = J(-3, 69, 23);
    chain([sh, el, wr], [5, 3.2, 2.5], ARM, 2.5); bone(wr, J(3, 75.5, 23.5), 1.6, 0.5, CLAW, 0.5); bone(J(1, 30, 6), J(-6, 38, 12), 4, 3, ARM, 3);
    const F = [[J(-12, 87, 34), J(-32, 99, 45)], [J(-20, 81, 42), J(-49, 79, 60)], [J(-22, 66, 41), J(-50, 49, 59)], [J(-19, 53, 31), J(-36, 27, 43)]].map(([m, t]) => curve([wr, m, t], 0.05) as V3[]);
    F.forEach((f) => chain(f.filter((_, i) => i % 4 === 0 || i === f.length - 1), [1.7, 1.5, 1.4, 1.3, 1.2, 1.1, 1, 0.9, 0.8, 0.7, 0.5].slice(0, f.filter((_, i) => i % 4 === 0 || i === f.length - 1).length), ARM, 0.8));
    const body = curve([el, J(-12, 36, 11), J(-15, 24, 7)], 0.05) as V3[], all = [...F, body];
    for (let i = 0; i < all.length - 1; i++) {
      const A = all[i], B = all[i + 1], nA = A.length - 1, nB = B.length - 1, dip = i === 3 ? 0.22 : 0.3, wide = i === 3 ? wr : null;
      const Q = 190, R = 230;
      for (let q = 0; q <= Q; q++) for (let r = 0; r <= R; r++) {
        const v = q / Q, t = r / R, edge = 1 - dip * Math.pow(Math.sin(Math.PI * v), 0.8) - (rnd(Math.floor(v * 16), i, s, skin.seed) < 0.4 ? 0.05 : 0); if (t > edge) continue;
        const get = (l: V3[], n: number) => { const g = t * n, j = Math.min(n - 1, Math.floor(g)); return mix(l[j], l[j + 1], g - j); };
        let p = mix(get(A, nA), get(B, nB), v); if (wide && t < 0.02) p = mix(wide, el, v);
        p = add(p, fw, -4.5 * Math.sin(Math.PI * v) * t * (1 - t * 0.35)); // the wind in the sail
        p = world(p); const x = Math.round(p[0]), y = Math.round(p[1]), z = Math.round(p[2]); if (!b.inside(x, y, z)) continue;
        const k = I(x, y, z), out = Math.min(1, t / edge); if ((skinOf.get(k) ?? -1) < out) skinOf.set(k, out);
      }
    }
  }

  // ---- Put it all in the build ----
  const roof = new Map<number, number>();
  /** Highest block of the tower here. The dragon only goes above it. */
  const topOf = (x: number, z: number) => { const k = x + z * SX; let t = roof.get(k); if (t === undefined) { t = o.ground; for (let y = SY - 1; y > t; y--) if (b.get(x, y, z)) { t = y; break; } roof.set(k, t); } return t; };
  const ok = (x: number, y: number, z: number) => b.inside(x, y, z) && y > topOf(x, z) && o.free(x, y, z);
  const jobs: [number, number, number, string][] = [], lerp = (l: string[], t: number, x: number, y: number, z: number) => l[Math.max(0, Math.min(l.length - 1, Math.floor(t * (l.length - 1) + 0.15 + rnd(x, y, z, 5) * 0.8)))];
  /** Changes slowly from place to place, so some parts have no cracks. */
  const r3 = (x: number, y: number, z: number) => 0.5 + 0.25 * (Math.sin(x * 0.17 + skin.seed) + Math.sin(y * 0.19 + z * 0.15));
  const solid = (x: number, y: number, z: number) => x >= 0 && y >= 0 && z >= 0 && x < SX && y < SY && z < SZ && D[I(x, y, z)] < 0;
  for (let y = 0; y < SY; y++) for (let z = 0; z < SZ; z++) for (let x = 0; x < SX; x++) {
    const i = I(x, y, z); if (D[i] >= 0) continue;
    if (solid(x + 1, y, z) && solid(x - 1, y, z) && solid(x, y + 1, z) && solid(x, y - 1, z) && solid(x, y, z + 1) && solid(x, y, z - 1)) continue; // hollow inside
    if (!ok(x, y, z)) continue;
    const g = (a: number, c: number, e: number) => (b.inside(a, c, e) ? Math.min(D[I(a, c, e)], 3) : 3), n = unit([g(x + 1, y, z) - g(x - 1, y, z), g(x, y + 1, z) - g(x, y - 1, z), g(x, y, z + 1) - g(x, y, z - 1)]);
    const p: V3 = [x, y, z], q = local(p), tag = K[i]; let id: string;
    if (tag === HORN) id = lerp(skin.horn, rnd(x, y, z), x, y, z);
    else if (tag === CLAW) id = skin.claw; else if (tag === MOUTH) id = skin.mouth;
    else {
      const front = dot(n, fw), off = q[1] > 38 ? -Math.min(5, (q[1] - 38) * 0.13) : 0, plate = tag === SKIN && q[1] > 13 && q[1] < 67 && q[0] > 2 && Math.abs(q[2] - off) < (q[1] < 36 ? 6 : 4.4) && front * 0.85 - n[1] * 0.45 > 0.42;
      const shade = 0.5 - n[1] * 0.42 + (rnd(x >> 1, y >> 1, z >> 1, 9) - 0.5) * 0.35, c = crack([x + Math.sin(y * 0.35) * 1.2, y, z + Math.sin(x * 0.3) * 1.2], tag === HEAD ? 10 : 14.5, skin.seed);
      if (plate) id = Math.floor(q[1] - q[0] * 0.25 + 60) % 4 === 0 ? skin.seam : lerp(skin.belly, shade, x, y, z);
      else if (tag === SKIN && c < 0.7 && r3(x, y, z) < 0.74) id = rnd(x, y, z, 3) < 0.55 ? skin.glow[0] : skin.glow[1]; else if (tag === SKIN && c < 1.45 && r3(x, y, z) < 0.74) id = skin.glow[2];
      else id = lerp(skin.hide, tag === ARM ? shade * 0.7 + 0.3 : shade, x, y, z);
    }
    jobs.push([x, y, z, id]);
  }
  skinOf.forEach((out, k) => {
    if (D[k] < 0) return; const y = Math.floor(k / (SX * SZ)), z = Math.floor(k / SX) % SZ, x = k % SX; if (!ok(x, y, z)) return;
    const c = crack([x + Math.sin(y * 0.2) * 2, y, z], 23, skin.seed + 7); jobs.push([x, y, z, c < 1 ? skin.glow[rnd(x, y, z, 6) < 0.6 ? 0 : 1] : c < 2 ? skin.glow[2] : lerp(skin.wing, Math.pow(out, 2.2), x, y, z)]);
  });
  jobs.forEach((j) => o.put(...j));
  // Eyes and nose holes.
  const dot3 = (q: V3, R: number, id: string) => { const c = world(q); for (let x = Math.floor(c[0] - R); x <= c[0] + R + 1; x++) for (let y = Math.floor(c[1] - R); y <= c[1] + R + 1; y++) for (let z = Math.floor(c[2] - R); z <= c[2] + R + 1; z++) if (Math.hypot(x - c[0], y - c[1], z - c[2]) <= R && b.get(x, y, z)) o.put(x, y, z, id); };
  for (const e of eyes) dot3(e, 1, skin.eye); for (const e of dark) dot3(e, 1.1, 'black_concrete');
}
