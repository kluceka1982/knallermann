import assert from 'node:assert/strict';
import test from 'node:test';
import { Room } from '../src/net/Room.js';
import { DROPPED } from '../src/sim/constants.js';
import { hashMatch } from '../src/sim/match.js';
import { createSeries, stepSeries } from '../src/sim/series.js';

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/** Somebody in the room who only listens. */
function enter (room)
{
    const inbox = [];
    const id = room.add((message) => inbox.push(structuredClone(message)));

    return { id, inbox, say: (message) => room.handle(id, message), last: (type) => inbox.filter((m) => m.t === type).at(-1) };
}

test('two browsers share a room, see the same match, and a bot replaces who leaves', async (t) =>
{
    const room = new Room('TEST', { target: 1, level: 99, junk: 'x' });

    t.after(() => room.close());

    const a = enter(room);
    const b = enter(room);

    assert.equal(a.last('room').rules.level, 11);
    assert.equal(a.last('room').rules.junk, undefined);
    [ null, 'x', 5, {}, { t: 'seat' }, { t: 'input', seat: 99, value: 2 }, { t: 'change', device: 'kb7' } ].forEach(a.say);
    a.say({ t: 'seat', device: 'kb0', name: 'Phil <b>' });
    b.say({ t: 'seat', device: 'pad0', name: 'ANNA' });
    assert.deepEqual(b.last('room').slots.map((s) => s.name), [ 'PHIL B', 'ANNA', '', '' ]);
    a.say({ t: 'change', device: 'kb0', ready: true });
    b.say({ t: 'change', device: 'pad0', ready: true });
    await wait(1450);
    assert.deepEqual(a.last('start'), b.last('start'));
    assert.equal(enter(room).id, 0, 'nobody enters a running match');

    a.say({ t: 'input', seat: 0, value: 2 });
    a.say({ t: 'input', seat: 1, value: 8 });       //  not its seat, must be ignored
    await wait(500);
    b.say({ t: 'bye' });
    await wait(500);

    const { seed, seats } = a.last('start');
    const ticks = a.inbox.filter((m) => m.t === 'ticks');
    const inputs = ticks.flatMap((m) => m.f);

    ticks.forEach((m, i) => assert.equal(m.n, i * 2));
    assert.ok(inputs.length > 50 && inputs.length < 80, `${inputs.length} ticks in a second`);
    assert.ok(inputs.every((i) => i[1] === 0 || i[1] === DROPPED));
    assert.equal(inputs.at(-1)[1], DROPPED);

    const play = () =>
    {
        const series = createSeries({ seed, target: 1, players: seats.map((s) => ({ character: s.character, bot: !s.client })) });

        inputs.forEach((i) => stepSeries(series, i));

        return hashMatch(series.match);
    };

    assert.equal(play(), play());
    a.say({ t: 'over' });
    assert.equal(room.match, null);
    assert.deepEqual(a.last('room').slots.map((s) => s.client), [ a.id, 0, 0, 0 ]);
});
