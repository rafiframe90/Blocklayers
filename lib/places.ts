import { AUTO, HAND, type ItemRow } from './itemdata';
import type { Vec } from './build';

// The shape of the storage base. The building and the item list both use these numbers.
// Every hall is described the same way: u is the distance from the middle, v is left (-) or right (+) as you walk out.
export const T = { size: 105, height: 78, mid: 52, base: 12, pitch: 7, floors: 5, run: 33, first: 15, wall: 6 };
export const HALLS = [
  { key: 'N', name: 'Nether hall' }, { key: 'E', name: 'Ocean hall' }, { key: 'S', name: 'Forest hall' }, { key: 'W', name: 'End hall' },
] as const;
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
/** Hall number (0 north, 1 east, 2 south, 3 west) and u, v to x and z. */
export function at(a: number, u: number, v: number): [number, number] {
  const d = DIR[a & 3], c = DIR[(a + 1) & 3];
  return [T.mid + d[0] * u + c[0] * v, T.mid + d[1] * u + c[1] * v];
}
const FLOOR_NAME = ['Ores, redstone, tools and food', 'Loot, nature and wood', 'Wood and stone', 'Stone, copper and colours', 'Colours'];
export const floorName = (f: number) => FLOOR_NAME[f - 1];
export const floorY = (f: number) => T.base + (f - 1) * T.pitch;
export const PER_FLOOR = T.run * 8;
export interface Place { item: ItemRow; code: string; floor: number; hall: number; side: 'L' | 'R'; n: number; how: 'auto' | 'rare' | 'hand'; fill: number; pos: Vec; bulk?: string }

/** Items worth having in very large amounts. The bulk halls are under the Nether and Ocean halls. */
export const BULK = ['cobblestone', 'cobbled_deepslate', 'stone', 'dirt', 'sand', 'gravel', 'netherrack', 'andesite', 'diorite', 'granite', 'tuff', 'deepslate', 'blackstone', 'basalt', 'end_stone', 'obsidian', 'oak_log', 'spruce_log', 'birch_log', 'dark_oak_log', 'jungle_log', 'acacia_log', 'cherry_log', 'mangrove_log', 'pale_oak_log', 'bamboo', 'oak_planks', 'stick', 'glass', 'clay', 'moss_block', 'white_wool', 'iron_ingot', 'gold_ingot', 'copper_ingot', 'coal', 'charcoal', 'redstone', 'lapis_lazuli', 'emerald', 'gunpowder', 'bone', 'string', 'rotten_flesh', 'arrow', 'slime_ball', 'leather', 'feather', 'sugar_cane', 'kelp', 'cactus', 'wheat', 'carrot', 'potato', 'pumpkin', 'melon_slice', 'bread', 'bone_meal', 'paper', 'soul_sand', 'red_sand', 'sandstone', 'snowball', 'egg'];
export const bulkPlace = (i: number) => { const hall = Math.floor(i / 32), side = i % 32 < 16 ? 'L' : 'R', n = (i % 16) + 1; return { hall, side, n, u: T.first + (n - 1) * 2, code: `B-${HALLS[hall].key}-${side}${String(n).padStart(2, '0')}` }; };
/** Things you will hardly ever have 41 of. Their places are filled by hand. */
const RARE = /^(dragon_egg|heavy_core|enchanted_golden_apple|beacon|conduit|netherite_block|sniffer_egg|nether_star|creaking_heart|end_crystal|chiseled_soulshale|recovery_compass|lodestone|disc_fragment_5|heart_of_the_sea|ominous_trial_key|trial_key|piglin_head|dragon_head|creeper_head|zombie_head|skeleton_skull|wither_skeleton_skull|.*_sherd|.*_smithing_template|dried_ghast|sponge|wet_sponge)$/;
const two = (n: number) => String(n).padStart(2, '0');

export const PLACES: Place[] = [
  ...AUTO.map((item, i): Place => {
    const floor = Math.floor(i / PER_FLOOR) + 1, w = Math.floor((i % PER_FLOOR) / T.run), hall = w >> 1, side = w % 2 ? 'R' : 'L', n = (i % T.run) + 1, b = BULK.indexOf(item[0]);
    const [x, z] = at(hall, T.first + n - 1, (side === 'L' ? -1 : 1) * (T.wall - 1)), rare = RARE.test(item[0]);
    return { item, floor, hall, side, n, code: `${floor}-${HALLS[hall].key}-${side}${two(n)}`, how: rare ? 'rare' : 'auto', fill: rare ? 0 : item[2] === 16 ? 10 : 41, pos: [x, floorY(floor) + 2, z], bulk: b < 0 ? undefined : bulkPlace(b).code };
  }),
  ...HAND.map((item, i): Place => {
    // Three rows of barrels on each wall, under the Forest and End halls.
    const w = Math.floor(i / 66), hall = 2 + (w >> 1), side = w % 2 ? 'R' : 'L', j = i % 66, n = Math.floor(j / 3) + 1, row = j % 3;
    const [x, z] = at(hall, T.first + n - 1, (side === 'L' ? -1 : 1) * (T.wall - 2));
    return { item, floor: 0, hall, side, n, code: `B-${HALLS[hall].key}-${side}${two(n)}-${'ABC'[row]}`, how: 'hand', fill: 0, pos: [x, 3 - row, z] };
  }),
];
