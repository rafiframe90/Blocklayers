import { BLOCK, isFull, type Block } from './blocks';
import type { Cell } from './build';

/** Faces: 0 east +x, 1 west -x, 2 up +y, 3 down -y, 4 south +z, 5 north -z. */
export const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;
export const FACING = [5, 0, 4, 1]; // facing number to face number
export const FACING_NAME = ['North', 'East', 'South', 'West'];
export type Box = [number, number, number, number, number, number]; // x0 y0 z0 x1 y1 z1
export interface Part { box: Box; tex: string[] }

const turn = (b: Box, f: number): Box => {
  let r = b;
  for (let i = 0; i < f; i++) r = [1 - r[5], r[1], r[0], 1 - r[2], r[4], r[3]];
  return r;
};
const flip = (b: Box): Box => [b[0], 1 - b[4], b[2], b[3], 1 - b[1], b[5]];
const FULL: Box = [0, 0, 0, 1, 1, 1];

/** Which neighbours a fence or pane joins: bit per facing number. */
export function linkMask(c: Cell, near: (dx: number, dy: number, dz: number) => Cell | undefined) {
  const s = BLOCK.get(c.id)!.shape; let m = 0;
  if (s === 'dust') {
    const wired = (n?: Cell) => !!n && (n.id === 'redstone_dust' || n.id === 'redstone_torch' || n.id === 'lever' || n.id === 'comparator' || n.id === 'target' || n.id === 'redstone_block');
    const solid = (n?: Cell) => !!n && isFull(BLOCK.get(n.id)!);
    for (let f = 0; f < 4; f++) {
      const d = DIRS[FACING[f]], n = near(d[0], 0, d[2]);
      if (wired(n) || (n?.id === 'repeater' && n.f % 2 === f % 2) || (n?.id === 'observer' && !n.h && n.f === f)) m |= 1 << f;
      else if (!solid(near(0, 1, 0)) && near(d[0], 1, d[2])?.id === 'redstone_dust') m |= 1 << f;
      else if (!solid(n) && near(d[0], -1, d[2])?.id === 'redstone_dust') m |= 1 << f;
    }
    // A single link makes a straight line.
    return m === 1 || m === 4 ? 5 : m === 2 || m === 8 ? 10 : m;
  }
  if (s !== 'fence' && s !== 'pane') return 0;
  for (let f = 0; f < 4; f++) {
    const d = DIRS[FACING[f]], n = near(d[0], d[1], d[2]), b = n && BLOCK.get(n.id);
    if (b && (b.shape === s || isFull(b) || (s === 'pane' && b.shape === 'cube' && !b.id.endsWith('_leaves')))) m |= 1 << f;
  }
  return m;
}

/** The version of a picture whose top edge points along dir on this face. */
function aimed(name: string, face: number, dir: readonly number[]) {
  const o = facePoint(FULL, face, 0, 0), u = facePoint(FULL, face, 1, 0), v = facePoint(FULL, face, 0, 1);
  const du = dir.reduce((a, d, i) => a + d * (u[i] - o[i]), 0), dv = dir.reduce((a, d, i) => a + d * (v[i] - o[i]), 0);
  return name + (dv > 0 ? '' : du > 0 ? '_e' : dv < 0 ? '_s' : du < 0 ? '_w' : '');
}
const cache = new Map<string, Part[]>();
export function partsOf(c: Cell, mask = 0): Part[] {
  const k = `${c.id}|${c.f}|${c.h}|${mask}`;
  let p = cache.get(k); if (!p) cache.set(k, (p = make(BLOCK.get(c.id)!, c, mask)));
  return p;
}
function make(b: Block, c: Cell, mask: number): Part[] {
  const t = [b.side, b.side, b.top, b.bottom, b.side, b.side];
  const one = (box: Box): Part[] => [{ box, tex: t }];
  switch (b.shape) {
    case 'cube': return one(FULL);
    case 'front': { const x = [...t]; x[FACING[c.f]] = b.front!; return [{ box: FULL, tex: x }]; }
    case 'log': {
      if (!c.h) return one(FULL);
      const s = b.side, r = b.side + '_r', e = b.top;
      return [{ box: FULL, tex: c.f % 2 ? [e, e, r, r, r, r] : [r, r, s, s, e, e] }];
    }
    case 'slab': return one(c.h ? [0, 0.5, 0, 1, 1, 1] : [0, 0, 0, 1, 0.5, 1]);
    case 'carpet': return one([0, 0, 0, 1, 1 / 16, 1]);
    case 'stairs': {
      let a: Box = [0, 0, 0, 1, 0.5, 1], u: Box = turn([0, 0.5, 0, 1, 1, 0.5], c.f);
      if (c.h) { a = flip(a); u = flip(u); }
      return [{ box: a, tex: t }, { box: u, tex: t }];
    }
    case 'torch': if (c.h && b.id === 'redstone_torch') return one(turn([7 / 16, 3 / 16, 0, 9 / 16, 13 / 16, 3 / 16], c.f)); return one([7 / 16, 0, 7 / 16, 9 / 16, 10 / 16, 9 / 16]);
    case 'lantern': return one(c.h ? [5 / 16, 4 / 16, 5 / 16, 11 / 16, 1, 11 / 16] : [5 / 16, 0, 5 / 16, 11 / 16, 9 / 16, 11 / 16]);
    // Doors and ladders sit against the side they are named after.
    case 'door': { const n = c.h ? b.front! : b.side; return [{ box: turn([0, 0, 0, 1, 1, 3 / 16], c.f), tex: Array(6).fill(n) }]; }
    case 'ladder': return one(turn([0, 0, 0, 1, 1, 1 / 16], c.f));
    case 'trapdoor': return one(c.h ? turn([0, 0, 0, 1, 1, 3 / 16], c.f) : [0, 0, 0, 1, 3 / 16, 1]);
    case 'piston': case 'observer': {
      const f = c.h === 1 ? 2 : c.h === 2 ? 3 : FACING[c.f], back = f ^ 1;
      return [{ box: FULL, tex: DIRS.map((_, i) => (i === f ? b.front! : i === back ? (b.shape === 'piston' ? 'piston_back' : 'observer_back') : aimed(b.side, i, DIRS[f]))) }];
    }
    case 'dust': { const n = 'dust_' + mask; return [{ box: [0, 0, 0, 1, 0.02, 1], tex: Array(6).fill(n) }]; }
    case 'plate': {
      const top = aimed(b.id === 'repeater' ? 'repeater_' + (c.h + 1) : b.top, 2, DIRS[FACING[c.f]]), side = b.id === 'rail' ? top : b.side;
      return [{ box: [0, 0, 0, 1, b.id === 'rail' ? 0.03 : 2 / 16, 1], tex: [side, side, top, side, side, side] }];
    }
    case 'lever': return c.h ? [{ box: [5 / 16, 0, 4 / 16, 11 / 16, 3 / 16, 12 / 16], tex: Array(6).fill('cobblestone') }, { box: [7 / 16, 3 / 16, 7 / 16, 9 / 16, 12 / 16, 9 / 16], tex: t }]
      : [{ box: turn([5 / 16, 4 / 16, 0, 11 / 16, 12 / 16, 3 / 16], c.f), tex: Array(6).fill('cobblestone') }, { box: turn([7 / 16, 7 / 16, 3 / 16, 9 / 16, 9 / 16, 11 / 16], c.f), tex: t }];
    case 'button': return one(c.h ? [5 / 16, 0, 6 / 16, 11 / 16, 2 / 16, 10 / 16] : turn([5 / 16, 6 / 16, 0, 11 / 16, 10 / 16, 2 / 16], c.f));
    case 'pressure': return one([1 / 16, 0, 1 / 16, 15 / 16, 1 / 16, 15 / 16]);
    case 'hopper': return [{ box: c.h ? turn([6 / 16, 4 / 16, 0, 10 / 16, 8 / 16, 6 / 16], c.f) : [6 / 16, 0, 6 / 16, 10 / 16, 4 / 16, 10 / 16], tex: t }, { box: [4 / 16, 4 / 16, 4 / 16, 12 / 16, 10 / 16, 12 / 16], tex: t }, { box: [0, 10 / 16, 0, 1, 1, 1], tex: t }];
    case 'liquid': return one([0, 0, 0, 1, 14 / 16, 1]);
    case 'crop': return [{ box: [0, 0, 0.25, 1, 1, 0.25], tex: t }, { box: [0, 0, 0.75, 1, 1, 0.75], tex: t }, { box: [0.25, 0, 0, 0.25, 1, 1], tex: t }, { box: [0.75, 0, 0, 0.75, 1, 1], tex: t }];
    case 'bed': { const top = aimed(c.h ? b.front! : b.top, 2, DIRS[FACING[c.f]]); return [{ box: [0, 0, 0, 1, 9 / 16, 1], tex: [b.side, b.side, top, 'oak_planks', b.side, b.side] }]; }
    case 'sign': return one(turn([0, 4 / 16, 0, 1, 12 / 16, 2 / 16], c.f));
    case 'gate': if (c.h) return [0, 14].flatMap((x) => [{ box: turn([x / 16, 5 / 16, 7 / 16, (x + 2) / 16, 1, 9 / 16], c.f), tex: t }, { box: turn([x / 16, 6 / 16, 9 / 16, (x + 2) / 16, 15 / 16, 1], c.f), tex: t }]);
      return [6, 12].map((y) => ({ box: turn([0, y / 16, 7 / 16, 1, (y + 3) / 16, 9 / 16], c.f), tex: t })).concat([0, 14].map((x) => ({ box: turn([x / 16, 5 / 16, 7 / 16, (x + 2) / 16, 1, 9 / 16], c.f), tex: t })));
    case 'fence': case 'pane': {
      const pane = b.shape === 'pane';
      const m = pane && !mask ? 15 : mask, out: Part[] = [];
      const arms = (y0: number, y1: number) => {
        for (const f of [0, 3, 1, 2]) if (m & (1 << f)) out.push({ box: turn([7 / 16, y0, 0, 9 / 16, y1, pane ? 7 / 16 : 6 / 16], f), tex: t });
      };
      if (pane) { arms(0, 1); out.push({ box: [7 / 16, 0, 7 / 16, 9 / 16, 1, 9 / 16], tex: t }); }
      else { arms(6 / 16, 9 / 16); arms(12 / 16, 15 / 16); out.push({ box: [6 / 16, 0, 6 / 16, 10 / 16, 1, 10 / 16], tex: t }); }
      return out;
    }
  }
}

/** Where a box lands on a face: u0 v0 u1 v1, u to the viewer's right and v up. */
export function faceRect(b: Box, face: number): [number, number, number, number] {
  switch (face) {
    case 0: return [1 - b[5], b[1], 1 - b[2], b[4]];
    case 1: return [b[2], b[1], b[5], b[4]];
    case 2: return [b[0], 1 - b[5], b[3], 1 - b[2]];
    case 3: return [b[0], b[2], b[3], b[5]];
    case 4: return [b[0], b[1], b[3], b[4]];
    default: return [1 - b[3], b[1], 1 - b[0], b[4]];
  }
}
/** Distance from the block's outer side, looking at a face. */
export const faceDepth = (b: Box, face: number) => [1 - b[3], b[0], 1 - b[4], b[1], 1 - b[5], b[2]][face];
export function facePoint(b: Box, face: number, u: number, v: number): [number, number, number] {
  switch (face) {
    case 0: return [b[3], v, 1 - u];
    case 1: return [b[0], v, u];
    case 2: return [u, b[4], 1 - v];
    case 3: return [u, b[1], v];
    case 4: return [u, v, b[5]];
    default: return [1 - u, v, b[2]];
  }
}
