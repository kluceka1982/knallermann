/**
 * One round of the game as plain data plus a step function.
 *
 * Nothing in src/sim knows about Phaser, the screen or the network. The same options, seed
 * and inputs always give the same round, on every computer. Online play depends on that, so
 * don't use Math.random, the clock, or Math.sin and friends in here.
 */
import { COLS, CELL, ROUND_END_TICKS, ROWS, SPAWNS, TICKS } from './constants.js';
import { stepArenaEvent, stepSuddenDeath } from './arena-events.js';
import { burnFuses, moveBombs, stepGiantBlast } from './bombs.js';
import { botInput, createBot } from './bots.js';
import { buildArena, inCell, index } from './grid.js';
import { createPlayer, hit, stepPlayer } from './players.js';

export const DEFAULT_OPTIONS = {
    roundTicks: 120 * TICKS,
    ghosts: true,
    chains: true,
    events: true,
    countdown: 0,
    level: 0,                   //  index into LEVELS
    characterBombs: true
};

/**
 * @param {object} config
 * @param {number} config.seed      a whole number
 * @param {Array}  config.players   up to four of { character, bot }
 * @param {object} [config.options] changes to DEFAULT_OPTIONS
 */
export function createMatch ({ seed, players, options = {} })
{
    const state = {
        tick: -(options.countdown ?? 0),     //  negative while the countdown runs
        rng: seed | 0,
        nextId: 1,
        options: { ...DEFAULT_OPTIONS, ...options },
        cells: new Array(COLS * ROWS).fill(CELL.FLOOR),
        hidden: new Array(COLS * ROWS).fill(-1),
        features: new Array(COLS * ROWS).fill(0),
        featureDirs: new Array(COLS * ROWS).fill(-1),
        breaking: [], powerups: [], bombs: [], flames: [], chains: [],
        burnt: [],          //  players caught inside a breaking block: [ id, killer ]
        blast: null,
        arenaEvent: null, eventBag: [],
        suddenDeath: false, falling: [], fallen: [], fallIndex: 0,
        ending: 0,
        over: false, winner: -1,
        players: players.map((config, id) => createPlayer(config, id, SPAWNS[id])),
        bots: players.map(createBot),
        events: []          //  what happened in the last tick, for sound and effects
    };

    buildArena(state);

    return state;
}

/** Advances the round by one tick. `inputs` has one encoded input per player. */
export function stepMatch (state, inputs)
{
    state.events = [];

    if (state.over)
    {
        return state;
    }

    state.tick++;

    if (state.tick <= 0)
    {
        if (state.tick % TICKS === 0 && state.options.countdown)
        {
            state.events.push(state.tick === 0 ? { type: 'go' } : { type: 'count', left: -state.tick / TICKS });
        }

        return state;
    }

    const actual = state.players.map((player) => (player.bot ? botInput(state, player) : inputs[player.id] ?? 0));

    state.players.forEach((player) => stepPlayer(state, player, actual[player.id]));

    moveBombs(state);
    burnFuses(state);
    stepGiantBlast(state);
    burn(state);
    crumble(state);
    stepArenaEvent(state);
    stepSuddenDeath(state);
    checkEnd(state);

    return state;
}

/** Flames hurt players, then die down. */
function burn (state)
{
    state.burnt.forEach(([ id, killer ]) => hit(state, state.players[id], killer));
    state.burnt = [];

    for (const flame of state.flames)
    {
        for (const player of state.players)
        {
            if (inCell(player, flame.x, flame.y))
            {
                hit(state, player, flame.owner);
            }
        }

        flame.t--;
    }

    state.flames = state.flames.filter((flame) => flame.t > 0);
}

/** Broken blocks turn into floor and show what they hid. */
function crumble (state)
{
    for (const block of state.breaking)
    {
        if (--block.t > 0)
        {
            continue;
        }

        const i = index(block.x, block.y);

        state.cells[i] = CELL.FLOOR;

        if (state.hidden[i] >= 0)
        {
            state.powerups.push({ id: state.nextId++, x: block.x, y: block.y, kind: state.hidden[i] });
            state.hidden[i] = -1;
        }
    }

    state.breaking = state.breaking.filter((block) => block.t > 0);
}

function checkEnd (state)
{
    const alive = state.players.filter((player) => player.state === 'alive');

    if (!state.ending && alive.length <= 1)
    {
        state.ending = ROUND_END_TICKS;
    }
    else if (state.ending && --state.ending === 0)
    {
        state.over = true;
        state.winner = alive.length === 1 ? alive[0].id : -1;
        state.events.push({ type: 'over', winner: state.winner });
    }
}

/** A number which differs as soon as two computers disagree about the round. */
export function hashMatch (state)
{
    let hash = 2166136261;
    const add = (value) => { hash = Math.imul(hash ^ (value | 0), 16777619); };

    add(state.tick);
    add(state.rng);
    state.cells.forEach(add);
    [ ...state.players, ...state.bombs ].forEach((thing) =>
    {
        add(thing.x * 65536);
        add(thing.y * 65536);
    });

    return hash >>> 0;
}
