import { AUTO, HAND, type ItemRow } from './itemdata';
import type { Vec } from './build';

// The shape of the storage tower. The building and the item list both use these numbers.
export const T = { X: 128, Z: 59, base: 12, pitch: 5, floors: 7, run: 48, hubL: 51, hubR: 76, north: 23, south: 35 };
export const RUNS = ['WN', 'WS', 'EN', 'ES'] as const;
const FLOOR_NAME = ['Ores, redstone and tools', 'Food, loot and nature', 'Nature and wood', 'Wood and stone', 'Stone and copper', 'Copper and colours', 'Colours'];
export const floorName = (f: number) => FLOOR_NAME[f - 1];
export interface Place { item: ItemRow; code: string; floor: number; how: 'auto' | 'rare' | 'hand'; fill: number; pos: Vec; bulk?: string }

/** x of place n in a run. Places count from the middle of the building outwards. */
export const runX = (arm: string, n: number) => (arm === 'W' ? T.hubL - n : T.hubR + n);
export const floorY = (f: number) => T.base + (f - 1) * T.pitch;
export const PER_FLOOR = T.run * 4;

/** Things you will hardly ever have 41 of. Their places are filled by hand. */
const RARE = /^(dragon_egg|heavy_core|enchanted_golden_apple|beacon|conduit|netherite_block|sniffer_egg|nether_star|creaking_heart|end_crystal|chiseled_soulshale|recovery_compass|lodestone|disc_fragment_5|heart_of_the_sea|ominous_trial_key|trial_key|piglin_head|dragon_head|creeper_head|zombie_head|skeleton_skull|wither_skeleton_skull|.*_sherd|.*_smithing_template|dried_ghast|sponge|wet_sponge)$/;
/** Items worth having in very large amounts. */
export const BULK = ['cobblestone', 'cobbled_deepslate', 'stone', 'dirt', 'sand', 'gravel', 'netherrack', 'andesite', 'diorite', 'granite', 'tuff', 'deepslate', 'oak_log', 'spruce_log', 'birch_log', 'dark_oak_log', 'jungle_log', 'acacia_log', 'cherry_log', 'mangrove_log', 'iron_ingot', 'gold_ingot', 'copper_ingot', 'coal', 'redstone', 'gunpowder', 'bone', 'string', 'rotten_flesh', 'arrow', 'slime_ball', 'sugar_cane', 'bamboo', 'kelp', 'cactus', 'wheat', 'carrot', 'potato', 'pumpkin', 'melon_slice', 'glass', 'obsidian', 'clay', 'end_stone', 'blackstone', 'basalt', 'white_wool', 'moss_block'];
export const bulkPlace = (i: number) => ({ code: `B-W${i < 24 ? 'N' : 'S'}-${String((i % 24) + 1).padStart(2, '0')}`, x: T.hubL - 2 - (i % 24) * 2, side: i < 24 ? 'N' : 'S' });

export const PLACES: Place[] = [
  ...AUTO.map((item, i): Place => {
    const floor = Math.floor(i / PER_FLOOR) + 1, r = RUNS[Math.floor((i % PER_FLOOR) / T.run)], n = (i % T.run) + 1, b = BULK.indexOf(item[0]);
    return { item, floor, code: `${floor}-${r}-${String(n).padStart(2, '0')}`, how: RARE.test(item[0]) ? 'rare' : 'auto', fill: RARE.test(item[0]) ? 0 : item[2] === 16 ? 10 : 41, pos: [runX(r[0], n), floorY(floor) + 2, r[1] === 'N' ? T.north + 1 : T.south - 1], bulk: b < 0 ? undefined : bulkPlace(b).code };
  }),
  ...HAND.map((item, i): Place => {
    // Three rows of barrels on each side of the east basement hall, filled column by column.
    const side = i < 144 ? 'N' : 'S', j = i % 144, n = Math.floor(j / 3) + 1, row = 3 - (j % 3);
    return { item, floor: 0, code: `B-E${side}-${String(n).padStart(2, '0')}-${'ABC'[3 - row]}`, how: 'hand', fill: 0, pos: [runX('E', n), row, side === 'N' ? T.north + 2 : T.south - 2] };
  }),
];
