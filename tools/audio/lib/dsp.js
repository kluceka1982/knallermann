/**
 * Work on finished samples: seeded noise, levels, loop wrapping, WAV, checks.
 * Everything here is deterministic, so the same score gives the same file.
 */

export const SAMPLE_RATE = 44100;

/** -1 dBFS, the loudest any file may get. */
export const CEILING = 10 ** (-1 / 20);

export const toDb = (value) => 20 * Math.log10(Math.max(value, 1e-9));
export const fromDb = (db) => 10 ** (db / 20);

/** Small seeded random generator (mulberry32). */
export function seededRandom (seed)
{
    let state = seed >>> 0;

    return () =>
    {
        state = (state + 0x6D2B79F5) >>> 0;

        let t = state;

        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Two seconds of noise. `hold` repeats each value, which gives the crunchy console sound. */
export function noiseBuffer (ctx, hold = 1, seed = 1983)
{
    const random = seededRandom(seed + hold);
    const buffer = ctx.createBuffer(1, SAMPLE_RATE * 2, SAMPLE_RATE);
    const data = buffer.getChannelData(0);

    for (let i = 0, value = 0; i < data.length; i++)
    {
        if (i % hold === 0)
        {
            value = random() * 2 - 1;
        }

        data[i] = value;
    }

    return buffer;
}

export function peakOf (channels)
{
    let peak = 0;

    for (const data of channels)
    {
        for (const value of data)
        {
            peak = Math.max(peak, Math.abs(value));
        }
    }

    return peak;
}

export function rmsOf (channels, from = 0, to = channels[0].length)
{
    let sum = 0;

    for (const data of channels)
    {
        for (let i = from; i < to; i++)
        {
            sum += data[i] * data[i];
        }
    }

    return Math.sqrt(sum / ((to - from) * channels.length));
}

/**
 * Cuts the music at the bar line and mixes whatever still rings after it into
 * the start, exactly as it would sound when the loop comes round again.
 */
export function wrapLoop (channels, length)
{
    return channels.map((data) =>
    {
        const loop = data.slice(0, length);

        for (let i = length; i < data.length; i++)
        {
            loop[i % length] += data[i];
        }

        return loop;
    });
}

/** Leaves quiet samples alone and rounds off the loudest ones below the ceiling. */
function softClip (value)
{
    const knee = 0.6;
    const size = Math.abs(value);

    if (size <= knee)
    {
        return value;
    }

    const room = CEILING - knee;

    return Math.sign(value) * (knee + room * Math.tanh((size - knee) / room));
}

/**
 * Brings music to a target RMS. The clipping curve has no memory, so it can't
 * disturb the loop point the way a compressor would.
 */
export function masterMusic (channels, targetDb)
{
    const target = fromDb(targetDb);
    let gain = target / rmsOf(channels);
    let result = channels;

    for (let pass = 0; pass < 8; pass++)
    {
        result = channels.map((data) => data.map((value) => softClip(value * gain)));
        gain *= target / rmsOf(result);
    }

    return result;
}

/** Scales an effect to its peak level. */
export function masterEffect (channels, peakDb)
{
    const gain = fromDb(peakDb) / peakOf(channels);

    return channels.map((data) => data.map((value) => value * gain));
}

/** Short fade so that a one-shot file ends at zero without a click. */
export function fadeOut (channels, seconds)
{
    const count = Math.min(Math.round(seconds * SAMPLE_RATE), channels[0].length);

    for (const data of channels)
    {
        for (let i = 0; i < count; i++)
        {
            data[data.length - 1 - i] *= i / count;
        }
    }

    return channels;
}

/** 16 bit PCM WAV. */
export function encodeWav (channels)
{
    const frames = channels[0].length;
    const blockAlign = channels.length * 2;
    const bytes = new ArrayBuffer(44 + frames * blockAlign);
    const view = new DataView(bytes);
    const text = (at, value) => [ ...value ].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));

    text(0, 'RIFF');
    view.setUint32(4, 36 + frames * blockAlign, true);
    text(8, 'WAVEfmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, channels.length, true);
    view.setUint32(24, SAMPLE_RATE, true);
    view.setUint32(28, SAMPLE_RATE * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true);
    text(36, 'data');
    view.setUint32(40, frames * blockAlign, true);

    for (let i = 0, at = 44; i < frames; i++)
    {
        for (const data of channels)
        {
            const value = Math.max(-1, Math.min(1, data[i]));

            view.setInt16(at, Math.round(value * 32767), true);
            at += 2;
        }
    }

    return new Blob([ bytes ], { type: 'audio/wav' });
}

/** Measures a finished file and lists anything that breaks the contract. */
export function inspect (channels, { loop, music })
{
    const length = channels[0].length;
    const peak = peakOf(channels);
    const rms = rmsOf(channels);
    const problems = [];

    //  Longest stretch in which nothing can be heard
    const block = Math.round(SAMPLE_RATE * 0.01);
    let quiet = 0;
    let longestQuiet = 0;
    let firstSound = -1;

    for (let at = 0; at + block <= length; at += block)
    {
        const silent = rmsOf(channels, at, at + block) < fromDb(-55);

        quiet = silent ? quiet + 0.01 : 0;
        longestQuiet = Math.max(longestQuiet, quiet);

        if (!silent && firstSound < 0)
        {
            firstSound = at / SAMPLE_RATE;
        }
    }

    //  The step across the loop point, against the biggest steps found inside the music
    let seam = 0;

    if (loop)
    {
        for (const data of channels)
        {
            const steps = [];

            for (let i = 1; i < length; i += 7)
            {
                steps.push(Math.abs(data[i] - data[i - 1]));
            }

            steps.sort((a, b) => a - b);
            seam = Math.max(seam, Math.abs(data[0] - data[length - 1]) / steps[Math.floor(steps.length * 0.99)]);
        }
    }

    if (!Number.isFinite(rms) || rms < 0.001) problems.push('silent');
    if (peak > CEILING + 0.001) problems.push('too loud');
    if (firstSound > 0.03 || firstSound < 0) problems.push('starts late');
    if (music && longestQuiet > 0.4) problems.push('has a gap');
    if (loop && seam > 1) problems.push('clicks at the loop point');

    return {
        seconds: +(length / SAMPLE_RATE).toFixed(3),
        peakDb: +toDb(peak).toFixed(2),
        rmsDb: +toDb(rms).toFixed(2),
        longestQuiet: +longestQuiet.toFixed(2),
        seam: loop ? +seam.toFixed(2) : null,
        problems
    };
}
