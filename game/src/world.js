// The world: a seeded mountain pass of nine connected regions, one quest,
// gear that gates danger, foes that hunt, and a pass that changes when the
// quest is done. Pure logic — no DOM, no Date, no Math.random — so the same
// seed and the same moves always give the same run, and the same code can be
// tested under Node.

import { MAP, REGIONS, QUESTS, GEAR, FOES, PLAYER, PACK_MAX, TILES } from './config.js';
import { createRandom, rollInt, rollPick, rollShuffle } from './random.js';

// Room rectangles, row-major: [x, y, width, height] for regions 1..9.
const ROOMS = [
  [2, 2, 22, 8], [27, 2, 22, 8], [52, 2, 22, 8],
  [2, 12, 22, 8], [27, 12, 22, 8], [52, 12, 22, 8],
  [2, 22, 22, 8], [27, 22, 22, 8], [52, 22, 22, 8],
];
const DARK_REGIONS = new Set([5, 6]); // Ember Hollow and The Chasm are pitch dark.
const COLD_REGIONS = new Set([2, 7]); // The Frozen Stair and The High Pass.

function idx(x, y) {
  return y * MAP.width + x;
}

function roomCentre(room) {
  return { x: room[0] + Math.floor(room[2] / 2), y: room[1] + Math.floor(room[3] / 2) };
}

function roomOf(x, y) {
  for (let r = 0; r < 9; r += 1) {
    const [x0, y0, w, h] = ROOMS[r];
    if (x >= x0 && x < x0 + w && y >= y0 && y < y0 + h) return r;
  }
  return -1;
}

/** Bresenham line of sight: true when no wall stands between the two cells. */
export function hasLOS(grid, x0, y0, x1, y1) {
  let dx = Math.abs(x1 - x0);
  let dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0;
  let y = y0;
  for (;;) {
    if (x === x1 && y === y1) return true;
    if (!(x === x0 && y === y0) && grid[idx(x, y)] === TILES.wall) return false;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
    if (x === x1 && y === y1) return true;
    if (x < 0 || y < 0 || x >= MAP.width || y >= MAP.height) return false;
  }
}

export function createWorld(seed) {
  const rnd = createRandom(seed);
  const grid = new Array(MAP.width * MAP.height).fill(TILES.wall);
  const regionOf = new Array(MAP.width * MAP.height).fill(-1);

  // Rooms: floors, with a cold region's floor as snow.
  for (let r = 0; r < 9; r += 1) {
    const [x0, y0, w, h] = ROOMS[r];
    const floor = COLD_REGIONS.has(r) ? TILES.snow : TILES.floor;
    for (let y = y0; y < y0 + h; y += 1) {
      for (let x = x0; x < x0 + w; x += 1) {
        grid[idx(x, y)] = floor;
        regionOf[idx(x, y)] = r;
      }
    }
  }

  // Corridors: every neighbour pair in the 3x3 grid, carved 1 wide through
  // the walls, so the pass is one connected web with many ways around.
  const carveH = (x0, x1, y) => {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x += 1) {
      grid[idx(x, y)] = TILES.floor;
      if (regionOf[idx(x, y)] === -1) regionOf[idx(x, y)] = roomOf(x, y - 1) >= 0 ? roomOf(x, y - 1) : roomOf(x, y + 1);
    }
  };
  const carveV = (y0, y1, x) => {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y += 1) {
      grid[idx(x, y)] = TILES.floor;
      if (regionOf[idx(x, y)] === -1) regionOf[idx(x, y)] = roomOf(x - 1, y) >= 0 ? roomOf(x - 1, y) : roomOf(x + 1, y);
    }
  };
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      const a = roomCentre(ROOMS[row * 3 + col]);
      const b = roomCentre(ROOMS[row * 3 + col + 1]);
      carveH(a.x, b.x, a.y);
    }
  }
  for (let col = 0; col < 3; col += 1) {
    for (let row = 0; row < 2; row += 1) {
      const a = roomCentre(ROOMS[row * 3 + col]);
      const b = roomCentre(ROOMS[(row + 1) * 3 + col]);
      carveV(a.y, b.y, a.x);
    }
  }
  // Corridor cells that belong to no room count as the room they lead from.
  for (let i = 0; i < regionOf.length; i += 1) {
    if (regionOf[i] === -1 && grid[i] === TILES.floor) {
      const x = i % MAP.width;
      const y = Math.floor(i / MAP.width);
      regionOf[i] = roomOf(x, y) >= 0 ? roomOf(x, y) : 0;
    }
  }

  // Decorations, per region kind.
  const decor = (room, glyph, count) => {
    const [x0, y0, w, h] = ROOMS[room];
    for (let n = 0; n < count; n += 1) {
      const x = x0 + 1 + rollInt(rnd, w - 2);
      const y = y0 + 1 + rollInt(rnd, h - 2);
      if (grid[idx(x, y)] === TILES.floor || grid[idx(x, y)] === TILES.snow) grid[idx(x, y)] = glyph;
    }
  };
  decor(0, TILES.tree, 14); decor(1, TILES.tree, 10); decor(3, TILES.rock, 8);
  decor(4, TILES.shrine, 3); decor(5, TILES.rock, 10); decor(7, TILES.rock, 6);
  decor(8, TILES.rock, 5); decor(2, TILES.snow, 0);

  // The Chasm: a band of open drop across region 7's middle. Without a rope
  // it is a wall; with a rope you climb across it. Crows fly over it.
  const chasmRoom = ROOMS[6];
  for (let x = chasmRoom[0]; x < chasmRoom[0] + chasmRoom[2]; x += 1) {
    grid[idx(x, chasmRoom[1] + 4)] = TILES.chasm;
  }

  // A small pool in Wolf Hollow, for looks.
  decor(1, TILES.water, 4);

  // --- The quest: one per seed, in one of regions 2..8. ---
  const questId = rollPick(rnd, ['relic', 'curse', 'beast']);
  const quest = QUESTS[questId];
  const targetRegion = 1 + rollInt(rnd, 7); // regions 2..8 (index 1..7)
  let rumorRegion = 1 + rollInt(rnd, 7);
  while (rumorRegion === targetRegion) rumorRegion = 1 + rollInt(rnd, 7);
  const clue = `The old stone says: seek ${quest.target} in ${REGIONS[targetRegion].name}.`;
  const rumor = `A traveller swore he saw it in ${REGIONS[rumorRegion].name}. (A lie.)`;

  // Quest target tile, on open floor in the true region.
  const target = { x: 0, y: 0, kind: questId };
  {
    const [x0, y0, w, h] = ROOMS[targetRegion];
    for (;;) {
      const x = x0 + 1 + rollInt(rnd, w - 2);
      const y = y0 + 1 + rollInt(rnd, h - 2);
      if (grid[idx(x, y)] === TILES.floor || grid[idx(x, y)] === TILES.snow) {
        target.x = x; target.y = y;
        grid[idx(x, y)] = questId === 'relic' ? TILES.floor : questId === 'curse' ? TILES.floor : TILES.floor;
        break;
      }
    }
  }

  // --- Gear, placed so the run is always winnable. ---
  const items = [];
  const placeGear = (gearId, region, count = 1) => {
    const [x0, y0, w, h] = ROOMS[region];
    for (let n = 0; n < count; n += 1) {
      for (let tries = 0; tries < 40; tries += 1) {
        const x = x0 + 1 + rollInt(rnd, w - 2);
        const y = y0 + 1 + rollInt(rnd, h - 2);
        if ((grid[idx(x, y)] === TILES.floor || grid[idx(x, y)] === TILES.snow)
          && !items.some((it) => it.x === x && it.y === y)
          && !(x === target.x && y === target.y)) {
          items.push({ x, y, gear: gearId });
          break;
        }
      }
    }
  };
  placeGear('torch', 1);          // Wolf Hollow: before any dark region.
  placeGear('rope', 3);           // Crow's Roost: before the Chasm.
  placeGear('cloak', 2);          // The Frozen Stair: at its edge, cold bites.
  placeGear('spear', 5);          // Ember Hollow: guarded by golems.
  placeGear('charm', 4);          // The Old Shrine: where a charm belongs.
  placeGear('herbs', 1); placeGear('herbs', 4); placeGear('herbs', 7); placeGear('herbs', 8);

  // --- Foes. ---
  const foes = [];
  const spawnFoe = (kind, region) => {
    const [x0, y0, w, h] = ROOMS[region];
    for (let tries = 0; tries < 40; tries += 1) {
      const x = x0 + 1 + rollInt(rnd, w - 2);
      const y = y0 + 1 + rollInt(rnd, h - 2);
      const tile = grid[idx(x, y)];
      if ((tile === TILES.floor || tile === TILES.snow)
        && !foes.some((f) => f.x === x && f.y === y)
        && !(x === target.x && y === target.y)
        && !items.some((it) => it.x === x && it.y === y)) {
        foes.push({ x, y, kind, hp: FOES[kind].hp, maxHp: FOES[kind].hp, moved: false });
        return;
      }
    }
  };
  const spawnPack = (kind, region, count) => { for (let n = 0; n < count; n += 1) spawnFoe(kind, region); };
  spawnPack('wolf', 1, 3); spawnPack('wolf', 0, 1); spawnPack('wolf', 4, 2);
  spawnPack('crow', 3, 3); spawnPack('crow', 6, 2); spawnPack('crow', 8, 2);
  spawnPack('golem', 5, 2); spawnPack('wraith', 2, 1); spawnPack('wraith', 7, 1);
  spawnPack('wolf', 2, 1); spawnPack('crow', 1, 1);
  if (questId === 'beast') {
    // The Beast waits on the quest tile itself.
    foes.push({ x: target.x, y: target.y, kind: 'beast', hp: FOES.beast.hp, maxHp: FOES.beast.hp, moved: false });
  }

  // The adventurer starts in Pine Gate, by the clue stone.
  const start = roomCentre(ROOMS[0]);
  const clueTile = { x: start.x - 3, y: start.y };
  grid[idx(clueTile.x, clueTile.y)] = TILES.clue;

  const world = {
    seed, rnd, grid, regionOf, quest, questId, targetRegion, rumorRegion,
    clue, rumor, target, items, foes, clueTile,
    // Cold is per-run state: the avalanche can turn one more region cold,
    // and that must never leak into the next run's seed.
    coldRegions: new Set(COLD_REGIONS),
    player: { x: start.x + 1, y: start.y, hp: PLAYER.hp, maxHp: PLAYER.hp },
    log: [], turns: 0, kills: 0, herbs: 0, pack: [],
    questDone: false, changed: false, won: false, dead: false, cause: '',
    visited: new Set([0]), coldTurns: 0, best: 0,
  };

  world.say = (msg) => {
    world.log.push(msg);
    if (world.log.length > 200) world.log.shift();
  };
  world.say(`SEED ${seed} — ${quest.title}.`);
  world.say(clue);
  world.say(rumor);
  world.say('Reach the quest, then come home to Pine Gate.');

  return world;
}

// --- Rules ---

export function regionAt(world, x, y) {
  if (x < 0 || y < 0 || x >= MAP.width || y >= MAP.height) return -1;
  return world.regionOf[y * MAP.width + x];
}

export function hasGear(world, id) {
  return world.pack.includes(id);
}

export function sightRadius(world) {
  const region = regionAt(world, world.player.x, world.player.y);
  if (DARK_REGIONS.has(region) && !hasGear(world, 'torch')) return 3;
  return 10;
}

function isWall(world, x, y) {
  if (x < 0 || y < 0 || x >= MAP.width || y >= MAP.height) return true;
  return world.grid[y * MAP.width + x] === TILES.wall;
}

function foeAt(world, x, y) {
  return world.foes.find((f) => f.x === x && f.y === y) || null;
}

function tileAt(world, x, y) {
  return world.grid[y * MAP.width + x];
}

/** Can the player step here? Chasm needs rope; rubble and walls never. */
export function canEnter(world, x, y, isFoe = false) {
  if (isWall(world, x, y)) return false;
  const tile = tileAt(world, x, y);
  if (tile === TILES.rubble) return false;
  if (tile === TILES.chasm) {
    if (isFoe) return false; // nothing walks the drop, not even crows in play
    return hasGear(world, 'rope');
  }
  return true;
}

function playerAttack(world, foe) {
  const spear = hasGear(world, 'spear');
  let dmg = spear ? PLAYER.spearDmg : PLAYER.dmg;
  if (foe.kind === 'beast' && !spear) {
    dmg = 1;
    world.say('Your blade glances off the Beast’s hide — you need a spear!');
  }
  foe.hp -= dmg;
  world.say(`You hit ${FOES[foe.kind].name} for ${dmg}.`);
  if (foe.hp <= 0) {
    world.foes = world.foes.filter((f) => f !== foe);
    world.kills += 1;
    world.say(`${FOES[foe.kind].name} falls.`);
    if (foe.kind === 'beast') finishQuest(world, 'The Beast is driven out!');
  }
}

function finishQuest(world, line) {
  world.questDone = true;
  world.say(line);
  world.say(world.quest.done);
  changeThePass(world);
}

/** The avalanche: the pass changes behind you. Corridors collapse into
 * rubble, new wolves move in, the wind rises, and a crack opens a shortcut.
 * The 3x3 web keeps another way home open. */
function changeThePass(world) {
  world.changed = true;
  world.say('— THE MOUNTAIN WAKES — an avalanche! The pass has changed.');
  const rnd = world.rnd;
  // Collapse three corridor tiles (never the one the player stands on).
  const collapsed = [];
  let guard = 0;
  while (collapsed.length < 3 && guard < 200) {
    guard += 1;
    const x = 1 + rollInt(rnd, MAP.width - 2);
    const y = 1 + rollInt(rnd, MAP.height - 2);
    const i = y * MAP.width + x;
    if (world.grid[i] === TILES.floor && world.regionOf[i] >= 0
      && !(x === world.player.x && y === world.player.y)
      && !world.foes.some((f) => f.x === x && f.y === y)) {
      // Only collapse a corridor tile: one whose neighbours include a wall.
      const neighbours = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      if (neighbours.some(([dx, dy]) => world.grid[(y + dy) * MAP.width + (x + dx)] === TILES.wall)) {
        world.grid[i] = TILES.rubble;
        collapsed.push(i);
      }
    }
  }
  // The way home must stay open: undo collapses until a path to Pine Gate
  // exists again. The 3x3 web almost always has one; this makes it certain.
  while (collapsed.length > 0 && !findPath(world, ROOMS[0][0] + 2, ROOMS[0][1] + 2)) {
    const i = collapsed.pop();
    world.grid[i] = TILES.floor;
  }
  // The wind rises: one more region turns cold.
  const warm = [0, 1, 3, 4, 5, 6, 8].filter((r) => !world.coldRegions.has(r));
  const newlyCold = rollPick(rnd, warm);
  world.coldRegions.add(newlyCold);
  world.say(`The wind rises — ${REGIONS[newlyCold].name} turns bitter cold.`);
  // A crack opens a shortcut between two neighbouring regions.
  const pairs = [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [1, 4], [2, 5], [3, 6], [4, 7], [5, 8]];
  const [a, b] = rollPick(rnd, pairs);
  const ra = ROOMS[a];
  const rb = ROOMS[b];
  if (ra[1] === rb[1]) {
    const y = ra[1] + 2 + rollInt(rnd, 4);
    for (let x = ra[0] + ra[2]; x < rb[0]; x += 1) {
      const i = y * MAP.width + x;
      if (world.grid[i] === TILES.wall) { world.grid[i] = TILES.floor; world.regionOf[i] = a; }
    }
  } else {
    const x = ra[0] + 2 + rollInt(rnd, 4);
    for (let y = ra[1] + ra[3]; y < rb[1]; y += 1) {
      const i = y * MAP.width + x;
      if (world.grid[i] === TILES.wall) { world.grid[i] = TILES.floor; world.regionOf[i] = a; }
    }
  }
  world.say('A crack opens in the rock — a new shortcut home.');
  // New wolves move into the regions behind you.
  const behind = [0, 1, 3, 4].filter((r) => r !== regionAt(world, world.player.x, world.player.y));
  for (const r of rollShuffle(rnd, behind).slice(0, 2)) {
    const [x0, y0, w, h] = ROOMS[r];
    for (let tries = 0; tries < 30; tries += 1) {
      const x = x0 + 1 + rollInt(rnd, w - 2);
      const y = y0 + 1 + rollInt(rnd, h - 2);
      const tile = world.grid[y * MAP.width + x];
      if ((tile === TILES.floor || tile === TILES.snow) && !foeAt(world, x, y)
        && !(x === world.player.x && y === world.player.y)) {
        world.foes.push({ x, y, kind: 'wolf', hp: FOES.wolf.hp, maxHp: FOES.wolf.hp, moved: false });
        break;
      }
    }
  }
  world.say('Wolves move into the lower pass. The way home is not the way here.');
}

function foeStep(world, foe) {
  const p = world.player;
  const dx = p.x - foe.x;
  const dy = p.y - foe.y;
  const dist = Math.abs(dx) + Math.abs(dy);
  if (dist === 1) {
    // Adjacent: attack.
    p.hp -= FOES[foe.kind].dmg;
    world.say(`${FOES[foe.kind].name} hits you for ${FOES[foe.kind].dmg}.`);
    if (foe.kind === 'wraith') world.say('Its touch drinks your warmth.');
    if (p.hp <= 0) {
      world.dead = true;
      world.cause = `Slain by ${FOES[foe.kind].name} on turn ${world.turns}.`;
    }
    return;
  }
  // Crows flee torchlight.
  if (foe.kind === 'crow' && hasGear(world, 'torch') && dist <= 3) {
    const away = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([ax, ay]) => {
      const nx = foe.x + ax;
      const ny = foe.y + ay;
      return Math.abs(nx - p.x) + Math.abs(ny - p.y) > dist && canEnter(world, nx, ny, true);
    });
    if (away.length > 0) {
      const [ax, ay] = rollPick(world.rnd, away);
      foe.x += ax; foe.y += ay;
    }
    return;
  }
  // Chase when close, wander when far. Golems move every other turn.
  if (foe.kind === 'golem' && world.turns % 2 === 0) return;
  const sight = 7;
  let step = null;
  if (dist <= sight && hasLOS(world.grid, foe.x, foe.y, p.x, p.y)) {
    const options = [];
    if (dx !== 0) options.push([Math.sign(dx), 0]);
    if (dy !== 0) options.push([0, Math.sign(dy)]);
    const shuffled = rollShuffle(world.rnd, options);
    for (const [sx, sy] of shuffled) {
      const nx = foe.x + sx;
      const ny = foe.y + sy;
      if (canEnter(world, nx, ny, true) && !foeAt(world, nx, ny)
        && !(nx === p.x && ny === p.y)) { step = [sx, sy]; break; }
    }
  } else if (world.rnd() < 0.5) {
    const options = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([sx, sy]) => {
      const nx = foe.x + sx;
      const ny = foe.y + sy;
      return canEnter(world, nx, ny, true) && !foeAt(world, nx, ny) && !(nx === p.x && ny === p.y);
    });
    if (options.length > 0) step = rollPick(world.rnd, options);
  }
  if (step) { foe.x += step[0]; foe.y += step[1]; }
}

function endTurn(world) {
  world.turns += 1;
  // Foes act.
  for (const foe of world.foes.slice()) {
    if (world.dead) break;
    foeStep(world, foe);
  }
  // Cold bites every third turn in a cold region without a cloak.
  const region = regionAt(world, world.player.x, world.player.y);
  if (world.coldRegions.has(region) && !hasGear(world, 'cloak')) {
    world.coldTurns += 1;
    if (world.coldTurns % 3 === 0) {
      world.player.hp -= 1;
      world.say('The cold bites you. (-1)');
      if (world.player.hp <= 0) {
        world.dead = true;
        world.cause = `Frozen in ${REGIONS[region].name} on turn ${world.turns}.`;
      }
    }
  }
  if (!world.dead && world.questDone && region === 0) {
    world.won = true;
    world.say('You are home. The mountain lets you go.');
  }
}

function tryPickup(world) {
  const p = world.player;
  const here = world.items.find((it) => it.x === p.x && it.y === p.y);
  if (!here) { world.say('Nothing here to take.'); return; }
  if (here.gear === 'herbs') {
    world.herbs += 1;
    world.items = world.items.filter((it) => it !== here);
    world.say('You gather Healing Herbs. (Press U to use.)');
    return;
  }
  if (world.pack.length >= PACK_MAX) {
    world.say('Your pack is full. Drop something first.');
    return;
  }
  world.pack.push(here.gear);
  world.items = world.items.filter((it) => it !== here);
  world.say(`You take the ${GEAR[here.gear].name}. ${GEAR[here.gear].blurb}`);
}

function tryUseHerb(world) {
  if (world.herbs <= 0) { world.say('No herbs. Find some in the pass.'); return; }
  if (world.player.hp >= world.player.maxHp) { world.say('You are already hale. Save the herbs.'); return; }
  world.herbs -= 1;
  world.player.hp = Math.min(world.player.maxHp, world.player.hp + 6);
  world.say('You chew the bitter herbs. (+6 health)');
}

function tryQuestTile(world) {
  const p = world.player;
  if (p.x !== world.target.x || p.y !== world.target.y || world.questDone) return;
  if (world.questId === 'relic') {
    world.say('You lift the Sunken Relic from its bed of stone.');
    finishQuest(world, 'The relic is yours!');
  } else if (world.questId === 'curse') {
    if (!hasGear(world, 'charm')) {
      world.say('The Cursed Stone hums. Something is missing — a dawn charm, perhaps.');
      return;
    }
    world.say('The Dawn Charm flares. The Cursed Stone cracks clean through.');
    finishQuest(world, 'The curse is broken!');
  }
  // Beast quest: the Beast itself stands on the tile; the bump attack ends it.
}

/** One keyboard turn. `action` is {dx,dy} | {wait:true} | {pickup:true} |
 *  {use:true}. Returns the messages this turn added. */
export function step(world, action) {
  if (world.won || world.dead) return [];
  const before = world.log.length;
  const p = world.player;
  if (action.pickup) {
    tryPickup(world);
  } else if (action.use) {
    tryUseHerb(world);
  } else if (action.wait) {
    world.say('You wait, listening to the mountain.');
  } else {
    const nx = p.x + action.dx;
    const ny = p.y + action.dy;
    const foe = foeAt(world, nx, ny);
    if (foe) {
      playerAttack(world, foe);
    } else if (!canEnter(world, nx, ny)) {
      const tile = (nx < 0 || ny < 0 || nx >= MAP.width || ny >= MAP.height) ? TILES.wall : tileAt(world, nx, ny);
      if (tile === TILES.chasm) world.say('The chasm yawns. You need a rope to cross.');
      else if (tile === TILES.rubble) world.say('Rubble blocks the way. The avalanche did this.');
      else if (tile === TILES.wall) world.say('Solid rock. No way through.');
    } else {
      p.x = nx; p.y = ny;
      const region = regionAt(world, nx, ny);
      if (region >= 0 && !world.visited.has(region)) {
        world.visited.add(region);
        world.say(`— ${REGIONS[region].name} (${region + 1}/9) — ${REGIONS[region].flavour}`);
      }
      if (nx === world.clueTile.x && ny === world.clueTile.y) world.say(world.clue);
      tryQuestTile(world);
    }
  }
  if (!world.won && !world.dead) endTurn(world);
  return world.log.slice(before);
}

/** Cheapest path from the player to (tx,ty), respecting chasm/rope and
 * rubble. Cold ground costs extra while the climber has no cloak, so the
 * path goes around the Frozen Stair when it can — the cold is a route
 * choice, not just a number. Returns the list of steps, or null. */
export function findPath(world, tx, ty) {
  const start = world.player;
  const key = (x, y) => y * MAP.width + x;
  const cost = new Map();
  const prev = new Map();
  const open = [[start.x, start.y]];
  cost.set(key(start.x, start.y), 0);
  prev.set(key(start.x, start.y), null);
  const tileCost = (x, y) => {
    const region = regionAt(world, x, y);
    if (region >= 0 && world.coldRegions.has(region) && !hasGear(world, 'cloak')) return 5;
    return 1;
  };
  while (open.length > 0) {
    // The cheapest open cell first (the map is small; a plain scan is fine).
    let best = 0;
    for (let i = 1; i < open.length; i += 1) {
      if (cost.get(key(open[i][0], open[i][1])) < cost.get(key(open[best][0], open[best][1]))) best = i;
    }
    const [x, y] = open.splice(best, 1)[0];
    if (x === tx && y === ty) {
      // Walk the parent links back to the start, then turn the cells into steps.
      const cells = [];
      let cx = x;
      let cy = y;
      while (prev.get(key(cx, cy)) !== null) {
        cells.unshift([cx, cy]);
        [cx, cy] = prev.get(key(cx, cy));
      }
      const path = [];
      let px = start.x;
      let py = start.y;
      for (const [nx, ny] of cells) {
        path.push([nx - px, ny - py]);
        px = nx;
        py = ny;
      }
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= MAP.width || ny >= MAP.height) continue;
      if (!canEnter(world, nx, ny)) continue;
      const next = cost.get(key(x, y)) + tileCost(nx, ny);
      if (cost.has(key(nx, ny)) && cost.get(key(nx, ny)) <= next) continue;
      cost.set(key(nx, ny), next);
      prev.set(key(nx, ny), [x, y]);
      open.push([nx, ny]);
    }
  }
  return null;
}
