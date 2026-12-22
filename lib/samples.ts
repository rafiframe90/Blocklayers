import { Build, type Cell, type Vec } from './build';

type Put = (x: number, y: number, z: number, id: string, f?: number, h?: number) => void;
const make = (name: string, size: Vec, f: (p: Put, b: Build) => void) => ({
  name, size,
  cells: () => { const b = new Build(); b.size = size; f((x, y, z, id, fc = 0, h = 0) => b.set(x, y, z, { id, f: fc, h } as Cell), b); return b.cells; },
});

export const SAMPLES = [
  make('Oak cottage', [15, 13, 13], (p) => {
    for (let x = 0; x < 15; x++) for (let z = 0; z < 13; z++) p(x, 0, z, x > 1 && x < 13 && z > 1 && z < 11 ? 'spruce_planks' : 'grass_block');
    for (let y = 1; y < 5; y++) for (let x = 2; x < 13; x++) for (let z = 2; z < 11; z++) {
      const ex = x === 2 || x === 12, ez = z === 2 || z === 10;
      if (ex && ez) p(x, y, z, 'oak_log'); else if (ex || ez) p(x, y, z, y === 1 ? 'cobblestone' : 'white_terracotta');
    }
    for (const x of [4, 5, 9, 10]) for (const y of [2, 3]) { p(x, y, 10, 'glass_pane'); p(x, y, 2, 'glass_pane'); }
    for (const z of [5, 6, 7]) for (const y of [2, 3]) { p(2, y, z, 'glass_pane'); p(12, y, z, 'glass_pane'); }
    p(7, 1, 10, 'oak_door', 2); p(7, 0, 11, 'gravel'); p(7, 0, 12, 'gravel');
    for (let i = 0; i < 6; i++) for (let x = 1; x < 14; x++) {
      const y = 5 + i, a = 1 + i, b = 11 - i;
      if (a < b) { p(x, y, a, 'dark_oak_stairs', 2); p(x, y, b, 'dark_oak_stairs', 0); } else p(x, y, a, 'dark_oak_slab');
      if (x === 2 || x === 12) for (let z = a + 1; z < b; z++) p(x, y, z, 'oak_planks');
    }
    for (let y = 1; y < 12; y++) p(10, y, 4, 'bricks');
    p(4, 1, 3, 'crafting_table'); p(5, 1, 3, 'furnace', 2); p(3, 1, 4, 'chest', 1); p(3, 1, 9, 'bookshelf'); p(3, 2, 9, 'lantern'); p(11, 1, 9, 'bookshelf'); p(11, 2, 9, 'lantern');
    for (const x of [0, 1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 14]) p(x, 1, 12, 'oak_fence');
  }),
  make('Watchtower', [11, 20, 11], (p) => {
    const C = 5;
    for (let y = 0; y < 14; y++) for (let x = 0; x < 11; x++) for (let z = 0; z < 11; z++) {
      const d = Math.hypot(x - C, z - C);
      if (y === 0 && d < 4.5) p(x, y, z, 'stone_bricks'); else if (d < 4.5 && d > 3.3) p(x, y, z, (x * 7 + y * 5 + z * 3) % 6 ? 'stone_bricks' : 'mossy_stone_bricks');
    }
    for (let x = 0; x < 11; x++) for (let z = 0; z < 11; z++) {
      const d = Math.hypot(x - C, z - C);
      if (d < 5.5) p(x, 14, z, 'spruce_planks');
      if (d < 5.5 && d > 4.4) { p(x, 15, z, 'stone_bricks'); if ((x + z) % 2) p(x, 16, z, 'stone_bricks'); }
    }
    for (let y = 1; y < 15; y++) p(5, y, 2, 'ladder', 0);
    p(5, 1, 9, 'spruce_door', 2);
    for (const y of [5, 9]) { for (const [x, z] of [[1, 5], [9, 5], [5, 9]]) p(x, y, z, 'glass'); }
    p(5, 15, 5, 'oak_fence'); p(5, 16, 5, 'oak_fence'); p(5, 17, 5, 'glowstone');
  }),
  make('Stone bridge', [9, 9, 25], (p) => {
    for (let z = 0; z < 25; z++) {
      const t = (z - 12) / 12, top = Math.round(5 - 3 * t * t);
      for (let x = 1; x < 8; x++) {
        for (let y = 0; y <= top; y++) { const arch = Math.hypot(z - 12, y * 1.9) < 8.4; if (!arch) p(x, y, z, x === 1 || x === 7 ? 'stone_bricks' : y === top ? 'andesite' : 'cobblestone'); }
      }
      p(1, top + 1, z, 'stone_bricks'); p(7, top + 1, z, 'stone_bricks');
      if (z % 6 === 0) { p(1, top + 2, z, 'spruce_fence'); p(7, top + 2, z, 'spruce_fence'); p(1, top + 3, z, 'lantern'); p(7, top + 3, z, 'lantern'); }
    }
  }),
];
