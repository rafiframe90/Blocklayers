import { BLOCK, canTurn, isPair, settings } from '@/lib/blocks';
import { key, other, type Axis, type Build, type Cell, type Vec } from '@/lib/build';
import { axisIndex } from '@/lib/layers';

export type Tool = 'place' | 'erase' | 'paint' | 'fill' | 'box' | 'select' | 'pick' | 'paste';
export interface Clipboard { size: Vec; cells: [number, Cell][] }
export interface Brush { id: string; f: number; h: number; mirrorX: boolean; mirrorZ: boolean; depth: number; hollow: boolean }

export function brushCell(b: Brush): Cell {
  const d = BLOCK.get(b.id)!;
  return { id: b.id, f: canTurn(d) ? b.f : 0, h: b.h < settings(d).length ? b.h : 0 };
}
const flipF = (f: number, x: boolean, z: boolean) => (x && f % 2 ? 4 - f : z && !(f % 2) ? 2 - f : f);

export function put(b: Build, br: Brush, p: Vec, c: Cell | undefined) {
  const go = (mx: boolean, mz: boolean) => b.set(mx ? b.size[0] - 1 - p[0] : p[0], p[1], mz ? b.size[2] - 1 - p[2] : p[2], c && { ...c, f: flipF(flipF(c.f, mx, false), false, mz) });
  b.edit(() => {
    go(false, false);
    if (br.mirrorX) go(true, false);
    if (br.mirrorZ) go(false, true);
    if (br.mirrorX && br.mirrorZ) go(true, true);
  });
}
/** Two corners plus extra depth, as low and high corners inside the build. */
export function span(b: Build, a: Vec, c: Vec, axis: Axis, depth: number, back = false): [Vec, Vec] {
  const lo = a.map((v, i) => Math.min(v, c[i])) as Vec, hi = a.map((v, i) => Math.max(v, c[i])) as Vec, i = axisIndex(axis);
  if (back) lo[i] = Math.max(0, lo[i] - depth + 1); else hi[i] = Math.min(b.size[i] - 1, hi[i] + depth - 1);
  return [lo, hi];
}
export function fillBox(b: Build, br: Brush, lo: Vec, hi: Vec) {
  const c = brushCell(br), door = BLOCK.get(br.id)!.shape === 'door';
  b.edit(() => {
    for (let y = lo[1]; y <= hi[1]; y += door ? 2 : 1) for (let z = lo[2]; z <= hi[2]; z++) for (let x = lo[0]; x <= hi[0]; x++) {
      // Hollow keeps the four walls and leaves the inside alone.
      if (br.hollow && x > lo[0] && x < hi[0] && z > lo[2] && z < hi[2]) continue;
      put(b, br, [x, y, z], c);
    }
  });
}
export function flood(b: Build, br: Brush, start: Vec, axis: Axis | null) {
  const from = b.get(...start), c = brushCell(br), fixed = axis ? axisIndex(axis) : -1;
  if (!from && !axis) return;
  const same = (p: Vec) => b.inside(...p) && b.get(...p)?.id === from?.id;
  const seen = new Set<number>([key(...start)]), todo: Vec[] = [start], found: Vec[] = [];
  while (todo.length) {
    const p = todo.pop()!; found.push(p);
    for (let i = 0; i < 3; i++) if (i !== fixed) for (const d of [-1, 1]) {
      const q = [...p] as Vec; q[i] += d; const k = key(...q);
      if (same(q) && !seen.has(k)) { seen.add(k); todo.push(q); }
    }
  }
  b.edit(() => found.forEach((p) => b.set(...p, c)));
}
export function copy(b: Build, lo: Vec, hi: Vec): Clipboard {
  const cells: [number, Cell][] = [];
  for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) for (let x = lo[0]; x <= hi[0]; x++) { const c = b.get(x, y, z); if (c) cells.push([key(x - lo[0], y - lo[1], z - lo[2]), c]); }
  return { size: hi.map((v, i) => v - lo[i] + 1) as Vec, cells };
}
export function clear(b: Build, lo: Vec, hi: Vec) {
  b.edit(() => { for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) for (let x = lo[0]; x <= hi[0]; x++) b.set(x, y, z, undefined); });
}
const split = (k: number): Vec => [k % 128, Math.floor(k / 16384), Math.floor(k / 128) % 128];
export function paste(b: Build, c: Clipboard, at: Vec) {
  const pair = (q: Cell) => isPair(BLOCK.get(q.id));
  const has = new Map(c.cells);
  b.edit(() => {
    for (const [k, q] of c.cells) {
      const [x, y, z] = split(k);
      // Half a door or bed cannot be pasted by itself. The first half brings the other.
      if (pair(q) && q.h) continue;
      if (pair(q)) { const o = other(q, [x, y, z]); if (o.some((v) => v < 0) || !has.has(key(...o))) continue; }
      b.set(at[0] + x, at[1] + y, at[2] + z, q);
    }
  });
}
export function turnClip(c: Clipboard, how: 'turn' | 'mirrorX' | 'mirrorZ'): Clipboard {
  const [w, h, d] = c.size;
  return {
    size: how === 'turn' ? [d, h, w] : c.size,
    cells: c.cells.map(([k, q]) => {
      const [x, y, z] = split(k);
      if (how === 'turn') return [key(d - 1 - z, y, x), { ...q, f: (q.f + 1) & 3 }];
      return how === 'mirrorX' ? [key(w - 1 - x, y, z), { ...q, f: flipF(q.f, true, false) }] : [key(x, y, d - 1 - z), { ...q, f: flipF(q.f, false, true) }];
    }),
  };
}
