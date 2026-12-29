/**
 * The instruments of the band. Each one plays a single note:
 *
 *   instrument(ctx, out, { time, length, midi, velocity }, options)
 */

import { noiseBuffer, seededRandom } from './dsp.js';

export const midiToHz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** One value per audio context, so waves and noise are built only once per render. */
const cache = new WeakMap();

function cached (ctx, key, build)
{
    if (!cache.has(ctx))
    {
        cache.set(ctx, new Map());
    }

    const store = cache.get(ctx);

    if (!store.has(key))
    {
        store.set(key, build());
    }

    return store.get(key);
}

/** Pulse wave with a chosen duty cycle, the voice of the 8 bit consoles. */
export function pulseWave (ctx, duty)
{
    return cached(ctx, `pulse${duty}`, () =>
    {
        const count = 64;
        const real = new Float32Array(count);
        const imag = new Float32Array(count);

        for (let n = 1; n < count; n++)
        {
            real[n] = Math.sin(2 * Math.PI * n * duty) / (Math.PI * n);
            imag[n] = (1 - Math.cos(2 * Math.PI * n * duty)) / (Math.PI * n);
        }

        return ctx.createPeriodicWave(real, imag);
    });
}

export const noise = (ctx, hold = 1) => cached(ctx, `noise${hold}`, () => noiseBuffer(ctx, hold));

/** Attack, decay, sustain, release. Returns the time at which the note is inaudible. */
function shape (param, time, length, level, { attack = 0.004, decay = 0.12, sustain = 0.6, release = 0.06 })
{
    const end = time + Math.max(length, attack + 0.005);

    param.setValueAtTime(0, time);
    param.linearRampToValueAtTime(level, time + attack);
    param.setTargetAtTime(level * sustain, time + attack, decay / 3);
    param.setTargetAtTime(0, end, release / 4);

    return end + release * 2;
}

function oscillator (ctx, type, hz, detune = 0)
{
    const osc = ctx.createOscillator();

    if (typeof type === 'number')
    {
        osc.setPeriodicWave(pulseWave(ctx, type));
    }
    else
    {
        osc.type = type;
    }

    osc.frequency.value = hz;
    osc.detune.value = detune;

    return osc;
}

/**
 * General chip voice. `wave` is an oscillator type or a duty cycle from 0 to 1.
 * `spread` adds a second, detuned voice. `vibrato` fades in on long notes.
 */
export function chip (ctx, out, note, options = {})
{
    const { wave = 0.25, spread = 0, vibrato = 0, cutoff = 0, slide = 0 } = options;
    const { time, length, midi, velocity } = note;
    const amp = ctx.createGain();
    const end = shape(amp.gain, time, length, velocity * (spread ? 0.6 : 1), options);
    let target = amp;

    if (cutoff)
    {
        const filter = ctx.createBiquadFilter();

        filter.type = 'lowpass';
        filter.frequency.value = cutoff;
        filter.connect(amp);
        target = filter;
    }

    for (const detune of spread ? [ -spread, spread ] : [ 0 ])
    {
        const osc = oscillator(ctx, wave, midiToHz(midi), detune);

        if (slide)
        {
            osc.frequency.setValueAtTime(midiToHz(midi + slide), time);
            osc.frequency.exponentialRampToValueAtTime(midiToHz(midi), time + 0.04);
        }

        if (vibrato && length > 0.3)
        {
            const lfo = oscillator(ctx, 'sine', 5.8);
            const depth = ctx.createGain();

            depth.gain.setValueAtTime(0, time + 0.15);
            depth.gain.linearRampToValueAtTime(vibrato, time + 0.4);
            lfo.connect(depth).connect(osc.detune);
            lfo.start(time);
            lfo.stop(end);
        }

        osc.connect(target);
        osc.start(time);
        osc.stop(end);
    }

    amp.connect(out);
}

/** Glassy bell: one sine bends another, and the bend dies away first. */
export function bell (ctx, out, { time, length, midi, velocity }, { ratio = 3.5, bite = 2.2, ring = 0.9 } = {})
{
    const hz = midiToHz(midi);
    const carrier = oscillator(ctx, 'sine', hz);
    const modulator = oscillator(ctx, 'sine', hz * ratio);
    const bend = ctx.createGain();
    const amp = ctx.createGain();
    const end = time + Math.max(length, ring) + ring;

    bend.gain.setValueAtTime(hz * bite, time);
    bend.gain.setTargetAtTime(0, time, 0.09);
    amp.gain.setValueAtTime(0, time);
    amp.gain.linearRampToValueAtTime(velocity, time + 0.003);
    amp.gain.setTargetAtTime(0, time + 0.003, ring / 3);

    modulator.connect(bend).connect(carrier.frequency);
    carrier.connect(amp).connect(out);

    for (const osc of [ carrier, modulator ])
    {
        osc.start(time);
        osc.stop(end);
    }
}

/** Filtered noise with a falling level. Hats, snares and hisses are made from it. */
function burst (ctx, out, time, { type, hz, q = 0.7, level, fall, hold = 1, offset = 0 })
{
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();

    source.buffer = noise(ctx, hold);
    source.loop = true;
    filter.type = type;
    filter.frequency.value = hz;
    filter.Q.value = q;
    amp.gain.setValueAtTime(level, time);
    amp.gain.setTargetAtTime(0, time, fall / 4);
    source.connect(filter).connect(amp).connect(out);
    source.start(time, offset);
    source.stop(time + fall * 2);
}

/** A sine which drops in pitch. Kicks and toms. */
function thump (ctx, out, time, from, to, fall, level)
{
    const osc = oscillator(ctx, 'sine', from);
    const amp = ctx.createGain();

    osc.frequency.setValueAtTime(from, time);
    osc.frequency.exponentialRampToValueAtTime(to, time + fall * 0.4);
    amp.gain.setValueAtTime(0, time);
    amp.gain.linearRampToValueAtTime(level, time + 0.002);
    amp.gain.setTargetAtTime(0, time + 0.002, fall / 4);
    osc.connect(amp).connect(out);
    osc.start(time);
    osc.stop(time + fall * 2);
}

//  Successive hits read other parts of the noise, so they don't sound stamped out
const wander = (time) => (time * 0.7919) % 1.5;

export function kick (ctx, out, { time, velocity })
{
    thump(ctx, out, time, 170, 46, 0.24, velocity);
    burst(ctx, out, time, { type: 'lowpass', hz: 2500, level: velocity * 0.25, fall: 0.015 });
}

export function snare (ctx, out, { time, velocity })
{
    thump(ctx, out, time, 260, 160, 0.09, velocity * 0.9);
    burst(ctx, out, time, { type: 'highpass', hz: 1200, level: velocity * 1.2, fall: 0.18, hold: 3, offset: wander(time) });
}

export function hat (ctx, out, { time, velocity }, { fall = 0.045 } = {})
{
    burst(ctx, out, time, { type: 'highpass', hz: 7500, level: velocity * 1.6, fall, offset: wander(time) });
}

export function tom (ctx, out, { time, velocity, midi })
{
    const hz = midiToHz(midi);

    thump(ctx, out, time, hz * 1.8, hz, 0.22, velocity);
}

export function crash (ctx, out, { time, velocity })
{
    burst(ctx, out, time, { type: 'highpass', hz: 4200, level: velocity * 1.2, fall: 1.1, offset: wander(time) });
}

/** Sleigh bells: a short, high jingle. */
export function sleigh (ctx, out, { time, velocity })
{
    burst(ctx, out, time, { type: 'highpass', hz: 6000, level: velocity * 0.5, fall: 0.05, offset: wander(time) });

    for (const hz of [ 4186, 5120, 6460 ])
    {
        const osc = oscillator(ctx, 'triangle', hz);
        const amp = ctx.createGain();

        amp.gain.setValueAtTime(velocity * 0.22, time);
        amp.gain.setTargetAtTime(0, time, 0.035);
        osc.connect(amp).connect(out);
        osc.start(time);
        osc.stop(time + 0.3);
    }
}

/** The hearth: little pops at random moments, about nine a second. The note only picks the pattern. */
export function crackle (ctx, out, { time, length, midi, velocity })
{
    const random = seededRandom(midi * 101);

    for (let at = random() * 0.1; at < length; at += 0.02 + random() * 0.18)
    {
        burst(ctx, out, time + at, { type: 'bandpass', hz: 900 + random() * 3200, q: 1.5, level: velocity * (0.2 + random() ** 3 * 1.6), fall: 0.012 + random() * 0.02, offset: random() });
    }
}

/** Hammer on pipe: a handful of pulse waves which don't fit together. */
export function clang (ctx, out, { time, velocity }, { base = 410, fall = 0.18 } = {})
{
    const amp = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    filter.type = 'bandpass';
    filter.frequency.value = base * 5;
    filter.Q.value = 0.8;
    amp.gain.setValueAtTime(velocity * 0.9, time);
    amp.gain.setTargetAtTime(0, time, fall / 4);
    filter.connect(amp).connect(out);

    for (const ratio of [ 1, 1.483, 1.932, 2.546, 3.17 ])
    {
        const osc = oscillator(ctx, 'square', base * ratio);

        osc.connect(filter);
        osc.start(time);
        osc.stop(time + fall * 2);
    }
}

/**
 * A wolf: slides up into the note, holds it with a tremble and sinks away.
 * The breath is noise which follows the same pitch.
 */
export function howl (ctx, out, { time, length, midi, velocity }, { low = -8, sink = -5 } = {})
{
    const hz = midiToHz(midi);
    const end = time + length;
    const contour = (param, factor) =>
    {
        param.setValueAtTime(midiToHz(midi + low) * factor, time);
        param.exponentialRampToValueAtTime(hz * 1.03 * factor, time + length * 0.24);
        param.exponentialRampToValueAtTime(hz * factor, time + length * 0.34);
        param.setValueAtTime(hz * factor, time + length * 0.68);
        param.exponentialRampToValueAtTime(midiToHz(midi + sink) * factor, end);
    };
    const amp = ctx.createGain();
    const throat = ctx.createBiquadFilter();
    const lfo = oscillator(ctx, 'sine', 5.2);
    const depth = ctx.createGain();

    amp.gain.setValueAtTime(0, time);
    amp.gain.linearRampToValueAtTime(velocity, time + length * 0.2);
    amp.gain.setValueAtTime(velocity, time + length * 0.6);
    amp.gain.linearRampToValueAtTime(0, end);
    throat.type = 'lowpass';
    throat.Q.value = 3;
    contour(throat.frequency, 2.2);
    throat.connect(amp).connect(out);

    depth.gain.setValueAtTime(0, time + length * 0.3);
    depth.gain.linearRampToValueAtTime(28, time + length * 0.6);
    lfo.connect(depth);
    lfo.start(time);
    lfo.stop(end);

    for (const [ wave, level ] of [ [ 'sine', 0.6 ], [ 'triangle', 0.35 ], [ 'sawtooth', 0.12 ] ])
    {
        const osc = oscillator(ctx, wave, hz);
        const mix = ctx.createGain();

        mix.gain.value = level;
        contour(osc.frequency, 1);
        depth.connect(osc.detune);
        osc.connect(mix).connect(throat);
        osc.start(time);
        osc.stop(end);
    }

    const breath = ctx.createBufferSource();
    const mouth = ctx.createBiquadFilter();
    const air = ctx.createGain();

    breath.buffer = noise(ctx);
    breath.loop = true;
    mouth.type = 'bandpass';
    mouth.Q.value = 6;
    contour(mouth.frequency, 2);
    air.gain.value = 0.35;
    breath.connect(mouth).connect(air).connect(amp);
    breath.start(time);
    breath.stop(end);
}

/** A gust that swells and dies down again over the length of the note. */
export function wind (ctx, out, { time, length, midi, velocity })
{
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    const hz = midiToHz(midi);
    const middle = time + length * 0.5;

    source.buffer = noise(ctx);
    source.loop = true;
    filter.type = 'bandpass';
    filter.Q.value = 2.5;
    filter.frequency.setValueAtTime(hz * 0.8, time);
    filter.frequency.exponentialRampToValueAtTime(hz * 2.4, middle);
    filter.frequency.exponentialRampToValueAtTime(hz * 0.8, time + length);
    amp.gain.setValueAtTime(0, time);
    amp.gain.linearRampToValueAtTime(velocity, middle);
    amp.gain.linearRampToValueAtTime(0, time + length);
    source.connect(filter).connect(amp).connect(out);
    source.start(time, wander(time));
    source.stop(time + length);
}
