/** The sounds of the intro which are not Phil's: striking a match, the hissing fuse and the bang. */

const RATE = 44100;

/** Seeded random numbers, so that every run gives the same files. */
function random (seed)
{
    return () =>
    {
        seed = (seed + 0x6d2b79f5) | 0;

        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);

        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Noise which plays from the start. `hold` repeats each value, which gives the crunch of old sound chips. */
function noise (ctx, seconds, seed, hold = 1)
{
    const buffer = ctx.createBuffer(1, Math.ceil(seconds * RATE), RATE);
    const data = buffer.getChannelData(0);
    const next = random(seed);

    for (let i = 0; i < data.length; i++)
    {
        data[i] = i % hold ? data[i - 1] : next() * 2 - 1;
    }

    const source = ctx.createBufferSource();

    source.buffer = buffer;
    source.start();

    return source;
}

/** A volume curve from [time, level] points. */
function envelope (ctx, points)
{
    const gain = ctx.createGain();

    gain.gain.setValueAtTime(points[0][1], 0);
    points.forEach(([ time, level ]) => gain.gain.linearRampToValueAtTime(level, time));

    return gain;
}

function filter (ctx, type, from, to, seconds)
{
    const node = ctx.createBiquadFilter();

    node.type = type;
    node.frequency.setValueAtTime(from, 0);
    node.frequency.exponentialRampToValueAtTime(to, seconds);

    return node;
}

/** Little crackles on top of the hiss. */
function crackle (ctx, seconds, seed, count)
{
    const buffer = ctx.createBuffer(1, Math.ceil(seconds * RATE), RATE);
    const data = buffer.getChannelData(0);
    const next = random(seed);

    for (let n = 0; n < count; n++)
    {
        const start = Math.floor(next() * (data.length - 400));
        const level = 0.3 + next() * 0.7;

        for (let i = 0; i < 300; i++)
        {
            data[start + i] += (next() * 2 - 1) * level * Math.exp(-i / 60);
        }
    }

    const source = ctx.createBufferSource();

    source.buffer = buffer;
    source.start();

    return source;
}

const SOUNDS = {
    //  A wolf far away: a voice which rises, holds and falls, with an echo from the woods
    'audio/intro/howl.wav': { seconds: 2.6, peak: 0.45, build (ctx)
    {
        const voice = ctx.createGain();

        voice.connect(ctx.destination);

        [ 0.23, 0.47 ].forEach((time, i) =>
        {
            const echo = ctx.createDelay(1);
            const level = ctx.createGain();

            echo.delayTime.value = time;
            level.gain.value = 0.3 - i * 0.12;
            voice.connect(echo).connect(level).connect(ctx.destination);
        });

        const vibrato = ctx.createOscillator();
        const depth = envelope(ctx, [ [ 0, 0 ], [ 0.7, 2 ], [ 1.3, 9 ], [ 2, 4 ] ]);

        vibrato.frequency.value = 5.2;
        vibrato.connect(depth);
        vibrato.start();

        [ [ 'triangle', 1, 1 ], [ 'sine', 2, 0.35 ], [ 'sine', 3, 0.12 ] ].forEach(([ type, harmonic, level ]) =>
        {
            const tone = ctx.createOscillator();

            tone.type = type;
            tone.frequency.setValueAtTime(250 * harmonic, 0);
            tone.frequency.exponentialRampToValueAtTime(470 * harmonic, 0.45);
            tone.frequency.linearRampToValueAtTime(450 * harmonic, 1.35);
            tone.frequency.exponentialRampToValueAtTime(270 * harmonic, 2);
            depth.connect(tone.frequency);
            tone.connect(envelope(ctx, [ [ 0, 0 ], [ 0.3, 0.7 * level ], [ 0.6, level ], [ 1.3, 0.8 * level ], [ 2, 0 ] ])).connect(voice);
            tone.start();
        });
    } },

    'audio/intro/ignite.wav': { seconds: 0.9, peak: 0.6, build (ctx)
    {
        noise(ctx, 0.9, 1, 2)
            .connect(filter(ctx, 'bandpass', 900, 5200, 0.35))
            .connect(envelope(ctx, [ [ 0, 0 ], [ 0.05, 0.5 ], [ 0.16, 0.2 ], [ 0.24, 1 ], [ 0.9, 0 ] ]))
            .connect(ctx.destination);
    } },

    'audio/intro/fuse.wav': { seconds: 2.2, peak: 0.4, build (ctx)
    {
        noise(ctx, 2.2, 2)
            .connect(filter(ctx, 'highpass', 3000, 6500, 2.2))
            .connect(envelope(ctx, [ [ 0, 0 ], [ 0.1, 0.35 ], [ 2.1, 0.7 ], [ 2.2, 0 ] ]))
            .connect(ctx.destination);

        crackle(ctx, 2.2, 3, 60).connect(ctx.destination);
    } },

    'audio/intro/bang.wav': { seconds: 1.6, peak: 0.89, build (ctx)
    {
        noise(ctx, 1.6, 4, 5)
            .connect(filter(ctx, 'lowpass', 6000, 120, 1.2))
            .connect(envelope(ctx, [ [ 0, 1 ], [ 0.12, 0.8 ], [ 0.6, 0.25 ], [ 1.6, 0 ] ]))
            .connect(ctx.destination);

        const thump = ctx.createOscillator();

        thump.type = 'triangle';
        thump.frequency.setValueAtTime(170, 0);
        thump.frequency.exponentialRampToValueAtTime(32, 0.5);
        thump.start();
        thump.connect(envelope(ctx, [ [ 0, 1.2 ], [ 0.2, 0.9 ], [ 0.8, 0 ] ])).connect(ctx.destination);
    } }
};

/** 16 bit mono WAV, brought to the wanted peak level. */
function toWav (samples, peak)
{
    const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
    const text = (at, value) => [ ...value ].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
    const loudest = samples.reduce((max, s) => Math.max(max, Math.abs(s)), 0);

    text(0, 'RIFF');
    view.setUint32(4, 36 + samples.length * 2, true);
    text(8, 'WAVEfmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, RATE, true);
    view.setUint32(28, RATE * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    text(36, 'data');
    view.setUint32(40, samples.length * 2, true);
    samples.forEach((s, i) => view.setInt16(44 + i * 2, Math.round((s / loudest) * peak * 32767), true));

    return new Blob([ view ], { type: 'audio/wav' });
}

/** Renders every sound. Returns path -> WAV blob. */
export async function renderSounds ()
{
    const files = {};

    for (const [ path, { seconds, peak, build } ] of Object.entries(SOUNDS))
    {
        const ctx = new OfflineAudioContext(1, Math.ceil(seconds * RATE), RATE);

        build(ctx);

        const buffer = await ctx.startRendering();

        files[path] = toWav(buffer.getChannelData(0), peak);
    }

    return files;
}
