// Boot and the one loop: one keypress is one turn, the world advances, and
// the renderer paints what is there. The game moves between four screens:
// title, play, help and game over.
//
// ?seed=N fixes the pass. ?shot=cover|quest|return|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, DEFAULT_SEED } from './config.js';
import { createWorld, step } from './world.js';
import { createInput, ACTION_CONFIRM, ACTION_HELP, ACTION_RESTART, ACTION_NEW_SEED, ACTION_PICKUP, ACTION_USE } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_HELP, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : DEFAULT_SEED;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, seed);
  let painted = 0;
  function paint() {
    renderer.draw(scene.world, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput();
  let world = createWorld(seed);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let seedCounter = 0;

  // Screen readers (and anyone watching the page's text) hear the screen
  // changes and the latest log line.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world = createWorld(seed);
    screen = SCREEN_PLAY;
    announce(`Playing. ${world.quest.title}. ${world.clue}`);
  }

  function newSeed() {
    seedCounter += 1;
    world = createWorld(seed + seedCounter * 7919);
    screen = SCREEN_PLAY;
    announce(`New pass, seed ${world.seed}. ${world.quest.title}.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.won && world.turns > best) {
      best = world.turns;
      saveBest(best);
    }
    announce(world.won ? `Victory in ${world.turns} turns.` : `Dead. ${world.cause}`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (screen === SCREEN_HELP) {
      if (actions & (ACTION_HELP | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (screen === SCREEN_OVER) {
      if (actions & ACTION_RESTART) startGame();
      else if (actions & ACTION_NEW_SEED) newSeed();
      return;
    }
    // SCREEN_PLAY
    if (actions & ACTION_HELP) {
      screen = SCREEN_HELP;
      announce('Help. Press ? to return.');
      return;
    }
    if (actions & ACTION_RESTART) {
      startGame();
      return;
    }
    if (actions & ACTION_NEW_SEED) {
      newSeed();
      return;
    }
    const move = input.takeMove();
    if (actions & ACTION_PICKUP) {
      step(world, { pickup: true });
    } else if (actions & ACTION_USE) {
      step(world, { use: true });
    } else if (move) {
      if (move[0] === 0 && move[1] === 0) step(world, { wait: true });
      else step(world, { dx: move[0], dy: move[1] });
    } else {
      return;
    }
    const last = world.log[world.log.length - 1];
    if (last) announce(last);
    if (world.won || world.dead) endGame();
  }

  function frame() {
    requestAnimationFrame(frame);
    handleActions();
    renderer.draw(world, screen, best);
  }

  announce('When the Mountain Calls. Press Enter to climb.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
