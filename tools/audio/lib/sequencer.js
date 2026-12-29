/**
 * A tiny tracker. A song is data: tempo, one chord entry per bar and a list of
 * tracks. Time is counted in steps, 16 to the bar.
 *
 * Parts are written as one string per bar:
 *
 *   melody   'C5:3 E5:3 G5:10'     note:steps, '.' is a rest. Must add up to 16.
 *   chordal  'r---r-o-r---f-o-'    follows the chords. r root, f fifth, o octave,
 *                                  0 to 5 chord tones going up, '-' holds, '.' rests.
 *   hits     'X...x...X...x.x.'    drums. X loud, x normal, o quiet.
 *
 * null leaves a bar empty.
 */

import { SAMPLE_RATE, fadeOut, masterMusic, wrapLoop } from './dsp.js';

export const STEPS = 16;

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUALITY = { '': [ 0, 4, 7 ], m: [ 0, 3, 7 ], 7: [ 0, 4, 7, 10 ], m7: [ 0, 3, 7, 10 ], maj7: [ 0, 4, 7, 11 ] };

const shift = (accidental) => (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0);

export const rep = (bar, count) => Array(count).fill(bar);

export function noteToMidi (name)
{
    const match = /^([A-G])([#b]?)(\d)$/.exec(name);

    if (!match)
    {
        throw new Error(`Unknown note "${name}"`);
    }

    return 12 * (Number(match[3]) + 1) + NOTE[match[1]] + shift(match[2]);
}

function parseChord (name)
{
    const match = /^([A-G])([#b]?)(.*)$/.exec(name);

    if (!match || !QUALITY[match[3]])
    {
        throw new Error(`Unknown chord "${name}"`);
    }

    return { root: NOTE[match[1]] + shift(match[2]), tones: QUALITY[match[3]] };
}

/** The chord sounding at a step. 'Ab Bb' splits the bar in halves. */
function chordAt (song, bar, step)
{
    const names = song.chords[bar].split(' ');

    return parseChord(names[Math.floor(step / (STEPS / names.length))]);
}

/** Moves a pitch class into the octave which starts at `low`. */
const place = (pitch, low) => low + ((((pitch - low) % 12) + 12) % 12);

export const melody = (bars, transpose = 0) => () => bars.flatMap((text, bar) =>
{
    const events = [];
    let step = 0;

    for (const token of text ? text.split(' ') : [])
    {
        const [ name, length ] = token.split(':');

        if (name !== '.')
        {
            events.push({ step: bar * STEPS + step, steps: Number(length), midi: noteToMidi(name) + transpose, velocity: 1 });
        }

        step += Number(length);
    }

    if (text && step !== STEPS)
    {
        throw new Error(`Bar ${bar + 1} has ${step} steps: ${text}`);
    }

    return events;
});

export const chordal = (low, bars) => (song) => bars.flatMap((text, bar) =>
{
    const events = [];

    for (let step = 0; text && step < STEPS; step++)
    {
        const symbol = text[step];

        if (symbol === '-' && events.length)
        {
            events.at(-1).steps++;
        }
        else if (symbol !== '.' && symbol !== '-')
        {
            const { root, tones } = chordAt(song, bar, step);
            const bottom = place(root, low);
            const ladder = tones.map((tone) => place(root + tone, low)).sort((a, b) => a - b);
            const index = Number(symbol);
            const midi = symbol === 'r' ? bottom
                : symbol === 'o' ? bottom + 12
                : symbol === 'f' ? bottom + 7
                : ladder[index % ladder.length] + 12 * Math.floor(index / ladder.length);

            events.push({ step: bar * STEPS + step, steps: 1, midi, velocity: step % 4 === 0 ? 1 : 0.85 });
        }
    }

    return events;
});

const LOUDNESS = { X: 1, x: 0.75, o: 0.4 };

export const hits = (bars, midi = 45) => () => bars.flatMap((text, bar) => [ ...(text ?? '') ].flatMap((symbol, step) =>
    LOUDNESS[symbol] ? [ { step: bar * STEPS + step, steps: 1, midi, velocity: LOUDNESS[symbol] } ] : []));

/** Two echoes, thrown left and right in turn. */
function createEcho (ctx, out, seconds)
{
    const input = ctx.createGain();
    const left = ctx.createDelay(2);
    const right = ctx.createDelay(2);
    const feedback = ctx.createGain();
    const soften = ctx.createBiquadFilter();
    const merger = ctx.createChannelMerger(2);

    left.delayTime.value = seconds;
    right.delayTime.value = seconds;
    feedback.gain.value = 0.32;
    soften.type = 'lowpass';
    soften.frequency.value = 2600;

    input.connect(soften).connect(left);
    left.connect(right).connect(feedback).connect(soften);
    left.connect(merger, 0, 0);
    right.connect(merger, 0, 1);
    merger.connect(out);

    return { input, nodes: [ input, soften, left, right, feedback, merger ] };
}

/** Renders the tracks' notes between two steps, and lets them ring for `tail` seconds. */
async function renderSlice (song, tracks, fromStep, toStep, tail)
{
    const step = 60 / song.bpm / 4;
    const start = Math.round(fromStep * step * SAMPLE_RATE);
    const frames = Math.round((toStep - fromStep) * step * SAMPLE_RATE) + Math.round(tail * SAMPLE_RATE);
    const ctx = new OfflineAudioContext(2, frames, SAMPLE_RATE);
    const echo = createEcho(ctx, ctx.destination, step * 3);

    //  The browser may throw away nodes nobody refers to once their last note has
    //  ended, although they still echo. This list holds on to them until the end.
    const alive = [ ...echo.nodes ];

    for (const track of tracks)
    {
        const level = ctx.createGain();
        const pan = ctx.createStereoPanner();
        const send = ctx.createGain();

        level.gain.value = track.gain;
        pan.pan.value = track.pan ?? 0;
        send.gain.value = track.echo ?? 0;
        level.connect(pan).connect(ctx.destination);
        level.connect(send).connect(echo.input);
        alive.push(level, pan, send);

        for (const event of track.part(song))
        {
            if (event.step < fromStep || event.step >= toStep)
            {
                continue;
            }

            //  Swing delays every second step a little
            const late = event.step % 2 ? (song.swing ?? 0) * step : 0;

            track.play(ctx, level, {
                time: Math.max(0, event.step * step - start / SAMPLE_RATE) + late,
                length: event.steps * step * (track.gate ?? 0.9),
                midi: event.midi,
                velocity: event.velocity
            }, track.options);
        }
    }

    const buffer = await ctx.startRendering();

    alive.forEach((node) => node.disconnect());

    return { start, channels: [ buffer.getChannelData(0), buffer.getChannelData(1) ] };
}

/**
 * Renders a song to finished stereo channels.
 *
 * It is done two bars at a time, side by side, and added up. No step before the
 * mastering reacts to loudness, so the sum is the same as in one go, only much faster.
 *
 * @param {number} [solo] Index of the only track to play, for checking the balance.
 */
export async function renderSong (song, solo = -1)
{
    const steps = song.chords.length * STEPS;
    const length = Math.round(steps * 60 / song.bpm / 4 * SAMPLE_RATE);
    const tail = song.loop ? 5 : song.tail;
    const tracks = solo < 0 ? song.tracks : [ song.tracks[solo] ];
    const raw = [ 0, 1 ].map(() => new Float32Array(length + Math.round(tail * SAMPLE_RATE)));
    const jobs = [];

    for (let from = 0; from < steps; from += STEPS * 2)
    {
        jobs.push(renderSlice(song, tracks, from, Math.min(from + STEPS * 2, steps), tail));
    }

    for (const { start, channels } of await Promise.all(jobs))
    {
        channels.forEach((data, channel) =>
        {
            const count = Math.min(data.length, raw[channel].length - start);

            for (let i = 0; i < count; i++)
            {
                raw[channel][start + i] += data[i];
            }
        });
    }

    if (solo >= 0)
    {
        return raw;
    }

    return song.loop
        ? masterMusic(wrapLoop(raw, length), -16)
        : fadeOut(masterMusic(raw, -16), 0.4);
}
