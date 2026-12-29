import assert from 'node:assert/strict';
import test from 'node:test';
import { pack, readCode, unpack } from '../src/net/direct.js';

test('a direct invite survives the trip through a link', async () =>
{
    const message = { v: 1, id: 'abcd1234', sdp: 'v=0\r\na=candidate:1 1 udp 2122 192.0.2.1 5000 typ host\r\n'.repeat(12) };
    const code = await pack(message);

    assert.match(code, /^[\w-]+$/);
    assert.deepEqual(readCode(`have fun! https://example.org/knallermann/#invite=${code}\n`), { kind: 'invite', code });
    assert.deepEqual(await unpack(code), message);
    await assert.rejects(unpack(code.slice(0, -9)), /INCOMPLETE/);
});

test('pasted text is recognised by its kind', () =>
{
    assert.deepEqual(readCode('answer=x-_9'), { kind: 'answer', code: 'x-_9' });
    assert.deepEqual(readCode('?room=AB2C'), { kind: 'room', code: 'AB2C' });
    assert.equal(readCode('hello'), null);
});

test('the changelog in the game names the version in package.json', async () =>
{
    const { readFile } = await import('node:fs/promises');
    const { GAME_VERSION } = await import('../src/config/changelog.js');

    assert.equal(GAME_VERSION, JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')).version);
});
