/**
 * The sound effects. Each entry is [ length in seconds, function which builds it, peak in dBFS ].
 * `s` offers the building blocks from createKit(). All times are in seconds.
 */

import { SAMPLE_RATE, fadeOut, masterEffect, seededRandom } from './lib/dsp.js';
import { howl, midiToHz, noise, pulseWave } from './lib/instruments.js';
import { noteToMidi } from './lib/sequencer.js';

const hz = (note) => midiToHz(noteToMidi(note));

function createKit (ctx)
{
    /** Level: quick rise, then falls to silence at the end. `fall` over 1 drops faster at first. */
    const envelope = (at, length, level, attack, fall) =>
    {
        const amp = ctx.createGain();
        const curve = new Float32Array(64).map((_, i) => level * (1 - i / 63) ** fall);

        amp.gain.setValueAtTime(0, at);
        amp.gain.linearRampToValueAtTime(level, at + attack);
        amp.gain.setValueCurveAtTime(curve, at + attack, length - attack);

        return amp;
    };

    const sweep = (param, from, to, at, length) =>
    {
        param.setValueAtTime(from, at);
        param.exponentialRampToValueAtTime(Math.max(to, 1), at + length);
    };

    return {
        ctx,

        /** A tone gliding from one pitch to another. A number as `wave` is a pulse duty cycle. */
        tone ({ at = 0, length, from, to = from, wave = 0.5, level = 1, attack = 0.002, fall = 1.5, wobble = 0, rate = 8, out = ctx.destination })
        {
            const osc = ctx.createOscillator();
            const amp = envelope(at, length, level, attack, fall);

            if (typeof wave === 'number') osc.setPeriodicWave(pulseWave(ctx, wave));
            else osc.type = wave;

            sweep(osc.frequency, from, to, at, length);

            if (wobble)
            {
                const lfo = ctx.createOscillator();
                const depth = ctx.createGain();

                lfo.frequency.value = rate;
                depth.gain.value = wobble;
                lfo.connect(depth).connect(osc.detune);
                lfo.start(at);
                lfo.stop(at + length);
            }

            osc.connect(amp).connect(out);
            osc.start(at);
            osc.stop(at + length);
        },

        /** Noise through a moving filter. `hold` makes it coarser. */
        hiss ({ at = 0, length, from, to = from, type = 'lowpass', q = 0.7, hold = 1, level = 1, attack = 0.002, fall = 2, out = ctx.destination })
        {
            const source = ctx.createBufferSource();
            const filter = ctx.createBiquadFilter();

            source.buffer = noise(ctx, hold);
            source.loop = true;
            filter.type = type;
            filter.Q.value = q;
            sweep(filter.frequency, from, to, at, length);
            source.connect(filter).connect(envelope(at, length, level, attack, fall)).connect(out);
            source.start(at, (at * 0.613) % 1);
            source.stop(at + length);
        },

        /** One wolf. `low` is how many semitones below the note it starts. */
        howl ({ at = 0, length, note, level = 1, low = -8, sink = -5 })
        {
            howl(ctx, ctx.destination, { time: at, length, midi: noteToMidi(note), velocity: level }, { low, sink });
        },

        /** Everything sent in here comes out dirty and dense. */
        drive (amount)
        {
            const shaper = ctx.createWaveShaper();

            shaper.curve = new Float32Array(1025).map((_, i) => Math.tanh((i / 512 - 1) * amount));
            shaper.connect(ctx.destination);

            return shaper;
        },

        /** Resonances of a mouth, for the ghosts. */
        mouth (formants)
        {
            const input = ctx.createGain();

            for (const [ from, to, length, level ] of formants)
            {
                const filter = ctx.createBiquadFilter();
                const amp = ctx.createGain();

                filter.type = 'bandpass';
                filter.Q.value = 6;
                sweep(filter.frequency, from, to, 0, length);
                amp.gain.value = level;
                input.connect(filter).connect(amp).connect(ctx.destination);
            }

            return input;
        }
    };
}

/** Plays notes one after the other. */
function run (s, notes, gap, options)
{
    notes.forEach((note, i) => s.tone({ at: i * gap, length: gap * 1.6, from: hz(note), ...options }));
}

const EFFECTS = {
    //  Bombs
    place: [ 0.15, (s) =>
    {
        s.tone({ length: 0.14, from: 320, to: 110, wave: 'triangle' });
        s.hiss({ length: 0.03, from: 3000, level: 0.35 });
    } ],
    explode: [ 0.7, (s) =>
    {
        const out = s.drive(2.2);

        s.hiss({ length: 0.7, from: 6500, to: 160, hold: 4, level: 0.8, fall: 2.2, out });
        s.tone({ length: 0.45, from: 170, to: 34, wave: 'sine', level: 0.9, fall: 1.4, out });
        s.hiss({ length: 0.04, from: 9000, level: 0.6, out });
    } ],
    break: [ 0.3, (s) =>
    {
        [ 0, 0.05, 0.09, 0.15 ].forEach((at, i) =>
        {
            s.hiss({ at, length: 0.11, from: 2600 - i * 400, to: 700, type: 'bandpass', q: 1.2, hold: 5, level: 1 - i * 0.18 });
            s.tone({ at, length: 0.05, from: 420 - i * 60, to: 160, level: 0.3 });
        });
    } ],
    kick: [ 0.2, (s) =>
    {
        s.tone({ length: 0.09, from: 260, to: 70, wave: 'sine' });
        s.hiss({ at: 0.03, length: 0.16, from: 900, to: 4500, type: 'bandpass', level: 0.6, fall: 1.2 });
    } ],
    bounce: [ 0.28, (s) =>
    {
        s.tone({ length: 0.27, from: 170, to: 620, wave: 'triangle', wobble: 220, rate: 24, fall: 1 });
        s.tone({ length: 0.2, from: 340, to: 1240, wave: 0.25, level: 0.2, wobble: 220, rate: 24 });
    } ],
    stick: [ 0.24, (s) =>
    {
        s.hiss({ length: 0.14, from: 1800, to: 260, q: 8, level: 0.7 });
        s.tone({ length: 0.12, from: 380, to: 90, wave: 'sine' });
        s.tone({ at: 0.11, length: 0.12, from: 160, to: 520, wave: 'sine', level: 0.6 });
    } ],
    roll: [ 0.3, (s) =>
    {
        for (let i = 0; i < 6; i++)
        {
            s.hiss({ at: i * 0.045, length: 0.05, from: 500 + i * 60, hold: 6, level: 1 - i * 0.12 });
            s.tone({ at: i * 0.045, length: 0.045, from: 130 + i * 12, wave: 'triangle', level: 0.9 - i * 0.1 });
        }
    } ],
    hunt: [ 0.12, (s) =>
    {
        s.tone({ length: 0.05, from: 620, wave: 'triangle' });
        s.tone({ at: 0.05, length: 0.06, from: 780, wave: 'triangle', level: 0.8 });
    }, -9 ],

    //  Chains and the giant blast
    chain: [ 0.3, (s) =>
    {
        run(s, [ 'E5', 'A5', 'E6' ], 0.05, { wave: 0.25, level: 0.6 });
        s.tone({ at: 0.1, length: 0.2, from: hz('E6'), wave: 'triangle', level: 0.5 });
        s.hiss({ length: 0.12, from: 5000, type: 'highpass', level: 0.25 });
    } ],
    charge: [ 1.2, (s) =>
    {
        s.tone({ length: 1.2, from: 90, to: 1100, wave: 0.5, attack: 0.9, fall: 0.4, level: 0.45, wobble: 60, rate: 18 });
        s.tone({ length: 1.2, from: 91.5, to: 1130, wave: 'sawtooth', attack: 0.9, fall: 0.4, level: 0.3 });
        s.hiss({ length: 1.2, from: 300, to: 7000, type: 'bandpass', attack: 1, fall: 0.4, level: 0.6 });

        //  Ticks which come faster and faster
        for (let at = 0, gap = 0.2; at < 1.12; at += gap, gap *= 0.82)
        {
            s.tone({ at, length: 0.04, from: 900 + at * 900, wave: 0.125, level: 0.4 });
            gap = Math.max(gap, 0.045);
        }
    } ],
    knallermann: [ 2.5, (s) =>
    {
        const out = s.drive(3);

        //  The crack, the blast, a second blast behind it, and a rumble that rolls away
        s.hiss({ length: 0.06, from: 12000, level: 1, out });
        s.hiss({ length: 1.3, from: 9000, to: 120, hold: 4, level: 0.9, fall: 1.8, out });
        s.tone({ length: 1.1, from: 220, to: 26, wave: 'sine', level: 1, fall: 1.1, out });
        s.hiss({ at: 0.17, length: 1.5, from: 4000, to: 90, hold: 9, level: 0.8, fall: 1.6, out });
        s.tone({ at: 0.17, length: 1.4, from: 120, to: 24, wave: 'triangle', level: 0.8, fall: 1.2, out });
        s.hiss({ at: 0.3, length: 2.2, from: 420, to: 60, hold: 14, level: 0.7, fall: 1.3, out });
        s.tone({ length: 0.5, from: 1900, to: 60, wave: 0.25, level: 0.25, out });

        //  Somewhere out in the snow a wolf is impressed
        s.howl({ at: 1.05, length: 1.4, note: 'A4', level: 0.4 });

        //  Rubble raining down
        for (let i = 0; i < 9; i++)
        {
            s.hiss({ at: 0.85 + i * 0.15, length: 0.09, from: 2400 - i * 190, to: 500, type: 'bandpass', hold: 5, level: 0.32 - i * 0.026 });
        }
    } ],

    //  Players and power-ups
    pickup: [ 0.3, (s) => run(s, [ 'G5', 'C6', 'E6', 'G6' ], 0.055, { wave: 0.25, level: 0.7 }) ],
    curse: [ 0.6, (s) =>
    {
        run(s, [ 'E4', 'Eb4', 'D4', 'Db4' ], 0.11, { wave: 0.5, level: 0.5, wobble: 45, rate: 14 });
        run(s, [ 'Bb3', 'A3', 'Ab3', 'G3' ], 0.11, { wave: 'sawtooth', level: 0.4 });
        s.tone({ at: 0.4, length: 0.2, from: 140, to: 60, wave: 0.25, level: 0.5 });
    } ],
    shield: [ 0.4, (s) =>
    {
        for (const [ ratio, level ] of [ [ 1, 0.6 ], [ 1.51, 0.4 ], [ 2.76, 0.35 ], [ 4.07, 0.2 ] ])
        {
            s.tone({ length: 0.4, from: 700 * ratio, wave: 'sine', level, fall: 2.5 });
        }

        s.hiss({ length: 0.05, from: 4000, type: 'highpass', level: 0.4 });
    } ],
    death: [ 0.8, (s) =>
    {
        s.hiss({ length: 0.12, from: 3000, to: 500, hold: 4, level: 0.6 });
        run(s, [ 'B5', 'G5', 'E5', 'C5', 'A4' ], 0.075, { wave: 0.25, level: 0.6 });
        s.tone({ at: 0.36, length: 0.44, from: 420, to: 55, wave: 0.5, level: 0.7, wobble: 90, rate: 16, fall: 1 });
    } ],

    //  Special power-ups
    teleport: [ 0.4, (s) =>
    {
        s.tone({ length: 0.2, from: 260, to: 1900, wave: 0.25, level: 0.5, attack: 0.01, fall: 0.6, wobble: 200, rate: 40 });
        s.tone({ at: 0.18, length: 0.22, from: 1900, to: 420, wave: 0.25, level: 0.5, fall: 1, wobble: 200, rate: 40 });
        s.hiss({ length: 0.4, from: 1200, to: 6000, type: 'bandpass', q: 3, attack: 0.02, fall: 1, level: 0.4 });
    } ],
    throw: [ 0.2, (s) =>
    {
        s.hiss({ length: 0.2, from: 700, to: 3800, type: 'bandpass', q: 2, attack: 0.03, fall: 1 });
        s.tone({ length: 0.18, from: 240, to: 760, wave: 'triangle', level: 0.6, attack: 0.01 });
    } ],
    detonate: [ 0.15, (s) =>
    {
        s.hiss({ length: 0.02, from: 3500, type: 'bandpass', level: 0.8 });
        s.tone({ at: 0.02, length: 0.13, from: hz('E6'), wave: 0.5, level: 0.6, fall: 0.7 });
    } ],
    mine: [ 0.3, (s) =>
    {
        s.hiss({ length: 0.03, from: 2600, type: 'bandpass', q: 2, level: 1 });
        s.tone({ length: 0.04, from: 240, to: 120, level: 0.5 });
        s.tone({ at: 0.09, length: 0.09, from: hz('A6'), wave: 0.5, level: 0.5, fall: 0.5 });
        s.tone({ at: 0.2, length: 0.1, from: hz('A6'), wave: 0.5, level: 0.5, fall: 0.5 });
    } ],
    star: [ 0.8, (s) =>
    {
        run(s, [ 'C5', 'E5', 'G5', 'C6', 'D5', 'F#5', 'A5', 'D6', 'E5', 'G#5', 'B5', 'E6' ], 0.05, { wave: 0.25, level: 0.55 });
        s.tone({ at: 0.6, length: 0.2, from: hz('E6'), wave: 'triangle', level: 0.5 });
    } ],
    swap: [ 0.5, (s) =>
    {
        //  One voice goes up while the other comes down
        s.tone({ length: 0.4, from: 240, to: 960, wave: 0.25, level: 0.5, attack: 0.01, fall: 0.6 });
        s.tone({ length: 0.4, from: 960, to: 240, wave: 'triangle', level: 0.7, attack: 0.01, fall: 0.6 });
        s.tone({ at: 0.38, length: 0.12, from: hz('B5'), wave: 0.5, level: 0.5 });
    } ],
    freeze: [ 0.8, (s) =>
    {
        //  A clock that ticks slower and then stands still in ice
        [ 0, 0.09, 0.22 ].forEach((at, i) =>
            s.tone({ at, length: 0.05, from: 1500 - i * 250, wave: 0.125, level: 0.8 }));
        [ 'E7', 'B6', 'F#6' ].forEach((note, i) =>
            s.tone({ at: 0.36 + i * 0.03, length: 0.4, from: hz(note), wave: 'sine', level: 0.45, fall: 2 }));
        s.tone({ at: 0.2, length: 0.6, from: 800, to: 90, wave: 'triangle', level: 0.4 });
        s.hiss({ at: 0.34, length: 0.46, from: 8000, to: 3500, type: 'highpass', level: 0.3 });
    } ],

    //  Ghosts
    ghost: [ 0.8, (s) =>
    {
        //  The howl of a wolf who isn't quite there any more
        s.howl({ length: 0.8, note: 'E5' });
        s.howl({ at: 0.06, length: 0.74, note: 'B5', level: 0.3 });
        s.hiss({ length: 0.8, from: 900, to: 3200, type: 'bandpass', q: 3, attack: 0.02, fall: 1, level: 0.3 });
    } ],
    boo: [ 0.5, (s) =>
    {
        //  A closed "b" which opens into a long, sinking "oo"
        const out = s.mouth([ [ 260, 340, 0.12, 1.4 ], [ 620, 900, 0.12, 0.9 ], [ 2200, 2300, 0.5, 0.12 ] ]);

        s.tone({ length: 0.5, from: 330, to: 170, wave: 'sawtooth', attack: 0.015, fall: 0.8, wobble: 50, rate: 9, out });
        s.tone({ length: 0.5, from: 336, to: 168, wave: 0.25, attack: 0.015, fall: 0.8, level: 0.6, out });
        s.tone({ length: 0.05, from: 180, to: 90, wave: 'sine', level: 0.5 });

        //  A growl underneath
        for (let i = 0; i < 14; i++)
        {
            s.hiss({ at: i * 0.033, length: 0.03, from: 520 - i * 18, type: 'bandpass', q: 2, hold: 4, level: 0.8 - i * 0.045 });
        }
    } ],
    push: [ 0.3, (s) =>
    {
        s.hiss({ length: 0.3, from: 500, to: 2600, type: 'bandpass', q: 2, attack: 0.03, fall: 1.2 });
        s.tone({ length: 0.26, from: 190, to: 430, wave: 'sine', attack: 0.02, level: 0.7, wobble: 70, rate: 12 });
    } ],
    revive: [ 1, (s) =>
    {
        run(s, [ 'C5', 'E5', 'G5', 'C6', 'E6', 'G6' ], 0.075, { wave: 0.25, level: 0.5 });

        for (const note of [ 'C6', 'E6', 'G6' ])
        {
            s.tone({ at: 0.45, length: 0.55, from: hz(note), wave: 'triangle', level: 0.4, wobble: 14, rate: 7 });
        }

        s.howl({ at: 0.35, length: 0.65, note: 'G5', level: 0.7 });
    } ],

    //  The round
    countdown: [ 0.2, (s) => s.tone({ length: 0.2, from: hz('A4'), wave: 0.5, fall: 0.8 }) ],
    go: [ 0.5, (s) =>
    {
        s.tone({ length: 0.5, from: hz('A5'), wave: 0.5, level: 0.6, fall: 0.8 });
        s.tone({ length: 0.5, from: hz('E5'), wave: 0.25, level: 0.4, fall: 0.8 });
        s.hiss({ length: 0.3, from: 6000, type: 'highpass', level: 0.25 });
        s.howl({ length: 0.5, note: 'A4', level: 0.5, low: -12 });
    } ],
    alarm: [ 1.2, (s) =>
    {
        for (let i = 0; i < 3; i++)
        {
            s.tone({ at: i * 0.4, length: 0.21, from: 620, to: 930, wave: 0.5, fall: 0.3, level: 0.6 });
            s.tone({ at: i * 0.4 + 0.2, length: 0.2, from: 930, to: 620, wave: 0.5, fall: 0.3, level: 0.6 });
        }

        s.howl({ length: 1.2, note: 'D5', level: 0.8 });
    } ],
    drop: [ 0.2, (s) =>
    {
        s.tone({ length: 0.18, from: 130, to: 48, wave: 'sine' });
        s.hiss({ length: 0.08, from: 700, to: 200, hold: 5, level: 0.4 });
    }, -8 ],

    //  Arena events
    warn: [ 0.8, (s) =>
    {
        [ 'D5', 'Ab5', 'D5', 'Ab5' ].forEach((note, i) =>
            s.tone({ at: i * 0.2, length: 0.17, from: hz(note), wave: 0.25, fall: 0.6 }));
    } ],
    ice: [ 0.9, (s) =>
    {
        [ 'E7', 'B6', 'G6', 'D7', 'A6', 'E6', 'B5' ].forEach((note, i) =>
            s.tone({ at: i * 0.07, length: 0.4, from: hz(note), wave: 'sine', level: 0.45, fall: 3 }));
        s.hiss({ length: 0.9, from: 9000, to: 3000, type: 'highpass', level: 0.2, fall: 1.5 });
        s.hiss({ at: 0.02, length: 0.05, from: 3500, type: 'bandpass', hold: 3, level: 0.6 });
    } ],
    belt: [ 0.9, (s) =>
    {
        s.tone({ length: 0.9, from: 45, to: 120, wave: 'sawtooth', attack: 0.05, fall: 0.6, level: 0.5 });

        for (let i = 0; i < 7; i++)
        {
            s.hiss({ at: i * 0.12, length: 0.06, from: 2200, type: 'bandpass', q: 3, hold: 3, level: 0.8 });
            s.tone({ at: i * 0.12, length: 0.05, from: 330, to: 220, wave: 0.5, level: 0.35 });
        }
    } ],
    blackout: [ 1, (s) =>
    {
        s.hiss({ length: 0.04, from: 5000, hold: 2, level: 0.8 });
        s.tone({ length: 1, from: 520, to: 28, wave: 'sawtooth', level: 0.5, fall: 0.7 });
        s.tone({ length: 1, from: 260, to: 24, wave: 0.5, level: 0.4, fall: 0.7 });
    } ],
    gravity: [ 1, (s) =>
    {
        s.tone({ length: 0.5, from: 180, to: 720, wave: 'triangle', attack: 0.02, fall: 0.4, wobble: 120, rate: 13 });
        s.tone({ at: 0.45, length: 0.55, from: 720, to: 110, wave: 'triangle', attack: 0.02, fall: 0.8, wobble: 120, rate: 13 });
        s.hiss({ length: 1, from: 400, to: 1800, type: 'bandpass', q: 4, attack: 0.02, fall: 0.8, level: 0.5 });
    } ],

    //  Award ceremony and high scores
    drumroll: [ 1.5, (s) =>
    {
        for (let i = 0; i < 30; i++)
        {
            const level = 0.4 + 0.6 * (i / 30) ** 1.5;

            s.hiss({ at: i * 0.044, length: 0.075, from: i % 2 ? 1500 : 1250, type: 'highpass', hold: 3, level });
            s.tone({ at: i * 0.044, length: 0.06, from: 210, to: 160, wave: 'triangle', level: level * 0.6 });
        }

        s.hiss({ at: 1.34, length: 0.16, from: 1100, type: 'highpass', hold: 3, level: 0.8 });
        s.tone({ at: 1.34, length: 0.16, from: 200, to: 70, wave: 'sine', level: 0.6 });
    } ],
    cup: [ 1.5, (s) =>
    {
        [ 'C5', 'G5', 'C6' ].forEach((note, i) =>
            s.tone({ at: i * 0.09, length: 0.12, from: hz(note), wave: 0.25, level: 0.5 }));

        for (const note of [ 'E5', 'G5', 'C6', 'E6' ])
        {
            s.tone({ at: 0.27, length: 1.23, from: hz(note), wave: 0.25, level: 0.28, fall: 1.4, wobble: 12, rate: 6 });
        }

        s.tone({ at: 0.27, length: 1, from: hz('C3'), wave: 'triangle', level: 0.6 });
        s.hiss({ at: 0.27, length: 1.1, from: 5000, type: 'highpass', level: 0.3, fall: 3 });
        [ 'G6', 'C7', 'E7', 'G7', 'C8' ].forEach((note, i) =>
            s.tone({ at: 0.4 + i * 0.08, length: 0.4, from: hz(note), wave: 'sine', level: 0.18, fall: 3 }));
    } ],
    applause: [ 3, (s) =>
    {
        const random = seededRandom(4);

        //  Loud for the first second, then fewer and fewer hands
        for (let i = 0; i < 330; i++)
        {
            const at = random() ** 1.3 * 2.9;
            const swell = Math.min(1, 0.4 + at * 2) * (1 - (at / 3) ** 2);

            s.hiss({ at, length: 0.05, from: 900 + random() * 1700, type: 'bandpass', q: 1.5, hold: 2, level: (0.3 + random() * 0.7) * swell });
        }

        s.hiss({ length: 3, from: 1500, to: 1100, type: 'bandpass', attack: 0.3, fall: 1.4, level: 0.4 });

        //  The den howls along
        [ [ 0.35, 1.5, 'A4' ], [ 0.7, 1.6, 'C5' ], [ 1.1, 1.7, 'E5' ] ].forEach(([ at, length, note ]) =>
            s.howl({ at, length, note, level: 0.45 }));

        //  Voices going "yeah" and "woo"
        const crowd = s.mouth([ [ 420, 760, 0.5, 0.5 ], [ 1900, 1200, 0.5, 0.35 ] ]);

        for (let i = 0; i < 12; i++)
        {
            const from = 190 + random() * 260;

            s.tone({ at: random() * 0.9, length: 0.9 + random() * 0.9, from, to: from * (0.8 + random() * 0.7), wave: 'sawtooth', attack: 0.12, fall: 1, level: 0.3, wobble: 40, rate: 4 + random() * 4, out: crowd });
        }
    } ],
    points: [ 0.05, (s) => s.tone({ length: 0.05, from: hz('B5'), wave: 'triangle', fall: 2.5 }), -9 ],
    highscore: [ 1, (s) =>
    {
        run(s, [ 'G5', 'G5', 'G5', 'C6' ], 0.1, { wave: 0.25, level: 0.5 });
        [ 'C6', 'E6', 'G6' ].forEach((note) =>
            s.tone({ at: 0.4, length: 0.6, from: hz(note), wave: 0.25, level: 0.35, wobble: 14, rate: 7 }));
        [ 'C7', 'E7', 'G7', 'E7', 'C7', 'E7', 'G7' ].forEach((note, i) =>
            s.tone({ at: 0.4 + i * 0.07, length: 0.12, from: hz(note), wave: 'triangle', level: 0.25 }));
    } ],

    curtain: [ 1.5, (s) =>
    {
        //  Heavy velvet: a slow swish in two pulls, with the rings rattling along the rail
        s.hiss({ length: 0.9, from: 350, to: 1500, type: 'bandpass', q: 0.8, attack: 0.2, fall: 1, level: 0.9 });
        s.hiss({ at: 0.45, length: 1.05, from: 1700, to: 260, type: 'bandpass', q: 0.8, attack: 0.25, fall: 1.2, level: 1 });
        s.tone({ length: 0.5, from: 70, to: 48, wave: 'sine', attack: 0.03, level: 0.35 });

        for (let i = 0; i < 16; i++)
        {
            const at = 0.08 + i * 0.07 + (i % 3) * 0.012;

            s.tone({ at, length: 0.06, from: 2300 + (i * 577) % 1300, wave: 'triangle', level: 0.16, fall: 3 });
        }

        //  It bumps against the wall
        s.tone({ at: 1.2, length: 0.28, from: 105, to: 45, wave: 'sine', level: 0.3 });
    } ],
    toot: [ 0.7, (s) =>
    {
        //  A penguin who has never held a trumpet: flat, sharp, and then it cracks
        const horn = s.mouth([ [ 900, 1300, 0.7, 1 ], [ 2300, 2700, 0.7, 0.5 ], [ 500, 500, 0.7, 0.6 ] ]);
        const honk = (at, length, from, to, wobble) =>
        {
            s.tone({ at, length, from, to, wave: 'sawtooth', attack: 0.012, fall: 0.4, level: 0.7, wobble, rate: 19, out: horn });
            s.tone({ at, length, from: from * 1.02, to: to * 0.97, wave: 0.125, attack: 0.012, fall: 0.4, level: 0.5, wobble, rate: 23, out: horn });
        };

        honk(0, 0.1, 385, 372, 30);
        honk(0.12, 0.09, 392, 380, 30);
        honk(0.22, 0.2, 505, 548, 70);
        honk(0.42, 0.28, 690, 610, 130);
        s.tone({ at: 0.47, length: 0.1, from: 1350, to: 2100, wave: 0.25, attack: 0.01, fall: 0.8, level: 0.35 });
        s.hiss({ at: 0.55, length: 0.15, from: 1600, type: 'bandpass', q: 2, level: 0.2 });
    } ],
    eye: [ 1, (s) =>
    {
        //  The lid creaks: clicks which come faster while it opens
        for (let at = 0, gap = 0.05; at < 0.6; at += gap, gap = Math.max(0.012, gap * 0.94))
        {
            s.hiss({ at, length: 0.022, from: 320 + at * 700, type: 'bandpass', q: 5, hold: 2, level: 1 });
            s.tone({ at, length: 0.02, from: 95 + at * 130, wave: 'sawtooth', level: 0.4 });
        }

        s.tone({ length: 0.85, from: 38, to: 66, wave: 'triangle', attack: 0.2, fall: 0.8, level: 0.6, wobble: 40, rate: 5 });

        //  Then one wet blink
        s.hiss({ at: 0.66, length: 0.13, from: 2400, to: 320, q: 9, level: 0.45 });
        s.tone({ at: 0.68, length: 0.09, from: 520, to: 130, wave: 'sine', level: 0.6 });
        s.tone({ at: 0.79, length: 0.12, from: 170, to: 740, wave: 'sine', level: 0.6 });
        s.hiss({ at: 0.83, length: 0.1, from: 700, to: 2600, q: 8, level: 0.25 });
    } ],
    bath: [ 1.2, (s) =>
    {
        //  Gold scrapes over the floor and stops with a clonk
        s.hiss({ length: 0.42, from: 700, to: 1500, type: 'bandpass', q: 3, hold: 3, attack: 0.05, fall: 0.5, level: 0.6 });
        s.tone({ length: 0.42, from: 95, to: 150, wave: 'sawtooth', attack: 0.05, fall: 0.5, level: 0.25, wobble: 80, rate: 21 });

        for (const [ ratio, level ] of [ [ 1, 0.4 ], [ 2.32, 0.25 ], [ 4.25, 0.15 ] ])
        {
            s.tone({ at: 0.4, length: 0.5, from: 310 * ratio, wave: 'sine', level, fall: 2.5 });
        }

        //  The water goes on without the tub
        s.hiss({ at: 0.44, length: 0.5, from: 5200, to: 700, attack: 0.03, level: 0.6 });

        [ 0.6, 0.67, 0.73, 0.82 ].forEach((at, i) =>
            s.tone({ at, length: 0.06, from: 380 + (i * 210) % 500, to: 900 + (i * 170) % 600, wave: 'sine', level: 0.3 }));

        //  Squeak in, squeak out
        s.tone({ at: 0.88, length: 0.12, from: 950, to: 1750, wave: 0.25, attack: 0.01, fall: 0.5, level: 0.5, wobble: 60, rate: 45 });
        s.tone({ at: 1.02, length: 0.17, from: 1650, to: 820, wave: 0.25, attack: 0.01, fall: 0.8, level: 0.5, wobble: 60, rate: 45 });
    } ],
    cheer: [ 2, (s) =>
    {
        const random = seededRandom(13);

        //  A few flippers, paws and tentacles clap out of time
        for (let i = 0; i < 46; i++)
        {
            const at = random() * 1.8;

            s.hiss({ at, length: 0.05, from: 500 + random() * 1500, type: 'bandpass', q: 2, hold: 2, level: 0.45 * (1 - at / 2.4) });
        }

        //  Somebody big, somebody small, somebody who only gargles
        const crowd = s.mouth([ [ 380, 800, 0.6, 1 ], [ 1700, 1200, 0.6, 0.6 ] ]);
        const voices = [
            [ 0, 1.5, 88, 120, 60, 6 ], [ 0.1, 1.2, 240, 330, 90, 7 ], [ 0.25, 1.4, 180, 260, 250, 27 ],
            [ 0.35, 1, 420, 560, 120, 11 ], [ 0.6, 1.2, 130, 95, 180, 15 ]
        ];

        for (const [ at, length, from, to, wobble, rate ] of voices)
        {
            s.tone({ at, length, from, to, wave: 'sawtooth', attack: 0.08, fall: 0.9, level: 0.5, wobble, rate, out: crowd });
        }

        s.howl({ at: 0.3, length: 1.5, note: 'G4', level: 0.35 });

        //  Squeaks and a honk from the back row
        [ [ 0.2, 1200, 1900 ], [ 0.75, 1500, 1100 ], [ 1.2, 1000, 2100 ] ].forEach(([ at, from, to ]) =>
            s.tone({ at, length: 0.16, from, to, wave: 0.25, attack: 0.01, level: 0.16, wobble: 80, rate: 30 }));
        s.tone({ at: 0.95, length: 0.22, from: 310, to: 285, wave: 0.125, attack: 0.01, fall: 0.4, level: 0.35, wobble: 60, rate: 20 });
    } ],

    //  Menus
    move: [ 0.06, (s) => s.tone({ length: 0.06, from: hz('E5'), wave: 0.25 }) ],
    select: [ 0.18, (s) => run(s, [ 'E5', 'B5' ], 0.06, { wave: 0.25, length: 0.115 }) ],
    join: [ 0.3, (s) => 
    {
        run(s, [ 'C5', 'G5', 'C6' ], 0.07, { wave: 0.5, length: 0.15, level: 0.6 });

        //  A happy yip
        s.howl({ at: 0.1, length: 0.2, note: 'A5', level: 0.8, low: -10, sink: -9 });
    } ],
    back: [ 0.18, (s) => run(s, [ 'B4', 'E4' ], 0.06, { wave: 0.25, length: 0.115 }) ]
};

export const EFFECT_NAMES = Object.keys(EFFECTS);

export async function renderEffect (name)
{
    const [ seconds, build, peakDb = -1 ] = EFFECTS[name];
    const ctx = new OfflineAudioContext(1, Math.round(seconds * SAMPLE_RATE), SAMPLE_RATE);

    build(createKit(ctx));

    const buffer = await ctx.startRendering();

    return masterEffect(fadeOut([ buffer.getChannelData(0) ], 0.008), peakDb);
}
