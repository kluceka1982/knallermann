/**
 * Computer players. They run inside the simulation, so online every computer
 * works out the same moves and nothing about them has to be sent.
 */
import {
    BOMB_KIND, CELL, COLS, DIR, DIRS, FLAME_TICKS, FUSE, GHOST, POWERUPS, ROWS, SPECIAL, encodeInput
} from './constants.js';
import { blastCells, canPlace, hopTarget, inBlast } from './bombs.js';
import { bombAt, cellAt, cellOf, flood, inCell, index, isResting } from './grid.js';
import { canRevive, walkSpeed } from './players.js';
import { random, randomInt } from './rng.js';

const SAFE = Infinity;
const SKULL = POWERUPS.indexOf('skull');

/** What a bot remembers between ticks. */
export const createBot = () => ({ dir: DIR.NONE, tx: -1, ty: -1, wait: 0 });

/** For each cell, the tick (counted from now) at which it starts to burn. */
function dangerMap (state, extra = null)
{
    const danger = new Array(COLS * ROWS).fill(SAFE);
    const mark = (x, y, time) => { danger[index(x, y)] = Math.min(danger[index(x, y)], time); };

    //  Bots overlook every third mine
    state.bombs.filter((b) => b.mine && b.id % 3).forEach((b) => mark(...cellOf(b), 0));

    const bombs = state.bombs
        .filter((bomb) => !bomb.mine || bomb.timer < 20)
        .map((bomb) =>
        {
            const [ x, y ] = bomb.hop ? [ bomb.hop.tx, bomb.hop.ty ] : cellOf(bomb);

            //  A remote bomb may go off at any moment
            return { x, y, timer: bomb.remote ? Math.min(bomb.timer, 40) : bomb.timer, range: bomb.range + bomb.link, pierce: bomb.pierce };
        });

    if (extra)
    {
        bombs.push(extra);
    }

    //  The earliest bomb first. One that stands in its fire goes off with it
    const open = [ ...bombs ];

    while (open.length)
    {
        open.sort((a, b) => a.timer - b.timer);

        const bomb = open.shift();
        const reach = (x, y) =>
        {
            mark(x, y, bomb.timer);
            open.filter((o) => o.x === x && o.y === y).forEach((o) => { o.timer = Math.min(o.timer, bomb.timer + 6); });
        };

        reach(bomb.x, bomb.y);
        blastCells(state, bomb.x, bomb.y, bomb.range + 1, bomb.pierce, reach);
    }

    state.flames.forEach((flame) => mark(flame.x, flame.y, 0));
    state.falling.forEach((block) => mark(block.x, block.y, block.t));

    if (state.blast)
    {
        for (let i = 0; i < danger.length; i++)
        {
            if (inBlast(state.blast, i % COLS))
            {
                danger[i] = Math.min(danger[i], state.blast.t);
            }
        }
    }

    return danger;
}

/** Would somebody who stands in this cell at that time be burnt? */
const burns = (danger, x, y, time) =>
{
    const start = danger[index(x, y)];

    return start !== SAFE && time > start - 14 && time < start + FLAME_TICKS + 6;
};

/** The way to the nearest cell which won't burn at all, or null. */
function escape (state, danger, x, y, stepTicks, blocked = null)
{
    let way = null;

    flood(x, y,
        (cx, cy, steps) => cellAt(state, cx, cy) === CELL.FLOOR && !bombAt(state, cx, cy) &&
            !(blocked && blocked[0] === cx && blocked[1] === cy) &&
            !burns(danger, cx, cy, steps * stepTicks) && !burns(danger, cx, cy, (steps - 0.5) * stepTicks),
        (cx, cy, steps, first) =>
        {
            if (danger[index(cx, cy)] === SAFE)
            {
                way = { dir: first, steps };
            }

            return way !== null;
        });

    return way;
}

/** Where a bomb placed here would end up. */
function bombLanding (state, player, x, y)
{
    if (!state.options.characterBombs)
    {
        return [ x, y ];
    }

    if (player.character === BOMB_KIND.BOUNCE)
    {
        return hopTarget(state, x, y, player.dir) ?? [ x, y ];
    }

    if (player.character === BOMB_KIND.ROLL)
    {
        const [ dx, dy ] = DIRS[player.dir];
        const free = (cx, cy) => cellAt(state, cx, cy) === CELL.FLOOR && !bombAt(state, cx, cy) &&
            !state.powerups.some((item) => item.x === cx && item.y === cy) &&
            !state.players.some((p) => p.state === 'alive' && inCell(p, cx, cy));

        while (free(x + dx, y + dy))
        {
            x += dx;
            y += dy;
        }
    }

    return [ x, y ];
}

/** How much a bomb in this cell would achieve: broken blocks and threatened rivals. */
function bombValue (state, player, x, y)
{
    let value = 0;

    blastCells(state, x, y, player.range, player.pierce, (cx, cy, dir, last, cell) =>
    {
        if (cell === CELL.SOFT)
        {
            value += 2;
        }

        if (state.players.some((p) => p !== player && p.state === 'alive' && inCell(p, cx, cy)))
        {
            value += 5;
        }
    });

    return value;
}

export function botInput (state, player)
{
    const bot = state.bots[player.id];

    if (player.state === 'ghost')
    {
        return ghostInput(state, player);
    }

    if (player.state !== 'alive' || state.ending)
    {
        return 0;
    }

    const [ x, y ] = cellOf(player);
    const centred = Math.abs(player.x - x) < 0.08 && Math.abs(player.y - y) < 0.08;

    //  Between two cells there is nothing to decide, unless the way ahead catches fire
    if (!centred && bot.dir >= 0)
    {
        const [ dx, dy ] = DIRS[bot.dir];
        const ahead = (player.x - x) * dx + (player.y - y) * dy < 0 ? [ x, y ] : [ x + dx, y + dy ];

        if (cellAt(state, ...ahead) === CELL.FLOOR && !state.flames.some((f) => f.x === ahead[0] && f.y === ahead[1]))
        {
            return encodeInput(bot.dir, false);
        }
    }

    const stepTicks = 1 / walkSpeed(player);
    const danger = dangerMap(state);

    if (danger[index(x, y)] !== SAFE)
    {
        const way = escape(state, danger, x, y, stepTicks);

        bot.wait = 0;
        bot.dir = way ? way.dir : bot.dir;

        return encodeInput(bot.dir, false);
    }

    if (wantsSpecial(state, player))
    {
        bot.dir = DIR.NONE;

        return encodeInput(DIR.NONE, false, true);
    }

    if (bot.wait > 0)
    {
        bot.wait--;
        bot.dir = DIR.NONE;

        return 0;
    }

    if (wantsToBomb(state, player, x, y, stepTicks))
    {
        bot.dir = DIR.NONE;

        return encodeInput(DIR.NONE, true);
    }

    bot.dir = chooseWay(state, player, danger, x, y, stepTicks);

    if (bot.dir < 0)
    {
        bot.wait = 6 + randomInt(state, 14);
    }

    return encodeInput(bot.dir, false);
}

/** Safe where it stands, a bot sets off its remote bombs, and now and then lays a mine. */
function wantsSpecial (state, player)
{
    if (player.lastInput >= SPECIAL)
    {
        return false;
    }

    return state.bombs.some((bomb) => bomb.remote && bomb.owner === player.id) || (player.mines > 0 && random(state) < 0.03);
}

function wantsToBomb (state, player, x, y, stepTicks)
{
    if (!canPlace(state, player))
    {
        return false;
    }

    const [ bx, by ] = bombLanding(state, player, x, y);

    if (bombValue(state, player, bx, by) === 0 || random(state) < 0.25)
    {
        return false;
    }

    //  Never without a way out
    const bomb = { x: bx, y: by, timer: FUSE, range: player.range, pierce: player.pierce };

    return escape(state, dangerMap(state, bomb), x, y, stepTicks, [ bx, by ]) !== null;
}

/** Weighs up every place the bot can reach and returns the first step towards the best. */
function chooseWay (state, player, danger, x, y, stepTicks)
{
    const armed = canPlace(state, player) || player.curse?.kind !== 'nobomb';
    let best = { score: 0, dir: DIR.NONE };

    flood(x, y,
        (cx, cy, steps) => cellAt(state, cx, cy) === CELL.FLOOR && !bombAt(state, cx, cy) &&
            danger[index(cx, cy)] === SAFE &&
            !state.powerups.some((item) => item.kind === SKULL && item.x === cx && item.y === cy),
        (cx, cy, steps, first) =>
        {
            if (steps === 0)
            {
                return false;
            }

            const item = state.powerups.some((p) => p.x === cx && p.y === cy);
            const value = (item ? 9 : 0) + (armed ? bombValue(state, player, cx, cy) : 0);

            if (value > 0)
            {
                const score = value / (steps + 2) + random(state) * 0.15;

                if (score > best.score)
                {
                    best = { score, dir: first };
                }
            }

            return steps > 14;
        });

    if (best.dir < 0)
    {
        best.dir = approach(state, player, danger, x, y);
    }

    return best.dir;
}

/** With nothing else to do, walk towards the nearest rival. */
function approach (state, player, danger, x, y)
{
    let dir = DIR.NONE;

    flood(x, y,
        (cx, cy) => cellAt(state, cx, cy) === CELL.FLOOR && !bombAt(state, cx, cy) && danger[index(cx, cy)] === SAFE,
        (cx, cy, steps, first) =>
        {
            const found = steps > 1 && state.players.some((p) => p !== player && p.state === 'alive' && inCell(p, cx, cy));

            dir = found ? first : dir;

            return found;
        });

    return dir;
}

/** A ghost chases its killer, or anybody else if that is no use, and shouts when close. */
function ghostInput (state, ghost)
{
    const alive = state.players.filter((p) => p.state === 'alive');

    if (alive.length === 0)
    {
        return 0;
    }

    const distance = (p) => Math.abs(p.x - ghost.x) + Math.abs(p.y - ghost.y);
    const target = canRevive(state, ghost)
        ? state.players[ghost.killer]
        : alive.reduce((a, b) => (distance(b) < distance(a) ? b : a));

    const dx = target.x - ghost.x;
    const dy = target.y - ghost.y;
    const near = distance(target) < 1.3;
    const pushes = state.bombs.some((b) => isResting(b) && Math.abs(b.x - ghost.x) < 0.5 && Math.abs(b.y - ghost.y) < 0.5);
    const act = !ghost.cooldown && ghost.lastInput < 8 && (near || pushes) && random(state) < 0.08;

    if (Math.abs(dx) + Math.abs(dy) < GHOST.reach / 2)
    {
        return encodeInput(DIR.NONE, act);
    }

    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? DIR.RIGHT : DIR.LEFT) : (dy > 0 ? DIR.DOWN : DIR.UP);

    return encodeInput(dir, act);
}
