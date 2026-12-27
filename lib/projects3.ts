import { BLOCK } from './blocks';
import { AUTO, HAND } from './itemdata';
import { BULK, PER_FLOOR, T, at, bulkPlace, floorY } from './places';
import { E, N, S, W, make } from './projectkit';

const BASE = 'smooth_stone', DUST = 'redstone_dust', REP = 'repeater', TORCH = 'redstone_torch', GLASS = 'glass';
/** The game's own name is not always the name of the block here. */
const SAME: Record<string, string> = { dirt_with_roots: 'dirt', snow: 'snow', magma: 'magma', slime: 'slime_block', noteblock: 'note_block', hay_block: 'hay', melon_block: 'melon', carved_pumpkin: 'pumpkin', brick_block: 'bricks', quartz_block: 'quartz', packed_ice: 'ice', hardened_clay: 'terracotta', nether_brick: 'nether_bricks', moss_block: 'moss', amethyst_block: 'amethyst', soul_sand: 'soul_sand', honey_block: 'honey_block', stonecutter_block: 'stonecutter', undyed_shulker_box: 'shulker_box' };
/** Things that hold items or give power would break the hopper that points at them. These get an item frame instead. */
const NOT_SAFE = /chest|barrel|furnace|smoker|dispenser|dropper|hopper|composter|jukebox|shulker|brewing|crafter|bookshelf|redstone_block|observer|lectern|beacon|campfire|decorated_pot|shelf$/;
const exact = (k: string) => { const b = BLOCK.get(k); return b && !NOT_SAFE.test(k) && ['cube', 'log', 'front', 'piston'].includes(b.shape) && !b.blend && k !== 'scaffolding' ? k : null; };
const WOODS = ['dark_oak', 'pale_oak', 'oak', 'spruce', 'birch', 'jungle', 'acacia', 'mangrove', 'cherry', 'poplar', 'bamboo', 'crimson', 'warped'];
const COLOURS = ['light_gray', 'light_blue', 'white', 'gray', 'black', 'brown', 'red', 'orange', 'yellow', 'lime', 'green', 'cyan', 'blue', 'purple', 'magenta', 'pink', 'silver'];
/** Groups without an exact block still get a fitting material, so you can find your way by colour. */
const LIKE: [RegExp, string][] = [
  [/glazed_terracotta/, '@_terracotta'], [/_wool|_carpet|_banner|_cushion|_bed/, '@_wool'], [/_concrete|_dye|_candle|_stained_glass/, '@_concrete'],
  [/oxidized.*(copper|rod)/, 'warped_wart'], [/copper|lightning_rod/, 'copper_block'], [/^deepslate_(.+_ore)$/, '#'], [/deepslate/, 'cobbled_deepslate'],
  [/red_sandstone/, 'red_sandstone'], [/sandstone/, 'sandstone'], [/red_nether_brick|nether_brick/, 'nether_bricks'], [/polished_blackstone_brick/, 'blackstone_bricks'], [/blackstone/, 'blackstone'],
  [/dark_prismarine/, 'dark_prismarine'], [/prismarine_brick/, 'prismarine_bricks'], [/prismarine/, 'prismarine'], [/mud_brick/, 'mud_bricks'], [/end_(stone_)?brick/, 'end_stone_bricks'], [/mossy_stone/, 'mossy_stone_bricks'], [/mossy_cobble/, 'mossy_cobblestone'], [/stone_brick/, 'stone_bricks'], [/cobblestone|^stone_stairs/, 'cobblestone'],
  [/tuff/, 'tuff'], [/calcite|snow/, 'calcite'], [/quartz/, 'quartz'], [/basalt/, 'basalt'], [/andesite/, 'andesite'], [/diorite/, 'diorite'], [/granite/, 'granite'], [/purpur|chorus|shulker/, 'magenta_terracotta'], [/cinnabar|resin/, 'orange_terracotta'], [/sulfur/, 'yellow_terracotta'], [/^brick|clay_ball/, 'bricks'], [/smooth_stone|^stone|normal_stone|cobble/, 'stone'],
  [/ice/, 'ice'], [/coral/, 'pink_concrete'], [/leaves|sapling|fern|grass|vine|lily_pad|moss|bush|kelp|bamboo|cactus|dripleaf|azalea|lichen|sprouts|sugar_cane|waterlily|propagule/, 'moss'], [/tulip|poppy|rose|peony|lilac|allium|orchid|daisy|dandelion|cornflower|petals|flower|bluet|eyeblossom|lily|blossom/, 'grass_block'], [/mushroom|nether_wart|fungus|roots|nylium|shroomlight/, 'red_terracotta'], [/soul/, 'soul_sand'],
  [/iron|rail|bucket|cauldron|chain|minecart/, 'iron_block'], [/gold/, 'gold_block'], [/diamond/, 'diamond_block'], [/emerald/, 'emerald_block'], [/netherite|ancient/, 'netherite_block'], [/coal|flint|gunpowder/, 'coal_block'], [/lapis/, 'lapis_block'], [/redstone|repeater|comparator|sculk|lever|target/, 'red_concrete'], [/amethyst/, 'amethyst'], [/copper/, 'copper_block'],
  [/wheat|bread|hay|cookie|seeds|egg|honey|bee/, 'hay'], [/beef|porkchop|mutton|chicken|rabbit|cod|salmon|fish|flesh/, 'terracotta'], [/melon/, 'melon'], [/pumpkin|carrot/, 'pumpkin'], [/potato|apple|beetroot|berries/, 'red_wool'], [/sherd|pot$/, 'terracotta'], [/smithing_template/, 'lapis_block'], [/bone|string|feather|paper|skull|head/, 'white_wool'], [/leather|scute|stick|bowl/, 'spruce_planks'], [/slime/, 'lime_wool'], [/blaze|glowstone|torch|lantern/, 'glowstone'], [/ender|echo|nether_star|heart|nautilus|dragon/, 'obsidian'],
];
export function displayBlock(id: string): string {
  const e = exact(SAME[id] || id); if (e) return e;
  const base = exact(id.replace(/_(stairs|slab|wall|fence)$/, '').replace(/brick$/, 'bricks')); if (base) return base;
  const bare = id.replace(/^stripped_/, ''), wood = WOODS.find((w) => bare.startsWith(w + '_') || bare.endsWith('_' + w + '_leaves'));
  if (wood && !/fungus|roots|nylium|wart/.test(id)) return exact(wood + '_planks') || ({ pale_oak: 'white_terracotta', poplar: 'birch_planks', bamboo: 'yellow_terracotta', crimson: 'magenta_terracotta', warped: 'cyan_terracotta' } as Record<string, string>)[wood];
  if (/^(trapdoor|wooden_|fence_gate)/.test(id)) return 'oak_planks';
  const colour = COLOURS.find((c) => id.startsWith(c + '_'));
  for (const [r, to] of LIKE) { const m = id.match(r); if (!m) continue; if (to[0] === '@') { if (!colour) continue; return colour.replace('silver', 'light_gray') + to.slice(1); } if (to === '#') return exact(m[1]) || 'cobbled_deepslate'; if (to === 'warped_wart') return 'dark_prismarine'; return to; }
  return 'light_gray_concrete';
}


/** Each hall is its own world. */
const LOOK = [
  { main: 'blackstone_bricks', second: 'nether_bricks', key: 'gold_block', light: 'glowstone', stair: 'nether_bricks_stairs', floor: 'blackstone', line: 'red_concrete', glass: 'red_glass', dye: 'red' },
  { main: 'prismarine_bricks', second: 'dark_prismarine', key: 'lapis_block', light: 'sea_lantern', stair: 'dark_prismarine_stairs', floor: 'prismarine', line: 'light_blue_concrete', glass: 'light_blue_glass', dye: 'light_blue' },
  { main: 'spruce_planks', second: 'dark_oak_planks', key: 'moss', light: 'glowstone', stair: 'dark_oak_stairs', floor: 'mossy_stone_bricks', line: 'green_concrete', glass: 'lime_glass', dye: 'lime' },
  { main: 'end_stone_bricks', second: 'purple_concrete', key: 'amethyst', light: 'sea_lantern', stair: 'end_stone_bricks_stairs', floor: 'end_stone', line: 'magenta_concrete', glass: 'purple_glass', dye: 'purple' },
];
const STONE = 'deepslate_bricks', PALE = 'smooth_stone';

export const star = make({
  id: 'storage-star', name: 'Four Worlds storage base', group: 'Redstone', size: [T.size, T.height, T.size], look: 'corner', places: true,
  text: 'A round hall under a glass dome, with a Nether, Ocean, Forest and End hallway. Sorts every stackable item, and all of it loads while you stand in the middle.',
  guide: {
    before: [
      'This is our own design. It has the features of the video below, rebuilt for Bedrock Edition 26.70.',
      'No block is more than 52 blocks from the beacon in the middle. Stand in the round hall while it sorts, and everything runs, even with simulation distance 4, the lowest setting. From the end of a hall, the far side can stop.',
      'It is huge: about 6,600 hoppers (33,000 iron ingots) and 1,400 comparators. Build it in creative, or do it one wall at a time. On a phone or an old console, this many hoppers can make the game slow.',
      'The locks and the input clock were tested in a redstone simulator, not in the game. Build one slice and the input first, and test them.',
      'The basement is 12 blocks deep, so dig that first. Layer 13 is the ground floor.',
    ],
    steps: [
      'Mark the middle with the beacon. Build the round hall and one hallway on the ground floor first.',
      'One slice is: lower hopper, torch under it, two repeaters, three dust, comparator, upper hopper, two barrels and a display block.',
      'Set up every upper hopper before you use the line. The item list shows how many you need: 41 for most things, 10 for things that stack to 16. Put 1 renamed junk item in each of the other 4 slots.',
      'A place that you do not use yet must be blocked: put 5 different renamed junk items in its upper hopper. An empty one swallows everything.',
      'The display blocks show the colour or material of each place. If the block is not the item itself, hang an item frame with the item on it.',
      'Build the line of hoppers on top. It goes round all four halls, then drops to the floor below.',
      'Build the item lift: soul sand at the bottom, water sources all the way up (use kelp), then the dropper and its clock.',
      'Add the basement: bulk under the Nether and Ocean halls, tool shelves under the Forest and End halls.',
      'Add the four corner towers, the roofs and the dome.',
    ],
    how: [
      'Put anything into the four input barrels. The dropper shoots it into the lift, and it floats up to floor 5. From there it passes every sorting place on the way down.',
      'What finds no place ends in the unsorted barrels in the basement, below the lift.',
      'Each floor has its own input barrel, up on the round wall to the left of the Nether hall. Use it when you know the floor. It is much faster than the full trip, which takes about 14 minutes.',
      'The lamp beside the input is on while the first barrel still has items in it.',
      'The bulk halls have their own input: the barrel in the ground floor, below the input of floor 1. Each bulk place holds 3 double chests.',
    ],
    tips: [
      'Tools, armour, potions, discs and everything else that does not stack: put those on the basement shelves by hand. The item list has a barrel for each of them.',
      'Corner towers: smelter in the north-west, portals in the north-east, workshop in the south-east, music and shulker loading in the south-west.',
      'Full shulker boxes: put one on an unload hopper beside the input and it empties itself. Take the box away by hand.',
      'An end portal cannot be made in survival. The green ring in the portal tower shows the size. Build the base over a stronghold if you want a real one.',
      'The attics under the roofs are dark. Put torches there, so no monsters appear.',
      'Never put your renamed junk items into the input.',
      'Gold, lapis and amethyst are only decoration. To save them, use Swap or Fill here to change them to yellow, blue and purple concrete before you print.',
    ],
    credit: { text: 'Features based on the video by FoundInMN:', url: 'https://www.youtube.com/watch?v=6UUEaCpTUSc' },
  },
}, (p, b) => {
  const G = T.base, M = T.mid, top = floorY(T.floors) + T.pitch, last = T.first + T.run - 1, endU = last + 1;
  const put = (a: number, u: number, v: number, y: number, id: string, f = 0, h = 0) => { const [x, z] = at(a, u, v); p(x, y, z, id, f, h); };
  const wipe = (x: number, y: number, z: number) => b.set(x, y, z, undefined);
  const r = (x: number, z: number) => Math.hypot(x - M, z - M);
  const disc = (R: number, f: (x: number, z: number, r: number) => void) => { for (let x = M - 17; x <= M + 17; x++) for (let z = M - 17; z <= M + 17; z++) { const q = r(x, z); if (q < R) f(x, z, q); } };
  /** Which hall a spot in the round middle belongs to. */
  const near = (x: number, z: number) => (Math.abs(x - M) > Math.abs(z - M) ? (x > M ? 1 : 3) : z > M ? 2 : 0);
  const inHub = (x: number, z: number) => Math.abs(x - M) < 15 && Math.abs(z - M) < 15 && r(x, z) < 15.7;

  /** One sorting slice, without barrels. s is -1 for the left wall and 1 for the right wall. */
  const slice = (a: number, s: number, u: number, y: number, show: string) => {
    const out = (a + (s < 0 ? 1 : 3)) & 3, back = (out + 2) & 3, q = (d: number, dy: number, id: string, f = 0, h = 0) => put(a, u, s * (T.wall - d), y + dy, id, f, h);
    q(0, 1, TORCH, back, 1); q(0, 2, 'hopper', out, 1); q(0, 3, 'hopper', out, 1);
    q(-1, 1, BASE); q(-1, 2, BASE); q(-1, 3, 'comparator', back, 0);
    for (const d of [-2, -3]) { q(d, 1, REP, out, 0); q(d, 2, BASE); q(d, 3, DUST); }
    q(-4, 1, BASE); q(-4, 2, DUST); q(1, 3, show);
    return out;
  };
  /** The steps of the round line from hall a to the next one. */
  const bend = (a: number) => { const c: [number, number][] = []; let u = 14, v = 6; c.push(at(a, u, v)); while (u > 6) { v++; c.push(at(a, u, v)); u--; c.push(at(a, u, v)); } return c; };
  const line = (cells: [number, number][], y: number, down = false) => cells.forEach(([x, z], i) => {
    const n = cells[i + 1]; if (!n) { p(x, y, z, 'hopper', N, down ? 0 : 1); return; }
    p(x, y, z, 'hopper', n[1] < z ? N : n[0] > x ? E : n[1] > z ? S : W, 1);
  });
  const hallLoop = (a: number) => {
    const c: [number, number][] = [];
    for (let u = T.first; u <= last; u++) c.push(at(a, u, -6)); for (let v = -6; v <= 6; v++) c.push(at(a, endU, v)); for (let u = last; u >= T.first; u--) c.push(at(a, u, 6));
    return c;
  };

  // ---- The round middle, floor by floor ----
  for (let f = 1; f <= T.floors + 1; f++) {
    const y = floorY(f), roof = f > T.floors;
    disc(15.7, (x, z, q) => {
      if (!inHub(x, z)) return;
      const dx = Math.abs(x - M), dz = Math.abs(z - M), k = LOOK[near(x, z)], diag = Math.abs(dx - dz) < 2;
      if (f > 1 && q < 8) return;
      // Floor: rings and rays in the colours of the four halls.
      const starRay = Math.min(dx, dz) < Math.max(0, 1.6 + (8 - q) * 0.35), ring = Math.abs(q - 8.4) < 0.6 || Math.abs(q - 12.4) < 0.5;
      p(x, y, z, q < 3.2 ? k.glass : ring ? k.key : f === 1 && q < 8 ? (starRay ? k.line : diag ? 'gold_block' : 'blackstone') : diag ? PALE : (x + z) % 2 ? STONE : k.floor);
    });
    if (roof) break;
    // Wall with pillars. The halls stay open.
    disc(15.7, (x, z, q) => {
      if (!inHub(x, z) || q < 14) return;
      const dx = Math.abs(x - M), dz = Math.abs(z - M), side = Math.min(dx, dz), k = LOOK[near(x, z)];
      if (side < 4) { p(x, y + 6, z, k.second); if (side === 3) p(x, y + 5, z, k.second); return; }
      const pillar = side === 4 || side === 5;
      for (let i = 1; i < 7; i++) p(x, y + i, z, pillar ? (i === 4 ? k.light : k.main) : i === 1 || i === 6 ? k.second : i === 5 ? k.key : Math.abs(dx - dz) < 2 ? k.glass : STONE);
    });
    // Balcony rail round the open middle.
    if (f > 1) disc(9, (x, z, q) => { if (q >= 8) p(x, y + 1, z, (x + z) % 4 === 0 ? 'lantern' : 'dark_oak_fence'); });
  }
  // Eight glowing pillars from the ground to the dome.
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) * Math.PI) / 4, x = M + Math.round(Math.cos(t) * 7.4), z = M + Math.round(Math.sin(t) * 7.4), k = LOOK[near(x, z)];
    for (let y = G + 1; y <= top; y++) p(x, y, z, (y - G) % 7 === 0 ? k.key : (y - G) % 7 > 4 || (y - G) % 7 < 3 ? k.glass : k.light);
  }

  // ---- The four halls ----
  for (let f = 1; f <= T.floors; f++) {
    const y = floorY(f);
    for (let a = 0; a < 4; a++) {
      const k = LOOK[a];
      for (let u = 15; u <= endU + 1; u++) for (let v = -12; v <= 12; v++) {
        const w = Math.abs(v), rib = u % 6 === 3;
        put(a, u, v, y, w > 3 ? (w === 12 && !rib ? k.main : k.second) : w === 3 ? k.line : u % 6 === 0 && v === 0 ? 'crafting_table' : (u + w) % 6 === 3 ? k.light : (u + w) % 6 === 2 || (u + w) % 6 === 4 ? k.key : k.floor);
      }
      for (let u = T.first; u <= last; u++) for (const s of [-1, 1]) {
        const n = u - T.first + 1, item = AUTO[(f - 1) * PER_FLOOR + (a * 2 + (s > 0 ? 1 : 0)) * T.run + n - 1], rib = u % 6 === 3;
        const o = slice(a, s, u, y, item ? displayBlock(item[0]) : 'light_gray_concrete');
        put(a, u, s * 5, y + 2, 'barrel'); put(a, u, s * 5, y + 1, 'hopper', o, 1); put(a, u, s * 4, y + 1, 'barrel');
        // Arched ceiling with ribs.
        put(a, u, s * 5, y + 4, rib ? k.light : k.second); put(a, u, s * 5, y + 5, rib ? k.key : k.main);
        put(a, u, s * 4, y + 5, rib ? k.second : k.stair, (o + 2) & 3, 1); put(a, u, s * 4, y + 6, k.main);
        put(a, u, s * 3, y + 6, rib ? k.second : k.stair, (o + 2) & 3, 1); put(a, u, s * 5, y + 6, k.main);
        if (rib && s > 0) { put(a, u, 0, y + 6, 'lantern', 0, 1); }
        // Outside wall: tall coloured windows between buttresses.
        for (let i = 1; i < 7; i++) { put(a, u, s * 11, y + i, rib ? k.second : u % 6 === 0 && i > 1 && i < 6 ? k.glass : i === 6 ? k.key : k.main); if (rib) put(a, u, s * 12, y + i, i === 6 ? k.key : k.second); }
        if (rib) put(a, u, s * 9, y, k.light);
      }
      // Both ends of the machine rooms, and a big window at the end of the hall.
      for (let i = 1; i < 7; i++) for (let v = -11; v <= 11; v++) {
        const w = Math.abs(v);
        if (w > 3) { put(a, endU, v, y + i, w > 6 || i > 4 ? k.main : k.second); if (w > 5) put(a, 14, v, y + i, i === 5 ? k.key : k.main); }
        const round = Math.hypot(v, i - 3.2) < 3.4;
        put(a, endU + 1, v, y + i, w === 11 ? k.second : round ? ((v + i) % 3 ? k.glass : GLASS) : w === 4 ? k.key : k.main);
      }
      for (let v = -3; v <= 3; v++) put(a, endU, v, y + 6, k.second);
    }
  }

  // ---- The sorting line: round all four halls on each floor, then down ----
  const NW = bend(3);
  for (let f = T.floors; f >= 1; f--) {
    const y = floorY(f), from = f + 1, cells = NW.slice(from);
    for (let a = 0; a < 4; a++) { cells.push(...hallLoop(a)); if (a < 3) cells.push(...bend(a)); }
    cells.push(...NW.slice(0, from));
    line(cells, y + 4, true);
    const [x, z] = NW[from - 1];
    for (let i = 3; i > (f > 1 ? -3 : -8); i--) p(x, y + i, z, 'hopper', N, 0);
  }
  // Input of each floor, on the round wall.
  const [ix, iz] = [M - 8, M - 11];
  for (let f = 1; f <= T.floors; f++) { p(ix, floorY(f) + 4, iz, 'hopper', W, 1); p(ix, floorY(f) + 5, iz, 'barrel'); }

  // ---- Unsorted barrels in the basement, at the end of the line ----
  const [ux, uz] = NW[1];
  p(ux, G - 8, uz, 'hopper', E, 1); for (let x = ux + 1; x < ux + 9; x++) { p(x, G - 8, uz, 'hopper', x < ux + 8 ? E : N, x < ux + 8 ? 1 : 0); p(x, G - 9, uz, 'hopper', N, 0); p(x, G - 10, uz, 'barrel'); p(x, G - 11, uz, STONE); }

  // ---- Item lift and input ----
  const lx = M - 11, lz = M - 7, ly = floorY(T.floors) + 5;
  p(lx, G + 1, lz, 'soul_sand');
  const tube = (x: number, y: number, z: number) => { if (b.get(x, y, z)?.id !== 'hopper') p(x, y, z, GLASS); };
  for (let y = G + 2; y <= ly; y++) { p(lx, y, lz, 'water'); for (const [dx, dz] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) if (!(dz === -1 && y >= ly - 1)) tube(lx + dx, y, lz + dz); }
  wipe(lx, ly, lz - 1); p(lx, ly - 1, lz - 1, 'hopper', N, 1);
  for (const [dx, dz] of [[-1, -1], [1, -1], [0, -2]]) p(lx + dx, ly, lz + dz, GLASS); p(lx, ly + 1, lz, GLASS); p(lx, ly + 1, lz - 1, GLASS);
  const c = lx + 1;
  for (let x = c; x < c + 4; x++) { p(x, G + 4, lz, 'barrel'); p(x, G + 3, lz, 'hopper', x === c ? N : W, x === c ? 0 : 1); }
  for (const x of [c + 4, c + 5]) { p(x, G + 3, lz, 'hopper', W, 1); p(x, G + 4, lz, 'shulker_box'); p(x, G + 1, lz, STONE); p(x, G + 2, lz, 'gold_block'); }
  p(c, G + 2, lz, 'dropper', W); p(c, G + 1, lz, BASE);
  // Clock: it only runs while there is something in the dropper.
  p(c, G + 1, lz + 1, BASE); p(c, G + 2, lz + 1, 'comparator', S, 1);
  for (const [x, z] of [[c, 2], [c + 2, 2], [c + 2, 1], [c + 1, 1]]) { p(x, G + 1, lz + z, BASE); p(x, G + 2, lz + z, DUST); }
  p(c + 1, G + 1, lz + 2, BASE); p(c + 1, G + 2, lz + 2, REP, E, 0);
  p(c + 2, G + 1, lz, DUST); p(c + 1, G + 1, lz, REP, W, 0);
  p(c + 3, G + 3, lz + 1, BASE); p(c + 3, G + 4, lz + 1, 'comparator', S, 0); p(c + 3, G + 4, lz + 2, 'redstone_lamp');

  // ---- Lifts for players: up beside the Ocean hall, down beside the End hall ----
  for (const [x, bottom, s] of [[M + 11, 'soul_sand', -1], [M - 11, 'magma', 1]] as [number, string, number][]) {
    const z = M + 6;
    p(x, 0, z, bottom);
    const floors = [0, 1, 2, 3, 4, 5].map((f) => (f ? floorY(f) : 0));
    for (let y = 1; y <= floorY(T.floors) + 3; y++) { p(x, y, z, 'water'); for (const [dx, dz] of [[-s, 0], [0, 1], [0, -1], [s, 0]]) p(x + dx, y, z + dz, GLASS); }
    for (const y of floors) { for (const i of [1, 2]) p(x + s, y + i, z, 'oak_fence_gate', E, 1); if (y) p(x + s, y, z, 'gold_block'); }
    p(x, floorY(T.floors) + 4, z, GLASS);
  }

  // ---- Corner towers ----
  const R = 9.5;
  const tower = (sx: number, sz: number, k: (typeof LOOK)[number], k2: (typeof LOOK)[number]) => {
    const cx = M + sx * 21, cz = M + sz * 21, q = (x: number, z: number) => Math.hypot(x - cx, z - cz);
    for (let x = cx - 10; x <= cx + 10; x++) for (let z = cz - 10; z <= cz + 10; z++) {
      const d = q(x, z); if (d >= R + 0.5) continue;
      p(x, G, z, d < 2.5 ? k.key : Math.abs(d - 5) < 0.6 ? k2.line : (x + z) % 2 ? STONE : k.floor);
      if (d >= R - 0.5) for (let i = 1; i < 9; i++) { const post = (Math.round((Math.atan2(z - cz, x - cx) / Math.PI) * 12) + 24) % 3 === 0; p(x, G + i, z, i === 8 ? k.key : post ? k.main : i > 2 && i < 7 ? (i % 2 ? k.glass : k2.glass) : k2.main); }
      // Pointed roof.
      const h = Math.floor((R + 0.5 - d) * 1.25); for (let i = Math.max(0, h - 2); i <= h; i++) p(x, G + 9 + i, z, i === h && d < 1 ? k.light : d < 1 ? k.key : (Math.floor(h / 3) % 2 ? k.second : k2.second));
    }
    // Covered way from the round hall.
    for (let i = 10; i < 15; i++) for (let j = -3; j <= 3; j++) {
      const x = M + sx * (i + Math.ceil(j / 2)), z = M + sz * (i - Math.floor(j / 2)), open = Math.abs(j) < 3;
      if (!open) continue;
      p(x, G, z, k.line); for (let y = 1; y < 4; y++) wipe(x, G + y, z); if (b.get(x, G + 5, z) === undefined) p(x, G + 5, z, i % 2 ? k.light : k.second);
    }
    return [cx, cz];
  };
  const [ax, az] = tower(-1, -1, LOOK[0], LOOK[3]), [bx, bz] = tower(1, -1, LOOK[3], LOOK[1]), [dx, dz] = tower(1, 1, LOOK[1], LOOK[2]), [ex, ez] = tower(-1, 1, LOOK[2], LOOK[0]);
  // Smelter: 12 furnaces, two inputs on top, one output below.
  for (let i = -6; i < 6; i++) {
    const x = ax + i, z = az - 4;
    p(x, G + 1, z, 'hopper', E, 1); p(x, G + 2, z, 'furnace', S); p(x, G + 3, z, 'hopper', N, 0); p(x, G + 4, z, 'hopper', i < 5 ? E : N, i < 5 ? 1 : 0);
    p(x, G + 1, z - 1, 'nether_bricks'); p(x, G + 2, z - 1, 'hopper', S, 1); p(x, G + 3, z - 1, 'hopper', i > -6 ? W : N, i > -6 ? 1 : 0);
  }
  p(ax - 7, G + 4, az - 4, 'hopper', E, 1); p(ax - 7, G + 5, az - 4, 'barrel'); p(ax + 6, G + 3, az - 5, 'hopper', W, 1); p(ax + 6, G + 4, az - 5, 'barrel');
  p(ax + 6, G + 1, az - 4, 'chest', S); p(ax + 7, G + 1, az - 4, 'chest', S);
  // Portals.
  for (let i = -4; i < 5; i++) for (let j = 0; j < 7; j++) p(bx + i, G + j, bz - 5, Math.abs(i) === 4 || j === 0 || j === 6 ? 'obsidian' : 'nether_portal');
  for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) if (Math.abs(i) + Math.abs(j) < 4) p(bx + 2 + i, G, bz + 3 + j, Math.max(Math.abs(i), Math.abs(j)) === 2 ? 'green_concrete' : 'black_concrete');
  // Workshop: enchanting in the middle, stations and quick access round it.
  p(dx, G + 1, dz, 'enchanting_table');
  for (let x = -2; x < 3; x++) for (let z = -2; z < 3; z++) if (Math.max(Math.abs(x), Math.abs(z)) === 2 && !(x === -2 && z === -2) && !(x === -1 && z === -2) && !(x === -2 && z === -1)) p(dx + x, G + 1, dz + z, 'bookshelf');
  ['crafting_table', 'smithing_table', 'grindstone', 'stonecutter', 'loom', 'cartography_table', 'anvil', 'brewing_stand', 'cauldron', 'blast_furnace', 'smoker', 'ender_chest'].forEach((id, i) => p(dx - 5 + i, G + 1, dz + (i < 6 ? 6 : 6), id, N));
  ['cobblestone', 'oak_planks', 'oak_log', 'glass', 'stone', 'dirt', 'sand', 'coal_block', 'iron_block', 'white_wool'].forEach((id, i) => { const z = dz - 5 + i, x = dx + 6; p(x, G + 1, z, 'barrel'); p(x, G + 2, z, 'hopper', N, 0); p(x, G + 3, z, 'barrel'); p(x, G + 4, z, id); });
  // Music, seats, shulker loading and the anvil shaft.
  p(ex, G + 1, ez, 'jukebox'); for (const [x, z, f] of [[-3, 0, W], [3, 0, E], [0, 3, S], [0, -3, N]]) for (let j = -1; j < 2; j++) p(ex + x + (z ? j : 0), G + 1, ez + z + (x ? j : 0), 'dark_oak_stairs', f);
  for (const x of [-4, -2]) { p(ex + x, G + 3, ez + 6, 'barrel'); p(ex + x, G + 2, ez + 6, 'hopper', N, 0); p(ex + x, G + 1, ez + 6, 'shulker_box'); }
  for (const [x, z] of [[2, 7], [4, 7], [3, 8]]) for (let i = 1; i < 6; i++) p(ex + x, G + i, ez + z, GLASS); p(ex + 3, G, ez + 7, 'iron_block');

  // ---- Basement ----
  for (let x = M - 17; x <= M + 17; x++) for (let z = M - 17; z <= M + 17; z++) if (inHub(x, z)) {
    const q = r(x, z), k = LOOK[near(x, z)]; p(x, 0, z, Math.abs(q - 10) < 0.6 ? k.light : Math.abs(q - 12) < 0.6 ? k.line : STONE);
    if (q >= 14 && Math.min(Math.abs(x - M), Math.abs(z - M)) > 3) for (let y = 1; y < G; y++) if (!b.get(x, y, z)) p(x, y, z, y % 4 === 3 ? k.second : STONE);
  }
  const by = 7;
  for (let a = 0; a < 4; a++) {
    const k = LOOK[a], bulk = a < 2, hi = bulk ? G : 6;
    for (let u = 14; u <= endU + 1; u++) for (let v = -11; v <= 11; v++) {
      const w = Math.abs(v), edge = w === 11 || u === endU + 1;
      if (u === 14) { if (w > 3) for (let y = 1; y < G; y++) { const [x, z] = at(a, u, v); if (!b.get(x, y, z)) p(x, y, z, STONE); } continue; }
      put(a, u, v, 0, w === 3 ? k.line : w === 0 && u % 3 === 0 ? k.light : (u + v) % 2 ? STONE : 'cobbled_deepslate');
      if (edge) for (let y = 1; y < G; y++) put(a, u, v, y, STONE);
      if (!bulk && w < 5 && !edge) put(a, u, v, 6, u % 6 === 3 && w === 0 ? k.light : STONE);
    }
    for (const s of [-1, 1]) for (let u = T.first; u <= last; u++) {
      if (!bulk) {
        const n = u - T.first, have = HAND.length - ((a - 2) * 2 + (s > 0 ? 1 : 0)) * 66;
        for (let y = 1; y < 4; y++) put(a, u, s * 4, y, n < 22 && n * 3 + (3 - y) < have ? 'barrel' : k.second);
        put(a, u, s * 4, 4, u % 6 === 3 ? k.light : k.key); put(a, u, s * 4, 5, k.second); for (let y = 1; y < hi; y++) put(a, u, s * 5, y, STONE);
        continue;
      }
      const m = u - T.first, i = m >> 1;
      for (let d = -4; d <= 0; d++) put(a, u, s * (6 - d), by, STONE);
      for (let y = 1; y < G; y++) put(a, u, s * 5, y, STONE);
      if (i >= 16) { for (let y = 1; y < G; y++) put(a, u, s * 4, y, y % 3 ? k.main : k.key); continue; }
      const show = displayBlock(BULK[a * 32 + (s > 0 ? 16 : 0) + i]);
      if (m % 2 === 0) {
        const o = slice(a, s, u, by, show); put(a, u, s * 5, by + 2, 'hopper', o, 1);
        for (const y of [9, 8, 7, 5, 3]) put(a, u, s * 4, y, 'hopper', N, 0); put(a, u, s * 4, 1, k.second); put(a, u, s * 4, by + 3, k.light); put(a, u, s * 4, by + 4, k.second);
      } else {
        for (const y of [1, 8, 9, 10, 11]) put(a, u, s * 4, y, y === 10 ? k.key : k.second); for (const y of [3, 5, 7]) put(a, u, s * 4, y, k.glass);
        for (let y = by + 1; y < by + 4; y++) put(a, u, s * 6, y, STONE);
      }
      for (const y of [2, 4, 6]) put(a, u, s * 4, y, 'chest', (a + (s < 0 ? 1 : 3)) & 3);
    }
  }
  // Bulk line: from the ground floor input, through the north and east basement halls.
  const cells = [...NW.slice(9), ...hallLoop(0), ...bend(0), ...hallLoop(1), at(1, 14, 6)];
  line(cells, by + 4, true); p(ix, by + 4, iz, 'hopper', W, 1); p(ix, G, iz, 'barrel');
  { const [x, z] = at(1, 14, 6); for (let y = by + 3; y > 2; y--) p(x, y, z, 'hopper', N, 0); wipe(x, 1, z); p(x, 1, z, STONE); p(x, 2, z, 'barrel'); }
  // Beacon in the middle, shining up through coloured glass.
  for (let l = 0; l < 4; l++) for (let x = -4 + l; x <= 4 - l; x++) for (let z = -4 + l; z <= 4 - l; z++) p(M + x, 1 + l, M + z, 'iron_block');
  p(M, 5, M, 'beacon');

  // ---- Roofs ----
  for (let a = 0; a < 4; a++) {
    const k = LOOK[a];
    for (let u = 15; u <= endU + 2; u++) {
      if (u <= endU + 1) for (let v = -12; v <= 12; v++) put(a, u, v, top, Math.abs(v) === 12 ? k.key : u % 6 === 3 && v % 6 === 0 ? k.light : k.main);
      const rib = u % 6 === 3;
      for (let i = 0; i <= 12; i++) for (const s of [-1, 1]) { const v = 13 - i - 1; if (v === 0) { put(a, u, 0, top + i, rib ? k.light : k.key); continue; } put(a, u, s * v, top + i + (i ? 0 : 1), rib ? k.second : k.stair, ((a + (s < 0 ? 1 : 3)) & 3), 0); }
      if (u === endU + 1) for (let i = 1; i < 12; i++) for (let v = -(12 - i) + 1; v < 12 - i; v++) put(a, u, v, top + i, Math.hypot(v, i - 4) < 3.3 ? ((v + i) % 2 ? k.glass : GLASS) : Math.hypot(v, i - 4) < 4.4 ? k.key : k.main);
    }
  }
  // Dome: coloured glass with eight ribs, on a round wall above the roofs.
  for (let x = M - 16; x <= M + 16; x++) for (let z = M - 16; z <= M + 16; z++) {
    const q = r(x, z), k = LOOK[near(x, z)], ddx = Math.abs(x - M), ddz = Math.abs(z - M), rib = Math.min(ddx, ddz) < 1 || Math.abs(ddx - ddz) < 1;
    if (q >= 13.6 && q < 14.9) for (let y = 1; y < 13; y++) p(x, top + y, z, y === 12 || y === 1 ? k.key : (Math.round((Math.atan2(z - M, x - M) / Math.PI) * 16) + 32) % 2 && y > 2 && y < 11 ? k.glass : STONE);
    for (let y = 0; y < 15; y++) { const d = Math.hypot(q, y * 1.05); if (d >= 13.6 && d < 14.7) { const yy = top + 13 + y; if (yy < T.height) p(x, yy, z, q < 2.2 ? k.glass : rib ? (y % 4 === 3 ? k.light : 'gold_block') : y % 5 === 4 ? k.key : k.glass); } }
  }
  for (let y = 6; y < T.height; y++) { const id = b.get(M, y, M)?.id; if (id && y > G) p(M, y, M, 'purple_glass'); }
});
