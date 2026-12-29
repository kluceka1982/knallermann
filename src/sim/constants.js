/**
 * Numbers which shape the match. Distances are in tiles and times in ticks.
 * The simulation always runs at 60 ticks per second.
 */
export const TICKS = 60;

export const COLS = 17;
export const ROWS = 13;

/** What a grid cell is made of. */
export const CELL = { FLOOR: 0, HARD: 1, SOFT: 2, BREAKING: 3 };

/** Directions are indexes into this list. NONE means standing still. */
export const DIRS = [ [ 0, -1 ], [ 1, 0 ], [ 0, 1 ], [ -1, 0 ] ];
export const DIR = { NONE: -1, UP: 0, RIGHT: 1, DOWN: 2, LEFT: 3 };

/** One tick of input is a small number: a direction (0 none, 1 to 4) plus two buttons. */
export const ACTION = 8;
export const SPECIAL = 16;

/** Sent instead of an input when somebody has left an online match: a bot takes over. */
export const DROPPED = 255;

export const encodeInput = (dir, action, special = false) => (dir + 1) | (action ? ACTION : 0) | (special ? SPECIAL : 0);
export const inputDir = (input) => (input & 7) - 1;
export const inputAction = (input) => (input & ACTION) !== 0;

export const inputSpecial = (input) => (input & SPECIAL) !== 0;

export const SPAWNS = [ [ 1, 1 ], [ COLS - 2, ROWS - 2 ], [ COLS - 2, 1 ], [ 1, ROWS - 2 ] ];

/** Player speed in tiles per tick: a base plus a step for each power-up. */
export const SPEED_BASE = 3.6 / TICKS;
export const SPEED_STEP = 0.5 / TICKS;
export const MAX = { bombs: 8, range: 9, speed: 5 };

export const FUSE = 150;
export const FLAME_TICKS = 30;
export const BREAK_TICKS = 32;
export const CHAIN_DELAY = 6;

/** This many bombs in one chain set off the giant blast. */
export const KNALLERMANN_CHAIN = 4;
export const KNALLERMANN_WARNING = 120;

export const BOMB_SPEED = {
    kick: 8 / TICKS, roll: 6 / TICKS, hunt: 1.6 / TICKS, belt: 1.6 / TICKS, gravity: 3.5 / TICKS
};

/** The trick each character's bomb can do. The index is the character. */
export const BOMB_KIND = { BOUNCE: 0, HUNT: 1, STICKY: 2, ROLL: 3 };
export const HOP_TICKS = 22;

export const POWERUPS = [
    'bomb', 'fire', 'speed', 'kick', 'pierce', 'fullfire', 'shield', 'skull',
    'glove', 'remote', 'mine', 'phase', 'magnet', 'star', 'swap', 'freeze'
];
export const POWERUP_WEIGHTS = [ 26, 26, 16, 8, 5, 3, 6, 6, 6, 5, 4, 4, 4, 3, 3, 3 ];
export const REMOTE_FUSE = 8 * TICKS;
export const MINE_ARM_TICKS = 60;
export const PHASE_TICKS = 10 * TICKS;
export const STAR_TICKS = 6 * TICKS;
export const FREEZE_TICKS = 90;
export const MAGNET_REACH = 2.2;
export const POWERUP_CHANCE = 0.42;
export const SOFT_CHANCE = 0.74;

export const CURSES = [ 'slow', 'reverse', 'nobomb', 'autobomb' ];
export const CURSE_TICKS = 10 * TICKS;

/** `time` is how long a ghost may haunt, once per round. After that the player is out. */
export const GHOST = {
    time: 8 * TICKS,
    delay: 100, speed: 3.3 / TICKS, grace: 90, reach: 0.6,
    booRadius: 1.7, booCooldown: 5 * TICKS, scareTicks: 80, pushCooldown: 45, stunTicks: 60
};

export const ARENA_EVENTS = [ 'ice', 'belt', 'blackout', 'gravity' ];
export const EVENT = { first: 15 * TICKS, every: 26 * TICKS, warning: 3 * TICKS, length: 13 * TICKS };
export const BELT_ROWS = [ 3, 9 ];

export const FALL_EVERY = 20;
export const FALL_WARNING = 45;

/** How long the match goes on after only one player is left, so late flames still count. */
export const ROUND_END_TICKS = 100;
