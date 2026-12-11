// The autopilot: a greedy brain that plays the real rules, one turn at a
// time. It exists for two honest jobs: staging the screenshot scenes by
// playing forward from a fresh world (never by faking a frame), and proving
// in tests that a seed can be won. It collects the gear the quest needs,
// fights what stands in its way, uses herbs when hurt, and walks home.

import { step, findPath, hasGear, regionAt, canEnter } from './world.js';
import { GEAR } from './config.js';

/** The next action for this world, or null when nothing is worth doing. */
export function botAction(world) {
  const p = world.player;
  // Hurt? Chew herbs first — a live adventurer beats a brave corpse.
  if (p.hp <= 10 && world.herbs > 0) return { use: true };
  // Standing on gear? Take it.
  const here = world.items.find((it) => it.x === p.x && it.y === p.y);
  if (here) return { pickup: true };
  // Hurt and herbs lying nearby? Go and gather them.
  if (p.hp <= 12) {
    const herbSpots = world.items
      .filter((it) => it.gear === 'herbs')
      .map((it) => ({ it, path: findPath(world, it.x, it.y) }))
      .filter((c) => c.path)
      .sort((a, b) => a.path.length - b.path.length);
    if (herbSpots.length > 0) {
      const path = herbSpots[0].path;
      if (path.length > 0) return { dx: path[0][0], dy: path[0][1] };
      return { pickup: true };
    }
  }

  // Surrounded and hurting? Fall back to open ground, so the pack cannot
  // all reach you at once — the chokepoint is the climber's friend.
  const adjacent = world.foes.filter(
    (f) => Math.abs(f.x - p.x) + Math.abs(f.y - p.y) === 1,
  );
  if (adjacent.length >= 2 && p.hp <= 12) {
    let bestStep = null;
    let bestScore = -1;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = p.x + dx;
      const ny = p.y + dy;
      if (!canEnter(world, nx, ny)) continue;
      const foeThere = world.foes.some((f) => f.x === nx && f.y === ny);
      if (foeThere) continue;
      // Score a step by how far it puts you from the nearest foe.
      const d = Math.min(...world.foes.map((f) => Math.abs(f.x - nx) + Math.abs(f.y - ny)));
      if (d > bestScore) { bestScore = d; bestStep = [dx, dy]; }
    }
    if (bestStep) return { dx: bestStep[0], dy: bestStep[1] };
  }

  // What the run still needs. Take the nearest reachable piece first, so
  // the climb does not criss-cross the pass and bleed turns to the cold.
  const needs = [];
  if (!hasGear(world, 'torch')) needs.push('torch');
  if (!hasGear(world, 'rope')) needs.push('rope');
  if (!hasGear(world, 'cloak')) needs.push('cloak');
  if (world.questId === 'beast' && !hasGear(world, 'spear')) needs.push('spear');
  if (world.questId === 'curse' && !hasGear(world, 'charm')) needs.push('charm');

  let goal = null;
  if (!world.questDone) {
    const reachable = [];
    for (const gearId of needs) {
      const item = world.items.find((it) => it.gear === gearId);
      if (!item) continue;
      const path = findPath(world, item.x, item.y);
      if (path) reachable.push({ item, len: path.length });
    }
    reachable.sort((a, b) => a.len - b.len);
    if (reachable.length > 0) goal = { x: reachable[0].item.x, y: reachable[0].item.y };
    if (!goal) goal = { x: world.target.x, y: world.target.y };
  } else {
    // Home: the middle of Pine Gate.
    goal = { x: 13, y: 6 };
  }

  const path = findPath(world, goal.x, goal.y);
  if (!path || path.length === 0) {
    // No way through (a chasm without rope, a foe in the doorway): wait a
    // turn and let the mountain move, or shove the thing in front of us.
    const foe = world.foes.find((f) => Math.abs(f.x - p.x) + Math.abs(f.y - p.y) === 1);
    if (foe) return { dx: foe.x - p.x, dy: foe.y - p.y };
    return { wait: true };
  }
  return { dx: path[0][0], dy: path[0][1] };
}

/**
 * Play the world forward with the bot until `done(world)` is true, the run
 * ends, or `maxTurns` pass. Returns { turns, ok, reason }.
 */
export function playTo(world, done, maxTurns = 600) {
  let turns = 0;
  let lastPos = `${world.player.x},${world.player.y}`;
  let stuck = 0;
  while (turns < maxTurns && !world.won && !world.dead && !done(world)) {
    const action = botAction(world);
    step(world, action);
    turns += 1;
    const pos = `${world.player.x},${world.player.y}`;
    if (pos === lastPos && !action.pickup && !action.use) {
      stuck += 1;
      if (stuck > 12) {
        // Shove: step toward the nearest foe, or a random open step.
        const foe = world.foes
          .map((f) => ({ f, d: Math.abs(f.x - world.player.x) + Math.abs(f.y - world.player.y) }))
          .sort((a, b) => a.d - b.d)[0];
        if (foe) step(world, { dx: Math.sign(foe.f.x - world.player.x), dy: Math.sign(foe.f.y - world.player.y) });
        stuck = 0;
      }
    } else {
      stuck = 0;
    }
    lastPos = pos;
  }
  return {
    turns,
    ok: done(world),
    reason: world.won ? 'won' : world.dead ? `dead: ${world.cause}` : done(world) ? 'done' : 'max-turns',
  };
}

/** True when a foe stands next to the player (an encounter, mid-fight). */
export function inEncounter(world) {
  return world.foes.some(
    (f) => Math.abs(f.x - world.player.x) + Math.abs(f.y - world.player.y) === 1,
  );
}

/** True when the player can see the quest target on screen. */
export function canSeeTarget(world) {
  const dx = world.target.x - world.player.x;
  const dy = world.target.y - world.player.y;
  return dx * dx + dy * dy <= 64;
}

export { GEAR };
