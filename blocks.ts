import { DYES, WOODS } from './textures';

export type Shape = 'cube' | 'log' | 'front' | 'slab' | 'stairs' | 'fence' | 'pane' | 'carpet' | 'torch' | 'lantern' | 'door' | 'trapdoor' | 'ladder';
export interface Block {
  id: string; name: string; cat: Category; shape: Shape;
  side: string; top: string; bottom: string; front?: string;
  /** You can see through it, so the blocks behind it must be drawn. */
  clear?: boolean;
  /** Needs blending (coloured glass). */
  blend?: boolean;
}
export const CATEGORIES = ['Wood', 'Stone', 'Nature', 'Wool', 'Concrete', 'Terracotta', 'Glass', 'Ores & metals', 'Doors & decor'] as const;
export type Category = (typeof CATEGORIES)[number];

export const BLOCKS: Block[] = [];
const add = (cat: Category, id: string, name: string, shape: Shape, side: string, top = side, bottom = top, extra: Partial<Block> = {}) =>
  BLOCKS.push({ id, name, cat, shape, side, top, bottom, ...extra });

for (const [w, d] of Object.entries(WOODS)) {
  const p = w + '_planks';
  add('Wood', p, `${d.name} planks`, 'cube', p);
  add('Wood', w + '_log', `${d.name} log`, 'log', w + '_log', w + '_log_top');
  add('Wood', w + '_stairs', `${d.name} stairs`, 'stairs', p);
  add('Wood', w + '_slab', `${d.name} slab`, 'slab', p);
  add('Wood', w + '_fence', `${d.name} fence`, 'fence', p, p, p, { clear: true });
  add('Doors & decor', w + '_door', `${d.name} door`, 'door', w + '_door_l', w + '_door_l', w + '_door_l', { front: w + '_door_u', clear: true });
  add('Doors & decor', w + '_trapdoor', `${d.name} trapdoor`, 'trapdoor', w + '_trapdoor', w + '_trapdoor', w + '_trapdoor', { clear: true });
  add('Nature', w + '_leaves', `${d.name} leaves`, 'cube', w + '_leaves', w + '_leaves', w + '_leaves', { clear: true });
}
// [id, name, has stairs and slab, top texture]
const stones: [string, string, boolean, string?][] = [
  ['stone', 'Stone', true], ['cobblestone', 'Cobblestone', true], ['mossy_cobblestone', 'Mossy cobblestone', true], ['stone_bricks', 'Stone bricks', true],
  ['mossy_stone_bricks', 'Mossy stone bricks', true], ['smooth_stone', 'Smooth stone', false], ['bricks', 'Bricks', true], ['granite', 'Granite', true], ['diorite', 'Diorite', true],
  ['andesite', 'Andesite', true], ['deepslate', 'Deepslate', false], ['cobbled_deepslate', 'Cobbled deepslate', true], ['deepslate_bricks', 'Deepslate bricks', true], ['tuff', 'Tuff', true], ['calcite', 'Calcite', false],
  ['sandstone', 'Sandstone', true, 'sandstone_top'], ['red_sandstone', 'Red sandstone', true, 'red_sandstone_top'], ['quartz', 'Quartz block', true], ['mud_bricks', 'Mud bricks', true],
  ['prismarine', 'Prismarine', true], ['prismarine_bricks', 'Prismarine bricks', true], ['dark_prismarine', 'Dark prismarine', true],
  ['nether_bricks', 'Nether bricks', true], ['blackstone', 'Blackstone', true], ['blackstone_bricks', 'Polished blackstone bricks', true], ['end_stone_bricks', 'End stone bricks', true],
];
const single = (n: string) => n.replace(/ block$/, '').replace(/bricks$/, 'brick').replace(/^Bricks$/, 'Brick');
for (const [id, name, cut, top] of stones) {
  add('Stone', id, name, 'cube', id, top);
  if (cut) { add('Stone', id + '_stairs', single(name) + ' stairs', 'stairs', id, top); add('Stone', id + '_slab', single(name) + ' slab', 'slab', id, top); }
}
add('Stone', 'smooth_stone_slab', 'Smooth stone slab', 'slab', 'smooth_stone');
add('Stone', 'basalt', 'Basalt', 'log', 'basalt', 'blackstone');
add('Stone', 'obsidian', 'Obsidian', 'cube', 'obsidian');
add('Stone', 'netherrack', 'Netherrack', 'cube', 'netherrack');
add('Stone', 'end_stone', 'End stone', 'cube', 'end_stone');

add('Nature', 'grass_block', 'Grass block', 'cube', 'grass_side', 'grass_top', 'dirt');
add('Nature', 'snowy_grass', 'Snowy grass block', 'cube', 'snow_side', 'snow', 'dirt');
for (const [id, n] of [['dirt', 'Dirt'], ['podzol', 'Podzol'], ['moss', 'Moss block'], ['sand', 'Sand'], ['red_sand', 'Red sand'], ['gravel', 'Gravel'], ['clay', 'Clay'], ['snow', 'Snow block'], ['ice', 'Packed ice'], ['melon', 'Melon'], ['honeycomb', 'Honeycomb block']])
  add('Nature', id, n, 'cube', id);
add('Nature', 'hay', 'Hay bale', 'log', 'hay_side', 'hay_end');
add('Nature', 'pumpkin', 'Carved pumpkin', 'front', 'pumpkin_side', 'pumpkin_side', 'pumpkin_side', { front: 'pumpkin_front' });

add('Glass', 'glass', 'Glass', 'cube', 'glass', 'glass', 'glass', { clear: true });
add('Glass', 'glass_pane', 'Glass pane', 'pane', 'glass', 'pane_top', 'pane_top', { clear: true });
add('Terracotta', 'terracotta', 'Terracotta', 'cube', 'terracotta');
for (const [id, n] of DYES) {
  add('Wool', id + '_wool', `${n} wool`, 'cube', id + '_wool');
  add('Concrete', id + '_concrete', `${n} concrete`, 'cube', id + '_concrete');
  add('Terracotta', id + '_terracotta', `${n} terracotta`, 'cube', id + '_terracotta');
  const g = id + '_glass';
  add('Glass', g, `${n} glass`, 'cube', g, g, g, { clear: true, blend: true });
}
for (const [id, n] of DYES) add('Wool', id + '_carpet', `${n} carpet`, 'carpet', id + '_wool');
for (const [id, n] of DYES) { const g = id + '_glass'; add('Glass', g + '_pane', `${n} glass pane`, 'pane', g, id + '_pane_top', id + '_pane_top', { clear: true, blend: true }); }
for (const m of ['coal', 'iron', 'copper', 'gold', 'redstone', 'lapis', 'diamond', 'emerald']) {
  const N = m[0].toUpperCase() + m.slice(1);
  add('Ores & metals', m + '_block', `${N} block`, 'cube', m + '_block');
  add('Ores & metals', m + '_ore', `${N} ore`, 'cube', m + '_ore');
}
add('Ores & metals', 'netherite_block', 'Netherite block', 'cube', 'netherite_block');
add('Ores & metals', 'amethyst', 'Amethyst block', 'cube', 'amethyst');

add('Doors & decor', 'iron_door', 'Iron door', 'door', 'iron_door_l', 'iron_door_l', 'iron_door_l', { front: 'iron_door_u', clear: true });
add('Doors & decor', 'iron_bars', 'Iron bars', 'pane', 'iron_bars', 'iron_block', 'iron_block', { clear: true });
add('Doors & decor', 'ladder', 'Ladder', 'ladder', 'ladder', 'ladder', 'ladder', { clear: true });
add('Doors & decor', 'torch', 'Torch', 'torch', 'torch', 'torch', 'torch', { clear: true });
add('Doors & decor', 'lantern', 'Lantern', 'lantern', 'lantern', 'lantern', 'lantern', { clear: true });
add('Doors & decor', 'glowstone', 'Glowstone', 'cube', 'glowstone');
add('Doors & decor', 'sea_lantern', 'Sea lantern', 'cube', 'sea_lantern');
add('Doors & decor', 'bookshelf', 'Bookshelf', 'cube', 'bookshelf', 'oak_planks');
add('Doors & decor', 'crafting_table', 'Crafting table', 'cube', 'craft_side', 'craft_top', 'oak_planks');
add('Doors & decor', 'furnace', 'Furnace', 'front', 'furnace_side', 'furnace_side', 'furnace_side', { front: 'furnace_front' });
add('Doors & decor', 'chest', 'Chest', 'front', 'chest_side', 'chest_side', 'chest_side', { front: 'chest_front' });
add('Doors & decor', 'tnt', 'TNT', 'cube', 'tnt', 'tnt_top');

export const BLOCK = new Map(BLOCKS.map((b) => [b.id, b]));
export const isFull = (b: Block) => (b.shape === 'cube' || b.shape === 'log' || b.shape === 'front') && !b.clear;
/** Blocks that point somewhere. */
export const canTurn = (b: Block) => ['stairs', 'front', 'door', 'ladder', 'trapdoor', 'log'].includes(b.shape);
export const canFlip = (b: Block) => ['stairs', 'slab', 'trapdoor', 'log', 'lantern'].includes(b.shape);
