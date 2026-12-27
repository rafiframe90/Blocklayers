// Every texture is drawn here, pixel by pixel. None of them are Minecraft's own files.
export type RGB = [number, number, number];
type Px = (x: number, y: number) => [number, number, number, number];

const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mul = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const o = (c: RGB, a = 255): [number, number, number, number] => [c[0], c[1], c[2], a];

/** Repeatable random value for a pixel. */
function rnd(seed: number, x: number, y: number) {
  let h = Math.imul(seed, 374761393) ^ Math.imul(x + 1, 668265263) ^ Math.imul(y + 1, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}
const seedOf = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);

const noise = (c: string, amt = 0.12, s = seedOf(c)): Px => (x, y) =>
  o(mul(hex(c), 1 - amt / 2 + (rnd(s, x, y) * 0.65 + rnd(s + 1, x >> 1, y >> 1) * 0.35) * amt));

const planks = (c: string): Px => (x, y) => {
  const b = hex(c), row = y >> 2, seam = [3, 11, 6, 14][row];
  if (y % 4 === 3) return o(mul(b, 0.68));
  if (x === seam) return o(mul(b, 0.74));
  return o(mul(b, 0.93 + rnd(seedOf(c), x >> 2, y) * 0.14 + (y % 4 === 0 ? 0.05 : 0)));
};
const bark = (c: string): Px => (x, y) => {
  const s = seedOf(c), k = rnd(s, x, y >> 2);
  return o(mul(hex(c), (x + (rnd(s, 1, y >> 3) > 0.5 ? 1 : 0)) % 4 === 0 ? 0.68 : 0.86 + k * 0.26));
};
const birchBark: Px = (x, y) => (rnd(41, x >> 2, y) > 0.86 ? o(hex('#3b3a36')) : noise('#dedcd2', 0.1)(x, y));
const rings = (wood: string, brk: string): Px => (x, y) => {
  const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
  if (d > 7) return o(mul(hex(brk), 0.85 + rnd(5, x, y) * 0.2));
  return o(mul(hex(wood), Math.floor(d) % 2 ? 0.82 : 1.02));
};
const bricks = (c: string, mortar: string, w = 8, h = 4, amt = 0.16): Px => (x, y) => {
  const r = Math.floor(y / h), xx = (x + (r % 2 ? w / 2 : 0)) % 16;
  if (y % h === h - 1 || xx % w === w - 1) return o(mul(hex(mortar), 0.95 + rnd(9, x, y) * 0.1));
  const k = rnd(seedOf(c), Math.floor(xx / w), r);
  const lit = y % h === 0 ? 0.07 : 0;
  return o(mul(hex(c), 1 - amt / 2 + k * amt + lit + (rnd(3, x, y) - 0.5) * 0.06));
};
const cobble = (c: string, moss?: string): Px => {
  const pts = [[2, 2], [8, 1], [13, 4], [5, 6], [10, 8], [1, 10], [6, 12], [14, 11], [11, 14]];
  return (x, y) => {
    let a = 99, b = 99, id = 0;
    pts.forEach(([px, py], i) => {
      let dx = Math.abs(x - px), dy = Math.abs(y - py);
      dx = Math.min(dx, 16 - dx); dy = Math.min(dy, 16 - dy);
      const d = Math.hypot(dx, dy);
      if (d < a) { b = a; a = d; id = i; } else if (d < b) b = d;
    });
    const base = moss && rnd(77, x >> 1, y >> 1) > 0.55 ? hex(moss) : hex(c);
    if (b - a < 0.95) return o(mul(base, 0.62));
    return o(mul(base, 0.86 + rnd(8, id, 1) * 0.24 + (rnd(4, x, y) - 0.5) * 0.08));
  };
};
const slabStone = (c: string): Px => (x, y) => {
  const e = x === 0 || y === 0 || x === 15 || y === 15;
  return o(mul(hex(c), e ? 0.8 : 0.96 + rnd(6, x, y) * 0.07));
};
const wool = (c: string): Px => (x, y) => {
  const w = (x + (y >> 1) * 2) % 4 < 2 ? 1.05 : 0.93;
  return o(mul(hex(c), (y % 2 ? w : 2 - w) * (0.96 + rnd(2, x, y) * 0.08)));
};
const ore = (c: string, base = '#7f7f7f'): Px => {
  const spots = [[3, 3], [10, 2], [6, 8], [12, 9], [3, 12], [9, 13]];
  return (x, y) => {
    for (const [sx, sy] of spots) {
      const dx = x - sx, dy = y - sy;
      if (Math.abs(dx) + Math.abs(dy) <= 1 || (dx === 1 && dy === 1)) return o(mul(hex(c), dx + dy < 0 ? 1.18 : dx + dy > 0 ? 0.8 : 1));
    }
    return noise(base, 0.16)(x, y);
  };
};
const metal = (c: string): Px => (x, y) => {
  const b = hex(c);
  if (x === 0 || y === 0) return o(mix(b, [255, 255, 255], 0.45));
  if (x === 15 || y === 15) return o(mul(b, 0.66));
  return o(mul(b, 0.94 + ((x + y) % 7 < 2 ? 0.1 : 0) + rnd(3, x, y) * 0.03));
};
const leaves = (c: string): Px => (x, y) => {
  const r = rnd(seedOf(c), x, y);
  return r < 0.14 ? [0, 0, 0, 0] : o(mul(hex(c), 0.66 + r * 0.52));
};
const glass = (c: string, a: number): Px => (x, y) => {
  const b = hex(c);
  if (x === 0 || y === 0 || x === 15 || y === 15) return o(b);
  if ((x + y === 8 && x > 2 && x < 6) || (x + y === 10 && x > 4 && x < 7) || (x + y === 22 && x > 9 && x < 13)) return o(mix(b, [255, 255, 255], 0.6));
  return o(b, a);
};
const grassSide: Px = (x, y) => (y < 3 + Math.floor(rnd(12, x, 0) * 3) ? noise('#6aa644', 0.2)(x, y) : noise('#86603f', 0.24)(x, y));
const snowSide: Px = (x, y) => (y < 3 + Math.floor(rnd(12, x, 0) * 2) ? noise('#f2f7f8', 0.05)(x, y) : noise('#86603f', 0.24)(x, y));
const shelf: Px = (x, y) => {
  if (y % 8 === 7 || y === 0 || x === 0 || x === 15) return planks('#b08d57')(x, y);
  const cols = ['#a8402f', '#3d6d9e', '#4e7f3c', '#c9a13b', '#6b4a8a', '#8a5a34'];
  const i = Math.floor(x / 2), top = (y % 8) - 1 < rnd(3, i, y >> 3) * 2;
  return top ? o(hex('#4a3620')) : o(mul(hex(cols[Math.floor(rnd(21, i, y >> 3) * 6)]), x % 2 ? 0.8 : 1.05));
};
const craftTop: Px = (x, y) => {
  if (x === 0 || y === 0 || x === 15 || y === 15) return o(hex('#5d4022'));
  if ([5, 10].includes(x) || [5, 10].includes(y)) return o(hex('#6f4e2b'));
  return planks('#c39a5e')(x, y);
};
const craftSide: Px = (x, y) => {
  if (y < 3) return o(hex(y === 2 ? '#5d4022' : '#c39a5e'));
  if (x >= 3 && x <= 4 && y > 5 && y < 13) return o(hex('#5d4022'));
  if (x >= 2 && x <= 5 && y > 4 && y < 8) return o(hex('#a9adb0'));
  if (x >= 9 && x <= 13 && y > 5 && y < 9) return o(hex((x + y) % 2 ? '#a9adb0' : '#84888b'));
  if (x === 11 && y >= 9 && y < 13) return o(hex('#5d4022'));
  return planks('#a67c48')(x, y);
};
const furnaceFront: Px = (x, y) => {
  if (x > 3 && x < 12 && y > 8 && y < 14) return o(hex(y > 11 && (x + y) % 3 ? '#ef8a2b' : '#1d1c1b'));
  if (x > 3 && x < 12 && y > 2 && y < 6) return o(hex(y === 4 ? '#2a2928' : '#5c5c5c'));
  return slabStone('#828282')(x, y);
};
const chest = (front: boolean): Px => (x, y) => {
  if (front && x > 6 && x < 9 && y > 4 && y < 9) return o(hex(y === 5 ? '#eef0f0' : '#b9bdbf'));
  if (x === 0 || x === 15 || y === 0 || y === 15 || y === 6) return o(hex('#4b3115'));
  return planks('#a8752f')(x, y);
};
const pumpkin = (face: boolean): Px => (x, y) => {
  // A plain carved lantern: two square windows over a wide slot.
  if (face) {
    if (y > 4 && y < 8 && ((x > 2 && x < 6) || (x > 9 && x < 13))) return o(hex('#5a2c07'));
    if (y > 9 && y < 13 && x > 3 && x < 12 && !(y === 12 && x % 3 === 0)) return o(hex('#5a2c07'));
  }
  return o(mul(hex('#d9822b'), x % 5 === 0 ? 0.76 : 0.92 + rnd(4, x, y) * 0.14));
};
const melon: Px = (x, y) => o(mul(hex(x % 5 < 2 ? '#577f24' : '#89ae3a'), 0.92 + rnd(3, x, y) * 0.16));
const hay = (end: boolean): Px => (x, y) => {
  if (!end && (y === 3 || y === 12)) return o(hex('#8c3a22'));
  const d = Math.floor(Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)));
  return o(mul(hex('#cda81f'), end ? (d % 2 ? 0.8 : 1.04) : 0.78 + rnd(5, x, y >> 2) * 0.34));
};
const tnt: Px = (x, y) => {
  if (y > 4 && y < 11) return o(hex(y > 6 && y < 9 && x > 1 && x < 14 && x % 4 !== 1 ? '#3a3a3a' : '#e9e4da'));
  return o(mul(hex('#c8372b'), x % 4 === 3 ? 0.66 : 1));
};
const tntTop: Px = (x, y) => o((x >> 2) % 2 === (y >> 2) % 2 ? hex('#c8372b') : hex('#a52c22'));
const glow: Px = (x, y) => o(mix(hex('#8a5a2a'), hex('#ffe39a'), Math.min(1, rnd(17, x >> 1, y >> 1) * 0.9 + rnd(18, x, y) * 0.35)));
const seaLantern: Px = (x, y) => {
  const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
  return o(mul(hex(d > 7 ? '#8fb5ad' : d > 4 ? '#c8ded6' : '#eef8f3'), 0.95 + rnd(3, x, y) * 0.08));
};
const torch: Px = (x, y) => o(hex(y < 8 ? (y < 7 ? '#ffd65c' : '#ff9a2e') : x % 2 ? '#7a5a33' : '#94703f'));
const lantern: Px = (x, y) => o(y > 8 && y < 14 && x > 6 && x < 10 ? hex('#ffc65a') : mul(hex('#4a5160'), 0.9 + rnd(4, x, y) * 0.2));
const door = (c: string, top: boolean): Px => (x, y) => {
  const b = hex(c), e = x === 0 || x === 15 || (top ? y === 0 : y === 15);
  if (top && y > 2 && y < 10 && ((x > 2 && x < 7) || (x > 8 && x < 13))) return [0, 0, 0, 0];
  if (!top && (y === 2 || y === 12) && x > 2 && x < 13) return o(mul(b, 0.62));
  if (!top && (x === 3 || x === 12) && y > 2 && y < 12) return o(mul(b, 0.62));
  if (top && y > 12 && x > 11 && x < 14) return o(hex('#3c3a37'));
  return o(mul(b, e ? 0.66 : 0.92 + rnd(6, x, y >> 2) * 0.14));
};
const trapdoor = (c: string): Px => (x, y) => {
  const e = x < 2 || x > 13 || y < 2 || y > 13 || x === 7 || x === 8 || y === 7 || y === 8;
  return e ? o(mul(hex(c), 0.8 + rnd(5, x, y) * 0.16)) : [0, 0, 0, 0];
};
const ladder: Px = (x, y) => {
  if (x === 2 || x === 3 || x === 12 || x === 13) return o(mul(hex('#a47c48'), x % 2 ? 0.75 : 1));
  return y % 4 === 1 || y % 4 === 2 ? o(mul(hex('#a47c48'), y % 4 === 2 ? 0.7 : 1.05)) : [0, 0, 0, 0];
};
const prismarine: Px = (x, y) => o(mix(hex('#4f8f84'), hex('#8cc4b4'), rnd(7, x >> 1, y >> 1) * 0.7 + rnd(8, x, y) * 0.3));

export const WOODS: Record<string, { name: string; plank: string; bark: string; leaf: string }> = {
  oak: { name: 'Oak', plank: '#b5935a', bark: '#6e5735', leaf: '#4c8a2c' },
  spruce: { name: 'Spruce', plank: '#7a5a34', bark: '#3f2b17', leaf: '#3f6b43' },
  birch: { name: 'Birch', plank: '#cbb97f', bark: '#dedcd2', leaf: '#74a04a' },
  jungle: { name: 'Jungle', plank: '#a97b57', bark: '#5a481c', leaf: '#3a9a1f' },
  acacia: { name: 'Acacia', plank: '#b26136', bark: '#6b635a', leaf: '#6f9a2b' },
  dark_oak: { name: 'Dark oak', plank: '#4a3219', bark: '#372815', leaf: '#3c7421' },
  cherry: { name: 'Cherry', plank: '#e3b5ac', bark: '#38222c', leaf: '#e9a5c6' },
  mangrove: { name: 'Mangrove', plank: '#7b3a35', bark: '#564830', leaf: '#5f8f28' },
};
export const DYES: [string, string, string, string, string][] = [
  // id, name, wool, concrete, terracotta
  ['white', 'White', '#eceff0', '#d3d8d9', '#d3b4a3'], ['light_gray', 'Light gray', '#8f8f87', '#7f7f75', '#896d64'],
  ['gray', 'Gray', '#42484b', '#383b3f', '#3c2d26'], ['black', 'Black', '#19191d', '#0c0d11', '#271912'],
  ['brown', 'Brown', '#76492a', '#623d21', '#4f3526'], ['red', 'Red', '#a52a25', '#902323', '#903f31'],
  ['orange', 'Orange', '#f0780f', '#e06205', '#a35528'], ['yellow', 'Yellow', '#f9c827', '#f0b015', '#bb8625'],
  ['lime', 'Lime', '#72ba1b', '#60aa1b', '#697737'], ['green', 'Green', '#566f1d', '#4a5c26', '#4d542c'],
  ['cyan', 'Cyan', '#168b92', '#177889', '#585c5d'], ['light_blue', 'Light blue', '#3cb0da', '#2589c7', '#726d8b'],
  ['blue', 'Blue', '#373b9f', '#2f3190', '#4b3d5d'], ['purple', 'Purple', '#7b2bae', '#66229e', '#774858'],
  ['magenta', 'Magenta', '#bf47b5', '#ab33a1', '#97596e'], ['pink', 'Pink', '#ef8fae', '#d66790', '#a35050'],
];

const T: Record<string, Px> = {
  stone: noise('#7f7f7f', 0.16), granite: noise('#99695a', 0.26), diorite: noise('#c2c2c4', 0.26), andesite: noise('#888a88', 0.2),
  deepslate: (x, y) => o(mul(hex('#515156'), 0.84 + rnd(3, x >> 2, y) * 0.28)), tuff: noise('#6d6e67', 0.2), calcite: noise('#dfe0dc', 0.08),
  dirt: noise('#86603f', 0.26), grass_top: noise('#6aa644', 0.22), grass_side: grassSide, snow_side: snowSide, snow: noise('#f2f7f8', 0.05),
  sand: noise('#dbcf9f', 0.1), red_sand: noise('#be6721', 0.12), gravel: noise('#837f7d', 0.36), clay: noise('#a0a6b3', 0.08),
  ice: (x, y) => o(mul(hex('#91b5f2'), (x + y * 2) % 11 < 1 ? 1.12 : 0.97 + rnd(3, x, y) * 0.05)),
  moss: noise('#596d2d', 0.24), podzol: noise('#5b3f18', 0.3), obsidian: (x, y) => o(mix(hex('#110d1a'), hex('#4a3570'), rnd(31, x >> 1, y >> 1) ** 3)),
  netherrack: noise('#6b2c2b', 0.36), end_stone: noise('#dcdea0', 0.16), blackstone: noise('#2b2529', 0.34), basalt: bark('#55555a'),
  cobblestone: cobble('#8a8a8a'), mossy_cobblestone: cobble('#8a8a8a', '#6d8443'), cobbled_deepslate: cobble('#57575c'),
  stone_bricks: bricks('#828282', '#5b5b5b', 16, 8, 0.12), mossy_stone_bricks: (x, y) => (rnd(77, x >> 1, y >> 1) > 0.62 ? noise('#6d8443', 0.2)(x, y) : bricks('#828282', '#5b5b5b', 16, 8, 0.12)(x, y)),
  deepslate_bricks: bricks('#4b4b50', '#2c2c30', 8, 8), bricks: bricks('#9c5a48', '#a89a92'), nether_bricks: bricks('#33191d', '#1d0d10'),
  mud_bricks: bricks('#8d6b52', '#6a4f3c'), end_stone_bricks: bricks('#dfe2a6', '#b5b77c', 8, 4), blackstone_bricks: bricks('#332c33', '#1b171b', 8, 8),
  prismarine_bricks: bricks('#67a99c', '#467f74', 8, 8), dark_prismarine: bricks('#355d50', '#25443a', 4, 4), prismarine,
  smooth_stone: slabStone('#a2a2a2'), quartz: slabStone('#ece7df'), sandstone_top: noise('#e0d6aa', 0.06),
  sandstone: (x, y) => o(mul(hex(y < 3 || y === 9 ? '#c9b97f' : '#dbcd97'), 0.96 + rnd(4, x, y) * 0.06)),
  red_sandstone: (x, y) => o(mul(hex(y < 3 || y === 9 ? '#a04f15' : '#bb6120'), 0.96 + rnd(4, x, y) * 0.06)), red_sandstone_top: noise('#bf6722', 0.08),
  coal_ore: ore('#2c2c2c'), iron_ore: ore('#d8ac90'), copper_ore: ore('#d17a4e'), gold_ore: ore('#f2ce45'), redstone_ore: ore('#d8221a'), lapis_ore: ore('#2f57b8'), diamond_ore: ore('#57dcd8'), emerald_ore: ore('#22c55a'),
  coal_block: metal('#1c1c1e'), iron_block: metal('#d9d9d9'), copper_block: metal('#c26b4e'), gold_block: metal('#f4cc35'), redstone_block: metal('#b01c0c'), lapis_block: metal('#22479c'), diamond_block: metal('#64e0da'), emerald_block: metal('#2ecb5c'), netherite_block: metal('#443e41'), amethyst: metal('#8763c0'),
  bookshelf: shelf, craft_top: craftTop, craft_side: craftSide, furnace_front: furnaceFront, furnace_side: slabStone('#828282'),
  chest_front: chest(true), chest_side: chest(false), pumpkin_front: pumpkin(true), pumpkin_side: pumpkin(false), melon,
  hay_end: hay(true), hay_side: hay(false), tnt, tnt_top: tntTop, glowstone: glow, sea_lantern: seaLantern, torch, lantern, ladder,
  iron_door_l: door('#c9cbcb', false), iron_door_u: door('#c9cbcb', true), iron_bars: (x, y) => (x % 4 < 2 || y === 0 || y === 15 ? o(hex(x % 4 ? '#85898c' : '#a4a8ab')) : [0, 0, 0, 0]),
  glass: glass('#cfe6ea', 0), pane_top: noise('#8fc3cf', 0.08), terracotta: noise('#985e43', 0.06), honeycomb: bricks('#e0931f', '#b86d10', 4, 4), slime: glass('#73b85d', 190),
};
for (const [id, w] of Object.entries(WOODS)) {
  T[id + '_planks'] = planks(w.plank);
  T[id + '_log'] = id === 'birch' ? birchBark : bark(w.bark);
  T[id + '_log_top'] = rings(w.plank, w.bark);
  T[id + '_leaves'] = leaves(w.leaf);
  T[id + '_door_l'] = door(w.plank, false);
  T[id + '_door_u'] = door(w.plank, true);
  T[id + '_trapdoor'] = trapdoor(w.plank);
}
for (const [id, , w, c, t] of DYES) {
  T[id + '_wool'] = wool(w);
  T[id + '_concrete'] = noise(c, 0.035);
  T[id + '_terracotta'] = noise(t, 0.07);
  T[id + '_glass'] = glass(w, 120);
  T[id + '_pane_top'] = noise(w, 0.08);
}
// Redstone, liquids, beds and farm blocks.
const dustDot = hex('#d41408');
const T2: Record<string, Px> = {
  piston_face: (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? o(hex('#7a5c36')) : planks('#b5935a')(x, y)),
  sticky_face: (x, y) => (Math.hypot(x - 7.5, y - 7.5) < 5.6 ? o(mul(hex('#74bf5a'), 0.85 + rnd(5, x, y) * 0.25)) : T2.piston_face(x, y)),
  piston_back: slabStone('#8a8a8a'),
  piston_side: (x, y) => (y < 4 ? planks('#b5935a')(x, y) : cobble('#8a8a8a')(x, y)),
  sticky_side: (x, y) => (y < 4 ? o(mul(hex(y < 2 ? '#74bf5a' : '#b5935a'), 0.92 + rnd(5, x, y) * 0.14)) : cobble('#8a8a8a')(x, y)),
  observer_front: (x, y) => (y > 4 && y < 11 && (x < 6 || x > 9) && x > 1 && x < 14 ? o(hex('#2b2b2b')) : slabStone('#6f6f6f')(x, y)),
  observer_back: (x, y) => (Math.abs(x - 7.5) < 2 && Math.abs(y - 7.5) < 2 ? o(dustDot) : slabStone('#6f6f6f')(x, y)),
  observer_side: (x, y) => (Math.abs(x - 7.5) < 1 + Math.abs(y - 3) / 3 && y > 2 && y < 9 ? o(hex('#c9c9c9')) : slabStone('#6f6f6f')(x, y)),
  redstone_torch: (x, y) => o(hex(y < 9 ? (y < 7 ? '#ff3b25' : '#c01408') : x % 2 ? '#7a5a33' : '#94703f')),
  comparator: (x, y) => {
    const t = (a: number, b: number) => Math.hypot(x - a, y - b) < 1.7;
    return t(4, 11) || t(11, 11) || t(7.5, 3) ? o(dustDot) : x + 0.5 > 4 && x < 12 && y > 4 && y < 9 && Math.abs(x - 7.5) < (y - 3) ? o(hex('#8d8d8d')) : slabStone('#c3c3c3')(x, y);
  },
  lever: (x, y) => o(mul(hex(y < 6 ? '#8f6b3d' : '#777777'), 0.9 + rnd(4, x, y) * 0.2)),
  hopper: slabStone('#4b4d52'), hopper_top: (x, y) => (Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) > 5 ? o(hex('#5a5c62')) : o(hex(Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) > 3 ? '#3a3c40' : '#1b1c1e'))),
  water: (x, y) => o(mix(hex('#2f62d8'), hex('#5b8cf0'), rnd(6, x >> 2, y) * 0.8), 190),
  lava: (x, y) => o(mix(hex('#d4480a'), hex('#ffc23a'), rnd(6, x >> 1, y >> 1) ** 1.6)),
  honey: glass('#f0a21c', 215), farmland: (x, y) => o(mul(hex('#5a3a20'), x % 4 === 0 ? 0.68 : 0.92 + rnd(4, x, y) * 0.2)),
  carrots: (x, y) => { const c = x % 5; if (y < 5 + Math.floor(rnd(3, x, 1) * 5) || c === 4) return [0, 0, 0, 0]; return y > 12 && c === 1 ? o(hex('#f08a24')) : rnd(9, x, y) > 0.32 ? o(mul(hex('#3f9a2b'), 0.75 + rnd(2, x, y) * 0.5)) : [0, 0, 0, 0]; },
  carrots_top: (x, y) => ((x % 5 === 2 && y % 5 === 2) ? o(hex('#f08a24')) : rnd(9, x, y) > 0.45 ? o(mul(hex('#3f9a2b'), 0.75 + rnd(2, x, y) * 0.5)) : [0, 0, 0, 0]),
  composter: (x, y) => (x % 4 === 3 || y === 0 || y === 15 ? o(hex('#5f3f20')) : o(mul(hex('#8f6235'), 0.92 + rnd(3, x, y) * 0.14))),
  composter_top: (x, y) => (Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) > 5.6 ? o(hex('#8f6235')) : noise('#4b3a1e', 0.4)(x, y)),
  fletching_top: (x, y) => (Math.abs(x - y) < 1 && x > 2 && x < 13 ? o(hex('#6b4a28')) : x > 9 && y > 9 && x < 14 && y < 14 ? o(hex('#efefef')) : planks('#cbb97f')(x, y)),
  fletching_side: (x, y) => (y < 3 ? o(hex('#cbb97f')) : (x + y) % 6 === 0 && y < 13 ? o(hex('#6b4a28')) : planks('#b9a56b')(x, y)),
  target: (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return o(hex(d < 2 || (d > 4 && d < 6) ? '#d5402f' : '#efe6d8')); },
  redstone_lamp: (x, y) => o(mix(hex('#6a3b1c'), hex('#e8b46a'), Math.max(0, 1 - Math.hypot(x - 7.5, y - 7.5) / 8) * 0.8 + rnd(4, x >> 1, y >> 1) * 0.2)),
  sign: (x, y) => (y % 4 === 1 && x > 2 && x < 13 ? o(hex('#6f5630')) : planks('#b5935a')(x, y)),
  rail: (x, y) => (x === 3 || x === 12 ? o(hex('#a9adb0')) : y % 4 === 1 && x > 1 && x < 14 ? o(hex('#7a5a33')) : [0, 0, 0, 0]),
  ender_chest: (x, y) => (x === 0 || x === 15 || y === 0 || y === 15 || y === 6 ? o(hex('#1a2326')) : x > 6 && x < 9 && y > 4 && y < 9 ? o(hex('#7fd6b0')) : noise('#2b3b3f', 0.2)(x, y)),
  enchant_side: (x, y) => (y < 4 ? o(hex('#0f0c16')) : T.obsidian(x, y)), enchant_top: (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return o(hex(d > 6 ? '#64e0da' : d > 3 ? '#a02a2a' : '#0f0c16')); },
  anvil: (x, y) => o(mul(hex('#48494d'), y > 5 && y < 11 && (x < 3 || x > 12) ? 0.5 : 0.92 + rnd(3, x, y) * 0.14)), jukebox_top: (x, y) => (x > 2 && x < 13 && (y === 7 || y === 8) ? o(hex('#1d120b')) : planks('#8a5a3c')(x, y)), jukebox: (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? o(hex('#5a3826')) : noise('#7a4c33', 0.2)(x, y)),
  beacon: (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return o(hex(d > 7 ? '#d8eef0' : d < 4 ? '#8ff3ee' : '#a9cdd2')); },
  nether_portal: (x, y) => o(mix(hex('#4a0f9c'), hex('#a95cf0'), rnd(7, x >> 1, (y + x) >> 1)), 200), magma: (x, y) => o(mix(hex('#3a1d14'), hex('#f07a1e'), rnd(23, x >> 1, y >> 1) ** 3)),
  shulker: (x, y) => o(mul(hex('#8f6a8f'), y === 7 || y === 8 || x === 0 || x === 15 ? 0.72 : 0.95 + rnd(4, x, y) * 0.1)), shulker_top: (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return o(mul(hex('#8f6a8f'), d > 7 || (d > 3 && d < 5) ? 0.75 : 1)); },
  soul_sand: noise('#4f3b2e', 0.4), scaffold: (x, y) => (x < 2 || x > 13 || y < 2 || (x + y) % 8 === 0 ? o(mul(hex('#c9a75c'), 0.85 + rnd(4, x, y) * 0.2)) : [0, 0, 0, 0]),
  scaffold_top: (x, y) => (x < 2 || x > 13 || y < 2 || y > 13 || x === y || x + y === 15 ? o(hex('#c9a75c')) : o(hex('#e2cc8d'))),
  path_top: noise('#94793f', 0.16), path_side: (x, y) => (y < 3 ? noise('#94793f', 0.16)(x, y) : noise('#86603f', 0.24)(x, y)),
  copper_bulb: (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return o(d > 7 ? hex('#8a4a34') : d > 4 ? mul(hex('#c26b4e'), 0.95 + rnd(3, x, y) * 0.1) : hex(x % 3 === 1 ? '#5b2f22' : '#7c5a3c')); },
  barrel_side: (x, y) => (y === 2 || y === 13 ? o(hex('#55504a')) : planks('#8a6238')(y, x)), barrel_top: (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return d > 7 ? o(hex('#5f4122')) : d < 2 ? o(hex('#2a1d10')) : planks('#a2763f')(x, y); },
  lectern: (x, y) => (y < 4 ? planks('#b5935a')(x, y) : x > 4 && x < 11 ? shelf(x, y) : planks('#9c7a45')(x, y)), lectern_top: (x, y) => (x > 1 && x < 14 && y > 2 && y < 13 ? o(hex(x === 7 || x === 8 ? '#b9ac8c' : y % 3 === 0 && x > 2 && x < 13 ? '#8f8570' : '#efe7cf')) : planks('#b5935a')(x, y)),
  smithing_top: (x, y) => o(mul(hex(x === 0 || y === 0 || x === 15 || y === 15 ? '#2b2c33' : '#3f414c'), 0.95 + rnd(4, x, y) * 0.1)), smithing_side: (x, y) => (y < 4 ? o(hex('#3f414c')) : planks('#5b2f33')(x, y)),
  grindstone: (x, y) => (x < 3 || x > 12 ? planks('#6b4a28')(x, y) : o(mul(hex('#9a9a9a'), 0.85 + rnd(4, x, y) * 0.25))),
  blast_front: (x, y) => (y > 8 && y < 14 && x > 2 && x < 13 ? o(hex((x + y) % 3 ? '#ef8a2b' : '#2a2928')) : y < 3 ? o(hex('#3b3c40')) : slabStone('#6b6c70')(x, y)), blast_side: slabStone('#6b6c70'),
  smoker_front: (x, y) => (y > 7 && y < 14 && x > 3 && x < 12 ? o(hex(y > 11 ? '#ef8a2b' : '#1d1c1b')) : x < 2 || x > 13 ? bark('#6e5735')(x, y) : slabStone('#7a7468')(x, y)), smoker_side: (x, y) => (x < 2 || x > 13 ? bark('#6e5735')(x, y) : slabStone('#7a7468')(x, y)),
  loom_side: (x, y) => (y > 4 && y < 12 && x > 2 && x < 13 ? o(hex(x % 2 ? '#e8e2d2' : '#c7bda5')) : planks('#a98a5b')(x, y)), loom_top: (x, y) => (y % 3 === 0 ? o(hex('#e8e2d2')) : planks('#a98a5b')(x, y)),
  carto_top: (x, y) => (x > 1 && x < 14 && y > 1 && y < 14 ? o(hex(rnd(9, x >> 1, y >> 1) > 0.6 ? '#8fb27a' : rnd(9, x >> 1, y >> 1) > 0.35 ? '#7ea6c4' : '#e9dcb6')) : o(hex('#4a3219'))), carto_side: (x, y) => (y < 3 ? o(hex('#e9dcb6')) : planks('#4a3219')(x, y)),
  cutter_top: (x, y) => (y === 7 || y === 8 ? o(hex(x % 2 ? '#d9dcde' : '#9aa0a3')) : slabStone('#8a8a8a')(x, y)), cauldron: (x, y) => o(mul(hex('#3f4045'), y < 3 ? 1.25 : 0.95 + rnd(4, x, y) * 0.12)), cauldron_top: (x, y) => o(hex(Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) > 5.6 ? '#55565c' : '#222327')),
  brewing: (x, y) => (Math.abs(x - 7.5) < 1 ? o(hex('#f0b93a')) : y > 8 && (Math.abs(x - 3) < 2 || Math.abs(x - 12) < 2) ? o(hex(y > 11 ? '#c4478f' : '#cfe0e6')) : y > 14 ? o(hex('#6d6d6d')) : [0, 0, 0, 0]),
  dispenser_front: (x, y) => (Math.hypot(x - 7.5, y - 7.5) < 3.4 ? o(hex('#1f1f1f')) : slabStone('#828282')(x, y)),
};
for (let d = 1; d <= 4; d++) T2['repeater_' + d] = (x, y) => {
  // An arrow, a fixed torch at the front and a sliding torch that shows the delay.
  if (Math.abs(x - 7.5) < 1.6 && (Math.abs(y - 2.5) < 1.6 || Math.abs(y - (4.5 + d * 2)) < 1.1)) return o(hex('#ff2d1a'));
  if (x < 2 + 0 || x > 13) return o(hex('#a9a9a9'));
  return y >= 13 && x >= 3 && x < 3 + d * 3 - 1 && (x - 3) % 3 < 2 ? o(hex('#222222')) : x === 7 || x === 8 ? o(hex('#8c1a10')) : slabStone('#c3c3c3')(x, y);
};
for (let m = 0; m < 16; m++) T2['dust_' + m] = (x, y) => {
  const cx = x > 5 && x < 10, cy = y > 5 && y < 10, k = o(mul(dustDot, 0.72 + rnd(8, x, y) * 0.4)), a = m || 15;
  if (cx && cy) return k;
  const mx = x > 6 && x < 9, my = y > 6 && y < 9;
  if ((mx && ((a & 1 && y < 8) || (a & 4 && y > 7))) || (my && ((a & 2 && x > 7) || (a & 8 && x < 8)))) return m || (y > 3 && y < 12 && x > 3 && x < 12) ? k : [0, 0, 0, 0];
  return [0, 0, 0, 0];
};
export const BEDS: [string, string, string][] = [['red', 'Red', '#a52a25'], ['white', 'White', '#eceff0'], ['blue', 'Blue', '#373b9f'], ['yellow', 'Yellow', '#f9c827']];
for (const [id, , c] of BEDS) {
  T2[id + '_bed_foot'] = wool(c);
  T2[id + '_bed_head'] = (x, y) => (y > 0 && y < 7 && x > 0 && x < 15 ? o(mul(hex('#f4f4f0'), y === 6 || x === 1 || x === 14 ? 0.86 : 1)) : wool(c)(x, y));
  T2[id + '_bed_side'] = (x, y) => (y > 12 ? planks('#b5935a')(x, y) : wool(c)(x, y));
}
Object.assign(T, T2);
// Four turns of every picture that has a direction: the plain name points up, then _e right, _s down, _w left.
for (const k of Object.keys(T2)) if (/^(piston_side|sticky_side|observer_side|comparator|repeater_\d|rail|.*_bed_(head|foot))$/.test(k)) {
  const f = T2[k]; T[k + '_e'] = (x, y) => f(y, 15 - x); T[k + '_s'] = (x, y) => f(15 - x, 15 - y); T[k + '_w'] = (x, y) => f(15 - y, x);
}
// Turned versions, for logs lying on their side.
for (const k of Object.keys(T)) if (/_log$|^basalt$|^hay_side$/.test(k)) { const f = T[k]; T[k + '_r'] = (x, y) => f(y, x); }

export const TEXTURE_NAMES = Object.keys(T);
const TILE = 32, COLS = 16, PAD = 8;
export const ATLAS_W = TILE * COLS;
export const ATLAS_H = 2 ** Math.ceil(Math.log2(Math.ceil(TEXTURE_NAMES.length / COLS) * TILE));
const slot = new Map(TEXTURE_NAMES.map((n, i) => [n, i]));

/** Top-left pixel of a texture's 16x16 area in the atlas. */
export function texPos(name: string): [number, number] {
  const i = slot.get(name);
  if (i === undefined) throw new Error('No texture ' + name);
  return [(i % COLS) * TILE + PAD, Math.floor(i / COLS) * TILE + PAD];
}

let atlas: HTMLCanvasElement | null = null;
export function getAtlas(): HTMLCanvasElement {
  if (atlas) return atlas;
  const c = document.createElement('canvas');
  c.width = ATLAS_W; c.height = ATLAS_H;
  const ctx = c.getContext('2d')!;
  for (const n of TEXTURE_NAMES) {
    const img = ctx.createImageData(TILE, TILE), f = T[n];
    // The texture repeats into its padding, so nothing bleeds in when seen from far away.
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const p = f((x + 16 - PAD) & 15, (y + 16 - PAD) & 15);
      img.data.set([p[0], p[1], p[2], p[3]].map((v) => Math.max(0, Math.min(255, Math.round(v)))), (y * TILE + x) * 4);
    }
    const [px, py] = texPos(n);
    ctx.putImageData(img, px - PAD, py - PAD);
  }
  return (atlas = c);
}
