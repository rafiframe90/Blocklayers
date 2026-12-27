import { BLOCK } from './blocks';
import { AUTO, HAND } from './itemdata';
import { BULK, PER_FLOOR, RUNS, T, bulkPlace, floorY, runX } from './places';
import { E, N, S, W, make } from './projectkit';

const WALL = 'white_concrete', DARK = 'gray_concrete', TRIM = 'dark_oak_planks', LIGHT = 'sea_lantern', BASE = 'smooth_stone', DUST = 'redstone_dust', REP = 'repeater', TORCH = 'redstone_torch', GLASS = 'glass';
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

export const tower = make({
  id: 'storage-tower', name: 'Storage tower', group: 'Redstone', size: [T.X, 53, T.Z], look: 'corner', places: true,
  text: 'A modern base that sorts every stackable item in the game. 7 sorting floors, bulk hall, smelter, shulker docks, portals and more.',
  guide: {
    before: [
      'This is our own modern design. It has the features of the video below, rebuilt for Bedrock Edition 26.70.',
      'It is huge: about 6,600 hoppers (33,000 iron ingots) and 1,400 comparators. Build it in creative, or do it one floor at a time. On a phone or an old console, this many hoppers can make the game slow.',
      'The locks and the input clock were tested in a redstone simulator, not in the game. Build one slice and the input first, and test them.',
      'The basement is 12 blocks deep, so dig that first. Layer 13 is the ground floor.',
    ],
    steps: [
      'Build the ground floor first: the middle room, the input and the west hall, north wall. That is already a working sorter with 48 places. Then add the other three walls.',
      'One slice is: lower hopper, torch under it, two repeaters, three dust, comparator, upper hopper, two barrels and a display block.',
      'Set up every upper hopper before you use the line. The item list shows how many you need: 41 for most things, 10 for things that stack to 16. Put 1 renamed junk item in each of the other 4 slots.',
      'A place that you do not use yet must be blocked: put 5 different renamed junk items in its upper hopper. An empty one swallows everything.',
      'The display blocks show the colour or material of each place, so you can find your way. If the block is not the item itself, hang an item frame with the item on it.',
      'Add the next floor on top. Its line starts at the item lift and ends in the drop to the floor below.',
      'Build the item lift last: soul sand at the bottom, water sources all the way up (use kelp), then the dropper and its clock.',
      'Add the basement: bulk hall in the west, tool shelves in the east, beacon in the middle.',
      'Light everything, add the plants, and close the glass.',
    ],
    how: [
      'Put anything into the four input barrels. The dropper shoots it into the lift, and it floats up to floor 7. From there it passes every sorting place on the way down.',
      'What finds no place ends in the 8 unsorted barrels on the ground floor.',
      'Each floor has its own input barrel in the ceiling next to the drop. Use it when you know the floor. It is much faster than the full trip, which takes about 13 minutes.',
      'The lamp beside the input is on while the first barrel still has items in it.',
      'The bulk hall has its own input, set in the floor of the middle room. Each bulk place holds 4 double chests less one: 162 stacks.',
    ],
    tips: [
      'Tools, armour, potions, discs and everything else that does not stack: put those on the basement shelves by hand. The item list has a barrel for each of them.',
      'Full shulker boxes: put one on an unload hopper beside the input and it empties itself. To fill one, put it under a loading barrel in the north wing. Take the boxes away by hand.',
      'Bedrock has no survival chunk loader like the one in the video. Stay near the tower while it sorts. With cheats on, you can use the ticking area command.',
      'An end portal cannot be made in survival. The green ring in the south wing shows the size. Build the tower over a stronghold if you want a real one there.',
      'The anvil shaft is for making chipped and damaged anvils: place an anvil at the top and let it fall. Each fall has a chance to damage it.',
      'Never put your renamed junk items into the input.',
    ],
    credit: { text: 'Features based on the video by FoundInMN:', url: 'https://www.youtube.com/watch?v=6UUEaCpTUSc' },
  },
}, (p, b) => {
  const { X, Z, run, hubL, hubR, north, south, floors } = T, G = T.base, top = floorY(floors) + T.pitch, mz = (north + south) / 2;
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, id: string | null) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (id) p(x, y, z, id); else b.set(x, y, z, undefined); };
  const sides = [{ a: north, s: 1, out: S, back: N, z: 'N' }, { a: south, s: -1, out: N, back: S, z: 'S' }];

  /** One sorting slice, without barrels. y is the floor block. */
  const slice = (x: number, y: number, k: (typeof sides)[number], show: string) => {
    const at = (d: number) => k.a + k.s * d;
    p(x, y + 1, at(0), TORCH, k.back, 1); p(x, y + 2, at(0), 'hopper', k.out, 1); p(x, y + 3, at(0), 'hopper', k.out, 1);
    p(x, y + 1, at(-1), BASE); p(x, y + 2, at(-1), BASE); p(x, y + 3, at(-1), 'comparator', k.back, 0);
    for (const d of [-2, -3]) { p(x, y + 1, at(d), REP, k.out, 0); p(x, y + 2, at(d), BASE); p(x, y + 3, at(d), DUST); }
    p(x, y + 1, at(-4), BASE); p(x, y + 2, at(-4), DUST);
    p(x, y + 3, at(1), show);
  };
  const armX = (arm: string) => (arm === 'W' ? [hubL - run, hubL - 1] : [hubR + 1, hubR + run]);

  // ---- Floors 1 to 7 ----
  for (let f = 1; f <= floors; f++) {
    const y = floorY(f);
    // Slab: white, with a light strip and crafting tables down the middle of the halls.
    box(1, X - 2, y, y, north - 5, south + 5, WALL);
    for (let x = 1; x < X - 1; x++) for (let z = north + 3; z <= south - 3; z++) p(x, y, z, z === mz ? (x % 12 === 0 ? 'crafting_table' : LIGHT) : Math.abs(z - mz) === 2 ? 'light_gray_concrete' : WALL);
    for (const x of [1, X - 2]) box(x, x, y, y, north, south, TRIM);
    for (const arm of ['W', 'E']) {
      const [x0, x1] = armX(arm);
      for (const k of sides) {
        const at = (d: number) => k.a + k.s * d, r = RUNS.indexOf((arm + k.z) as 'WN');
        for (let n = 1; n <= run; n++) {
          const x = runX(arm, n), item = AUTO[(f - 1) * PER_FLOOR + r * run + n - 1];
          slice(x, y, k, item ? displayBlock(item[0]) : 'light_gray_concrete');
          p(x, y + 2, at(1), 'barrel'); p(x, y + 1, at(1), 'hopper', k.out, 1); p(x, y + 1, at(2), 'barrel');
          p(x, y + 4, at(1), n % 6 === 3 ? LIGHT : TRIM);
          // Outside wall: white with a long window that shows the redstone.
          for (let i = 1; i < 5; i++) p(x, y + i, at(-5), i === 2 || i === 3 ? (n % 12 === 0 ? TRIM : GLASS) : WALL);
          if (n % 6 === 0) p(x, y, at(-3), LIGHT);
        }
        // Ends of the machine.
        const xe = arm === 'W' ? x0 - 1 : x1 + 1, xo = arm === 'W' ? 1 : X - 2;
        for (let d = -5; d < 3; d++) for (let i = 1; i < 5; i++) { if (!(d === 0 && i === 4)) p(xe, y + i, at(d), d < 0 || i === 4 ? WALL : TRIM); p(xo, y + i, at(d), WALL); }
        const xh = arm === 'W' ? hubL : hubR;
        for (let d = -4; d < 3; d++) if (d) for (let i = 1; i < 5; i++) p(xh, y + i, at(d), i === 4 && d > 0 ? TRIM : WALL);
        for (let i = 1; i < 4; i++) p(xh, y + i, at(0), TRIM);
      }
      // Glass at the far end of the hall.
      const xo = arm === 'W' ? 1 : X - 2;
      for (let z = north + 3; z <= south - 3; z++) for (let i = 1; i < 5; i++) p(xo, y + i, z, i === 1 && z % 3 === 2 ? 'oak_leaves' : GLASS);
    }
    // The line on top: out along the north wall, over the hall, back along the south wall, and the same in the east.
    const start = 67 - f, last = f === 1 ? 69 : start + 1;
    for (let x = start; x > 2; x--) p(x, y + 4, north, 'hopper', W, 1);
    for (let z = north; z < south; z++) p(2, y + 4, z, 'hopper', S, 1);
    for (let x = 2; x < X - 3; x++) p(x, y + 4, south, 'hopper', E, 1);
    for (let z = south; z > north; z--) p(X - 3, y + 4, z, 'hopper', N, 1);
    for (let x = X - 3; x > last; x--) p(x, y + 4, north, 'hopper', W, 1);
    // Its end drops to the floor below, where the next line starts.
    if (f > 1) for (let i = 4; i >= 0; i--) p(last, y + i, north, 'hopper', N, 0); else p(last, y + 4, north, 'hopper', N, 0);
    // The input of this floor, in the ceiling.
    p(start, y + 4, north + 1, 'hopper', N, 1);
  }

  for (let f = 1; f <= floors; f++) p(67 - f, floorY(f) + 5, north + 1, 'barrel');

  // ---- Unsorted barrels at the end of the last line ----
  for (let x = 69; x < 76; x++) { p(x, G + 3, north, 'hopper', N, 0); p(x, G + 2, north, 'barrel'); p(x, G + 1, north, TRIM); }

  // ---- Middle: open in the centre, glass outside ----
  for (let f = 1; f <= floors; f++) {
    const y = floorY(f);
    if (f > 1) {
      box(60, 68, y, y, 26, 32, null);
      for (let x = 59; x <= 69; x++) for (const z of [25, 33]) p(x, y + 1, z, GLASS);
      for (let z = 25; z <= 33; z++) for (const x of [59, 69]) p(x, y + 1, z, GLASS);
      for (let x = hubL; x <= hubR; x++) for (const z of [north - 5, south + 5]) for (let i = 1; i < 5; i++) p(x, y + i, z, (x - hubL) % 5 === 0 ? WALL : GLASS);
    }
    for (const x of [56, 71]) { p(x, y + 1, 37, 'moss'); p(x, y + 2, 37, 'oak_leaves'); }
  }
  // Ground floor of the middle: glass over the beacon, with the bulk input beside it.
  for (let x = 60; x <= 68; x++) for (let z = 25; z <= 33; z++) p(x, G, z, x === 60 || x === 68 || z === 25 || z === 33 ? DARK : GLASS);

  // ---- Lifts for players: up in the west, down in the east ----
  for (const [x, bottom] of [[53, 'soul_sand'], [74, 'magma']] as [number, string][]) {
    p(x, 0, 38, bottom);
    for (let y = 1; y < top - 1; y++) { p(x, y, 38, 'water'); p(x - 1, y, 38, GLASS); p(x + 1, y, 38, GLASS); p(x, y, 39, GLASS); p(x, y, 37, GLASS); }
    for (const y of [0, ...Array.from({ length: floors }, (_, i) => floorY(i + 1))]) for (const i of [1, 2]) p(x, y + i, 37, 'oak_fence_gate', S, 1);
    for (const y of Array.from({ length: floors }, (_, i) => floorY(i + 1))) p(x, y, 37, WALL);
    p(x, top - 1, 38, GLASS);
  }

  // ---- Item input and item lift ----
  const lx = 60, lz = 21, ly = floorY(floors) + 5;
  p(lx, G + 1, lz, 'soul_sand');
  for (let y = G + 2; y <= ly; y++) { p(lx, y, lz, 'water'); for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (!(y === ly && dz === 1)) p(lx + dx, y, lz + dz, GLASS); }
  for (const [dx, dz] of [[-1, 1], [1, 1], [0, 2]]) p(lx + dx, ly, lz + dz, GLASS); p(lx, ly + 1, lz, GLASS); p(lx, ly + 1, lz + 1, GLASS);
  p(lx, ly - 1, lz + 1, 'hopper', S, 1);
  // The start of line 7 is right below the end of the lift.
  for (let x = 56; x < 60; x++) { p(x, G + 4, lz, 'barrel'); p(x, G + 3, lz, 'hopper', x === 59 ? N : E, x === 59 ? 0 : 1); }
  for (const x of [54, 55]) { p(x, G + 3, lz, 'hopper', E, 1); p(x, G + 4, lz, 'shulker_box'); p(x, G + 2, lz, TRIM); p(x, G + 1, lz, TRIM); }
  p(59, G + 2, lz, 'dropper', E); p(59, G + 1, lz, BASE);
  // Wood panels in front of and behind the machine.
  for (let x = 54; x < 60; x++) for (const z of [18, 22]) for (const i of [1, 2]) p(x, G + i, z, TRIM);
  // Clock: it only runs while there is something in the dropper.
  p(59, G + 1, 20, BASE); p(59, G + 2, 20, 'comparator', N, 1);
  for (const [x, z] of [[59, 19], [57, 19], [57, 20], [58, 20]]) { p(x, G + 1, z, BASE); p(x, G + 2, z, DUST); }
  p(58, G + 1, 19, BASE); p(58, G + 2, 19, REP, W, 0);
  p(57, G + 1, lz, DUST); p(58, G + 1, lz, REP, E, 0);
  // Lamp that shows when the system is running.
  p(56, G + 3, 20, BASE); p(56, G + 4, 20, 'comparator', N, 0); for (const x of [55, 56, 57]) p(x, G + 4, 19, x === 56 ? 'redstone_lamp' : TRIM);

  // ---- North wing: smelter, quick access, shulker loading, enchanting, work stations ----
  const wing = (z0: number, z1: number, open: number) => {
    box(hubL, hubR, G, G, z0, z1, 'light_gray_concrete');
    for (let x = hubL; x <= hubR; x++) for (let z = z0; z <= z1; z++) {
      const e = x === hubL || x === hubR || z === (open > z1 ? z0 : z1);
      if (e) for (let i = 1; i < 8; i++) p(x, G + i, z, i > 2 && i < 7 && (x + z) % 6 > 1 ? GLASS : WALL);
      p(x, G + 8, z, e || (x + z) % 2 === 0 ? WALL : WALL);
    }
    for (let x = hubL + 4; x < hubR; x += 5) for (let z = z0 + 2; z < z1; z += 4) p(x, G + 8, z, LIGHT);
  };
  wing(0, 17, 18); wing(41, 58, 40);
  // Trim above the doorways to the middle room.
  for (const z of [17, 41]) for (let x = hubL; x <= hubR; x++) for (let i = 5; i < 8; i++) p(x, G + i, z, TRIM);

  for (let x = 53; x < 69; x++) {
    p(x, G + 1, 3, 'hopper', E, 1); p(x, G + 2, 3, 'furnace', S); p(x, G + 3, 3, 'hopper', N, 0); p(x, G + 4, 3, 'hopper', E, 1);
    p(x, G + 2, 2, 'hopper', S, 1); p(x, G + 3, 2, 'hopper', W, 1); p(x, G + 1, 4, 'light_gray_concrete'); p(x, G + 1, 2, BASE);
  }
  b.set(68, G + 4, 3, undefined); p(68, G + 4, 3, 'hopper', N, 0); p(53, G + 3, 2, 'hopper', N, 0);
  p(52, G + 4, 3, 'hopper', E, 1); p(52, G + 5, 3, 'barrel');
  p(69, G + 3, 2, 'hopper', W, 1); p(69, G + 4, 2, 'barrel');
  p(69, G + 1, 3, 'chest', S); p(70, G + 1, 3, 'chest', S); for (let x = 53; x < 69; x++) b.set(x, G + 1, 4, undefined);

  // Quick access: the upper barrel keeps the lower one full.
  const quick = ['cobblestone', 'oak_planks', 'oak_log', 'glass', 'stone', 'dirt', 'sand', 'coal_block', 'iron_block', 'redstone_block', 'white_wool', 'obsidian'];
  quick.forEach((q, i) => { const z = 5 + i; p(75, G + 1, z, 'barrel'); p(75, G + 2, z, 'hopper', N, 0); p(75, G + 3, z, 'barrel'); p(75, G + 4, z, q); });
  // Fill a shulker box: barrel, hopper, box.
  for (const x of [72, 74]) { p(x, G + 3, 2, 'barrel'); p(x, G + 2, 2, 'hopper', N, 0); p(x, G + 1, 2, 'shulker_box'); }
  // Work stations along the west wall.
  ['crafting_table', 'smithing_table', 'grindstone', 'stonecutter', 'loom', 'cartography_table', 'anvil', 'brewing_stand', 'cauldron', 'blast_furnace', 'smoker', 'ender_chest'].forEach((q, i) => p(52, G + 1, 5 + i, q, E));
  // Enchanting corner: 15 bookshelves with a gap to walk in.
  p(61, G + 1, 11, 'enchanting_table');
  for (let x = 59; x <= 63; x++) for (let z = 9; z <= 13; z++) if ((Math.abs(x - 61) === 2 || Math.abs(z - 11) === 2) && !(z === 13 && x === 61)) p(x, G + 1, z, 'bookshelf');

  // ---- South wing: portals, music, anvil shaft ----
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) p(53 + i, G + j, 52, i === 0 || i === 8 || j === 0 || j === 6 ? 'obsidian' : 'nether_portal');
  for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) if (Math.abs(i) + Math.abs(j) < 4) p(70 + i, G, 50 + j, Math.max(Math.abs(i), Math.abs(j)) === 2 ? 'green_concrete' : 'black_concrete');
  p(64, G + 1, 56, 'jukebox'); p(65, G + 1, 56, 'barrel'); p(63, G + 1, 56, TRIM); p(64, G + 2, 56, LIGHT);
  for (const [x, z] of [[73, 56], [75, 56], [74, 57]]) for (let i = 1; i < 6; i++) p(x, G + i, z, GLASS);
  p(74, G, 56, 'iron_block'); for (const [x, z] of [[73, 55], [75, 55]]) p(x, G + 1, z, TRIM);
  for (const [x, z] of [[53, 44], [53, 47], [75, 43], [75, 46], [66, 44]]) { p(x, G + 1, z, 'moss'); p(x, G + 2, z, 'oak_leaves'); }

  // A place to sit.
  for (let x = 57; x < 62; x++) { p(x, G + 1, 47, 'spruce_stairs', S); for (let z = 44; z < 47; z++) p(x, G + 1, z, 'gray_carpet'); }
  for (let x = 58; x < 61; x++) p(x, G + 1, 45, x === 59 ? 'jungle_slab' : 'spruce_slab');
  for (let x = 70; x < 73; x++) p(x, G + 1, 43, 'quartz_stairs', N);

  // ---- Basement ----
  const deep = 'deepslate_bricks';
  box(1, X - 2, 0, 0, north - 5, south + 5, deep);
  for (let x = 1; x < X - 1; x++) for (let z = north + 3; z <= south - 3; z++) p(x, 0, z, z === mz ? LIGHT : BASE);
  for (let x = 1; x < X - 1; x++) for (const z of [north - 5, south + 5]) for (let y = 1; y < G; y++) p(x, y, z, deep);
  for (const x of [1, X - 2]) for (let z = north - 5; z <= south + 5; z++) for (let y = 1; y < G; y++) p(x, y, z, deep);
  // Bulk hall: a slice every second block, with a tower of double chests in front.
  const by = 7;
  for (const k of sides) {
    const at = (d: number) => k.a + k.s * d;
    for (let x = 3; x <= 50; x++) for (let d = -4; d <= 0; d++) p(x, by, at(d), deep);
    for (let i = 0; i < 24; i++) {
      const c = i + (k.z === 'N' ? 0 : 24), x = bulkPlace(c).x, q = displayBlock(BULK[c]);
      slice(x, by, k, q);
      p(x, by + 2, at(1), 'hopper', k.out, 1); p(x, by + 2, at(2), 'hopper', N, 0); p(x, by + 1, at(2), 'hopper', N, 0); p(x, by, at(2), 'hopper', N, 0);
      for (const y of [6, 4, 2]) { p(x, y, at(2), 'chest', k.out); p(x + 1, y, at(2), 'chest', k.out); if (y > 2) p(x, y - 1, at(2), 'hopper', N, 0); }
      for (const y of [1, 3, 5, 7]) { if (y === 1) p(x, y, at(2), deep); p(x + 1, y, at(2), y === 1 ? deep : GLASS); }
      for (let y = 1; y < G; y++) { if (y !== by + 3 && y !== by + 2) p(x, y, at(1), deep); p(x + 1, y, at(1), deep); }
      for (let y = by + 1; y < G; y++) { p(x + 1, y, at(2), deep); if (y > by + 2) p(x, y, at(2), y === by + 3 ? LIGHT : deep); }
      for (let y = by + 1; y < by + 4; y++) p(x + 1, y, at(0), deep);
    }
  }
  // Bulk line: starts below the floor of the middle room.
  const ly2 = by + 4, zS = south;
  p(59, G, north + 1, 'barrel'); p(59, ly2, north + 1, 'hopper', N, 1);
  for (let x = 59; x > 2; x--) p(x, ly2, north, 'hopper', W, 1);
  for (let z = north; z < zS; z++) p(2, ly2, z, 'hopper', S, 1);
  for (let x = 2; x < 56; x++) p(x, ly2, zS, 'hopper', E, 1);
  for (let y = ly2; y > 2; y--) p(56, y, zS, 'hopper', N, 0);
  p(56, 2, zS, 'chest', N); p(57, 2, zS, 'chest', N); p(56, 1, zS, deep); p(57, 1, zS, deep);
  // Shelves for everything that does not stack.
  for (const k of sides) for (let n = 1; n <= run; n++) {
    const x = runX('E', n), at = (d: number) => k.a + k.s * d;
    for (let y = 1; y < 4; y++) p(x, y, at(2), (n - 1) * 3 + (3 - y) < (k.z === 'N' ? 144 : HAND.length - 144) ? 'barrel' : TRIM);
    p(x, 4, at(2), n % 6 === 3 ? LIGHT : TRIM); for (let y = 1; y < 6; y++) p(x, y, at(1), deep);
  }
  box(hubR + 1, X - 3, 5, 5, north + 2, south - 2, 'light_gray_concrete');
  for (let x = hubR + 3; x < X - 3; x += 5) p(x, 5, mz, LIGHT);
  // Beacon in the middle, shining up through the glass and the open floors.
  for (let l = 0; l < 4; l++) box(60 + l, 68 - l, 1 + l, 1 + l, 25 + l, 33 - l, 'iron_block');
  p(64, 5, mz, 'beacon');

  // ---- Roof: white slab, glass over the middle, planters ----
  box(1, X - 2, top, top, north - 6, south + 6, WALL);
  for (let x = 3; x < X - 3; x++) if (x < hubL || x > hubR) p(x, top, mz, LIGHT);
  box(60, 68, top, top, 26, 32, GLASS);
  for (let x = 1; x < X - 1; x++) for (const z of [north - 6, south + 6]) p(x, top + 1, z, x > hubL && x < hubR ? GLASS : 'smooth_stone_slab');
  for (const x0 of [8, 24, 40, 80, 96, 112]) for (const z of [24, 34]) for (let i = 0; i < 8; i++) { p(x0 + i, top + 1, z, i === 0 || i === 7 ? TRIM : 'moss'); if (i > 0 && i < 7) p(x0 + i, top + 2, z, i % 3 ? 'oak_leaves' : 'birch_leaves'); }
  // The top of the lift comes through the roof, so put it back.
  for (let y = top - 1; y <= ly; y++) p(lx, y, lz, 'water'); for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [-1, 1], [1, 1], [0, 2]]) p(lx + dx, ly, lz + dz, GLASS);
  b.set(lx, ly, lz + 1, undefined); p(lx, ly + 1, lz, GLASS); p(lx, ly + 1, lz + 1, GLASS);
  p(60, top, north + 1, 'barrel');

});
