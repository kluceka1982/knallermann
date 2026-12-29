import { COLS, ROWS } from '../sim/constants.js';

export const TILE_SIZE = 24;
export const ARENA_X = 116;
export const ARENA_Y = 40;
export const ARENA_W = COLS * TILE_SIZE;
export const ARENA_H = ROWS * TILE_SIZE;

/** The middle of a tile on the virtual screen. Works for positions between tiles too. */
export const px = (x) => ARENA_X + (x + 0.5) * TILE_SIZE;
export const py = (y) => ARENA_Y + (y + 0.5) * TILE_SIZE;

/** What is drawn above what. Things in the arena are sorted by row on top of ACTORS. */
export const DEPTH = {
    BACKDROP: 0, FLOOR: 1, FEATURE: 2, EVENT: 3, ITEM: 6, FLAME: 8, ACTORS: 10, GHOST: 40, SPARKS: 45,
    DARK: 50, FALLING: 60, MARKER: 65, HUD: 100, BANNER: 200, MENU: 400
};
