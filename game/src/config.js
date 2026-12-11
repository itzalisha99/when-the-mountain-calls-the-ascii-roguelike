// Every tuning number, name and colour in one place. The map is a fixed
// 76 x 32 cell grid; the renderer scales it to the window, so no rule below
// depends on the screen size. All text is ASCII; colours are the only art.

export const MAP = { width: 76, height: 32 };

// The nine regions, in map order (row-major, 3 across x 3 down). Region 1 is
// always Pine Gate, where every run starts; region 9 is always the Summit
// Cairn. The quest target lives in one of regions 2..8, named by the clue.
export const REGIONS = [
  { name: 'Pine Gate',      kind: 'gate',    flavour: 'Pines sigh. The trail begins here.' },
  { name: 'Wolf Hollow',    kind: 'wolves',  flavour: 'Paw prints circle the hollow.' },
  { name: 'The Frozen Stair', kind: 'cold',  flavour: 'Wind cuts through every seam.' },
  { name: "Crow's Roost",   kind: 'crows',   flavour: 'Black wings stitch the grey sky.' },
  { name: 'The Old Shrine', kind: 'shrine',  flavour: 'Someone still leaves offerings here.' },
  { name: 'Ember Hollow',   kind: 'golems',  flavour: 'Warm stone ticks in the dark.' },
  { name: 'The Chasm',      kind: 'chasm',   flavour: 'The drop swallows sound.' },
  { name: 'The High Pass',  kind: 'cold',    flavour: 'Snow hisses sideways here.' },
  { name: 'The Summit Cairn', kind: 'summit', flavour: 'Stones piled by hands long gone.' },
];

// One quest per seed. The clue names the TRUE region; a false rumour names
// another. The quest target only ever spawns in the true region.
export const QUESTS = {
  relic: {
    id: 'relic',
    verb: 'RECOVER THE RELIC',
    title: 'Recover the Sunken Relic',
    target: 'the Sunken Relic',
    targetGlyph: '♦',
    action: 'TAKE THE RELIC',
    done: 'The relic is yours. Now get home.',
  },
  curse: {
    id: 'curse',
    verb: 'BREAK THE CURSE',
    title: 'Break the Mountain Curse',
    target: 'the Cursed Stone',
    targetGlyph: '▲',
    action: 'BREAK THE CURSE',
    done: 'The curse breaks like ice. Now get home.',
  },
  beast: {
    id: 'beast',
    verb: 'DRIVE OUT THE BEAST',
    title: 'Drive Out the Beast',
    target: 'the Grey Beast',
    targetGlyph: 'B',
    action: 'SLAY THE BEAST',
    done: 'The beast is driven out. Now get home.',
  },
};

// Gear. Each piece gates one danger; carrying it is the decision. The pack
// holds six pieces; a seventh pickup asks you to drop something first.
export const GEAR = {
  torch:  { id: 'torch',  name: 'Torch',        glyph: 't', blurb: 'Light in the dark. Crows keep their distance.' },
  rope:   { id: 'rope',   name: 'Rope',         glyph: 'r', blurb: 'Cross the chasm. Without it, the gap is a wall.' },
  cloak:  { id: 'cloak',  name: 'Warm Cloak',   glyph: 'c', blurb: 'The cold cannot bite through it.' },
  spear:  { id: 'spear',  name: "Huntsman's Spear", glyph: 's', blurb: 'The only edge that wounds the Beast.' },
  charm:  { id: 'charm',  name: 'Dawn Charm',   glyph: 'd', blurb: 'Breaks the curse. Useless otherwise.' },
  herbs:  { id: 'herbs',  name: 'Healing Herbs', glyph: 'h', blurb: 'Press U to chew them: +6 health.' },
};
export const PACK_MAX = 6;

// Foes. Wolves hunt in packs, crows peck and flee light, golems hit hard and
// slow, wraiths drink warmth, the Beast is the quest itself.
export const FOES = {
  wolf:   { glyph: 'w', name: 'Wolf',        hp: 3,  dmg: 1, speed: 1,   xp: 1 },
  crow:   { glyph: 'c', name: 'Crow',        hp: 1,  dmg: 1, speed: 1,   xp: 1 },
  golem:  { glyph: 'G', name: 'Stone Golem', hp: 7,  dmg: 3, speed: 0.5, xp: 2 },
  wraith: { glyph: 'W', name: 'Ice Wraith',  hp: 4,  dmg: 1, speed: 1,   xp: 2 },
  beast:  { glyph: 'B', name: 'the Grey Beast', hp: 12, dmg: 4, speed: 1, xp: 0 },
};

export const PLAYER = { hp: 24, dmg: 2, spearDmg: 5 };

// Terrain glyphs on the map.
export const TILES = {
  wall: '#', floor: '.', tree: 'T', rock: '*', snow: ',', water: '~',
  chasm: '=', rubble: '%', door: '+', shrine: '∩', stair: '>',
  clue: '?', gap: ' ',
};

export const PALETTE = {
  backdrop: '#0d0f14',
  panel: '#141821',
  panelLine: '#2a3140',
  text: '#e8e4d8',
  muted: '#8b93a3',
  dim: '#5a6272',
  gold: '#f2c94c',
  green: '#7ec850',
  red: '#e5534b',
  blue: '#4fc3f7',
  cyan: '#56d8d8',
  brown: '#c98a4b',
  violet: '#b48ce8',
  white: '#f5f2ea',
};

export const FONT = '"DejaVu Sans Mono", "Liberation Mono", Menlo, Consolas, monospace';

// The default seed when the page opens with no ?seed= : the same seed gives
// the same pass, so every run is repeatable and every screenshot is honest.
export const DEFAULT_SEED = 20261210;

export const BEST_KEY = 'mountain-calls.best';
