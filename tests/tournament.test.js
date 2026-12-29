import assert from 'node:assert/strict';
import test from 'node:test';
import { MAX_ENTRANTS, drawHeats } from '../src/game/Tournament.js';

test('everybody plays two heats, never twice in the same one', () =>
{
    for (let count = 5; count <= MAX_ENTRANTS; count++)
    {
        for (let run = 0; run < 200; run++)
        {
            const heats = drawHeats(count);

            heats.forEach((heat) =>
            {
                assert.ok(heat.length >= 2 && heat.length <= 4, `${count}: ${JSON.stringify(heats)}`);
                assert.equal(new Set(heat).size, heat.length);
            });

            for (let id = 0; id < count; id++)
            {
                assert.equal(heats.filter((heat) => heat.includes(id)).length, 2);
            }
        }
    }
});
