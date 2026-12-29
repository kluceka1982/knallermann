/**
 * Moving players along the corridors.
 *
 * A player is always centred on a row or a column. Turning a corner early or late is
 * forgiven: the player first slides to the middle of the corridor, then walks on.
 */
import { CELL, DIRS } from './constants.js';
import { bombAt, cellAt } from './grid.js';

const EPS = 1e-6;

/** Can this player walk into a cell? Whoever has the phase power-up walks through blocks. */
export function isOpen (state, player, x, y)
{
    const cell = cellAt(state, x, y);

    return (cell === CELL.FLOOR || (player.phase > 0 && cell === CELL.SOFT)) && !bombAt(state, x, y);
}

/**
 * Moves a player up to `distance` tiles.
 * Returns the bomb in the way when the player walks straight into one, otherwise null.
 */
export function walk (state, player, dir, distance)
{
    const [ dx, dy ] = DIRS[dir];
    const [ main, cross ] = dx !== 0 ? [ 'x', 'y' ] : [ 'y', 'x' ];
    const sign = dx + dy;

    //  A step can have up to three parts: reach the centre, slide sideways, walk on
    for (let part = 0; part < 3 && distance > EPS; part++)
    {
        const here = Math.round(player[main]);
        const lane = Math.round(player[cross]);
        const beyond = (player[main] - here) * sign;
        const offset = player[cross] - lane;
        const at = (m, c) => (main === 'x' ? [ m, c ] : [ c, m ]);

        if (beyond < -EPS)
        {
            //  Still on the way to the middle of this cell, which is always allowed
            const step = Math.min(distance, -beyond);

            player[main] = step < -beyond ? player[main] + sign * step : here;
            distance -= step;
        }
        else if (isOpen(state, player, ...at(here + sign, lane)))
        {
            if (Math.abs(offset) > EPS)
            {
                const step = Math.min(distance, Math.abs(offset));

                player[cross] = step < Math.abs(offset) ? player[cross] - Math.sign(offset) * step : lane;
                distance -= step;
            }
            else
            {
                player[main] += sign * distance;
                distance = 0;
            }
        }
        else
        {
            const side = lane + Math.sign(offset);

            //  Blocked here, but the next lane is open and the player leans towards it
            if (Math.abs(offset) > 0.12 && isOpen(state, player, ...at(here, side)) && isOpen(state, player, ...at(here + sign, side)))
            {
                player[cross] += Math.sign(offset) * distance;

                return null;
            }

            return Math.abs(offset) < 0.35 ? bombAt(state, ...at(here + sign, lane)) ?? null : null;
        }
    }

    return null;
}
