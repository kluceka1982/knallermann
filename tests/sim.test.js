import assert from 'node:assert/strict';
import test from 'node:test';
import { CELL, COLS, DIR, FUSE, GHOST, ROWS, SPAWNS, encodeInput } from '../src/sim/constants.js';
import { index } from '../src/sim/grid.js';
import { createMatch, hashMatch, stepMatch } from '../src/sim/match.js';

const PLAIN = { ghosts: false, chains: false, events: false, characterBombs: false };
const humans = (n) => Array.from({ length: n }, () => ({}));

/** A round with only walls and pillars. */
function emptyArena (options = {}, players = humans(2))
{
    const state = createMatch({ seed: 1, players, options: { ...PLAIN, ...options } });

    state.cells = state.cells.map((cell) => (cell === CELL.SOFT ? CELL.FLOOR : cell));

    return state;
}

function run (state, ticks, inputs = [])
{
    const events = [];

    for (let i = 0; i < ticks; i++)
    {
        stepMatch(state, typeof inputs === 'function' ? inputs(i) : inputs);
        events.push(...state.events);
    }

    return events;
}

const tap = (dir = DIR.NONE) => [ encodeInput(dir, true) ];

test('all four corners start open', () =>
{
    for (let seed = 0; seed < 50; seed++)
    {
        const { cells } = createMatch({ seed, players: humans(4) });

        SPAWNS.forEach(([ x, y ]) =>
        {
            const dx = x === 1 ? 1 : -1;
            const dy = y === 1 ? 1 : -1;

            [ [ x, y ], [ x + dx, y ], [ x, y + dy ] ].forEach(([ cx, cy ]) => assert.equal(cells[index(cx, cy)], CELL.FLOOR));
        });
    }
});

test('a player stops at walls and turns into side corridors', () =>
{
    const state = emptyArena();
    const [ player ] = state.players;

    run(state, 60, [ encodeInput(DIR.LEFT, false) ]);
    assert.equal(player.x, 1);

    //  Walk past the opening at column 3 a little, then go down: it should slide back in
    run(state, 37, [ encodeInput(DIR.RIGHT, false) ]);
    assert.ok(player.x > 3 && player.x < 3.4, String(player.x));
    run(state, 40, [ encodeInput(DIR.DOWN, false) ]);
    assert.equal(player.x, 3);
    assert.ok(player.y > 2.5);
});

test('a bomb blocks the way once its owner has left it, and then explodes', () =>
{
    const state = emptyArena();
    const [ player ] = state.players;

    run(state, 1, tap());
    assert.equal(state.bombs.length, 1);
    run(state, 40, [ encodeInput(DIR.RIGHT, false) ]);
    run(state, 60, [ encodeInput(DIR.LEFT, false) ]);
    assert.equal(player.x, 2);
    run(state, 50);
    assert.equal(state.bombs.length, 0);
    assert.equal(player.state, 'dead');
});

test('flames break one block, reveal what it hid and stop there', () =>
{
    const state = emptyArena();

    state.players[0].range = 5;
    state.players[0].invulnerable = 9999;
    [ 3, 4 ].forEach((x) => { state.cells[index(x, 1)] = CELL.SOFT; });
    state.hidden[index(3, 1)] = 0;
    run(state, 1, tap());
    run(state, FUSE + 40);
    assert.equal(state.cells[index(3, 1)], CELL.FLOOR);
    assert.equal(state.cells[index(4, 1)], CELL.SOFT);
    assert.deepEqual(state.powerups.map(({ x, kind }) => [ x, kind ]), [ [ 3, 0 ] ]);
});

test('kicked bombs slide until something stops them', () =>
{
    const state = emptyArena();
    const [ player ] = state.players;

    player.kick = true;
    run(state, 1, tap());
    state.bombs[0].x = 3;
    state.cells[index(9, 1)] = CELL.SOFT;
    run(state, 120, [ encodeInput(DIR.RIGHT, false) ]);
    assert.equal(state.bombs[0].x, 8);
});

test('both players dying together is a draw, one survivor wins', () =>
{
    const draw = emptyArena();
    Object.assign(draw.players[1], { x: 2, y: 1 });
    run(draw, 1, tap());
    run(draw, FUSE + 200);
    assert.ok(draw.over);
    assert.equal(draw.winner, -1);

    const win = emptyArena();
    run(win, 1, tap());
    run(win, FUSE + 200);
    assert.ok(win.over);
    assert.equal(win.winner, 1);
});

test('chains get longer and enough bombs call the giant blast', () =>
{
    const state = emptyArena({ chains: true });
    const [ player, other ] = state.players;

    player.bombs = 8;
    player.invulnerable = other.invulnerable = 99999;

    for (let i = 0; i < 5; i++)
    {
        Object.assign(player, { x: 1 + i, y: 1 });
        run(state, 1, i % 2 ? [ 0 ] : tap());

        if (i % 2)
        {
            run(state, 1, tap());
        }

        run(state, 1);
    }

    assert.equal(state.bombs.length, 5);
    Object.assign(player, { x: 15, y: 5 });

    const events = run(state, FUSE + 160);
    const links = events.filter((e) => e.type === 'explode').map((e) => e.link);

    assert.ok(Math.max(...links) >= 2);
    assert.equal(events.filter((e) => e.type === 'charge').length, 1);
    assert.equal(events.filter((e) => e.type === 'knallermann').length, 1);
});

test('a ghost which catches its killer lives again, once', () =>
{
    const state = emptyArena({ ghosts: true }, humans(3));
    const [ killer, victim ] = state.players;

    Object.assign(victim, { x: 2, y: 1 });
    run(state, 1, tap());
    Object.assign(killer, { x: 5, y: 5 });
    run(state, FUSE);
    assert.equal(victim.state, 'dead');
    assert.equal(victim.killer, 0);
    run(state, GHOST.delay + GHOST.grace);
    assert.equal(victim.state, 'ghost');
    Object.assign(victim, { x: 5, y: 5 });
    run(state, 5);
    assert.equal(victim.state, 'alive');
    assert.ok(victim.revived);
    assert.ok(killer.stun > 0);
});

test('a ghost haunts for a short time only, and once per round', () =>
{
    const state = emptyArena({ ghosts: true }, humans(3));
    const [ , victim ] = state.players;

    Object.assign(victim, { x: 2, y: 1 });
    run(state, 1, tap());
    Object.assign(state.players[0], { x: 15, y: 11 });
    Object.assign(state.players[2], { x: 15, y: 1 });
    run(state, FUSE + GHOST.delay + 10);
    assert.equal(victim.state, 'ghost');

    const events = run(state, GHOST.time);

    assert.equal(victim.state, 'gone');
    assert.equal(events.filter((e) => e.type === 'vanish').length, 1);

    Object.assign(victim, { state: 'dead', stateTicks: 0, revived: true });
    run(state, GHOST.delay + 1);
    assert.equal(victim.state, 'gone');
});

test('character bombs do their tricks', () =>
{
    const bombFrom = (character, setup = () => {}) =>
    {
        const state = emptyArena({ characterBombs: true }, [ { character }, { character: (character + 1) % 4 } ]);

        state.players[0].dir = DIR.RIGHT;
        setup(state);
        run(state, 1, tap());

        return state;
    };

    const bounce = bombFrom(0, (state) => { state.cells[index(2, 1)] = CELL.SOFT; });
    run(bounce, 30);
    assert.equal(bounce.bombs[0].x, 3);

    const hunt = bombFrom(1);
    run(hunt, 140);
    assert.ok(hunt.bombs[0].x + hunt.bombs[0].y > 4);

    const sticky = bombFrom(2, (state) => { Object.assign(state.players[1], { x: 2, y: 1 }); });
    run(sticky, 10, [ 0, encodeInput(DIR.LEFT, false) ]);
    assert.equal(sticky.bombs[0].carrier, 1);

    const roll = bombFrom(3);
    run(roll, 145);
    assert.equal(roll.bombs[0].x, COLS - 2);
});

test('sudden death always ends the round', () =>
{
    const state = emptyArena({ roundTicks: 60 });

    run(state, 60 + 20 * COLS * ROWS + 200);
    assert.ok(state.over);
});

test('the same seed and inputs give the same round', () =>
{
    const play = () =>
    {
        const state = createMatch({ seed: 77, players: [ {}, { bot: true }, { bot: true }, { bot: true } ] });
        const hashes = [];

        run(state, 4000, (i) =>
        {
            if (i % 200 === 0)
            {
                hashes.push(hashMatch(state));
            }

            return [ encodeInput((Math.floor(i / 23) % 5) - 1, i % 97 === 0) ];
        });

        return hashes;
    };

    assert.deepEqual(play(), play());
});

test('bots play whole rounds and mostly don\'t blow themselves up at once', () =>
{
    const lengths = [];
    const totals = { revive: 0, charge: 0, chain: 0, pickup: 0, arena: 0 };

    for (let seed = 1; seed <= 12; seed++)
    {
        const state = createMatch({ seed, players: Array.from({ length: 4 }, () => ({ bot: true })) });

        while (!state.over && state.tick < 15000)
        {
            stepMatch(state, []);
            state.events.forEach((event) => { if (event.type in totals) { totals[event.type]++; } });

            for (const p of state.players)
            {
                assert.ok(Number.isFinite(p.x) && p.x >= 1 && p.x <= COLS - 2 && p.y >= 1 && p.y <= ROWS - 2);
            }
        }

        assert.ok(state.over, `seed ${seed} never ended`);
        lengths.push(Math.round(state.tick / 60));
    }

    console.log('round lengths in seconds:', lengths.join(' '), totals);
    assert.ok(lengths.reduce((a, b) => a + b) / lengths.length > 25);
});

test('a series counts wins and ends at the target', async () =>
{
    const { createSeries, standings, stepSeries } = await import('../src/sim/series.js');

    for (const goal of [ { target: 2 }, { rounds: 3 } ])
    {
        const series = createSeries({ seed: 5, players: Array.from({ length: 4 }, () => ({ bot: true })), ...goal });
        let ticks = 0;

        while (!series.finished && ticks++ < 200000)
        {
            stepSeries(series, []);
        }

        assert.ok(series.finished);
        const best = series.stats[standings(series)[0]];

        assert.ok(goal.target ? best.wins === 2 : series.round === 2);
        assert.ok(best.score > 0 && best.blocks > 0);
    }
});

test('every level is connected and fair, and bots finish it', async () =>
{
    const { LEVELS } = await import('../src/sim/levels.js');
    const { flood } = await import('../src/sim/grid.js');

    for (let level = 0; level < LEVELS.length; level++)
    {
        assert.ok(LEVELS[level].map.length === 7 && LEVELS[level].map.every((row) => row.length === 9), LEVELS[level].name);

        const state = createMatch({ seed: 3, players: humans(4), options: { level } });
        let reached = 0;

        flood(1, 1, (x, y) => state.cells[index(x, y)] !== CELL.HARD, () => { reached++; return false; });
        assert.equal(reached, state.cells.filter((cell) => cell !== CELL.HARD).length, `${LEVELS[level].name} has cut off cells`);

        const lengths = [];
        const seen = {};

        for (let seed = 0; seed < 6; seed++)
        {
            const match = createMatch({ seed: seed * 7 + level, players: Array.from({ length: 4 }, () => ({ bot: true })), options: { level } });

            while (!match.over && match.tick < 15000)
            {
                stepMatch(match, []);
                match.events.forEach(({ type }) => { seen[type] = (seen[type] ?? 0) + 1; });
            }

            assert.ok(match.over);
            lengths.push(Math.round(match.tick / 60));
        }

        console.log(LEVELS[level].name, lengths.join(' '), JSON.stringify(seen));
    }
});

test('new power-ups work', () =>
{
    const kinds = { mine: 10, phase: 11, star: 13, swap: 14, freeze: 15, glove: 8, remote: 9 };
    const give = (kind, setup = () => {}) =>
    {
        const state = emptyArena();

        setup(state);
        state.powerups.push({ id: 99, x: 1, y: 1, kind: kinds[kind] });
        run(state, 1);
        assert.equal(state.powerups.length, 0);

        return state;
    };
    const special = [ encodeInput(DIR.NONE, false, true) ];

    const swap = give('swap');
    assert.deepEqual([ swap.players[0].x, swap.players[1].x ], [ COLS - 2, 1 ]);
    assert.ok(give('freeze').players[1].stun > 0);

    const phase = give('phase', (state) => { state.cells[index(3, 1)] = CELL.SOFT; });
    run(phase, 60, [ encodeInput(DIR.RIGHT, false) ]);
    assert.ok(phase.players[0].x > 4);

    const remote = give('remote');
    remote.players[0].invulnerable = 9999;
    run(remote, 1, tap());
    run(remote, FUSE + 50);
    assert.equal(remote.bombs.length, 1);
    run(remote, 4, special);
    assert.equal(remote.bombs.length, 0);

    const glove = give('glove');
    glove.players[0].dir = DIR.RIGHT;
    run(glove, 2, tap());
    run(glove, 30, special);
    assert.equal(glove.bombs[0].x, 5);

    const mine = give('mine');
    run(mine, 1, special);
    run(mine, 50, [ encodeInput(DIR.RIGHT, false) ]);
    run(mine, 300);
    assert.equal(mine.bombs.length, 1);
    Object.assign(mine.players[1], { x: 1, y: 1 });
    run(mine, 20);
    assert.equal(mine.players[1].state, 'dead');
    assert.equal(mine.players[1].killer, 0);
});
