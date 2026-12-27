import { BEDS, DYES, WOODS } from './textures';

export type Shape = 'cube' | 'log' | 'front' | 'slab' | 'stairs' | 'fence' | 'pane' | 'carpet' | 'torch' | 'lantern' | 'door' | 'trapdoor' | 'ladder'
  | 'piston' | 'observer' | 'dust' | 'plate' | 'lever' | 'button' | 'hopper' | 'liquid' | 'crop' | 'bed' | 'sign' | 'gate' | 'pressure';
export interface Block {
  id: string; name: string; cat: Category; shape: Shape;
  side: string; top: string; bottom: string; front?: string;
  /** You can see through it, so the blocks behind it must be drawn. */
  clear?: boolean;
  /** Needs blending (coloured glass). */
  blend?: boolean;
}
export const CATEGORIES = ['Redstone', 'Wood', 'Stone', 'Nature', 'Wool', 'Concrete', 'Terracotta', 'Glass', 'Ores & metals', 'Doors & decor', 'Village & farm'] as const;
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

const R = (id: string, name: string, shape: Shape, side: string, top = side, extra: Partial<Block> = {}) => add('Redstone', id, name, shape, side, top, top, extra);
R('redstone_dust', 'Redstone dust', 'dust', 'dust_0', 'dust_0', { clear: true });
R('repeater', 'Redstone repeater', 'plate', 'smooth_stone', 'repeater_1', { clear: true });
R('comparator', 'Redstone comparator', 'plate', 'smooth_stone', 'comparator', { clear: true });
R('redstone_torch', 'Redstone torch', 'torch', 'redstone_torch', 'redstone_torch', { clear: true });
R('lever', 'Lever', 'lever', 'lever', 'lever', { clear: true });
R('stone_button', 'Stone button', 'button', 'stone', 'stone', { clear: true });
R('stone_pressure_plate', 'Stone pressure plate', 'pressure', 'stone', 'stone', { clear: true });
R('piston', 'Piston', 'piston', 'piston_side', 'piston_face', { front: 'piston_face' });
R('sticky_piston', 'Sticky piston', 'piston', 'sticky_side', 'sticky_face', { front: 'sticky_face' });
R('observer', 'Observer', 'observer', 'observer_side', 'observer_side', { front: 'observer_front' });
R('slime_block', 'Slime block', 'cube', 'slime', 'slime');
R('honey_block', 'Honey block', 'cube', 'honey', 'honey');
R('hopper', 'Hopper', 'hopper', 'hopper', 'hopper_top', { clear: true });
R('dispenser', 'Dispenser', 'front', 'furnace_side', 'furnace_side', { front: 'dispenser_front' });
R('dropper', 'Dropper', 'front', 'furnace_side', 'furnace_side', { front: 'dispenser_front' });
R('copper_bulb', 'Copper bulb', 'cube', 'copper_bulb');
R('target', 'Target', 'cube', 'target');
R('redstone_lamp', 'Redstone lamp', 'cube', 'redstone_lamp');
R('rail', 'Rail', 'plate', 'rail', 'rail', { clear: true });
const V = (id: string, name: string, shape: Shape, side: string, top = side, extra: Partial<Block> = {}) => add('Village & farm', id, name, shape, side, top, top, extra);
for (const [id, n] of BEDS) V(id + '_bed', `${n} bed`, 'bed', id + '_bed_side', id + '_bed_foot', { clear: true, front: id + '_bed_head' });
V('water', 'Water source', 'liquid', 'water', 'water', { clear: true, blend: true });
V('lava', 'Lava source', 'liquid', 'lava', 'lava', { clear: true });
V('farmland', 'Farmland', 'cube', 'dirt', 'farmland');
V('carrots', 'Carrots', 'crop', 'carrots', 'carrots_top', { clear: true });
V('composter', 'Composter', 'cube', 'composter', 'composter_top');
V('fletching_table', 'Fletching table', 'cube', 'fletching_side', 'fletching_top');
V('ender_chest', 'Ender chest', 'cube', 'ender_chest');
V('enchanting_table', 'Enchanting table', 'cube', 'enchant_side', 'enchant_top');
V('anvil', 'Anvil', 'cube', 'anvil');
V('jukebox', 'Jukebox', 'cube', 'jukebox', 'jukebox_top');
V('beacon', 'Beacon', 'cube', 'beacon', 'beacon', { clear: true });
V('nether_portal', 'Nether portal', 'cube', 'nether_portal', 'nether_portal', { clear: true, blend: true });
V('magma', 'Magma block', 'cube', 'magma');
V('shulker_box', 'Shulker box', 'cube', 'shulker', 'shulker_top', { clear: true });
V('dirt_path', 'Dirt path', 'cube', 'path_side', 'path_top');
V('barrel', 'Barrel', 'cube', 'barrel_side', 'barrel_top');
V('lectern', 'Lectern (librarian)', 'cube', 'lectern', 'lectern_top');
V('smithing_table', 'Smithing table (toolsmith)', 'cube', 'smithing_side', 'smithing_top');
V('grindstone', 'Grindstone (weaponsmith)', 'cube', 'grindstone');
V('blast_furnace', 'Blast furnace (armorer)', 'front', 'blast_side', 'blast_side', { front: 'blast_front' });
V('smoker', 'Smoker (butcher)', 'front', 'smoker_side', 'smoker_side', { front: 'smoker_front' });
V('loom', 'Loom (shepherd)', 'cube', 'loom_side', 'loom_top');
V('cartography_table', 'Cartography table', 'cube', 'carto_side', 'carto_top');
V('stonecutter', 'Stonecutter (mason)', 'slab', 'stone', 'cutter_top');
V('cauldron', 'Cauldron (leatherworker)', 'cube', 'cauldron', 'cauldron_top');
V('brewing_stand', 'Brewing stand (cleric)', 'crop', 'brewing', 'brewing', { clear: true });
V('scaffolding', 'Scaffolding', 'cube', 'scaffold', 'scaffold_top', { clear: true });
V('soul_sand', 'Soul sand', 'cube', 'soul_sand');
V('cobblestone_wall', 'Cobblestone wall', 'fence', 'cobblestone', 'cobblestone', { clear: true });
V('oak_sign', 'Oak wall sign', 'sign', 'sign', 'sign', { clear: true });
V('oak_fence_gate', 'Oak fence gate', 'gate', 'oak_planks', 'oak_planks', { clear: true });

export const BLOCK = new Map(BLOCKS.map((b) => [b.id, b]));
export const isFull = (b: Block) => (b.shape === 'cube' || b.shape === 'log' || b.shape === 'front' || b.shape === 'piston' || b.shape === 'observer') && !b.clear;
/** Blocks that fill two spaces and always move together. */
export const isPair = (b?: Block) => b?.shape === 'door' || b?.shape === 'bed';
/** Blocks that point somewhere. */
export const canTurn = (b: Block) => ['stairs', 'front', 'door', 'ladder', 'trapdoor', 'log', 'piston', 'observer', 'plate', 'lever', 'button', 'hopper', 'bed', 'sign', 'gate'].includes(b.shape) || b.id === 'redstone_torch';
/** The settings you step through with F. */
export function settings(b: Block): string[] {
  if (b.id === 'repeater') return ['1 tick', '2 ticks', '3 ticks', '4 ticks'];
  if (b.id === 'comparator') return ['Compare', 'Subtract'];
  if (b.id === 'redstone_torch') return ['Standing', 'On the wall'];
  switch (b.shape) {
    case 'stairs': return ['Upright', 'Upside down'];
    case 'slab': return b.id === 'stonecutter' ? [] : ['Bottom half', 'Top half'];
    case 'trapdoor': return ['Closed', 'Open'];
    case 'log': return ['Standing', 'Lying down'];
    case 'lantern': return ['On floor', 'Hanging'];
    case 'piston': case 'observer': return ['Sideways', 'Facing up', 'Facing down'];
    case 'lever': case 'button': return ['On the wall', 'On the floor'];
    case 'gate': return ['Closed', 'Open'];
    case 'hopper': return ['Points down', 'Points sideways'];
    default: return [];
  }
}
