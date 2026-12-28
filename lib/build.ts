import { BLOCK, isPair } from './blocks';

export type Vec = [number, number, number];
/** f: 0 north, 1 east, 2 south, 3 west. h: the setting, see settings() in blocks.ts. For doors and beds, 1 is the upper half or the pillow end. */
export interface Cell { id: string; f: number; h: number }
export type Axis = 'x' | 'y' | 'z';
export const MAX = 256;
const S = 256;
export const key = (x: number, y: number, z: number) => x + z * S + y * S * S;
export const unkey = (k: number): Vec => [k % S, Math.floor(k / (S * S)), Math.floor(k / S) % S];
export const same = (a?: Cell, b?: Cell) => a === b || (!!a && !!b && a.id === b.id && a.f === b.f && a.h === b.h);

export interface Saved { app: 'blocklayers'; v: 1 | 2; name: string; size: Vec; palette: [string, number, number][]; data: number[]; guide?: string }
/** Where the other half of a door or bed is. */
export function other(c: Cell, p: Vec): Vec {
  const s = c.h ? -1 : 1;
  if (BLOCK.get(c.id)!.shape === 'door') return [p[0], p[1] + s, p[2]];
  return [p[0] + [0, s, 0, -s][c.f], p[1], p[2] + [-s, 0, s, 0][c.f]];
}
type Change = [number, Cell | undefined, Cell | undefined];

export class Build {
  name = 'My build';
  /** Which ready-made project this came from, so its guide can be shown. */
  guide = '';
  size: Vec = [16, 16, 16];
  cells = new Map<number, Cell>();
  version = 0;
  /** Goes up when the whole build is replaced, not just edited. */
  epoch = 0;
  dirty = new Set<number>();
  private past: Change[][] = [];
  private future: Change[][] = [];
  private open: Map<number, Change> | null = null;
  private subs = new Set<() => void>();

  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  getVersion = () => this.version;
  private emit() { this.version++; this.subs.forEach((f) => f()); }

  inside(x: number, y: number, z: number) { return x >= 0 && y >= 0 && z >= 0 && x < this.size[0] && y < this.size[1] && z < this.size[2]; }
  get(x: number, y: number, z: number) { return this.inside(x, y, z) ? this.cells.get(key(x, y, z)) : undefined; }

  /** Everything between begin and end is one undo step. */
  begin() { if (!this.open) this.open = new Map(); }
  end() {
    const o = this.open; this.open = null;
    const list = o ? [...o.values()].filter((c) => !same(c[1], c[2])) : [];
    if (list.length) { this.past.push(list); if (this.past.length > 200) this.past.shift(); this.future = []; this.emit(); }
  }
  edit(f: () => void) { const mine = !this.open; if (mine) this.begin(); f(); if (mine) this.end(); else this.emit(); }

  private put(k: number, c: Cell | undefined) {
    const before = this.cells.get(k);
    if (same(before, c)) return;
    if (this.open) { const e = this.open.get(k); if (e) e[2] = c; else this.open.set(k, [k, before, c]); }
    if (c) this.cells.set(k, c); else this.cells.delete(k);
    this.dirty.add(k);
  }
  private raw(x: number, y: number, z: number, c: Cell | undefined) { if (this.inside(x, y, z)) this.put(key(x, y, z), c); }

  /** Places or removes one block. Doors and beds are two cells and always move as a pair. */
  set(x: number, y: number, z: number, c: Cell | undefined) {
    if (!this.inside(x, y, z)) return;
    if (c && isPair(BLOCK.get(c.id)) && !c.h) {
      const o = other(c, [x, y, z]);
      if (!this.inside(...o)) return;
      this.drop([x, y, z]); this.drop(o);
      this.raw(...o, { ...c, h: 1 }); this.raw(x, y, z, c); return;
    }
    this.drop([x, y, z]); this.raw(x, y, z, c);
  }
  /** Clears a cell, and its other half if it has one. */
  private drop(p: Vec) {
    const c = this.get(...p); if (!c) return;
    if (isPair(BLOCK.get(c.id))) { const o = other(c, p), d = this.get(...o); if (d && d.id === c.id && d.h !== c.h && d.f === c.f) this.raw(...o, undefined); }
    this.raw(...p, undefined);
  }

  private apply(from: Change[][], to: Change[][], i: 1 | 2) {
    const s = from.pop(); if (!s) return;
    for (const c of s) this.put(c[0], c[i]);
    to.push(s); this.emit();
  }
  undo() { this.apply(this.past, this.future, 1); }
  redo() { this.apply(this.future, this.past, 2); }
  get canUndo() { return this.past.length > 0; }
  get canRedo() { return this.future.length > 0; }

  replace(name: string, size: Vec, cells: Map<number, Cell>, guide = '') {
    this.name = name; this.guide = guide; this.size = size; this.cells = cells; this.past = []; this.future = []; this.open = null; this.epoch++; this.dirty.clear(); this.emit();
  }
  rename(n: string) { this.name = n; this.emit(); }
  outside(size: Vec) { let n = 0; for (const k of this.cells.keys()) if (unkey(k).some((v, i) => v >= size[i])) n++; return n; }
  resize(size: Vec) {
    const keep = new Map([...this.cells].filter(([k]) => unkey(k).every((v, i) => v < size[i])));
    this.replace(this.name, size, keep, this.guide);
  }

  save(): Saved {
    const pal: [string, number, number][] = [], idx = new Map<string, number>(), data: number[] = [];
    // Runs of [start key, length, palette number] along x.
    for (const k of [...this.cells.keys()].sort((a, b) => a - b)) {
      const c = this.cells.get(k)!, s = c.id + '|' + c.f + '|' + c.h;
      let i = idx.get(s); if (i === undefined) { i = pal.length; idx.set(s, i); pal.push([c.id, c.f, c.h]); }
      const n = data.length;
      if (n && data[n - 1] === i && data[n - 3] + data[n - 2] === k) data[n - 2]++; else data.push(k, 1, i);
    }
    return { app: 'blocklayers', v: 2, name: this.name, size: this.size, palette: pal, data, guide: this.guide || undefined };
  }
}

/** Reads a saved build. Throws with a readable message if the file is not one. */
export function parseSaved(raw: unknown): { name: string; size: Vec; cells: Map<number, Cell>; unknown: number; guide: string } {
  const s = raw as Saved;
  const bad = new Error('That file is not a BlockLayers build.');
  if (!s || s.app !== 'blocklayers' || !Array.isArray(s.size) || s.size.length !== 3 || !Array.isArray(s.palette) || !Array.isArray(s.data)) throw bad;
  if (!s.size.every((n) => Number.isInteger(n) && n >= 1 && n <= MAX)) throw bad;
  // Version 1 had room for 128 blocks a side, so its place numbers are different.
  const now = s.v === 2 ? (k: number) => k : (k: number) => key(k % 128, Math.floor(k / 16384), Math.floor(k / 128) % 128);
  const cells = new Map<number, Cell>(); let unknown = 0;
  for (let i = 0; i + 2 < s.data.length; i += 3) {
    const [k0, n, p] = s.data.slice(i, i + 3), e = s.palette[p], k = now(k0);
    if (!Number.isInteger(k) || !Number.isInteger(n) || k < 0 || n < 1 || n > MAX || !e) throw bad;
    for (let j = 0; j < n; j++) {
      if (!unkey(k + j).every((v, a) => v < s.size[a])) continue;
      if (!BLOCK.has(e[0])) { unknown++; continue; }
      cells.set(k + j, { id: e[0], f: (Number(e[1]) || 0) & 3, h: (Number(e[2]) || 0) & 3 });
    }
  }
  return { name: String(s.name || 'My build').slice(0, 80), size: [...s.size] as Vec, cells, unknown, guide: String(s.guide || '') };
}

export interface Count { id: string; n: number }
export function countBlocks(cells: Iterable<Cell>): Count[] {
  const m = new Map<string, number>();
  for (const c of cells) if (!(c.h && isPair(BLOCK.get(c.id)))) m.set(c.id, (m.get(c.id) || 0) + 1);
  return [...m].map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n || a.id.localeCompare(b.id));
}
export function stacks(n: number) {
  if (n < 64) return '';
  const s = Math.floor(n / 64), r = n % 64;
  return `${s} stack${s > 1 ? 's' : ''}${r ? ` + ${r}` : ''}`;
}
