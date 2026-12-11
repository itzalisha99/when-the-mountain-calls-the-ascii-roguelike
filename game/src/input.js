// Keyboard input for a turn-based roguelike. One keypress is one turn:
// arrows, WASD or vi keys to move, . to wait, G to take, U to use herbs,
// ? for help, R to restart the seed, N for a new seed, Enter to begin.
// Held keys do not repeat a turn; a press between two frames is queued once.

export const ACTION_CONFIRM = 1;
export const ACTION_HELP = 2;
export const ACTION_RESTART = 4;
export const ACTION_NEW_SEED = 8;

const MOVES = {
  ArrowUp: [0, -1], KeyW: [0, -1], KeyK: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1], KeyJ: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], KeyH: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0], KeyL: [1, 0],
};
// No diagonals: U is herbs and N is a new seed, so those keys stay free.
const WAIT = new Set(['Period', 'Space', 'NumpadDecimal']);
const PICKUP = new Set(['KeyG']);
const USE = new Set(['KeyU']);
const CONFIRM = new Set(['Enter', 'NumpadEnter']);
const HELP = new Set(['Slash', 'Escape']);
const RESTART = new Set(['KeyR']);
const NEW_SEED = new Set(['KeyN']);

export function createInput() {
  let actions = 0;
  let move = null;

  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      event.preventDefault();
      return;
    }
    if (MOVES[event.code]) {
      move = MOVES[event.code];
    } else if (WAIT.has(event.code)) {
      move = [0, 0];
    } else if (PICKUP.has(event.code)) {
      actions |= 16; // ACTION_PICKUP
    } else if (USE.has(event.code)) {
      actions |= 32; // ACTION_USE
    } else if (CONFIRM.has(event.code)) {
      actions |= ACTION_CONFIRM;
    } else if (HELP.has(event.code)) {
      actions |= ACTION_HELP;
    } else if (RESTART.has(event.code)) {
      actions |= ACTION_RESTART;
    } else if (NEW_SEED.has(event.code)) {
      actions |= ACTION_NEW_SEED;
    } else {
      return;
    }
    event.preventDefault();
  });
  window.addEventListener('blur', () => {
    move = null;
  });

  return {
    /** The queued move for this frame, or null. One press, one turn. */
    takeMove() {
      const taken = move;
      move = null;
      return taken;
    },
    /** One-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}

export const ACTION_PICKUP = 16;
export const ACTION_USE = 32;
