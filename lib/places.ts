import { AUTO, HAND, type ItemRow } from './itemdata';
import type { Vec } from './build';

// The shape of the storage spiral. The building and the item list both use these numbers.
// The circle has four quarters: 0 north, 1 east, 2 south, 3 west. In each one, u is the distance from the middle and v runs clockwise.
export const T = { size: 211, height: 240, mid: 105, base: 12, pitch: 8, turns: 7, R: 44, reach: 29 };
export const SIDES = [{ key: 'N', name: 'north' }, { key: 'E', name: 'east' }, { key: 'S', name: 'south' }, { key: 'W', name: 'west' }] as const;
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export function at(a: number, u: number, v: number): [number, number] {
  const d = DIR[a & 3], c = DIR[(a + 1) & 3];
  return [T.mid + d[0] * u + c[0] * v, T.mid + d[1] * u + c[1] * v];
}
/** One column of the round wall. Pillars stand where the wall jumps inwards, so the wires of neighbours never touch. */
export interface Col { v: number; u: number; u2: number; pillar: boolean }
export const COLS: Col[] = (() => {
  const half: Col[] = [], ideal = (v: number) => Math.sqrt(T.R * T.R - v * v); let u = T.R;
  for (let v = 0; v <= T.reach; v++) {
    if (v && v < T.reach && u - ideal(v) >= 1.2) { const n = Math.min(u - 1, Math.round(ideal(v + 1) - 0.8)); half.push({ v, u, u2: n, pillar: true }); u = n; } else half.push({ v, u, u2: u, pillar: false });
  }
  return [...half.slice(1).reverse().map((c) => ({ v: -c.v, u: c.u2, u2: c.u, pillar: c.pillar })), ...half];
})();
/** The two pillars in each quarter where the gallery goes up one block. */
export const STEPS = [-1, 1].map((s) => COLS.filter((c) => c.pillar && Math.sign(c.v) === s).sort((a, b) => Math.abs(Math.abs(a.v) - 15) - Math.abs(Math.abs(b.v) - 15))[0].v);
/** Floor height of the gallery in turn t (0 is the first), quarter a, at v. A step counts from the pillar on. */
export const level = (t: number, a: number, v: number) => T.base + t * T.pitch + a * 2 + STEPS.filter((s) => v > s).length;
export const SLOTS = COLS.filter((c) => !c.pillar);
export const PER_SIDE = SLOTS.length, PER_TURN = PER_SIDE * 4;

const TURN_NAME = ['Ores, metals, redstone and tools', 'Tools, food and loot', 'Loot, nature and wood', 'Wood', 'Stone and bricks', 'Stone, copper and colours', 'Colours'];
export const turnName = (t: number) => TURN_NAME[t - 1];
export interface Place { item: ItemRow; code: string; floor: number; side: number; n: number; how: 'auto' | 'rare' | 'hand'; fill: number; pos: Vec; bulk?: string }

/** Items worth having in very large amounts. They are in the north and east half of the cellar. */
export const BULK = ['cobblestone', 'cobbled_deepslate', 'stone', 'dirt', 'sand', 'gravel', 'netherrack', 'andesite', 'diorite', 'granite', 'tuff', 'deepslate', 'blackstone', 'basalt', 'end_stone', 'obsidian', 'oak_log', 'spruce_log', 'birch_log', 'dark_oak_log', 'jungle_log', 'acacia_log', 'cherry_log', 'mangrove_log', 'pale_oak_log', 'bamboo', 'oak_planks', 'stick', 'glass', 'clay', 'moss_block', 'white_wool', 'iron_ingot', 'gold_ingot', 'copper_ingot', 'coal', 'charcoal', 'redstone', 'lapis_lazuli', 'emerald', 'gunpowder', 'bone', 'string', 'rotten_flesh', 'arrow', 'slime_ball', 'leather', 'feather', 'sugar_cane', 'kelp', 'cactus', 'wheat', 'carrot', 'potato', 'pumpkin', 'melon_slice', 'bread', 'bone_meal', 'paper', 'soul_sand', 'red_sand', 'sandstone', 'snowball', 'egg'];
export const bulkPlace = (i: number) => { const side = Math.floor(i / PER_SIDE), n = i % PER_SIDE; return { side, n: n + 1, col: SLOTS[n], code: `C-${SIDES[side].key}-${String(n + 1).padStart(2, '0')}` }; };
/** Things you will hardly ever have 41 of. Their places are filled by hand. */
const RARE = /^(dragon_egg|heavy_core|enchanted_golden_apple|beacon|conduit|netherite_block|sniffer_egg|nether_star|creaking_heart|end_crystal|chiseled_soulshale|recovery_compass|lodestone|disc_fragment_5|heart_of_the_sea|ominous_trial_key|trial_key|piglin_head|dragon_head|creeper_head|zombie_head|skeleton_skull|wither_skeleton_skull|.*_sherd|.*_smithing_template|dried_ghast|sponge|wet_sponge)$/;
const two = (n: number) => String(n).padStart(2, '0');

/** Columns of the cellar shelves, on the south and west side. */
export const SHELF = COLS.filter((c) => !c.pillar && Math.abs(c.v) <= 24);

export const PLACES: Place[] = [
  ...AUTO.map((item, i): Place => {
    const t = Math.floor(i / PER_TURN), side = Math.floor((i % PER_TURN) / PER_SIDE), n = i % PER_SIDE, c = SLOTS[n], b = BULK.indexOf(item[0]);
    const [x, z] = at(side, c.u - 1, c.v), rare = RARE.test(item[0]);
    return { item, floor: t + 1, side, n: n + 1, code: `${t + 1}-${SIDES[side].key}-${two(n + 1)}`, how: rare ? 'rare' : 'auto', fill: rare ? 0 : item[2] === 16 ? 10 : 41, pos: [x, level(t, side, c.v) + 2, z], bulk: b < 0 ? undefined : bulkPlace(b).code };
  }),
  ...HAND.map((item, i): Place => {
    const per = SHELF.length * 4, side = 2 + Math.floor(i / per), j = i % per, n = Math.floor(j / 4), row = j % 4, c = SHELF[n], [x, z] = at(side, c.u - 2, c.v);
    return { item, floor: 0, side, n: n + 1, code: `C-${SIDES[side].key}-${two(n + 1)}-${'ABCD'[row]}`, how: 'hand', fill: 0, pos: [x, 4 - row, z] };
  }),
];
