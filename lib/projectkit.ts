import { Build, unkey, type Cell, type Vec } from './build';
import type { View } from './layers';

export type Put = (x: number, y: number, z: number, id: string, f?: number, h?: number) => void;
export interface Guide { before: string[]; steps: string[]; how: string[]; tips: string[]; credit?: { text: string; url: string } }
export interface Project { id: string; name: string; group: 'Redstone' | 'Farms' | 'Buildings'; text: string; size: Vec; look: View | 'corner'; hidden?: boolean; places?: boolean; guide?: Guide; cells: () => Map<number, Cell> }
export const make = (p: Omit<Project, 'cells'>, f: (p: Put, b: Build) => void): Project => ({
  ...p,
  cells: () => { const b = new Build(); b.size = p.size; f((x, y, z, id, fc = 0, h = 0) => b.set(x, y, z, { id, f: fc, h }), b); return b.cells; },
});
export const N = 0, E = 1, S = 2, W = 3, UP = 1, DOWN = 2;
export const BACK: View = { axis: 'z', from: 1 };
/** Puts a block under every wire, repeater and torch that has nothing to stand on. */
export function supports(b: Build, id: string) {
  for (const [k, c] of [...b.cells]) {
    const [x, y, z] = unkey(k);
    if (['redstone_dust', 'repeater', 'comparator'].includes(c.id) || (c.id === 'redstone_torch' && !c.h)) if (y > 0 && !b.get(x, y - 1, z)) b.set(x, y - 1, z, { id, f: 0, h: 0 });
  }
}

