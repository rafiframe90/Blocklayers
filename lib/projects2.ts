import { DOWN, E, N, S, UP, W, make, supports } from './projectkit';

const DUST = 'redstone_dust', REP = 'repeater', TORCH = 'redstone_torch';
const TRY = 'Try it in a creative world first.';

export const thinDoor = make({
  id: 'door-3x3-thin', name: '3×3 door, one block thick', group: 'Redstone', size: [18, 12, 15], look: { axis: 'z', from: 0 },
  text: 'Iron door in a dark wall, with a button on each side. Above the floor, the redstone is only one block thick.',
  guide: {
    before: ['The look and features follow the video below. The wiring is our own, because the video points at most blocks without naming the spot.', 'These wires were tested in a redstone simulator with Bedrock rules, not in the game itself. ' + TRY, 'The first 4 layers are under the floor. The plan shows the door open, which is how you build it.'],
    steps: ['Dig out the first 4 layers and build them: wires, repeaters (set the ticks) and the two sticky pistons that face up.', 'Place the slime block on the upper piston and an iron block on top of it. Put obsidian on the four sides of that iron block.', 'Add the two low redstone torches next to the floor before the ones above it. If you do it the other way round, the pistons fire.', 'Build the pistons and iron blocks at the sides and top, then the rest of the torches and the wire to the top piston.', 'Place the copper bulb and the comparator. The bulb must be off.', 'Close the front and back walls and add the two buttons. Press one. The door should shut.'],
    how: ['Each press switches the copper bulb on or off. The comparator reads the bulb, so the door stays shut or open until the next press.', 'The sides move first. Then the two pistons under the floor push the slime block and the iron block up two spaces.', 'To open, the sides leave first, then the repeaters lower the middle one step at a time.'],
    tips: ['The bottom middle block is slime when the door is closed. It has to be, because it pulls the iron block back down.', 'Wait about 3 seconds between presses.', 'If it works backwards, press a button once while the bulb is taken out, then put the bulb back.'],
    credit: { text: 'Look and features based on the video by Wer11, from a design by Infinity_MC:', url: 'https://www.youtube.com/watch?v=oR5Wy4pun-w' },
  },
}, (p, b) => {
  const F = 4, c = 7, w = 9, door = 'iron_block', dark = 'gray_concrete', st = 'smooth_stone';
  // Walls in front and behind, with a light frame.
  for (const z of [w - 1, w + 1]) for (let x = 0; x < 18; x++) for (let y = F + 1; y < F + 8; y++) {
    const dx = Math.abs(x - c), dy = y - F; if (dx < 2 && dy < 4) continue;
    p(x, y, z, (dx === 3 && dy < 6) || (dy === 5 && dx < 4) ? 'quartz' : dark);
  }
  // Sides: a torch column on each side, all in one line with the door.
  for (const [s, f] of [[-1, E], [1, W]]) {
    for (let y = F + 1; y < F + 4; y++) { p(c + 2 * s, y, w, door); p(c + 3 * s, y, w, 'sticky_piston', f); }
    p(c + 4 * s, F - 2, w, st); p(c + 4 * s, F - 1, w, TORCH); p(c + 4 * s, F, w, st); p(c + 4 * s, F + 1, w, TORCH); p(c + 4 * s, F + 2, w, st); p(c + 4 * s, F + 3, w, DUST);
    p(c + 5 * s, F - 2, w, REP, s > 0 ? W : E, 0); p(c + 6 * s, F - 2, w, DUST);
  }
  // Top piston, fed through two torches at the right.
  p(c, F + 5, w, 'sticky_piston', N, DOWN); p(c, F + 4, w, door); p(c - 1, F + 4, w, dark); p(c + 1, F + 4, w, dark);
  p(c + 5, F + 3, w, st); p(c + 5, F + 4, w, TORCH); p(c + 5, F + 5, w, st); p(c + 5, F + 6, w, TORCH); p(c + 4, F + 6, w, DUST);
  for (const x of [c + 3, c + 2, c + 1]) p(x, F + 5, w, DUST);
  // Middle: two stacked pistons, slime and iron.
  p(c, F - 3, w, 'sticky_piston', N, UP); p(c, F - 2, w, 'sticky_piston', N, UP); p(c, F - 1, w, 'slime_block'); p(c, F, w, door);
  for (const [x, z] of [[c - 1, w], [c + 1, w], [c, w - 1], [c, w + 1]]) p(x, F, z, 'obsidian');
  for (let z = 1; z < 15; z++) for (let x = c - 1; x <= c + 1; x++) if (!b.get(x, F, z)) p(x, F, z, 'dark_oak_planks');
  // Buttons, wire between the walls, copper bulb and comparator.
  p(c + 7, F + 2, w + 2, 'stone_button', N); p(c + 7, F + 2, w - 2, 'stone_button', S);
  p(c + 7, F + 2, w, DUST); p(c + 7, F + 1, w, st); p(c + 7, F, w, 'copper_bulb'); p(c + 8, F, w, 'comparator', E, 0); p(c + 9, F, w, DUST);
  p(c + 9, F - 1, w - 1, DUST); for (const x of [c + 9, c + 8, c + 7]) p(x, F - 2, w - 2, DUST);
  // Main line round the back to the left side.
  for (let z = w - 7; z < w; z++) { p(c + 6, F - 2, z, DUST); p(c - 6, F - 2, z, DUST); }
  for (let x = c - 5; x < c + 6; x++) if (x === c + 4 || x === c - 4) p(x, F - 2, w - 7, REP, W, 0); else p(x, F - 2, w - 7, DUST);
  // The middle waits for the sides, then three delays in a row.
  p(c + 5, F - 2, w - 4, REP, W, 3); p(c + 4, F - 2, w - 4, REP, W, 3); p(c + 3, F - 2, w - 4, DUST); p(c + 3, F - 2, w - 3, st);
  for (const x of [c + 2, c + 1, c]) p(x, F - 1, w - 4, DUST);
  p(c, F - 1, w - 3, DUST); p(c, F - 1, w - 2, DUST); p(c + 1, F - 1, w - 2, DUST); p(c, F - 1, w - 1, REP, S, 0);
  p(c + 2, F - 2, w - 2, DUST); p(c + 3, F - 3, w - 2, DUST); p(c + 3, F - 3, w - 3, DUST); p(c + 2, F - 3, w - 3, REP, W, 3); p(c + 1, F - 3, w - 3, REP, W, 1);
  p(c, F - 3, w - 3, DUST); p(c, F - 3, w - 2, DUST); p(c, F - 3, w - 1, REP, S, 0);
  p(c - 1, F - 3, w - 3, REP, W, 3); p(c - 2, F - 3, w - 3, DUST); p(c - 2, F - 3, w - 2, REP, S, 3);
  for (const z of [w - 1, w, w + 1, w + 2]) p(c - 2, F - 3, z, DUST);
  p(c - 1, F - 2, w + 2, DUST); p(c, F - 2, w + 2, DUST); p(c, F - 2, w + 1, REP, N, 0);
  supports(b, 'light_blue_concrete');
});

export const ironPit = make({
  id: 'iron-farm-pit', name: 'Easy iron farm', group: 'Farms', size: [23, 10, 23], look: 'corner',
  text: '20 villagers in a pit under the grass. Water carries every golem into one lava corner.',
  guide: {
    before: ['This follows the video below. Its maker says it gives over 400 iron an hour. We have not tested it in the game. ' + TRY, 'Build it at least 150 blocks from any other village or villagers.', 'Layers 1 to 6 are under the ground. Layer 6 is the grass itself.'],
    steps: ['Dig a hole 5 by 5 and 6 blocks deep.', 'Place 20 beds: 5 on each side, in two layers. Fill the row between them with any block.', 'Cover the beds with a floor: one block in the middle, one in each corner, and 20 fletching tables in the rest.', 'Push 2 villagers in from a boat and throw in bread, carrots or potatoes until there are 20. Do not use villagers in green coats, because they never work.', 'Wait until all the babies have grown up. Place a torch in the middle and close the hole with top slabs.', 'Make the slab ring, two blocks away from the lid. Build up the lava corner and the water corner.', 'Place the hopper, the double chest and the upside-down stair above the chest.', 'Place the 3 signs, then pour the lava on the bottom sign.', 'Pour 15 buckets of water: one on the raised corner and 7 along each wall.', 'Turn the grass into path with a shovel, 5 blocks wide all the way round.'],
    how: ['Golems appear up to 8 blocks from the village centre. They cannot appear on dirt path or bottom slabs, so only the farm is left.', 'The water pushes them to the corner. The lava is at head height, so the iron drops below it into the hopper.', 'The water stops one block before the hopper.'],
    tips: ['No golems? Check that all 20 villagers have a bed and a job, then wait one day.', 'Never hit a golem yourself near the villagers.', 'Golems that appeared while you were building can be killed with a bucket of lava.', 'Cats may appear too. They only slow the farm a little.'],
    credit: { text: 'Based on the video by BlazedMC:', url: 'https://www.youtube.com/watch?v=pm8TbCQjHUQ' },
  },
}, (p, b) => {
  const c = 11, G = 5, st = 'stone';
  for (let x = c - 2; x <= c + 2; x++) {
    for (const y of [0, 1]) { p(x, y, c - 1, 'white_bed', N); p(x, y, c + 1, 'white_bed', S); p(x, y, c, st); }
    for (let z = c - 2; z <= c + 2; z++) {
      const corner = Math.abs(x - c) === 2 && Math.abs(z - c) === 2, mid = x === c && z === c;
      p(x, 2, z, corner || mid ? st : 'fletching_table'); p(x, G, z, 'smooth_stone_slab', N, 1);
    }
  }
  p(c, 3, c, 'torch');
  // Grass inside the ring, path outside it.
  for (let x = c - 10; x <= c + 10; x++) for (let z = c - 10; z <= c + 10; z++) {
    const r = Math.max(Math.abs(x - c), Math.abs(z - c)); if (r < 3) continue;
    p(x, G, z, r < 6 ? 'grass_block' : 'dirt_path');
    if (r === 5) p(x, G + 1, z, 'smooth_stone_slab');
  }
  // Lava corner, north-west: walls three high with slabs on top.
  const wall = (x: number, z: number, h: number) => { for (let i = 1; i <= h; i++) p(x, G + i, z, st); p(x, G + h + 1, z, 'smooth_stone_slab'); };
  for (let i = 0; i < 4; i++) { wall(c - 5 + i, c - 5, 3); wall(c - 5, c - 5 + i, 3); }
  const a = c - 4;
  p(a, G + 3, a, 'lava'); p(a, G + 2, a, 'oak_sign', N); p(a + 1, G + 3, a, 'oak_sign', N); p(a, G + 3, a + 1, 'oak_sign', W);
  p(a, G, a, 'hopper', W, 1); p(a - 1, G, a, 'chest', S); p(a - 2, G, a, 'chest', S); p(a - 1, G + 1, a, 'stone_stairs', E, 1);
  // Water corner, south-east, one block higher.
  for (let i = 0; i < 3; i++) { wall(c + 5 - i, c + 5, 2); wall(c + 5, c + 5 - i, 2); }
  const q = c + 4; for (const [x, z] of [[q, q], [q - 1, q], [q, q - 1]]) p(x, G + 1, z, st);
  p(q, G + 2, q, 'water');
  for (let i = 2; i < 9; i++) { p(q - i, G + 1, q, 'water'); p(q, G + 1, q - i, 'water'); }
  void b;
});

export const raid = make({
  id: 'raid-farm', name: 'Raid farm', group: 'Farms', size: [22, 48, 11], look: 'corner',
  text: 'A tower on a pillager outpost. It collects ominous bottles, then uses them for raids.',
  guide: {
    before: ['This follows the video below. The trident killer uses our own clock, tested in a simulator, because the video does not say exactly where its parts go. The whole farm has not been tested in the game. ' + TRY, 'You need a pillager outpost with one spawn spot, more than 100 blocks from any village. The video shows how to check this with a pumpkin beside the outpost chest.', 'You need one trident, one villager and a sword with Looting III. Raids are dangerous, so bring good armour.'],
    steps: ['Take down the outpost tower. Find the 2×2 spot where the pillagers appear, and put the scaffolding exactly there. It is in layer 2 at the west end.', 'Build the walls round it, the two cobblestone walls, the soul sand and the four signs. Pour the two water sources behind the scaffolding.', 'Build the bubble column. Fill it with water from the top, then plant kelp all the way up on dirt to turn it into sources. Break the kelp and put the soul sand back.', 'Build the pillar with the ladder, then the trident killer: 4 hoppers, 4 pistons, and the ring of repeaters and dust. Add the redstone torch last. The pistons should fire one after another.', 'Build the water channel from the column. The open fence gates stop the water, and the pillagers fall through.', 'Build the drop shaft and the 5×5 platform. Place all the signs before the water and lava.', 'Cover every top with leaves, as in the plan. Raiders must have no other block to stand on.', 'Build the leaf box with the bed and the job block. Bring the villager up in a boat on a lead, then close the box and remove every spare block.', 'Stand next to the killer and throw the trident in through the slab opening.'],
    how: ['Pillagers rise in the bubble column and fall into the killer. Captains drop ominous bottles into the chest.', 'Drink a bottle near the villager. The raid starts, and the raiders land on the 5×5 platform.', 'Water pushes them into the shaft. Ravagers are taller, so they hit the lava. The others walk under it and fall down to the trident.'],
    tips: ['Kills by your trident count as yours, so you get the experience. Hold the Looting sword for better loot.', 'If raiders appear outside, look for a block without leaves on top.', 'Keep the villager box closed. Without a living villager there is no raid.', 'The chest fills up quickly. Add more chests and hoppers under it.'],
    credit: { text: 'Based on the video by BlazedMC:', url: 'https://www.youtube.com/watch?v=gmMrMcODigQ' },
  },
}, (p, b) => {
  const X = 10, Z = 4, K = 28, P = K + 10, leaf = 'oak_leaves', g = 'glass', st = 'stone_bricks';
  const q = (x: number, y: number, z: number, id: string, f = 0, h = 0) => p(x + X, y, z + Z, id, f, h);
  const two = [0, 1];
  // Outpost spawn spot, west end.
  for (let x = -9; x <= -4; x++) for (let z = -1; z < 3; z++) q(x, 0, z, 'cobblestone');
  for (const z of two) { q(-8, 1, z, 'scaffolding'); q(-7, 1, z, 'scaffolding'); q(-8, 2, z, 'water'); q(-6, 1, z, 'cobblestone_wall'); q(-5, 1, z, st); q(-5, 2, z, 'soul_sand'); }
  for (let y = 1; y < 4; y++) { for (let z = -1; z < 3; z++) q(-9, y, z, g); for (let x = -8; x < -5; x++) for (const z of [-1, 2]) q(x, y, z, g); }
  q(-6, 4, -1, g); q(-6, 4, 2, g);
  for (const y of [3, 4]) { q(-6, y, 0, 'oak_sign', N); q(-6, y, 1, 'oak_sign', S); }
  // Bubble column.
  const T = K + 3;
  for (let y = 1; y < T + 2; y++) { for (const z of [-1, 2]) q(-5, y, z, g); for (const z of two) { if (y > 4) q(-6, y, z, g); if (y < T) q(-4, y, z, g); if (y > 2 && y <= T) q(-5, y, z, 'water'); } }
  // Channel to the killer.
  for (let x = -4; x < 0; x++) { for (const z of two) q(x, T - 1, z, g); for (const z of [-1, 2]) { q(x, T, z, g); q(x, T + 1, z, g); } }
  for (let x = -6; x < 0; x++) for (let z = -1; z < 3; z++) q(x, T + 2, z, leaf);
  for (const z of two) q(-1, T, z, 'oak_fence_gate', E, 1);
  // Trident killer: four pistons round a 2x2 space, with hoppers below.
  q(0, K - 1, 0, 'hopper', E, 1); q(1, K - 1, 0, 'hopper', S, 1); q(0, K - 1, 1, 'hopper', E, 1); q(1, K - 1, 1, 'hopper', N, 0);
  q(1, K - 2, 1, 'chest', S); q(2, K - 2, 1, 'chest', S);
  q(-1, K, 0, 'piston', E); q(1, K, -1, 'piston', S); q(2, K, 1, 'piston', W); q(0, K, 2, 'piston', N);
  q(-1, K, 1, g); q(0, K, -1, g); q(2, K, 0, g); q(1, K, 2, 'smooth_stone_slab');
  // Clock ring. One torch turns the signal round, so it never stops.
  const ring: [number, number][] = [];
  for (let z = 2; z >= -3; z--) ring.push([-3, z]); for (let x = -2; x < 5; x++) ring.push([x, -3]); for (let z = -2; z < 5; z++) ring.push([4, z]); for (let x = 3; x > -2; x--) ring.push([x, 4]);
  for (const [x, z] of ring) q(x, K, z, DUST);
  q(-1, K, -3, REP, E, 2); q(4, K, -1, REP, S, 2); q(2, K, 4, REP, W, 2); q(-2, K, 4, REP, W, 0); q(-3, K, 4, 'smooth_stone'); q(-3, K, 3, TORCH, S, 1);
  q(-2, K, 0, REP, E, 0); q(1, K, -2, REP, S, 0); q(3, K, 1, REP, W, 0); q(0, K, 3, REP, N, 2);
  for (const [x, z] of [...ring, [-2, 4], [-3, 4], [-3, 3], [-2, 0], [1, -2], [3, 1], [0, 3]] as [number, number][]) { q(x, K - 1, z, st); q(x, K + 1, z, leaf); }
  // Place to stand, ladder, and a leaf floor below the chest.
  for (const [x, z] of [[1, 3], [2, 3], [2, 2], [3, 2], [1, 2]]) q(x, K - 1, z, leaf);
  for (let y = 0; y < K - 1; y++) q(4, y, 3, st);
  for (let y = 0; y < K; y++) q(3, y, 3, 'ladder', E);
  for (let x = 0; x < 4; x++) q(x, K - 4, 2, leaf); q(2, K - 4, 3, leaf); q(1, K - 4, 3, leaf);
  // Drop shaft.
  for (let y = K + 1; y < P + 8; y++) for (let x = -1; x < 3; x++) for (let z = -1; z < 3; z++) {
    if (two.includes(x) && two.includes(z)) continue;
    if (x === -1 && two.includes(z) && (y === T || y === T + 1)) continue;
    if (x === 2 && two.includes(z) && y > P && y < P + 4) continue;
    q(x, y, z, x === 2 && y === P ? st : g);
  }
  // 5x5 platform, open to the sky.
  for (let x = 3; x < 8; x++) for (let z = -1; z < 4; z++) q(x, P, z, st);
  for (let y = P; y < P + 8; y++) { for (let x = 3; x < 9; x++) for (const z of [-2, 4]) q(x, y, z, g); for (let z = -1; z < 4; z++) q(8, y, z, g); q(2, y, -2, g); q(2, y, 3, g); q(2, y, 4, g); }
  q(7, P + 1, -1, 'water'); q(7, P + 1, 3, 'water');
  // Only the west half of the shaft is open here, so ravagers are too wide to fall in.
  for (const z of two) q(1, P, z, st);
  // The first signs stop the water. The others hold the lava at ravager height.
  for (const [z, f] of [[0, N], [1, S]]) { q(0, P + 1, z, 'oak_sign', f); q(1, P + 2, z, 'oak_sign', f); q(1, P + 3, z, 'lava'); q(2, P + 3, z, 'oak_sign', f); q(0, P + 3, z, 'oak_sign', f); }
  // Leaves on every top.
  for (let x = -1; x < 9; x++) for (let z = -2; z < 5; z++) if (b.get(x + X, P + 7, z + Z) || (two.includes(x) && two.includes(z)) || (x === 2 && two.includes(z))) q(x, P + 8, z, leaf);
  // Villager box.
  const V = P + 1;
  for (let y = V - 1; y < V + 4; y++) for (let x = 9; x < 11; x++) for (let z = -1; z < 3; z++) if (y === V - 1 || y === V + 3 || x === 10 || z === -1 || z === 2) q(x, y, z, leaf);
  q(9, V, 1, 'red_bed', N); q(9, V, 2, 'fletching_table'); q(9, V + 1, -1, 'glass');
  q(11, V + 1, 0, 'torch'); q(11, V, 0, leaf);
});

export const breeder2 = make({
  id: 'villager-breeder-2', name: 'Villager breeder', group: 'Farms', size: [13, 9, 26], look: 'corner',
  text: '3 farmers, 8 adult beds and 22 baby beds. Babies are washed into a waiting room by themselves.',
  guide: {
    before: ['This follows the Bedrock breeding rules, but it has not been built in the game yet. ' + TRY, 'Build it at least 100 blocks from other villages and from the iron farm.', 'What is better than the first version: twice the baby beds, 3 farmers, and babies are moved out on their own.'],
    steps: ['Build the lowest level: the water channel, the tunnel and the waiting room. Pour one water source at each end of the channel.', 'Build the farm floor with the water in the middle, put a composter on the water, and plant carrots.', 'Add the other two composters and the 8 white beds.', 'Build the wall with the 1-block-high gaps and the row of open trapdoors behind it.', 'Bring in 2 or more adults and give each one 12 carrots or 3 bread. Let them sleep one night in the white beds.', 'Place the 22 yellow beds, then close the glass roof.'],
    how: ['Adults breed while there is a free bed. The 22 yellow beds allow 22 babies in one go.', 'A baby sees a free yellow bed and walks through a gap. It thinks an open trapdoor is a floor, so it falls into the channel.', 'The water carries it through the tunnel into the waiting room, where it grows up. Adults are too tall for the gaps.'],
    tips: ['When the waiting room is full, move the villagers about 100 blocks away, for example to the trading hall. That frees the beds.', 'Angry particles mean there is no free bed.', 'If nobody farms, break and replace the composters.', 'Keep villagers in green coats out of the 8 adult places. They can breed, but they never farm.'],
  },
}, (p, b) => {
  const F = 3, st = 'stone_bricks';
  for (let x = 0; x < 13; x++) for (let z = 0; z < 21; z++) {
    const edge = x === 0 || x === 12 || z === 0 || z === 20;
    // Floor level.
    if (edge) { for (let y = F; y < F + 5; y++) p(x, y, z, y === F ? st : y === F + 4 || y === F + 1 ? 'oak_planks' : (x === 0 || x === 12) && (z === 0 || z === 20) ? 'oak_log' : 'glass'); }
    else if (z === 14) { p(x, F, z, st); if (x % 2 === 0) p(x, F + 1, z, st); for (let y = F + 2; y < F + 5; y++) p(x, y, z, 'glass'); }
    else if (z === 15) p(x, F, z, 'oak_trapdoor', N, 1);
    else if (z < 10 && x > 1 && x < 11) { if (x === 6 && z === 5) { p(x, F, z, 'water'); p(x, F + 1, z, 'composter'); p(x, F - 1, z, st); } else { p(x, F, z, 'farmland'); p(x, F + 1, z, 'carrots'); } }
    else p(x, F, z, 'oak_planks');
    p(x, F + 5, z, edge ? 'oak_slab' : 'glass');
  }
  p(1, F + 1, 10, 'composter'); p(11, F + 1, 10, 'composter');
  for (const x of [1, 2, 3, 4, 8, 9, 10, 11]) p(x, F + 1, 13, 'white_bed', N);
  for (let x = 1; x < 12; x++) { p(x, F + 1, 16, 'yellow_bed', S); p(x, F + 1, 18, 'yellow_bed', S); }
  // Channel under the trapdoors, two blocks high.
  for (let x = 0; x < 13; x++) for (const z of [14, 15, 16]) { p(x, 0, z, st); if (z !== 15 || x === 0 || x === 12) if (!(z === 16 && x === 6)) for (const y of [1, 2]) p(x, y, z, st); }
  p(1, 1, 15, 'water'); p(11, 1, 15, 'water');
  // Tunnel under the beds to the waiting room.
  for (let z = 17; z < 21; z++) { p(6, 0, z, st); for (const x of [5, 7]) for (const y of [1, 2]) p(x, y, z, st); }
  for (let x = 3; x < 10; x++) for (let z = 21; z < 26; z++) {
    const e = x === 3 || x === 9 || z === 25 || (z === 21 && x !== 6);
    p(x, 0, z, st); if (e) { p(x, 1, z, st); p(x, 2, z, 'glass'); } p(x, 3, z, e ? 'oak_slab' : 'glass');
  }
  for (const x of [3, 4, 5, 7, 8, 9]) { p(x, 1, 21, st); p(x, 2, 21, st); }
  p(6, 1, 25, 'oak_fence_gate', 0); p(6, 2, 25, 'oak_fence_gate', 0);
  p(4, 1, 24, 'torch'); p(8, 1, 24, 'torch');
  for (const [x, z] of [[3, 3], [9, 3], [3, 8], [9, 8], [6, 12], [3, 17], [9, 17]]) p(x, F + 4, z, 'lantern', 0, 1);
  void b;
});

const JOBS = ['lectern', 'lectern', 'smithing_table', 'grindstone', 'blast_furnace', 'fletching_table', 'composter', 'barrel', 'lectern', 'lectern', 'brewing_stand', 'cartography_table', 'loom', 'smoker', 'stonecutter', 'cauldron'];
export const hall = make({
  id: 'trading-hall', name: 'Trading hall', group: 'Farms', size: [23, 8, 17], look: 'corner',
  text: '16 villagers, all 13 jobs, and a room for curing zombie villagers.',
  guide: {
    before: ['This follows the Bedrock trading rules, but it has not been built in the game yet. ' + TRY, 'Build it at least 100 blocks from the breeder and the iron farm, so the villagers do not mix up their beds.', 'There are 4 librarians and one of every other job. Change any job block you like.'],
    steps: ['Build the floor, the back walls and the walls between the booths.', 'Place a bed in every booth. On Bedrock a villager needs a bed to refill its trades.', 'Build the roof with a trapdoor above each booth, and the rails beside the trapdoors.', 'Bring one villager at a time along the rail. Break the cart next to the booth and push the villager through the trapdoor. Close the trapdoor.', 'Wait until the villager has linked to its bed, then place its job block at the counter.', 'Check the trades. If you do not like them, break the job block and place it again. Then trade once to lock them.'],
    how: ['Each villager stands behind its own job block. The gap above the counter is 1 block high, so you can trade but nobody can walk out.', 'A villager only refills its trades when it can reach its job block and has a bed.'],
    tips: ['Fill the booths one by one. If you place all the job blocks first, villagers will take the wrong ones.', 'The barred room at the east end is for curing. Bring a zombie villager in, throw a splash potion of Weakness, then use a golden apple. It takes a few minutes, and you get cheaper trades.', 'Keep the lights on and the doors shut at night.', 'Librarians sell enchanted books. Reroll the four lecterns until you have the books you want.'],
  },
}, (p, b) => {
  const m = 8, st = 'stone_bricks';
  for (let x = 0; x < 23; x++) for (let z = 0; z < 17; z++) p(x, 0, z, Math.abs(z - m) < 3 ? 'spruce_planks' : st);
  JOBS.forEach((job, i) => {
    const n = i < 8, x = 1 + (i % 8) * 2, s = n ? -1 : 1, at = (d: number) => m + s * d;
    // Counter, villager, bed. d counts away from the middle.
    p(x, 1, at(3), job, n ? S : N);
    p(x, 1, at(5), 'red_bed', n ? N : S);
    p(x, 3, at(3), 'oak_planks'); p(x, 4, at(3), 'oak_planks');
    p(x, 4, at(4), 'oak_trapdoor', n ? N : S, 0);
    for (const d of [5, 6]) p(x, 4, at(d), st);
  });
  for (const s of [-1, 1]) {
    for (let x = 0; x < 17; x++) { for (let y = 1; y < 5; y++) p(x, y, m + s * 7, st); p(x, 5, m + s * 5, 'rail', E); }
    for (let x = 0; x < 17; x += 2) for (let d = 3; d < 7; d++) for (let y = 1; y < 5; y++) p(x, y, m + s * d, d === 3 ? 'spruce_log' : 'oak_planks');
    // Curing room and its other half, used as a store.
    for (let x = 17; x < 23; x++) for (let y = 1; y < 5; y++) { p(x, y, m + s * 7, st); }
    for (let d = 3; d < 7; d++) for (let y = 1; y < 5; y++) p(22, y, m + s * d, st);
    for (let x = 17; x < 23; x++) for (let y = 1; y < 5; y++) p(x, y, m + s * 3, s < 0 && x < 22 && y < 4 ? 'iron_bars' : st);
  }
  p(19, 1, m - 3, 'iron_door', S); p(18, 2, m - 2, 'stone_button', N); b.set(18, 2, m - 3, undefined); p(18, 2, m - 3, st); p(18, 1, m - 3, st);
  b.set(19, 1, m + 3, undefined); b.set(19, 2, m + 3, undefined); p(19, 1, m + 3, 'spruce_door', N);
  p(21, 1, m - 5, 'red_bed', N); for (const x of [18, 20, 21]) p(x, 1, m + 6, 'chest', N);
  // Ends of the walkway.
  for (const x of [0, 22]) for (let y = 1; y < 5; y++) for (let d = -2; d < 3; d++) if (!(d === 0 && y < 3)) p(x, y, m + d, y === 2 && Math.abs(d) === 1 ? 'glass' : 'spruce_planks');
  p(0, 1, m, 'spruce_door', W); p(22, 1, m, 'spruce_door', E);
  for (let x = 0; x < 23; x++) for (let d = -2; d < 3; d++) p(x, 5, m + d, d === 0 && x % 4 === 2 ? 'sea_lantern' : 'glass');
  for (let x = 17; x < 23; x++) for (const s of [-1, 1]) for (let d = 3; d < 7; d++) p(x, 5, m + s * d, 'spruce_slab');
  for (const x of [20]) for (const s of [-1, 1]) p(x, 4, m + s * 5, 'lantern', 0, 1);
});

const ITEMS = [
  ...['white', 'light_gray', 'gray', 'black', 'brown', 'red', 'orange', 'yellow', 'lime', 'green', 'cyan', 'light_blue', 'blue', 'purple', 'magenta', 'pink'].map((c) => c + '_wool'),
  'cobblestone', 'stone', 'cobbled_deepslate', 'dirt', 'sand', 'gravel', 'oak_log', 'spruce_log', 'birch_log', 'cherry_log', 'coal_block', 'iron_block', 'gold_block', 'redstone_block', 'diamond_block', 'emerald_block',
];
export const sorter = make({
  id: 'item-sorter', name: 'Item sorter hall', group: 'Redstone', size: [21, 8, 23], look: 'corner',
  text: 'Drop everything into one barrel. 32 kinds of item go to their own place, with a rainbow wall that shows what is where.',
  guide: {
    before: ['The hall is inspired by the video below, with its long walls of coloured blocks. That one is a huge Java machine that sorts every item in the game. This is a smaller one made for Bedrock, with 32 places.', 'The locks were tested in a redstone simulator, not in the game itself. ' + TRY],
    steps: ['Build one sorting slice first and test it. All 32 are the same.', 'In a slice: the lower hopper, the redstone torch under it, the repeater, the dust, the comparator and the upper hopper. The upper hopper points at the coloured block.', 'Fill the upper hopper before you connect it to the top line. Put 41 of the item in the first slot. Put 1 renamed junk item in each of the other 4 slots.', 'Build the line of hoppers on top. It runs along the north wall, over the walkway, and back along the south wall.', 'Place the input barrel at the start and the two overflow barrels at the end. Then test with a few items.', 'Leave the top of the machine open until everything works, then roof it over.'],
    how: ['Items travel along the top line. An upper hopper only has room for its own item, so it picks out just that one.', 'One extra item makes the comparator strong enough to switch off the torch. The lower hopper opens, and the item drops into the barrels.', 'Things that have no place go to the overflow barrels at the end.'],
    tips: ['The coloured block above the barrels shows which item goes there. To change one, change the block and refill the upper hopper.', 'Only use items that stack to 64. Tools, eggs and pearls go to the overflow.', 'Never put your renamed junk items into the input barrel.', 'Pour items in slowly. Very full loads can slip past, and then you find them in the overflow.', 'Need more places? Use Select and Copy on one slice, and make the hall longer.'],
    credit: { text: 'Look inspired by the video by FoundInMN:', url: 'https://www.youtube.com/watch?v=6UUEaCpTUSc' },
  },
}, (p, b) => {
  const st = 'smooth_stone', dark = 'deepslate_bricks', L = 22;
  for (let x = 0; x < 21; x++) for (let z = 0; z < 23; z++) p(x, 0, z, z > 7 && z < 15 ? ((z === 8 || z === 14) ? dark : 'smooth_stone') : dark);
  for (const [side, a, s] of [[0, 5, 1], [1, L - 5, -1]]) {
    // s points from the machine to the walkway.
    const at = (d: number) => a + s * d, out = s > 0 ? S : N, back = s > 0 ? N : S;
    for (let i = 0; i < 16; i++) {
      const x = 2 + i;
      p(x, 1, at(0), TORCH, back, 1); p(x, 2, at(0), 'hopper', out, 1); p(x, 3, at(0), 'hopper', out, 1);
      p(x, 1, at(-1), st); p(x, 2, at(-1), st); p(x, 3, at(-1), 'comparator', back, 0);
      p(x, 1, at(-2), REP, out, 0); p(x, 2, at(-2), st); p(x, 3, at(-2), DUST);
      p(x, 1, at(-3), REP, out, 0); p(x, 2, at(-3), st); p(x, 3, at(-3), DUST);
      p(x, 1, at(-4), st); p(x, 2, at(-4), DUST);
      p(x, 2, at(1), 'barrel'); p(x, 1, at(1), 'hopper', out, 1); p(x, 1, at(2), 'barrel');
      p(x, 3, at(1), ITEMS[side * 16 + i]); p(x, 4, at(1), i % 4 === 1 ? 'sea_lantern' : dark); p(x, 5, at(1), dark);
      p(x, 4, at(0), 'hopper', side ? W : E, 1);
    }
    for (let x = 0; x < 21; x++) for (let y = 1; y < 6; y++) p(x, y, at(-5), dark);
    for (const x of [0, 20]) for (let d = -4; d < 3; d++) for (let y = 1; y < 6; y++) p(x, y, at(d), dark);
    for (const x of [1, 18, 19]) for (const y of [1, 2, 3, 5]) p(x, y, at(1), dark);
  }
  // Over the walkway, from the north line to the south line.
  p(18, 4, 5, 'hopper', S, 1); for (let z = 6; z < L - 5; z++) p(18, 4, z, 'hopper', S, 1); p(18, 4, L - 5, 'hopper', W, 1);
  // Input and overflow, both reached from the walkway.
  p(1, 4, 5, 'hopper', E, 1); p(1, 4, 6, 'hopper', N, 1); p(1, 5, 6, 'barrel');
  b.set(1, 3, L - 6, undefined);
  p(1, 4, L - 5, 'hopper', N, 1); p(1, 4, L - 6, 'hopper', N, 0); p(1, 3, L - 6, 'barrel'); p(1, 2, L - 6, 'hopper', N, 0); p(1, 1, L - 6, 'barrel');
  // Open ends with a light frame, and a glass roof over the walkway. The machine stays open on top, so you can reach it.
  for (const x of [0, 20]) { for (const z of [8, 14]) for (let y = 1; y < 6; y++) p(x, y, z, 'sea_lantern'); for (let z = 9; z < 14; z++) p(x, 5, z, dark); }
  for (let x = 0; x < 21; x++) for (let z = 6; z < 17; z++) p(x, 6, z, 'glass');
});
