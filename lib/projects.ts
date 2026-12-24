import { Build, unkey, type Cell, type Vec } from './build';
import type { View } from './layers';

type Put = (x: number, y: number, z: number, id: string, f?: number, h?: number) => void;
export interface Guide { before: string[]; steps: string[]; how: string[]; tips: string[] }
export interface Project { id: string; name: string; group: 'Redstone' | 'Farms' | 'Buildings'; text: string; size: Vec; look: View | 'corner'; guide?: Guide; cells: () => Map<number, Cell> }
const make = (p: Omit<Project, 'cells'>, f: (p: Put, b: Build) => void): Project => ({
  ...p,
  cells: () => { const b = new Build(); b.size = p.size; f((x, y, z, id, fc = 0, h = 0) => b.set(x, y, z, { id, f: fc, h }), b); return b.cells; },
});
const N = 0, E = 1, S = 2, W = 3, UP = 1, DOWN = 2;
const BACK: View = { axis: 'z', from: 1 };
/** Puts a block under every wire, repeater and torch that has nothing to stand on. */
function supports(b: Build, id: string) {
  for (const [k, c] of [...b.cells]) {
    const [x, y, z] = unkey(k);
    if (['redstone_dust', 'repeater'].includes(c.id) || (c.id === 'redstone_torch' && !c.h)) if (y > 0 && !b.get(x, y - 1, z)) b.set(x, y - 1, z, { id, f: 0, h: 0 });
  }
}

const flush2 = make({
  id: 'flush-door-2x2', name: '2×2 flush door', group: 'Redstone', size: [16, 9, 10], look: BACK,
  text: 'A hidden door that closes level with the wall. 12 sticky pistons.',
  guide: {
    before: ['These wires were tested in a redstone simulator with Bedrock rules, not in the game itself. Try it in a creative world first.', 'The front of the wall is on the south side. All the redstone is behind it and under the floor.', 'The plan shows the door open, with the lever on. That is how you should build it.'],
    steps: ['Build the blocks and place every sticky piston. Each arrow or facing in the steps matters.', 'Place the lever and switch it on before you add the redstone torches.', 'Add the dust, the repeaters (set the ticks) and then the torches. A piston may twitch, but all of them should end up pulled in.', 'Switch the lever off. The door should close level with the wall.', 'Cover the back and top once it works. Leave the wires and torches free.'],
    how: ['Side pistons slide the front pistons and door blocks into the doorway. The front pistons then push the door blocks forward into the wall.', 'To open, the front pistons let go first. The repeaters keep the side pistons waiting until that is done.'],
    tips: ['If a door block gets stuck, check the 4-tick repeaters first.', 'Swap the stone bricks for the block of your own wall. Use the same block for the four door blocks.', 'The lever is outside. To open it from inside too, put a second lever on the west side of the blue block under the first piece of dust behind the lever. The door is closed only when both are off.'],
  },
}, (p, b) => {
  const F = 3, w = 8, wall = 'stone_bricks', dust = 'redstone_dust', rep = 'repeater', torch = 'redstone_torch';
  // Wall with the 2x2 opening, and the floor of the passage.
  for (let x = 0; x < 16; x++) for (let y = F; y < 9; y++) if (!((x === 7 || x === 8) && (y === F + 1 || y === F + 2))) p(x, y, w, wall);
  for (const x of [7, 8]) for (let z = 1; z < w; z++) p(x, F, z, 'spruce_planks');
  // Pistons and door blocks, in the open position.
  for (const y of [F + 1, F + 2]) for (const [side, front, f] of [[5, 6, E], [10, 9, W]]) {
    p(side, y, w - 1, 'sticky_piston', f); p(side, y, w - 2, 'sticky_piston', f);
    p(front, y, w - 2, 'sticky_piston', S); p(front, y, w - 1, wall);
  }
  // One torch on each block runs a stack of two side pistons.
  for (const [t, r, f] of [[4, 3, E], [11, 12, W]]) for (const z of [w - 1, w - 2]) {
    p(t, F, z, 'smooth_stone'); p(t, F + 1, z, torch); p(t, F + 2, z, 'smooth_stone'); p(r, F, z, rep, f, 3);
  }
  // Lever, then wires down behind the wall.
  p(15, F + 2, w + 1, 'lever', N);
  p(15, F + 2, w - 1, dust); p(15, F + 1, w - 2, dust); p(15, F, w - 3, dust); p(15, F - 1, w - 4, dust); p(15, F - 2, w - 5, dust); p(14, F - 2, w - 5, dust); p(14, F - 2, w - 4, dust);
  p(14, F, w - 3, rep, W, 3); for (const z of [w - 3, w - 2, w - 1]) p(13, F, z, dust);
  // Main line under the passage.
  for (const x of [13, 12, 11, 10, 8, 7, 6, 4, 3]) p(x, F - 2, w - 4, dust);
  p(9, F - 2, w - 4, rep, W, 0); p(5, F - 2, w - 4, rep, W, 3);
  p(2, F - 1, w - 4, dust); for (const z of [w - 3, w - 2, w - 1]) p(2, F, z, dust);
  // Lower front pistons.
  for (const x of [7, 8]) { p(x, F - 2, w - 3, rep, S, 0); p(x, F - 2, w - 2, 'smooth_stone'); p(x, F - 1, w - 2, torch); }
  // Upper front pistons: a torch, then wires over the passage.
  p(13, F - 2, w - 5, rep, N, 0); p(13, F - 2, w - 6, 'smooth_stone'); p(13, F - 1, w - 6, torch); p(13, F, w - 6, 'smooth_stone');
  p(12, F, w - 6, dust); p(11, F + 1, w - 6, dust); p(10, F + 2, w - 6, dust); p(9, F + 3, w - 6, dust);
  for (let z = w - 6; z <= w - 2; z++) p(8, F + 4, z, dust); p(7, F + 4, w - 2, dust);
  p(7, F + 3, w - 2, 'smooth_stone'); p(8, F + 3, w - 2, 'smooth_stone');
  supports(b, 'light_blue_concrete');
});

const door3 = make({
  id: 'door-3x3', name: '3×3 piston door', group: 'Redstone', size: [14, 11, 12], look: BACK,
  text: 'A big doorway that closes from the sides, top and floor. 9 sticky pistons.',
  guide: {
    before: ['These wires were tested in a redstone simulator with Bedrock rules, not in the game itself. Try it in a creative world first.', 'The front is on the south side. Most of the redstone is under the floor, so dig down 4 blocks or build it raised.', 'The plan shows the door open, with the lever on. That is how you should build it.'],
    steps: ['Build the blocks and place every sticky piston. The two in the middle, under the floor, both face up.', 'Place the slime block on the upper of those two pistons, with a door block on top of it. That door block is part of the floor.', 'Keep obsidian on the four sides of that floor block. Slime sticks to other blocks and would jam.', 'Place the lever and switch it on before you add the redstone torches.', 'Add the dust, the repeaters (set the ticks) and then the torches. A piston may twitch, but all of them should end up pulled in.', 'Switch the lever off. The door should close.'],
    how: ['The sides slide in first. The top piston pushes one block down. The two pistons below push the slime block and the floor block up two spaces.', 'To open, the sides leave first, so the slime block has nothing to stick to. The three repeaters under the floor then lower the middle one step at a time.'],
    tips: ['When it is closed, the bottom middle block is the slime block. It has to be slime, because it pulls the block above it back down.', 'Wait about 3 seconds between lever clicks, so the pistons finish moving.', 'If the middle block stays up, check that the obsidian and the repeater ticks match the plan.'],
  },
}, (p, b) => {
  const F = 4, c = 6, w = 8, door = 'dark_prismarine', dust = 'redstone_dust', rep = 'repeater', torch = 'redstone_torch';
  // Front wall, one block in front of the door.
  for (let x = 0; x < 14; x++) for (let y = F; y < 11; y++) if (!(x >= c - 1 && x <= c + 1 && y > F && y < F + 4)) p(x, y, w + 1, 'stone_bricks');
  // Sides.
  for (const [s, f] of [[-1, E], [1, W]]) {
    for (let y = F + 1; y < F + 4; y++) { p(c + 2 * s, y, w, door); p(c + 3 * s, y, w, 'sticky_piston', f); }
    p(c + 4 * s, F, w, 'smooth_stone'); p(c + 4 * s, F + 1, w, torch); p(c + 4 * s, F + 2, w, 'smooth_stone'); p(c + 4 * s, F + 3, w, dust);
    p(c + 4 * s, F, w - 1, rep, S, 0); p(c + 4 * s, F, w - 2, dust); p(c + 4 * s, F, w - 3, s < 0 ? dust : 'smooth_stone');
  }
  p(c - 5, F + 3, w, dust);
  // Middle: top piston, then two stacked pistons, slime and a door block under the floor.
  p(c, F + 5, w, 'sticky_piston', N, DOWN); p(c, F + 4, w, door); p(c - 1, F + 4, w, 'stone_bricks'); p(c + 1, F + 4, w, 'stone_bricks');
  p(c, F - 3, w, 'sticky_piston', N, UP); p(c, F - 2, w, 'sticky_piston', N, UP); p(c, F - 1, w, 'slime_block'); p(c, F, w, door);
  for (const [x, z] of [[c - 1, w], [c + 1, w], [c, w - 1], [c, w + 1]]) p(x, F, z, 'obsidian');
  for (let z = 1; z < w; z++) for (let x = c - 1; x <= c + 1; x++) if (!b.get(x, F, z)) p(x, F, z, 'spruce_planks');
  // Lever and the wire that says "open".
  p(c + 6, F + 2, w + 2, 'lever', N);
  p(c + 6, F + 2, w, dust); p(c + 6, F + 1, w - 1, dust); p(c + 6, F, w - 2, dust); p(c + 5, F, w - 2, dust);
  b.set(c + 4, F, w - 3, undefined);
  for (let z = w - 3; z >= w - 7; z--) p(c + 4, F - 1, z, dust);
  for (let x = c + 3; x >= c - 4; x--) if (x === c + 2) p(x, F - 1, w - 7, rep, W, 0); else p(x, F - 1, w - 7, dust);
  b.set(c - 4, F, w - 3, undefined);
  for (let z = w - 6; z <= w - 4; z++) p(c - 4, F - 1, z, dust); p(c - 4, F, w - 3, dust);
  // Turned round by a torch, this wire says "closed".
  p(c + 3, F - 2, w - 6, dust); p(c + 2, F - 2, w - 6, dust); p(c + 2, F - 2, w - 5, rep, S, 3); p(c + 2, F - 2, w - 4, 'smooth_stone'); p(c + 2, F - 1, w - 4, torch);
  p(c + 1, F - 1, w - 4, dust); p(c, F - 1, w - 4, dust); p(c, F - 1, w - 3, dust); p(c, F - 1, w - 2, dust); p(c + 1, F - 1, w - 2, dust);
  p(c, F - 1, w - 1, rep, S, 0);
  // First delay: the bottom piston.
  p(c + 2, F - 2, w - 2, dust); p(c + 3, F - 3, w - 2, dust); p(c + 3, F - 3, w - 3, dust); p(c + 2, F - 3, w - 3, rep, W, 3); p(c + 1, F - 3, w - 3, rep, W, 1);
  p(c, F - 3, w - 3, dust); p(c, F - 3, w - 2, dust); p(c, F - 3, w - 1, rep, S, 0);
  // Second delay: the upper piston while it is in its low position.
  p(c - 1, F - 3, w - 3, rep, W, 3); p(c - 2, F - 3, w - 3, dust); p(c - 2, F - 3, w - 2, rep, S, 3);
  for (const z of [w - 1, w, w + 1, w + 2]) p(c - 2, F - 3, z, dust);
  p(c - 1, F - 2, w + 2, dust); p(c, F - 2, w + 2, dust); p(c, F - 2, w + 1, rep, N, 0);
  // Over the top to the top piston.
  p(c + 5, F + 4, w, dust); p(c + 5, F + 5, w - 1, dust); p(c + 4, F + 5, w - 1, dust); p(c + 3, F + 5, w - 1, dust);
  for (const x of [c + 3, c + 2, c + 1]) p(x, F + 5, w, dust);
  supports(b, 'light_blue_concrete');
});

const iron = make({
  id: 'iron-farm', name: 'Iron farm', group: 'Farms', size: [20, 17, 20], look: 'corner',
  text: '20 villagers above a water floor that carries every golem into the lava.',
  guide: {
    before: ['This follows the Bedrock village rules, but it has not been built in the game yet. Try it in a creative world first.', 'Build it at least 100 blocks from any other village, bed or job block.', 'The bottom hopper layer can sit on the ground. Keep the farm loaded: stay within about 60 blocks, or closer if your simulation distance is 4.', 'You need 20 villagers. The farm can start at 10, but 20 lets two golems be alive at once.'],
    steps: ['Build the hoppers and chest at the bottom, then the walls of the shaft. The four signs go on before the lava. Signs hold the lava up.', 'Build the floor and the edge. Pour the water sources along the north and south edges first. The water should stop exactly at the channel in the middle.', 'Pour the four sources at the ends of the channel. They should flow to the hole and stop at its edge.', 'Build the villager room. Place the red bed first and bring one villager to it, so the village centre is over the hole.', 'Add the other beds and the rest of the villagers, then close the roof.', 'Wait one full day, so the villagers sleep and work. Golems can start after that.'],
    how: ['On Bedrock, golems come from the village itself. You need 20 beds, 10 villagers linked to beds, and 75% of them must have worked in the last day.', 'A golem can appear up to 8 blocks to the side and 6 blocks up or down from the village centre. The water floor fills that area.', 'The job blocks are the floor of the villager room, so everyone works just by standing on them.', 'The lava is at head height. The golem dies and the iron drops below the lava into the hoppers.'],
    tips: ['Slabs on the edge and roof stop golems from appearing there. Do not swap them for full blocks.', 'No golems? Break any beds or job blocks nearby, and check that every villager is linked to a bed.', 'Zombies must not reach the villagers. Keep the lanterns.', 'The game tries to add a golem about every 35 seconds on average, so the iron comes in slowly but never stops.'],
  },
}, (p, b) => {
  const P = 6, wall = 'stone_bricks', mid = [9, 10];
  // Collection and shaft.
  for (let x = 8; x < 12; x++) for (let z = 8; z < 12; z++) for (let y = P - 5; y < P - 1; y++) if (x === 8 || x === 11 || z === 8 || z === 11) p(x, y, z, wall);
  for (let x = 8; x < 12; x++) for (let z = 8; z < 12; z++) p(x, 0, z, wall);
  p(9, 1, 9, 'hopper', E, 1); p(9, 1, 10, 'hopper', E, 1); p(10, 1, 9, 'hopper', S, 1); p(10, 1, 10, 'hopper', E, 1);
  p(11, 1, 10, 'chest', E); p(11, 2, 10, 'glass');
  for (const x of mid) for (const z of mid) { p(x, P - 3, z, 'oak_sign', x === 9 ? W : E); p(x, P - 2, z, 'lava'); }
  // Water floor, 18 by 18, with a channel one block lower.
  for (let x = 0; x < 20; x++) for (let z = 0; z < 20; z++) {
    const edge = x === 0 || x === 19 || z === 0 || z === 19, ch = mid.includes(z);
    if (edge) { if (ch) p(x, P - 1, z, wall); p(x, P, z, wall); p(x, P + 1, z, wall); p(x, P + 2, z, 'smooth_stone_slab'); continue; }
    if (ch) { if (!mid.includes(x)) p(x, P - 1, z, wall); if (x === 1 || x === 18) p(x, P, z, 'water'); }
    else { p(x, P, z, wall); if (z === 1 || z === 18) p(x, P + 1, z, 'water'); }
  }
  // Villager room: beds on both sides of a floor of job blocks.
  const y = P + 5;
  for (let x = 4; x < 16; x++) for (let z = 6; z < 14; z++) {
    const edge = x === 4 || x === 15 || z === 6 || z === 13;
    p(x, y, z, !edge && mid.includes(z) ? 'fletching_table' : 'oak_planks');
    if (edge) for (let i = 1; i < 4; i++) p(x, y + i, z, i === 2 && (x + z) % 3 ? 'glass' : 'oak_planks');
    p(x, y + 4, z, 'oak_slab');
  }
  for (let x = 5; x < 15; x++) { p(x, y + 1, 7, x === 9 ? 'red_bed' : 'white_bed', S); p(x, y + 1, 12, 'white_bed', N); }
  // Hanging lights, above the walkway.
  for (const x of [6, 13]) for (const z of mid) p(x, y + 3, z, 'lantern', 0, 1);
});

const breeder = make({
  id: 'villager-breeder', name: 'Villager breeder', group: 'Farms', size: [13, 7, 22], look: 'corner',
  text: 'Farmers grow the food, 6 adults breed, and babies drop into their own room.',
  guide: {
    before: ['This follows the Bedrock village rules, but it has not been built in the game yet. Try it in a creative world first.', 'Build it at least 100 blocks from other villages and from the iron farm. Shared beds stop both from working.', 'You need 2 villagers to start. 6 adults is the full speed for this build.'],
    steps: ['Build the farm floor with the water in the middle, then put the composter on the water.', 'Plant carrots on all the farmland.', 'Build the walls, the 6 white beds for the adults and the baby room. The baby room floor is one block lower. Leave the yellow beds out for now.', 'Leave the row of gaps between the rooms exactly 1 block high.', 'Bring in 2 or more adults and give each one 12 carrots or 3 bread. Close the roof.', 'Let the adults sleep one night, so they take the white beds. Then place the yellow beds in the baby room.', 'When the baby room fills up, take the grown villagers out through the two gates.'],
    how: ['A farmer works at each composter, picks the carrots and throws spare food to the others.', 'Adults breed only while there is a free bed. The 10 extra beds are in the baby room, with open space above them.', 'Babies are under 1 block tall, so they fit through the gaps. They drop one block and are too tall to come back once they grow.'],
    tips: ['Villagers keep their bed until they are far away. Move grown villagers about 100 blocks off, so the beds become free and breeding goes on.', 'Angry particles mean there is no free bed.', 'Keep a farmer in the farm. If one changes job, break and replace the composter.', 'A baby can wander back while it is small. That is fine. It will go to the baby room again.'],
  },
}, (p) => {
  const y = 1; // farm floor
  for (let x = 0; x < 13; x++) for (let z = 0; z < 22; z++) {
    const edge = x === 0 || x === 12 || z === 0 || z === 21, nursery = z > 14;
    p(x, 0, z, 'stone_bricks');
    if (edge) { for (let i = 1; i < 6; i++) p(x, i, z, i === 1 ? 'stone_bricks' : i === 5 ? 'oak_planks' : (x === 0 || x === 12) && (z === 0 || z === 21) ? 'oak_log' : i === 2 ? 'oak_planks' : 'glass'); }
    else if (z === 14) { p(x, y, z, 'stone_bricks'); if (x % 2 === 0) p(x, 2, z, 'stone_bricks'); for (let i = 3; i < 6; i++) p(x, i, z, i === 5 ? 'oak_planks' : 'glass'); }
    else if (!nursery) {
      const farm = z > 0 && z < 10 && x > 1 && x < 11;
      if (x === 6 && z === 5) { p(x, y, z, 'water'); p(x, 2, z, 'composter'); }
      else if (farm) { p(x, y, z, 'farmland'); p(x, 2, z, 'carrots'); }
      else p(x, y, z, 'oak_planks');
    }
    p(x, 6, z, 'oak_slab');
  }
  // Adult beds, with a second composter beside them.
  for (const x of [2, 3, 4, 8, 9, 10]) p(x, 2, 12, 'white_bed', N);
  p(1, 2, 10, 'composter');
  // Baby beds. The space just inside the gaps stays free.
  for (const x of [1, 2, 3, 4, 5, 7, 8, 9, 10, 11]) p(x, 1, 18, 'yellow_bed', S);
  p(6, 1, 21, 'oak_fence_gate', 0); p(6, 2, 21, 'oak_fence_gate', 0);
  for (const [x, z] of [[3, 3], [9, 3], [3, 8], [9, 8], [6, 12], [3, 16], [9, 16], [6, 19]]) p(x, 5, z, 'lantern', 0, 1);
});

export const PROJECTS: Project[] = [flush2, door3, iron, breeder,
  make({ id: 'oak-cottage', name: 'Oak cottage', group: 'Buildings', size: [15, 13, 13], look: 'corner', text: 'A small starter house with a dark oak roof.' }, (p) => {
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
  make({ id: 'watchtower', name: 'Watchtower', group: 'Buildings', size: [11, 20, 11], look: 'corner', text: 'A round stone tower with a ladder and a lit top.' }, (p) => {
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
  make({ id: 'stone-bridge', name: 'Stone bridge', group: 'Buildings', size: [9, 9, 25], look: 'corner', text: 'An arched bridge with lantern posts.' }, (p) => {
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
export const PROJECT = new Map(PROJECTS.map((p) => [p.id, p]));
