import { BLOCK } from './blocks';
import type { Axis, Build, Cell, Vec } from './build';
import { FACING_NAME } from './shapes';

/**
 * Layers always run from far to near, so you never have to build behind something you already placed.
 * from 0: Y bottom up, X west to east, Z north to south. from 1: the other end first.
 */
export interface View { axis: Axis; from: 0 | 1 }
export interface Pos { col: number; row: number }

const N: Record<Axis, number> = { x: 0, y: 1, z: 2 };
export const axisIndex = (a: Axis) => N[a];
export const layerCount = (size: Vec, v: View) => size[N[v.axis]];
export const layerCoord = (size: Vec, v: View, i: number) => (v.from ? size[N[v.axis]] - 1 - i : i);
export const layerOf = (size: Vec, v: View, p: Vec) => layerCoord(size, v, p[N[v.axis]]);
/** The side of a block you look at. */
export const viewFace = (v: View) => (v.axis === 'y' ? 2 : v.axis === 'x' ? (v.from ? 1 : 0) : v.from ? 5 : 4);
export const gridSize = (s: Vec, v: View): [number, number] => (v.axis === 'y' ? [s[0], s[2]] : v.axis === 'x' ? [s[2], s[1]] : [s[0], s[1]]);

export function toWorld(s: Vec, v: View, i: number, col: number, row: number): Vec {
  const d = layerCoord(s, v, i);
  if (v.axis === 'y') return [col, d, row];
  const y = s[1] - 1 - row;
  if (v.axis === 'x') return [d, y, v.from ? col : s[2] - 1 - col];
  return [v.from ? s[0] - 1 - col : col, y, d];
}
export function toGrid(s: Vec, v: View, p: Vec): Pos {
  if (v.axis === 'y') return { col: p[0], row: p[2] };
  const row = s[1] - 1 - p[1];
  if (v.axis === 'x') return { col: v.from ? p[2] : s[2] - 1 - p[2], row };
  return { col: v.from ? s[0] - 1 - p[0] : p[0], row };
}
/** The numbers along the edges, counted from 1 on each axis. */
export function labels(s: Vec, v: View) {
  const [w, h] = gridSize(s, v), a = toWorld(s, v, 0, 0, 0);
  const c = v.axis === 'x' ? 2 : 0, r = v.axis === 'y' ? 2 : 1;
  return {
    cols: Array.from({ length: w }, (_, i) => toWorld(s, v, 0, i, 0)[c] + 1),
    rows: Array.from({ length: h }, (_, i) => toWorld(s, v, 0, 0, i)[r] + 1),
    colAxis: 'xyz'[c].toUpperCase(), rowAxis: 'xyz'[r].toUpperCase(), a,
  };
}
export const sideNames = (v: View) => (v.axis === 'y' ? ['West', 'East'] : v.axis === 'x' ? (v.from ? ['North', 'South'] : ['South', 'North']) : v.from ? ['East', 'West'] : ['West', 'East']);
export const viewText = (v: View) =>
  v.axis === 'y' ? 'Seen from above. North is at the top.' : `You stand on the ${v.axis === 'x' ? (v.from ? 'west' : 'east') : v.from ? 'north' : 'south'} side, looking at the build.`;
export const fromNames = (a: Axis) => (a === 'y' ? ['Bottom', 'Top'] : a === 'x' ? ['West', 'East'] : ['North', 'South']);
export const orderText = (v: View) => { const n = fromNames(v.axis); return `${n[v.from]} to ${n[1 - v.from].toLowerCase()}`; };

export function layerCells(b: Build, v: View, i: number): { pos: Pos; p: Vec; c: Cell }[] {
  const [w, h] = gridSize(b.size, v), out = [];
  for (let row = 0; row < h; row++) for (let col = 0; col < w; col++) {
    const p = toWorld(b.size, v, i, col, row), c = b.get(...p);
    if (c) out.push({ pos: { col, row }, p, c });
  }
  return out;
}

/** "facing north", "upside down" and so on, for the written steps. */
export function stateText(c: Cell) {
  const s = BLOCK.get(c.id)!.shape, d = FACING_NAME[c.f].toLowerCase();
  if (s === 'stairs') return `high side ${d}${c.h ? ', upside down' : ''}`;
  if (s === 'slab' && c.id !== 'stonecutter') return c.h ? 'top half' : '';
  if (s === 'door') return `${c.h ? 'top half, ' : ''}on the ${d} edge`;
  if (s === 'ladder') return `on the ${d} edge`;
  if (s === 'trapdoor') return c.h ? `open, on the ${d} edge` : '';
  if (s === 'front') return `front facing ${d}`;
  if (s === 'log') return c.h ? `lying ${c.f % 2 ? 'east to west' : 'north to south'}` : '';
  if (s === 'lantern') return c.h ? 'hanging' : '';
  if (c.id === 'repeater') return `arrow ${d}, ${c.h + 1} tick${c.h ? `s, tap ${c.h} time${c.h > 1 ? 's' : ''}` : ''}`;
  if (c.id === 'comparator') return `arrow ${d}${c.h ? ', subtract' : ''}`;
  if (c.id === 'rail') return c.f % 2 ? 'east to west' : 'north to south';
  if (s === 'piston' || s === 'observer') return c.h === 1 ? 'facing up' : c.h === 2 ? 'facing down' : `facing ${d}`;
  if (s === 'lever' || s === 'button' || c.id === 'redstone_torch') return (c.id === 'redstone_torch') === !!c.h ? `on the block to the ${d}` : s === 'torch' ? '' : 'on the floor';
  if (s === 'hopper') return c.h ? `spout ${d}` : 'spout down';
  if (s === 'bed') return `${c.h ? 'pillow end' : 'foot end'}, pillow ${d}`;
  if (s === 'sign') return `on the block to the ${d}`;
  if (s === 'gate') return (c.h ? 'open, ' : '') + (c.f % 2 ? 'across north to south' : 'across east to west');
  return '';
}
export const cellName = (c: Cell) => { const t = stateText(c); return BLOCK.get(c.id)!.name + (t ? ` (${t})` : ''); };

/** Written steps for one layer: one line for each row, or for a group of equal rows. */
export function rowSteps(b: Build, v: View, i: number): { row: string; text: string }[] {
  const l = labels(b.size, v), rows = new Map<number, { from: number; to: number; name: string }[]>();
  for (const { pos, c } of layerCells(b, v, i)) {
    const list = rows.get(pos.row) || []; rows.set(pos.row, list);
    const n = cellName(c), last = list[list.length - 1];
    if (last && last.name === n && last.to === pos.col - 1) last.to = pos.col; else list.push({ from: pos.col, to: pos.col, name: n });
  }
  // Side views are built from the ground up, so the lowest row comes first.
  const order = [...rows].sort((x, y) => (v.axis === 'y' ? x[0] - y[0] : y[0] - x[0]));
  const out: { a: number; b: number; r: number; text: string }[] = [];
  for (const [r, runs] of order) {
    const text = runs.map((q) => `${q.name} at ${l.colAxis}${l.cols[q.from]}${q.to > q.from ? `–${l.cols[q.to]}` : ''}`).join('; ');
    // Neighbouring rows that are the same become one step.
    const last = out[out.length - 1];
    if (last && last.text === text && Math.abs(last.r - r) === 1) { last.b = l.rows[r]; last.r = r; } else out.push({ a: l.rows[r], b: l.rows[r], r, text });
  }
  return out.map((s) => ({ row: `${l.rowAxis}${s.a}${s.b !== s.a ? `–${s.b}` : ''}`, text: s.text }));
}
