import {
    BELT_ROWS, CELL, COLS, DIR, DIRS, POWERUP_CHANCE, POWERUP_WEIGHTS, ROWS, SOFT_CHANCE
} from './constants.js';
import { FEATURE, LEVELS, levelCell } from './levels.js';
import { random } from './rng.js';

export const index = (x, y) => y * COLS + x;

export const inside = (x, y) => x > 0 && y > 0 && x < COLS - 1 && y < ROWS - 1;

/** Everything outside the arena counts as solid. */
export const cellAt = (state, x, y) =>
    (x < 0 || y < 0 || x >= COLS || y >= ROWS) ? CELL.HARD : state.cells[index(x, y)];

/** The cell something stands in. */
export const cellOf = (thing) => [ Math.round(thing.x), Math.round(thing.y) ];

export const inCell = (thing, x, y) => Math.round(thing.x) === x && Math.round(thing.y) === y;

/** A bomb lying on the floor. Bombs in the air or stuck to somebody are in nobody's way. */
export const isResting = (bomb) => !bomb.hop && !bomb.mine && bomb.carrier < 0;

export const hasFeature = (state, x, y, feature) => state.features[index(x, y)] === feature;

/** Where a teleporter leads: to the one on the opposite side. */
export const warpExit = (x, y) => [ COLS - 1 - x, ROWS - 1 - y ];

/** The permanent or temporary belt under a cell, as a direction, or NONE. */
export function beltAt (state, x, y)
{
    if (hasFeature(state, x, y, FEATURE.BELT))
    {
        return state.featureDirs[index(x, y)];
    }

    const event = state.arenaEvent;

    return event?.on && event.kind === 'belt' && BELT_ROWS.includes(y) ? beltDir(event, y) : DIR.NONE;
}

/** The two belts of the arena event run in opposite directions. */
export const beltDir = (event, row) =>
    ((BELT_ROWS.indexOf(row) + event.dir) % 2 === 0 ? DIR.RIGHT : DIR.LEFT);

export const bombAt = (state, x, y) => state.bombs.find((bomb) => isResting(bomb) && inCell(bomb, x, y));

export const powerupAt = (state, x, y) => state.powerups.find((item) => item.x === x && item.y === y);

/** Picks a power-up number by its weight. */
export function rollPowerup (state)
{
    let roll = random(state) * POWERUP_WEIGHTS.reduce((sum, weight) => sum + weight, 0);

    return POWERUP_WEIGHTS.findIndex((weight) => (roll -= weight) < 0);
}

/** Builds the level: walls, floor features, breakable blocks and what they hide. */
export function buildArena (state)
{
    const level = LEVELS[state.options.level];

    for (let y = 0; y < ROWS; y++)
    {
        for (let x = 0; x < COLS; x++)
        {
            const i = index(x, y);
            const { cell, maybe, feature, dir } = levelCell(level, x, y);

            state.features[i] = feature;
            state.featureDirs[i] = dir;

            if (cell !== CELL.SOFT)
            {
                state.cells[i] = cell;
            }
            else if (!maybe || random(state) < SOFT_CHANCE)
            {
                state.cells[i] = CELL.SOFT;
                state.hidden[i] = random(state) < (level.richness ?? POWERUP_CHANCE) ? rollPowerup(state) : -1;
            }
        }
    }
}

/** The order in which sudden death fills the arena: a spiral from the top left inwards. */
export function spiralCells ()
{
    const cells = [];
    let [ left, top, right, bottom ] = [ 1, 1, COLS - 2, ROWS - 2 ];

    while (left <= right && top <= bottom)
    {
        for (let x = left; x <= right; x++) { cells.push([ x, top ]); }
        for (let y = top + 1; y <= bottom; y++) { cells.push([ right, y ]); }
        if (bottom > top) { for (let x = right - 1; x >= left; x--) { cells.push([ x, bottom ]); } }
        if (right > left) { for (let y = bottom - 1; y > top; y--) { cells.push([ left, y ]); } }

        left++;
        top++;
        right--;
        bottom--;
    }

    return cells;
}

/**
 * Walks the shortest way over the floor from one cell.
 * visit(x, y, steps, firstDir) returns true to stop. enter(x, y, steps) says if a cell may be used.
 */
export function flood (x, y, enter, visit)
{
    const seen = new Uint8Array(COLS * ROWS);
    const queue = [ [ x, y, 0, DIR.NONE ] ];

    seen[index(x, y)] = 1;

    for (let head = 0; head < queue.length; head++)
    {
        const [ cx, cy, steps, first ] = queue[head];

        if (visit(cx, cy, steps, first))
        {
            return;
        }

        DIRS.forEach(([ dx, dy ], dir) =>
        {
            const nx = cx + dx;
            const ny = cy + dy;

            if (inside(nx, ny) && !seen[index(nx, ny)] && enter(nx, ny, steps + 1))
            {
                seen[index(nx, ny)] = 1;
                queue.push([ nx, ny, steps + 1, first < 0 ? dir : first ]);
            }
        });
    }
}
