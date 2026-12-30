/**
 * Makes the small music files which the game loads from the WAV originals next to them.
 *
 *   npm run music                 every track
 *   npm run music -- title ice    only these
 *
 * It needs ffmpeg (winget install Gyan.FFmpeg.Essentials).
 *
 * An MP3 can't be cut to the exact sample, and browsers disagree on how much silence
 * they drop at its start. So a looping track gets a margin on both sides, filled with
 * what is heard there anyway: the end of the loop before it, the start after it. The
 * game then repeats a part of exactly the right length from the middle of the file.
 * Where that part begins doesn't matter. The lengths go into loops.json.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FOLDER = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../assets/audio/music');
const LOOPS = path.join(FOLDER, 'loops.json');

/** These play once. Everything else in the folder loops. */
const JINGLES = [ 'victory', 'draw' ];

const RATE = 44100;
const FRAME = 4;            //  bytes: two channels of 16 bits
const MARGIN = 0.1;         //  seconds, far more than any browser drops
const QUALITY = '4';        //  LAME's variable bit rate, from 0 (best) to 9 (smallest)
const RAW = [ '-f', 's16le', '-ar', String(RATE), '-ac', '2' ];

function ffmpeg (args, input)
{
    const { status, stdout, stderr, error } = spawnSync('ffmpeg', [ '-v', 'error', ...args ], { input, maxBuffer: 2 ** 29 });

    if (error?.code === 'ENOENT')
    {
        throw new Error('ffmpeg is missing. Install it with: winget install Gyan.FFmpeg.Essentials');
    }

    if (error || status !== 0)
    {
        throw error ?? new Error(String(stderr));
    }

    return stdout;
}

const chosen = process.argv.slice(2).map((name) => name.replace(/\.wav$/, ''));
const originals = readdirSync(FOLDER).filter((file) => file.endsWith('.wav')).map((file) => file.slice(0, -4));
const unknown = chosen.filter((name) => !originals.includes(name));

if (unknown.length)
{
    throw new Error(`There is no ${unknown.join('.wav, ')}.wav in assets/audio/music`);
}

const loops = chosen.length ? JSON.parse(readFileSync(LOOPS, 'utf8')) : { margin: MARGIN, seconds: {} };

for (const name of chosen.length ? chosen : originals)
{
    const original = path.join(FOLDER, `${name}.wav`);
    const small = path.join(FOLDER, `${name}.mp3`);
    let sound = ffmpeg([ '-i', original, ...RAW, '-' ]);

    if (!JINGLES.includes(name))
    {
        const margin = Math.round(MARGIN * RATE) * FRAME;

        loops.seconds[name] = sound.length / FRAME / RATE;
        sound = Buffer.concat([ sound.subarray(-margin), sound, sound.subarray(0, margin) ]);
    }

    ffmpeg([ ...RAW, '-i', '-', '-c:a', 'libmp3lame', '-q:a', QUALITY, '-y', small ], sound);

    const megabytes = (file) => (statSync(file).size / 1e6).toFixed(2);

    console.log(`${name}: ${megabytes(original)} MB as WAV, ${megabytes(small)} MB as MP3`);
}

writeFileSync(LOOPS, `${JSON.stringify(loops, null, 4)}\n`);
