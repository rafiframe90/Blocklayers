import { BLOCK } from './blocks';
import { crack, dragon } from './dragon';
import { AUTO, HAND } from './itemdata';
import { BULK, COLS, PER_SIDE, PER_TURN, SHELF, SLOTS, STEPS, T, at, bulkPlace, level } from './places';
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


const LOG = 'dark_oak_log', WOOD = 'spruce_planks', WHITE = 'calcite', GLOW = 'glowstone', STONE = 'deepslate_bricks', DARK = 'blackstone', TRIM = 'blackstone_bricks';
/** The same "random" number for the same spot every time. */
const dice = (x: number, y: number, z: number) => { let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export const lavaDragon = make({
  id: 'storage-dragon', name: 'Lava dragon storage', group: 'Redstone', size: [T.size, T.height, T.size], look: 'corner', places: true,
  text: 'A giant lava dragon stands on a gothic castle tower, with its tail hanging over the edge. Inside, one gallery winds up 7 times and sorts every stackable item on the way.',
  guide: {
    before: [
      'This is our own design. It has the features of the video below, rebuilt for Bedrock Edition 26.70.',
      'Every part that works is within 53 blocks of the middle. Only the dragon reaches out further. Stand in the garden while it sorts, and everything runs, even with simulation distance 4, the lowest setting.',
      'It is huge: about 7,600 hoppers (38,000 iron ingots) and 1,500 comparators. Build it in creative, or do it one quarter turn at a time. On a phone or an old console, this many hoppers can make the game slow.',
      'The locks and the input clock were tested in a redstone simulator, not in the game. Build one slice and the input first, and test them.',
      'The dragon and the keep under it are only decoration. You can build the storage first and add them later. The dragon is made of concrete, terracotta and nether bricks. Part of the cracks are glowstone, so they light up at night.',
      'It is 240 blocks tall. Minecraft stops at height 320, so put the garden at height 100 or lower.',
      'The cellar is 12 blocks deep, so dig that first. Layer 13 is the garden.',
    ],
    steps: [
      'Mark the middle with the ladder in the keep. Build the garden and the first quarter of the gallery, which starts in the north-west and goes up clockwise.',
      'One slice is: lower hopper, torch under it, two repeaters, three dust, comparator, upper hopper, two barrels and a display block.',
      'Between the slices stand pillars. Keep them solid. They stop the wires of one part from touching the next.',
      'Set up every upper hopper before you use the line. The item list shows how many you need: 41 for most things, 10 for things that stack to 16. Put 1 renamed junk item in each of the other 4 slots.',
      'A place that you do not use yet must be blocked: put 5 different renamed junk items in its upper hopper. An empty one swallows everything.',
      'The display blocks show the colour or material of each place. If the block is not the item itself, hang an item frame with the item on it.',
      'Follow the line of hoppers as it winds down. At two pillars in each quarter it drops one block.',
      'Build the item lift in the north-west: soul sand at the bottom, water sources all the way up (use kelp), then the dropper and its clock.',
      'Add the cellar, the outside wall, the keep in the middle, and last the dragon. Follow the layers up. The dragon is hollow, which saves blocks.',
    ],
    how: [
      'Put anything into the four input barrels beside the lift. Place 1-N-01 is right behind the input wiring: reach over it.',
      'What you put in floats to the top, then runs down the whole spiral, past every sorting place.',
      'What finds no place ends in the unsorted barrels in the cellar, below the start of the gallery.',
      'The lamp beside the input is on while the first barrel still has items in it. A full trip takes about 17 minutes.',
      'Bulk has its own input: the barrel in the floor under the gallery, in the south-east. Each bulk place holds 3 barrels.',
    ],
    tips: [
      'Tools, armour, potions, discs and everything else that does not stack: put those on the cellar shelves by hand. The item list has a barrel for each of them.',
      'Magma blocks hurt when you stand on them. There are some on the perch and in the walls: sneak there, or use orange concrete.',
      'The ladder in the keep goes from the garden up to the dragon.',
      'The way in is the arch in the south-east. It leads under the gallery into the garden.',
      'Two water lifts save you the walk. The north one goes up and the south one goes down. They stop at every turn.',
      'In the garden: smelter in the north-west, portal in the north-east, workshop in the south-east, music and shulker loading in the south-west.',
      'Full shulker boxes: put one on an unload hopper beside the input and it empties itself. Take the box away by hand.',
      'An end portal cannot be made in survival. The green ring shows the size. Build over a stronghold if you want a real one.',
      'The garden is open to the sky. Keep it lit, so no monsters appear.',
      'Never put your renamed junk items into the input.',
    ],
    credit: { text: 'Features based on the video by FoundInMN:', url: 'https://www.youtube.com/watch?v=6UUEaCpTUSc' },
  },
}, (p, b) => {
  const G = T.base, M = T.mid, turns = T.turns;
  const put = (a: number, u: number, v: number, y: number, id: string, f = 0, h = 0) => { const [x, z] = at(a, u, v); p(x, y, z, id, f, h); };
  const wipe = (x: number, y: number, z: number) => b.set(x, y, z, undefined);
  const empty = (x: number, y: number, z: number) => !b.get(x, y, z);
  /** Quarter, u and v of a spot. */
  const where = (x: number, z: number) => { const dx = x - M, dz = z - M; if (-dz >= Math.abs(dx) && !(dx === dz && dx < 0)) return { a: 0, u: -dz, v: dx }; if (dx >= Math.abs(dz)) return { a: 1, u: dx, v: dz }; if (dz >= Math.abs(dx)) return { a: 2, u: dz, v: -dx }; return { a: 3, u: -dx, v: -dz }; };
  const round = (R0: number, R1: number, f: (x: number, z: number, r: number) => void) => { const n = Math.ceil(R1); for (let x = M - n; x <= M + n; x++) for (let z = M - n; z <= M + n; z++) { const r = Math.hypot(x - M, z - M); if (r >= R0 && r < R1) f(x, z, r); } };

  // ---- Garden ----
  round(0, 50.6, (x, z, r) => {
    const swirl = ((Math.atan2(z - M, x - M) / (Math.PI * 2)) * 4 + r / 15 + 8) % 1;
    p(x, G, z, r > 34 ? (dice(x, 0, z) < 0.3 ? 'stone_bricks' : STONE) : r < 13 && r > 11.6 ? 'stone_bricks' : swirl < 0.24 ? (swirl > 0.1 && swirl < 0.14 && Math.round(r) % 5 === 0 ? GLOW : dice(x, 1, z) < 0.4 ? 'gravel' : 'dirt_path') : 'grass_block');
  });

  // ---- The gallery: floor, ceiling light, rail and outside wall, winding up ----
  for (let t = 0; t <= turns; t++) round(35, 50.6, (x, z, r) => {
    const w = where(x, z), y = level(t, w.a, w.v), step = STEPS.includes(w.v), roof = t === turns;
    if (roof) { if (r < 49.6) p(x, y, z, r > 47 || r < 37 ? TRIM : Math.abs(r - 42) < 0.55 && (w.v + 60) % 5 === 0 ? GLOW : dice(x, y, z) < 0.6 ? 'stone_bricks' : dice(x, y, z) < 0.8 ? 'cobblestone' : 'andesite'); }
    else if (r < 49.6) p(x, y, z, r < 36 ? LOG : Math.abs(r - 39) < 0.55 && (w.v + 60) % 4 === 0 ? GLOW : r < 37 || r > 41 ? 'dark_oak_planks' : WOOD);
    // Rail with plants, where there is a drop.
    if (r < 36 && (y > G)) p(x, y + 1, z, step ? 'dark_oak_fence' : (w.v + 60) % 5 === 0 ? 'lantern' : 'dark_oak_fence');
    // Stair in front of the pillar where the floor goes up.
    if (step && !roof && r >= 36 && r < 42) p(x, y + 1, z, 'spruce_stairs', (w.a + 1) & 3);
    // The first turn stands on the ground while it is low.
    if (t === 0 && y - G < 4 && y > G) for (let i = G + 1; i < y; i++) p(x, i, z, STONE);
  });
  // ---- Outside: a gothic castle wall with buttresses, pointed windows and cracks of lava ----
  const RIM = 80, BAY = Math.PI / 8;
  /** Weathered stone: dark at the foot, lighter towards the top. */
  const rock = (x: number, y: number, z: number) => {
    if (y > G + 4 && crack([x + Math.sin(y * 0.3) * 1.5, y, z], 17, 40) < 0.75 && Math.sin(x * 0.09 + 1) + Math.sin(z * 0.08 + y * 0.07) > 0.15 - (y - 60) * 0.006) return dice(x, y, z) < 0.45 ? 'orange_concrete' : dice(x, y, z) < 0.8 ? 'magma' : 'yellow_concrete';
    const t = (y - G) / (RIM - G) + (dice(x >> 1, y >> 1, z >> 1) - 0.5) * 0.5, d = dice(x, y, z);
    return t < 0.18 ? (d < 0.5 ? 'deepslate_bricks' : 'cobbled_deepslate') : t < 0.42 ? (d < 0.55 ? 'deepslate_bricks' : d < 0.8 ? 'tuff' : 'cobblestone') : d < 0.62 ? 'stone_bricks' : d < 0.76 ? 'cobblestone' : d < 0.9 ? 'andesite' : 'tuff';
  };
  round(49.6, 57.5, (x, z, r) => {
    const ang = Math.atan2(z - M, x - M), off = ang - Math.round(ang / BAY) * BAY, s = Math.abs(off * 50.6), edge = Math.abs(9.94 - s); // s: blocks from the middle of a bay
    // Three rows of pointed windows in every bay: a tall pair of lights with a frame round them.
    const window = (y: number) => { for (const [lo, hi] of [[G + 8, G + 24], [G + 29, G + 45], [G + 50, G + 63]]) { if (y < lo - 1 || y > hi + 1) continue; const up = hi - y, w = Math.min(4.2, up < 6 ? 0.6 + Math.sqrt(Math.max(0, up)) * 1.5 : 4.2); if (s > w + 1.1) return 0; if (y < lo || y > hi || s > w) return 2; return s < 0.6 || (y - lo) % 6 === 5 ? 3 : 1; } return 0; };
    for (let y = G; y <= RIM + 3; y++) {
      const w = window(y), pier = edge < 1.7;
      if (r < 50.6) p(x, y, z, y > RIM ? DARK : w === 1 ? 'orange_glass' : w === 3 ? DARK : rock(x, y, z));
      else if (r < 51.6) { if (y <= RIM && (w === 2 || pier || (y - G) % 22 === 4)) p(x, y, z, w === 2 ? TRIM : pier ? rock(x, y, z) : TRIM); }
      // Buttresses, thinner in steps as they go up.
      else if (pier && y < RIM - 4 && r < (y < G + 22 ? 56.8 : y < G + 44 ? 55.2 : 53.8)) p(x, y, z, edge < 0.7 && r > 53 ? TRIM : rock(x, y, z));
      // The top hangs over the wall.
      if (r >= 50.6 && y > RIM - 5 && y <= RIM && r < 50.6 + (y - RIM + 5) * 0.75) p(x, y, z, y === RIM ? TRIM : (Math.floor(s) & 1) && y < RIM - 1 ? DARK : rock(x, y, z));
      if (y > RIM && r >= 52.4 && r < 54.4 && (y < RIM + 2 || Math.floor(s + 0.5) % 4 < 2)) p(x, y, z, TRIM);
      if (y > RIM && r < 52.4 && r >= 49.6) wipe(x, y, z);
    }
    // Pinnacles on the buttresses.
    if (edge < 2.4) for (let y = RIM + 1; y < RIM + 16; y++) { const k = y - RIM, R = k < 6 ? 2 : 2 - (k - 5) * 0.22, d = Math.hypot(r - 53.4, edge); if (d < R) p(x, y, z, k === 6 ? TRIM : k > 13 ? GLOW : k > 6 ? DARK : rock(x, y, z)); }
  });

  // ---- Sorting places ----
  const slice = (a: number, u: number, v: number, y: number, show: string) => {
    const out = (a + 2) & 3, q = (d: number, dy: number, id: string, f = 0, h = 0) => put(a, u - d, v, y + dy, id, f, h);
    q(0, 1, TORCH, a, 1); q(0, 2, 'hopper', out, 1); q(0, 3, 'hopper', out, 1);
    q(-1, 1, BASE); q(-1, 2, BASE); q(-1, 3, 'comparator', a, 0);
    for (const d of [-2, -3]) { q(d, 1, REP, out, 0); q(d, 2, BASE); q(d, 3, DUST); }
    q(-4, 1, BASE); q(-4, 2, DUST); q(1, 3, show);
    return out;
  };
  for (let t = 0; t < turns; t++) for (let a = 0; a < 4; a++) {
    SLOTS.forEach((c, n) => {
      const y = level(t, a, c.v), item = AUTO[t * PER_TURN + a * PER_SIDE + n], o = slice(a, c.u, c.v, y, item ? displayBlock(item[0]) : WHITE);
      put(a, c.u - 1, c.v, y + 2, 'barrel'); put(a, c.u - 1, c.v, y + 1, 'hopper', o, 1); put(a, c.u - 2, c.v, y + 1, 'barrel');
      put(a, c.u - 1, c.v, y + 4, WOOD);
      for (let i = 5; i < 8; i++) put(a, c.u - 1, c.v, y + i, i === 5 ? 'dark_oak_planks' : WHITE);
    });
    for (const c of COLS) if (c.pillar) {
      const y = level(t, a, c.v), lo = Math.min(c.u, c.u2) - 2, hi = Math.max(c.u, c.u2) + 4;
      for (let u = lo; u <= hi; u++) for (let i = 1; i < 9; i++) if (i < 8 || STEPS.includes(c.v)) put(a, u, c.v, y + i, u < Math.max(c.u, c.u2) ? (i === 4 && u === lo ? GLOW : LOG) : STONE);
    }
    // Corner between two quarters: a thick trunk.
    const y = level(t, a, T.reach);
    for (let u = 29; u <= 36; u++) for (let v = 29; v <= 36; v++) {
      const [x, z] = at(a, u, v), r = Math.hypot(u, v); if (r < 43.5 || r >= 49.6) continue;
      for (let i = 1; i < 8; i++) if (empty(x, y + i, z)) p(x, y + i, z, r < 45 ? (i === 4 ? GLOW : LOG) : STONE);
    }
  }

  // ---- The line: from the lift at the top, down the whole spiral ----
  type C = [number, number, number];
  const run = (y4: (a: number, v: number) => number, from: number, to: number) => {
    const c: C[] = [], add = (a: number, u: number, v: number, y: number) => { const [x, z] = at(a, u, v); c.push([x, y, z]); };
    for (let a = from; a >= to; a--) {
      for (let i = COLS.length - 1; i >= 0; i--) {
        const k = COLS[i], hi = y4(a, k.v + 0.5), low = y4(a, k.v);
        if (!k.pillar) { add(a, k.u, k.v, low); continue; }
        const d = Math.sign(k.u - k.u2); for (let u = k.u2; u !== k.u + d; u += d) add(a, u, k.v, hi);
        if (hi !== low) add(a, k.u, k.v, low);
      }
      if (a > to) { const u = COLS[0].u, y = y4(a, -T.reach); for (let v = T.reach + 1; v <= u; v++) add(a, u, -v, y); for (let w = u - 1; w > T.reach; w--) add(a, w, -u, y); }
    }
    return c;
  };
  const lay = (c: C[], down: boolean) => c.forEach(([x, y, z], i) => {
    const n = c[i + 1]; if (!n) { p(x, y, z, 'hopper', N, down ? 0 : 1); return; }
    if (n[1] < y) p(x, y, z, 'hopper', N, 0); else p(x, y, z, 'hopper', n[2] < z ? N : n[0] > x ? E : n[2] > z ? S : W, 1);
  });
  // The spiral as one long row of quarters. Quarter q of the row is turn q / 4, side q % 4.
  const all: C[] = []; { const u = COLS[0].u, y = level(turns - 1, 3, T.reach) + 4; for (const v of [31, 30]) { const [x, z] = at(3, u, v); all.push([x, y, z]); } }
  all.push(...run((q, v) => level(q >> 2, q & 3, v) + 4, turns * 4 - 1, 0));
  { const [x, z] = at(0, COLS[0].u, -30); for (let y = G + 4; y > 4; y--) all.push([x, y, z]); }
  // Unsorted barrels in the cellar.
  { const [x, z] = at(0, COLS[0].u, -30); for (let i = 0; i < 9; i++) all.push([x, 4, z + i]); lay(all, true); for (let i = 1; i < 9; i++) { p(x, 3, z + i, 'hopper', N, 0); p(x, 2, z + i, 'barrel'); p(x, 1, z + i, LOG); } }

  // ---- Item lift and input. i counts south from the lift, j counts east. ----
  const lx = M - 31, lz = M - 31, ly = level(turns - 1, 3, T.reach) + 5;
  const m = (i: number, j: number, y: number, id: string, f = 0, h = 0) => p(lx + j, y, lz + i, id, f, h);
  for (let y = G + 1; y <= ly + 1; y++) for (const [i, j] of [[0, 0], [-1, 0], [1, 0], [0, 1], [0, -1]]) if (y > G + 1 || (!i && !j)) m(i, j, y, i || j ? GLASS : y === G + 1 ? 'soul_sand' : y > ly ? GLASS : 'water');
  m(0, -1, ly - 1, 'hopper', W, 1); wipe(lx - 1, ly, lz); for (const [i, j] of [[-1, -1], [1, -1], [0, -2]]) m(i, j, ly, GLASS);
  // Clear the space round the input, under the gallery.
  for (let i = 1; i < 8; i++) for (let j = -1; j < 5; j++) for (let y = G + 1; y < G + 6; y++) wipe(lx + j, y, lz + i);
  for (let y = G + 2; y < G + 6; y++) m(1, 0, y, GLASS);
  for (let i = 1; i < 5; i++) { m(i, 0, G + 4, 'barrel'); m(i, 0, G + 3, 'hopper', N, i === 1 ? 0 : 1); }
  for (const i of [5, 6]) { m(i, 0, G + 3, 'hopper', N, 1); m(i, 0, G + 4, 'shulker_box'); m(i, 0, G + 1, LOG); m(i, 0, G + 2, LOG); }
  m(1, 0, G + 2, 'dropper', N); m(1, 0, G + 1, BASE);
  m(1, 1, G + 1, BASE); m(1, 1, G + 2, 'comparator', E, 1);
  for (const [i, j] of [[1, 2], [3, 2], [3, 1], [2, 1]]) { m(i, j, G + 1, BASE); m(i, j, G + 2, DUST); }
  m(2, 2, G + 1, BASE); m(2, 2, G + 2, REP, S, 0); m(3, 0, G + 1, DUST); m(2, 0, G + 1, REP, N, 0);
  m(4, 1, G + 3, BASE); m(4, 1, G + 4, 'comparator', E, 0); m(4, 2, G + 4, 'redstone_lamp');

  // ---- Water lifts for players, just inside the rail ----
  for (const [a, bottom] of [[0, 'soul_sand'], [2, 'magma']] as [number, string][]) {
    const stops = [0, G, ...Array.from({ length: turns }, (_, t) => level(t, a, 0))], end = stops[stops.length - 1] + 3;
    put(a, 34, 0, 0, bottom);
    for (let y = 1; y <= end; y++) { put(a, 34, 0, y, y === end ? GLASS : 'water'); if (y < end) for (const [u, v] of [[33, 0], [34, 1], [34, -1], [35, 0]]) put(a, u, v, y, GLASS); }
    for (const y of stops) { const u = y === G ? 33 : 35; for (const i of [1, 2]) put(a, u, 0, y + i, 'oak_fence_gate', a, 1); if (y) put(a, u, 0, y, y === G ? 'stone_bricks' : LOG); }
  }

  // ---- Garden places ----
  const spots = [[-17, -17], [17, -17], [17, 17], [-17, 17]].map(([x, z]) => [M + x, M + z]);
  for (const [cx, cz] of spots) for (let x = -8; x < 9; x++) for (let z = -8; z < 9; z++) { const d = Math.hypot(x, z); if (d < 8.6) { p(cx + x, G, cz + z, d > 7.6 ? LOG : (x + z) % 2 ? 'stone_bricks' : STONE); if (!empty(cx + x, G + 1, cz + z)) wipe(cx + x, G + 1, cz + z); } }
  const [[ax, az], [bx, bz], [dx, dz], [ex, ez]] = spots;
  for (let i = -6; i < 6; i++) {
    const x = ax + i, z = az - 3;
    p(x, G + 1, z, 'hopper', E, 1); p(x, G + 2, z, 'furnace', S); p(x, G + 3, z, 'hopper', N, 0); p(x, G + 4, z, 'hopper', i < 5 ? E : N, i < 5 ? 1 : 0);
    p(x, G + 1, z - 1, 'stone_bricks'); p(x, G + 2, z - 1, 'hopper', S, 1); p(x, G + 3, z - 1, 'hopper', i > -6 ? W : N, i > -6 ? 1 : 0);
  }
  p(ax - 7, G + 4, az - 3, 'hopper', E, 1); p(ax - 7, G + 5, az - 3, 'barrel'); p(ax + 6, G + 3, az - 4, 'hopper', W, 1); p(ax + 6, G + 4, az - 4, 'barrel');
  p(ax + 6, G + 1, az - 3, 'chest', S); p(ax + 7, G + 1, az - 3, 'chest', S);
  for (let i = -4; i < 5; i++) for (let j = 0; j < 7; j++) { p(bx + i, G + j, bz - 4, Math.abs(i) === 4 || j === 0 || j === 6 ? 'obsidian' : 'nether_portal'); }
  for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) if (Math.abs(i) + Math.abs(j) < 4) p(bx + i, G, bz + 3 + j, Math.max(Math.abs(i), Math.abs(j)) === 2 ? 'green_concrete' : 'black_concrete');
  p(dx, G + 1, dz, 'enchanting_table');
  for (let x = -2; x < 3; x++) for (let z = -2; z < 3; z++) if (Math.max(Math.abs(x), Math.abs(z)) === 2 && !(x < 0 && z < 0 && x + z < -2)) p(dx + x, G + 1, dz + z, 'bookshelf');
  ['crafting_table', 'smithing_table', 'grindstone', 'stonecutter', 'loom', 'cartography_table', 'anvil', 'brewing_stand', 'cauldron', 'blast_furnace', 'smoker', 'ender_chest'].forEach((id, i) => p(dx - 6 + i, G + 1, dz + 5, id, N));
  ['cobblestone', 'oak_planks', 'oak_log', 'glass', 'stone', 'dirt', 'sand', 'coal_block', 'iron_block'].forEach((id, i) => { const z = dz - 5 + i, x = dx + 5; p(x, G + 1, z, 'barrel'); p(x, G + 2, z, 'hopper', N, 0); p(x, G + 3, z, 'barrel'); p(x, G + 4, z, id); });
  p(ex, G + 1, ez, 'jukebox'); for (const [x, z, f] of [[-3, 0, W], [3, 0, E], [0, 3, S], [0, -3, N]]) for (let j = -1; j < 2; j++) p(ex + x + (z ? j : 0), G + 1, ez + z + (x ? j : 0), 'dark_oak_stairs', f);
  for (const x of [-4, -2]) { p(ex + x, G + 3, ez + 6, 'barrel'); p(ex + x, G + 2, ez + 6, 'hopper', N, 0); p(ex + x, G + 1, ez + 6, 'shulker_box'); }
  for (const [x, z] of [[2, 6], [4, 6], [3, 7]]) for (let i = 1; i < 6; i++) p(ex + x, G + i, ez + z, GLASS); p(ex + 3, G, ez + 6, 'iron_block');

  // ---- Beacon, south of the middle, so its light has a free way up ----
  for (let l = 0; l < 4; l++) for (let x = -4 + l; x <= 4 - l; x++) for (let z = -4 + l; z <= 4 - l; z++) p(M + x, G + 1 + l, M + 23 + z, 'iron_block');
  p(M, G + 5, M + 23, 'beacon');

  // ---- The dragon's keep: a slim tower that rises out of the garden and opens into a perch ----
  const F = 104;
  round(0, 21, (x, z, r) => {
    const ang = Math.atan2(z - M, x - M), B = Math.PI / 4, off = Math.abs(ang - Math.round(ang / B) * B) * 11, side = Math.min(Math.abs(x - M), Math.abs(z - M));
    for (let y = G + 1; y <= F + 1; y++) {
      const R = y < F - 13 ? 11.4 : y > F - 2 ? 19.6 : 11.4 + Math.pow((y - F + 13) / 12, 1.5) * 8.4, rib = off > 3.2;
      if (y > F) { if (r > 18.4 && r < 19.6 && Math.floor(ang * 14) % 2 === 0 && false) p(x, y, z, TRIM); continue; }
      if (r > R + (rib && y < F - 13 ? 0.8 : 0)) continue;
      if (y === F) { p(x, y, z, r > 18.2 ? TRIM : r > 3 && crack([x, 0, z], 9, 8) < 0.9 ? 'magma' : dice(x, y, z) < 0.6 ? 'stone_bricks' : 'cobblestone'); continue; }
      const inner = y < F - 3 && r < Math.min(R, 11.4) - 1.7;
      if (inner) { if ((y - G) % 14 === 0 && !(Math.abs(x - M) < 1 && z === M + 1)) p(x, y, z, (Math.round(r) === 5 && (x + z) % 3 === 0) ? GLOW : 'dark_oak_planks'); continue; }
      const h = (y - G) % 28, w = h > 6 && h < 24 ? Math.min(1.9, (24 - h) * 0.45) : 0, door = side < 2 && y < G + 5;
      if (door) continue;
      p(x, y, z, y > F - 13 ? (rib || (y - F) % 4 === 0 ? TRIM : rock(x, y, z)) : off < w && y < F - 14 ? 'orange_glass' : rib ? DARK : off < w + 1 && w ? TRIM : rock(x, y, z));
    }
  });
  for (let y = G + 1; y < F; y++) p(M, y, M, LOG);
  for (let y = G + 1; y <= F; y++) p(M, y, M + 1, 'ladder', N);
  // Flying buttresses carry the keep from the ring.
  for (let k = 0; k < 8; k++) {
    const A = Math.PI / 8 + (k * Math.PI) / 4, cx = Math.cos(A), cz = Math.sin(A);
    for (let u = 9; u < 50; u += 0.4) for (const c of [-1, -0.4, 0.4, 1]) {
      const t = (u - 11) / 38, hi = 97 - 13 * t, lo = Math.max(hi - 9 + 6 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0), x = Math.round(M + cx * u - cz * c), z = Math.round(M + cz * u + cx * c);
      for (let y = Math.round(lo); y <= hi; y++) if (empty(x, y, z)) p(x, y, z, y > hi - 1 ? TRIM : rock(x, y, z));
    }
  }

  // ---- The lava dragon ----
  dragon({
    b, put: (x, y, z, id) => p(x, y, z, id), x: M, z: M, floor: F, ground: G, facing: Math.PI * 0.75, scale: 1.25,
    tail: [[29, F + 23, 0], [40, F + 12, 0], [50, F - 4, 1], [58, F - 18, 2], [62, F - 36, 5], [62, F - 53, 9], [66, F - 67, 15], [75, F - 73, 22], [85, F - 68, 27], [89, F - 58, 28]],
    free: (x, _y, z) => Math.hypot(x - M, z - M - 23) > 2,
  }, { hide: ['red_concrete', 'red_concrete', 'nether_bricks', 'nether_bricks', 'black_terracotta', 'black_concrete'], belly: ['red_terracotta', 'brown_terracotta', 'black_terracotta'], seam: 'orange_terracotta', glow: ['yellow_concrete', 'glowstone', 'orange_concrete'], wing: ['black_concrete', 'black_terracotta', 'nether_bricks', 'black_terracotta', 'red_terracotta', 'orange_terracotta', 'orange_concrete'], horn: ['gray_concrete', 'blackstone', 'black_concrete'], claw: 'black_concrete', eye: 'glowstone', mouth: 'red_concrete', seed: 3 });

  // ---- Cellar ----
  const by = 7;
  round(34, 50.6, (x, z, r) => {
    const w = where(x, z); p(x, 0, z, Math.abs(r - 39) < 0.55 && (w.v + 60) % 3 === 0 ? GLOW : r < 41 ? WOOD : 'cobbled_deepslate');
    if (r < 35 || r >= 49.6) for (let y = 1; y < G; y++) if (empty(x, y, z) || (r < 35 && !['water', 'glass', 'oak_fence_gate'].includes(b.get(x, y, z)!.id))) p(x, y, z, STONE);
  });
  for (let a = 0; a < 4; a++) {
    for (const c of COLS) {
      if (c.pillar) { for (let u = Math.min(c.u, c.u2) - 2; u <= Math.max(c.u, c.u2) + 4; u++) for (let y = 1; y < G; y++) put(a, u, c.v, y, u === Math.min(c.u, c.u2) - 2 ? (y === 4 ? GLOW : LOG) : STONE); continue; }
      const n = SLOTS.indexOf(c), i = a * PER_SIDE + n;
      if (a < 2 && i < BULK.length) {
        const show = displayBlock(BULK[i]), o = (slice(a, c.u, c.v, by, show), (a + 2) & 3);
        for (let d = -4; d <= 0; d++) put(a, c.u - d, c.v, by, STONE);
        for (let y = 1; y < G; y++) if (y !== by + 3) put(a, c.u - 1, c.v, y, STONE);
        put(a, c.u - 1, c.v, by + 2, 'hopper', o, 1); for (const y of [9, 8, 7, 5, 3]) put(a, c.u - 2, c.v, y, 'hopper', N, 0); for (const y of [2, 4, 6]) put(a, c.u - 2, c.v, y, 'barrel');
        put(a, c.u - 2, c.v, 1, LOG); put(a, c.u - 2, c.v, 10, show); put(a, c.u - 2, c.v, 11, WOOD);
      } else {
        const k = a > 1 ? SHELF.indexOf(c) : -1, h = k < 0 ? -1 : (a - 2) * SHELF.length * 4 + k * 4;
        for (let y = 1; y < G; y++) { put(a, c.u - 1, c.v, y, STONE); put(a, c.u - 2, c.v, y, h >= 0 && y < 5 && h + 4 - y < HAND.length ? 'barrel' : y === 5 ? LOG : y > 5 ? WHITE : WOOD); }
        if (a === 1) for (const d of [0]) put(a, c.u - d, c.v, by + 3, STONE);
      }
    }
    for (let u = 29; u <= 36; u++) for (let v = 29; v <= 36; v++) { const [x, z] = at(a, u, v), r = Math.hypot(u, v); if (r > 43.5 && r < 49.6) for (let y = 1; y < G; y++) if (empty(x, y, z)) p(x, y, z, STONE); }
  }
  // Way in: an arch through the outside wall in the south-east, under the gallery.
  for (let x = 32; x < 41; x++) for (let z = 32; z < 41; z++) {
    const r = Math.hypot(x, z), side = Math.abs(x - z); if (r < 49 || r >= 58 || side > 4) continue;
    for (let y = G + 1; y < G + 5; y++) { const X = M + x, Z = M + z; if (side < 3 && y < G + 4) wipe(X, y, Z); else if (r >= 49.6 && r < 52.6) p(X, y, Z, y === G + 4 && !side ? GLOW : TRIM); }
  }
  // Bulk line, fed from the floor in the south-east.
  const bulk: C[] = [31, 32, 33].map((u) => { const [x, z] = at(1, u, 30); return [x, by + 4, z] as C; });
  bulk.push(...run(() => by + 4, 1, 0)); { const [x, z] = at(0, COLS[0].u, -T.reach); bulk.pop(); bulk.push([x, by + 4, z]); }
  lay(bulk, false); { const [x, z] = at(1, 31, 30); p(x, G, z, 'barrel'); }
});
