/** The changing arena, and the falling blocks of sudden death. */
import { ARENA_EVENTS, CELL, EVENT, FALL_EVERY, FALL_WARNING } from './constants.js';
import { cellAt, inCell, index, spiralCells } from './grid.js';
import { hit } from './players.js';
import { randomInt, shuffle } from './rng.js';

const emit = (state, type, data) => state.events.push({ type, ...data });

const SPIRAL = spiralCells();

export function stepArenaEvent (state)
{
    if (!state.options.events)
    {
        return;
    }

    const event = state.arenaEvent;

    if (state.suddenDeath)
    {
        state.arenaEvent = null;
    }
    else if (event)
    {
        event.t--;

        if (event.t <= 0 && !event.on)
        {
            event.on = true;
            event.t = EVENT.length;
            emit(state, 'arena', { kind: event.kind });
        }
        else if (event.t <= 0)
        {
            emit(state, 'arenaEnd', { kind: event.kind });
            state.arenaEvent = null;
        }
        else if (event.on && event.kind === 'gravity' && event.t === Math.floor(EVENT.length / 2))
        {
            //  Down becomes up halfway through
            event.dir = (event.dir + 2) % 4;
            emit(state, 'gravityFlip', {});
        }
    }
    else if (state.tick >= EVENT.first && (state.tick - EVENT.first) % EVENT.every === 0)
    {
        if (state.eventBag.length === 0)
        {
            state.eventBag = shuffle(state, [ ...ARENA_EVENTS ]);
        }

        state.arenaEvent = { kind: state.eventBag.pop(), on: false, t: EVENT.warning, dir: randomInt(state, 4) };
        emit(state, 'arenaWarning', { kind: state.arenaEvent.kind });
    }
}

export function stepSuddenDeath (state)
{
    if (!state.suddenDeath)
    {
        if (state.tick < state.options.roundTicks || state.ending)
        {
            return;
        }

        state.suddenDeath = true;
        emit(state, 'suddenDeath', {});
    }

    if (state.tick % FALL_EVERY === 0 && !state.ending)
    {
        while (state.fallIndex < SPIRAL.length)
        {
            const [ x, y ] = SPIRAL[state.fallIndex++];

            if (cellAt(state, x, y) !== CELL.HARD)
            {
                state.falling.push({ x, y, t: FALL_WARNING });
                break;
            }
        }
    }

    for (const block of state.falling)
    {
        if (--block.t === 0)
        {
            land(state, block);
        }
    }

    state.falling = state.falling.filter((block) => block.t > 0);
}

function land (state, { x, y })
{
    state.cells[index(x, y)] = CELL.HARD;
    state.fallen.push({ x, y });
    state.breaking = state.breaking.filter((b) => b.x !== x || b.y !== y);
    state.bombs = state.bombs.filter((bomb) => bomb.hop || bomb.carrier >= 0 || !inCell(bomb, x, y));
    state.powerups = state.powerups.filter((item) => item.x !== x || item.y !== y);
    state.flames = state.flames.filter((flame) => flame.x !== x || flame.y !== y);
    emit(state, 'drop', { x, y });

    state.players.filter((p) => inCell(p, x, y)).forEach((p) => hit(state, p, -1, true));
}
