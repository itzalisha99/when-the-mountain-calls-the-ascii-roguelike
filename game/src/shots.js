// The screenshot scenes behind ?shot=cover|quest|return|end. Each one plays
// the real rules forward from a fresh world with the autopilot, so the frame
// is what a short game really looks like and the same seed always gives the
// same frame. No scene is faked, composited or drawn by hand.
//
//   cover  — mid-climb, torch lit, a foe at arm's length: the ordinary
//             encounter, with a real choice on screen.
//   quest  — inside the quest's true region, the target in sight, the clue
//             and the quest named in the panel.
//   return — after the quest: the pass has changed (rubble, new wolves,
//             rising wind) and the climber is walking home.
//   end    — the run's end, won or lost, with its full report.

import { createWorld } from './world.js';
import { playTo, inEncounter, canSeeTarget } from './bot.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { MAP } from './config.js';

/**
 * Stage the named scene on a fresh world of `seed` and return the screen to
 * draw over it and the best-turns figure to show. Any other name is the
 * title scene.
 */
export function stageShot(name, seed) {
  const world = createWorld(seed);
  if (name === 'cover') {
    playTo(world, (w) => w.pack.includes('torch') && inEncounter(w), 240);
    return { world, screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'quest') {
    playTo(
      world,
      (w) => !w.questDone && w.target && regionOfPlayer(w) === w.targetRegion && canSeeTarget(w),
      500,
    );
    return { world, screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'return') {
    playTo(world, (w) => w.questDone && w.changed, 500);
    // Walk a little way home — far enough that the changed pass is on
    // screen, not so far that the run is already won.
    playTo(world, () => false, 8);
    return { world, screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    playTo(world, (w) => w.won || w.dead, 900);
    return { world, screen: SCREEN_OVER, best: world.turns };
  }
  return { world, screen: SCREEN_TITLE, best: 0 };
}

function regionOfPlayer(world) {
  return world.regionOf[world.player.y * MAP.width + world.player.x];
}
