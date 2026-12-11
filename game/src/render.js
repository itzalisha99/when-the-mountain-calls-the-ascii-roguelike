// The renderer: a canvas of monospace glyphs. The map reads at a glance —
// bright where you can see, dim where you have been, dark where you have
// not — and the side panel names the seed, the region, the quest, the clue
// and the gear, so every screenshot carries the whole game.

import { MAP, REGIONS, GEAR, FOES, TILES, PALETTE, FONT } from './config.js';
import { hasLOS, regionAt, sightRadius, hasGear } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_HELP = 'help';
export const SCREEN_OVER = 'over';

const CELL_W = 11;
const CELL_H = 20;
const MAP_X = 12;
const MAP_Y = 40;
const PANEL_X = 872;
const PANEL_W = 396;

const TILE_COLORS = {
  [TILES.wall]: '#39415a',
  [TILES.floor]: '#7d8598',
  [TILES.tree]: '#5da24a',
  [TILES.rock]: '#9aa0ae',
  [TILES.snow]: '#aeb9cc',
  [TILES.water]: '#4f8fd0',
  [TILES.chasm]: '#8a2f2f',
  [TILES.rubble]: '#a97e4f',
  [TILES.door]: '#f2c94c',
  [TILES.shrine]: '#b48ce8',
  [TILES.clue]: '#f2c94c',
};

const FOE_COLORS = {
  wolf: '#c98a4b',
  crow: '#9aa7bd',
  golem: '#c3c9d6',
  wraith: '#56d8d8',
  beast: '#ff5a4e',
};

// What each world has shown the player, for the dim "remembered" map.
const exploredByWorld = new WeakMap();

function exploredSet(world) {
  let set = exploredByWorld.get(world);
  if (!set) {
    set = new Set();
    exploredByWorld.set(world, set);
  }
  return set;
}

function visibleCells(world) {
  const p = world.player;
  const radius = sightRadius(world);
  const seen = new Set();
  for (let y = Math.max(0, p.y - radius); y <= Math.min(MAP.height - 1, p.y + radius); y += 1) {
    for (let x = Math.max(0, p.x - radius); x <= Math.min(MAP.width - 1, p.x + radius); x += 1) {
      const dx = x - p.x;
      const dy = y - p.y;
      if (dx * dx + dy * dy > radius * radius + radius) continue;
      if (hasLOS(world.grid, p.x, p.y, x, y)) seen.add(y * MAP.width + x);
    }
  }
  return seen;
}

function dimColor(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * factor);
  const g = Math.round(((n >> 8) & 255) * factor);
  const b = Math.round((n & 255) * factor);
  return `rgb(${r},${g},${b})`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    canvas.width = 1280;
    canvas.height = 720;
    canvas.style.width = `${Math.floor(1280 * scale)}px`;
    canvas.style.height = `${Math.floor(720 * scale)}px`;
  }

  function text(str, x, y, color, font = `13px ${FONT}`, bold = false) {
    ctx.fillStyle = color;
    ctx.font = (bold ? 'bold ' : '') + font;
    ctx.fillText(str, x, y);
  }

  // Wrap by measured pixels, not by characters: the fallback monospace on
  // a machine without DejaVu Sans Mono is wider, and a char-count wrap
  // would run past the panel's right edge.
  function wrapPx(str, maxWidth, font = `13px ${FONT}`) {
    ctx.font = font;
    const words = str.split(' ');
    const lines = [''];
    for (const word of words) {
      const next = (lines[lines.length - 1] + ' ' + word).trim();
      if (ctx.measureText(next).width > maxWidth && lines[lines.length - 1] !== '') lines.push(word);
      else lines[lines.length - 1] = next;
    }
    return lines;
  }

  function drawMap(world) {
    const seen = visibleCells(world);
    const explored = exploredSet(world);
    for (const cell of seen) explored.add(cell);
    const p = world.player;
    for (let y = 0; y < MAP.height; y += 1) {
      for (let x = 0; x < MAP.width; x += 1) {
        const i = y * MAP.width + x;
        const tile = world.grid[i];
        let glyph = tile;
        let color = TILE_COLORS[tile] || PALETTE.text;
        let bright = seen.has(i);
        // The pass always reads at a glance: ground you have never seen is
        // drawn very faint, ground you have been to is dim, and what you can
        // see now is bright. Foes, gear and the quest target only ever show
        // where you can see — the dark still hides them.
        if (!bright) {
          if (!explored.has(i)) {
            ctx.fillStyle = dimColor(color, 0.2);
            ctx.font = `bold 15px ${FONT}`;
            ctx.fillText(glyph, MAP_X + x * CELL_W, MAP_Y + y * CELL_H + 15);
            continue;
          }
          color = dimColor(color, 0.35);
          ctx.fillStyle = color;
          ctx.font = `bold 15px ${FONT}`;
          ctx.fillText(glyph, MAP_X + x * CELL_W, MAP_Y + y * CELL_H + 15);
          continue;
        }
        // The quest target, the clue stone and gear on the ground.
        if (!world.questDone && x === world.target.x && y === world.target.y) {
          glyph = world.quest.targetGlyph;
          color = PALETTE.cyan;
        }
        const item = world.items.find((it) => it.x === x && it.y === y);
        if (item) {
          glyph = GEAR[item.gear].glyph;
          color = PALETTE.gold;
        }
        const foe = world.foes.find((f) => f.x === x && f.y === y);
        if (foe) {
          glyph = FOES[foe.kind].glyph;
          color = FOE_COLORS[foe.kind];
        }
        if (x === p.x && y === p.y) {
          glyph = '@';
          color = PALETTE.gold;
        }
        ctx.fillStyle = color;
        ctx.font = `bold 15px ${FONT}`;
        ctx.fillText(glyph, MAP_X + x * CELL_W, MAP_Y + y * CELL_H + 15);
      }
    }
    // Region border labels: the region number, top-left of each room.
    ctx.font = `11px ${FONT}`;
    const rooms = [[2, 2], [27, 2], [52, 2], [2, 12], [27, 12], [52, 12], [2, 22], [27, 22], [52, 22]];
    for (let r = 0; r < 9; r += 1) {
      const [rx, ry] = rooms[r];
      text(`${r + 1}`, MAP_X + rx * CELL_W - 9, MAP_Y + ry * CELL_H + 12, PALETTE.dim, `11px ${FONT}`);
    }
  }

  function drawPanel(world, best) {
    const p = world.player;
    const region = regionAt(world, p.x, p.y);
    let y = 58;
    const line = (str, color = PALETTE.text, bold = false, font) => {
      text(str, PANEL_X, y, color, font || `13px ${FONT}`, bold);
      y += 18;
    };
    const section = (title) => {
      y += 6;
      text(title, PANEL_X, y, PALETTE.muted, `bold 12px ${FONT}`);
      y += 18;
      ctx.fillStyle = PALETTE.panelLine;
      ctx.fillRect(PANEL_X, y - 4, PANEL_W, 1);
    };

    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(PANEL_X - 12, 36, PANEL_W + 24, 648);
    text('WHEN THE MOUNTAIN CALLS', PANEL_X, 54, PALETTE.gold, `bold 15px ${FONT}`);
    y = 76;

    section('SEED & REGION');
    line(`Seed ${world.seed}   Region ${region + 1}/9: ${REGIONS[Math.max(0, region)].name}`);
    line(REGIONS[Math.max(0, region)].flavour, PALETTE.muted);

    section('QUEST');
    line(world.quest.title, PALETTE.cyan, true);
    line(world.questDone ? 'DONE — return to Pine Gate!' : world.quest.verb, world.questDone ? PALETTE.green : PALETTE.text);

    section('CLUE (TRUE)');
    for (const l of wrapPx(world.clue, PANEL_W)) line(l, PALETTE.gold);
    for (const l of wrapPx(world.rumor, PANEL_W)) line(l, PALETTE.dim);

    section('GEAR');
    if (world.pack.length === 0 && world.herbs === 0) line('Empty pack. Gear gates danger — find it.', PALETTE.muted);
    for (const id of world.pack) {
      for (const l of wrapPx(`[${GEAR[id].glyph}] ${GEAR[id].name} — ${GEAR[id].blurb}`, PANEL_W)) line(l, PALETTE.text);
    }
    if (world.herbs > 0) line(`[h] Healing Herbs x${world.herbs} — press U to use`, PALETTE.green);

    section('ADVENTURER');
    const bar = Math.round((p.hp / p.maxHp) * 20);
    line(`HP ${'#'.repeat(bar)}${'-'.repeat(20 - bar)} ${p.hp}/${p.maxHp}`, p.hp <= 6 ? PALETTE.red : PALETTE.green, true);
    line(`Turns ${world.turns}   Foes slain ${world.kills}   Regions ${world.visited.size}/9`);

    if (world.changed) {
      section('THE PASS');
      line('!! THE PASS HAS CHANGED !!', PALETTE.red, true);
      for (const l of wrapPx('Avalanche rubble, new wolves, rising wind.', PANEL_W)) line(l, PALETTE.red);
    }

    section('LOG');
    const recent = world.log.slice(-6);
    for (const msg of recent) {
      for (const l of wrapPx(msg, PANEL_W)) line(l, PALETTE.muted);
    }

    y += 8;
    text('Arrows/WASD move · . wait · G take · U herbs', PANEL_X, y, PALETTE.dim, `11px ${FONT}`);
    y += 16;
    text('? help · R restart · N new seed', PANEL_X, y, PALETTE.dim, `11px ${FONT}`);
    y += 16;
    text('Original ASCII roguelike. All art drawn in code.', PANEL_X, y, PALETTE.dim, `11px ${FONT}`);
    if (best > 0) {
      y += 16;
      text(`Best run: ${best} turns survived`, PANEL_X, y, PALETTE.dim, `11px ${FONT}`);
    }
  }

  function drawTitle(world) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, 1280, 720);
    text('WHEN THE MOUNTAIN CALLS', 240, 190, PALETTE.gold, `bold 44px ${FONT}`);
    text('— an ASCII roguelike —', 480, 235, PALETTE.muted, `20px ${FONT}`);
    text('Nine regions. One quest. One @.', 430, 300, PALETTE.text, `18px ${FONT}`);
    text(`Seed ${world.seed}: ${world.quest.title}.`, 400, 340, PALETTE.cyan, `16px ${FONT}`);
    {
      let clueY = 375;
      for (const l of wrapPx(world.clue, 560, `15px ${FONT}`)) { text(l, 400, clueY, PALETTE.gold, `15px ${FONT}`); clueY += 22; }
    }
    text('Gear gates danger: torch for the dark, rope for the chasm,', 360, 440, PALETTE.text, `15px ${FONT}`);
    text('cloak for the cold, spear for the Beast. Death ends the run.', 360, 465, PALETTE.text, `15px ${FONT}`);
    text('Press ENTER to climb.   ? for help.', 430, 530, PALETTE.gold, `bold 18px ${FONT}`);
    text('Original work. All art is ASCII drawn in code.', 430, 580, PALETTE.dim, `13px ${FONT}`);
  }

  function drawHelp() {
    ctx.fillStyle = 'rgba(13,15,20,0.94)';
    ctx.fillRect(0, 0, 1280, 720);
    text('HOW TO PLAY', 500, 110, PALETTE.gold, `bold 28px ${FONT}`);
    const rows = [
      ['Move', 'Arrows / WASD / HJKL — one key, one turn. Bump a foe to attack it.'],
      ['Wait', '. or Space — let the mountain move first.'],
      ['Take', 'G — pick up gear where you stand.'],
      ['Herbs', 'U — chew Healing Herbs (+6 HP).'],
      ['Quest', 'Follow the TRUE clue. The rumour lies. Do the quest, then come home.'],
      ['Dark', 'Ember Hollow and the Chasm are pitch dark without a torch.'],
      ['Chasm', 'The drop is a wall without a rope. Crows do not care.'],
      ['Cold', 'The Frozen Stair and the High Pass bite 1 HP every 3 turns without a cloak.'],
      ['Beast', 'Your blade glances off its hide. Only the Huntsman’s Spear wounds it.'],
      ['Return', 'After the quest the mountain wakes: rubble, wolves, rising wind.'],
      ['R / N', 'R restarts this seed. N starts a new seed.'],
    ];
    let y = 160;
    for (const [k, v] of rows) {
      text(k, 300, y, PALETTE.cyan, `bold 15px ${FONT}`);
      text(v, 420, y, PALETTE.text, `15px ${FONT}`);
      y += 32;
    }
    text('Press ? or Esc to return.', 500, y + 30, PALETTE.gold, `bold 16px ${FONT}`);
  }

  function drawOver(world) {
    // Solid backdrop: the report must read clean, with no game text showing through.
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, 1280, 720);
    const victory = {
      relic: 'THE RELIC IS HOME',
      curse: 'THE CURSE IS BROKEN',
      beast: 'THE BEAST IS DRIVEN OUT',
    }[world.questId];
    if (world.won) {
      text(victory, 380, 180, PALETTE.gold, `bold 40px ${FONT}`);
      text('You crossed the pass, did the quest, and came home.', 350, 235, PALETTE.text, `18px ${FONT}`);
    } else {
      text('THE MOUNTAIN KEEPS YOU', 340, 180, PALETTE.red, `bold 40px ${FONT}`);
      text(world.cause || 'Death ends the run.', 380, 235, PALETTE.text, `18px ${FONT}`);
    }
    const report = [
      `Seed ${world.seed} — ${world.quest.title}`,
      `Turns ${world.turns} · Regions visited ${world.visited.size}/9 · Foes slain ${world.kills}`,
      `Gear carried: ${world.pack.map((id) => GEAR[id].name).join(', ') || 'none'}${world.herbs > 0 ? ` · Herbs x${world.herbs}` : ''}`,
      world.questDone ? 'Quest: DONE' : `Quest: ${world.quest.verb} — not finished`,
      world.changed ? 'The pass changed behind you — and you walked it anyway.' : 'The pass never woke.',
    ];
    let y = 300;
    for (const lineText of report) {
      text(lineText, 380, y, PALETTE.text, `16px ${FONT}`);
      y += 32;
    }
    text('Press R to climb again, N for a new seed.', 380, y + 40, PALETTE.gold, `bold 18px ${FONT}`);
  }

  function draw(world, screen, best) {
    fit();
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, 1280, 720);
    if (screen === SCREEN_TITLE) {
      drawTitle(world);
      return;
    }
    drawMap(world);
    drawPanel(world, best);
    // Top bar: seed, region, quest at a glance.
    text(`SEED ${world.seed}`, MAP_X, 24, PALETTE.muted, `bold 13px ${FONT}`);
    const region = regionAt(world, world.player.x, world.player.y);
    text(`REGION ${region + 1}/9 — ${REGIONS[Math.max(0, region)].name.toUpperCase()}`, 220, 24, PALETTE.text, `bold 13px ${FONT}`);
    text(world.questDone ? 'QUEST DONE — GO HOME' : world.quest.verb, 560, 24, world.questDone ? PALETTE.green : PALETTE.cyan, `bold 13px ${FONT}`);
    if (screen === SCREEN_HELP) drawHelp();
    if (screen === SCREEN_OVER) drawOver(world);
  }

  return { draw, fit };
}
