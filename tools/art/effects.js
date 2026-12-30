/** Bombs, flames, the giant blast, light and particles. */
import { dither, mix, Pixels, random, sheet } from './pixels.js';
import { CAST, INK, RAMP } from './palette.js';

// Bombs

/** A braided fuse with a spark which dances over four frames. */
function fuse (p, x, y, frame)
{
    p.part(INK, (q) => q.line(x + 0.4, y + 1, x + 0.8, y - 2, 1.4, 0xb87c44).line(x + 0.8, y - 2, x + 2, y - 3.6, 1.3, 0xd49c5c).dot(x, y - 0.6, 1, 1, 0xf4d09c).dot(x + 0.8, y - 1.8, 1, 1, 0xf4d09c).dot(x + 1.4, y - 3, 1, 1, 0xf4d09c));
    spark(p, x + 2.4, y - 4.4, frame);
}

const burst = (x, y, points, outer, inner, turn) => Array.from({ length: points * 2 }, (_, i) =>
{
    const a = i / points * Math.PI + turn;
    const r = i % 2 ? inner : outer;

    return [ x + Math.cos(a) * r, y + Math.sin(a) * r ];
});

function spark (p, x, y, frame)
{
    const big = [ 2.9, 3.6, 2.7, 3.8 ][frame];

    p.poly(burst(x, y, frame % 2 ? 4 : 5, big, 1.2, frame * 0.6), 0xff8a2a).poly(burst(x, y, frame % 2 ? 4 : 5, big * 0.66, 0.9, frame * 0.6), 0xffe14a).oval(x, y, 0.95, 0.95, 0xffffff);

    //  Two sparks have jumped off
    p.dot(x + [ 2.4, -2.8, 1.4, 3 ][frame], y + [ -1.4, 0.6, 2.2, 0.8 ][frame], 1, 1, 0xffe14a).dot(x + [ -2.4, 2, -2.2, -1.8 ][frame], y + [ 1.6, 1.8, -0.8, -1.4 ][frame], 1, 1, 0xff8a2a);
}

/** Boing's bomb: a striped rubber ball on a spring. */
function bouncer (p, frame)
{
    const press = [ 0, 1, 2, 1 ][frame];
    const cy = 9.5 + press * 1.5;

    fuse(p, 13, 5.4 + press * 1.5, frame);

    //  The coil closes up when the ball comes down
    p.part(INK, (q) =>
    {
        const top = cy + 5.4;
        const turns = 3;
        const gap = (21 - top) / turns;

        //  The back of each turn is dark, the front runs across it
        q.rect(8.6, top, 6.8, 21 - top, INK);

        for (let i = 0; i < turns; i++)
        {
            const y = top + gap * i;

            q.line(16, y + gap * 0.95, 8, y + gap * 0.3, 1, 0xa4b4e0).line(14.4, y + gap * 0.75, 10, y + gap * 0.42, 0.7, 0xffffff);
        }

        q.rect(6.6, 21, 10.8, 1.3, 0x7484bc).rect(6.6, 21, 10.8, 0.7, 0xe2ebff);
    });
    p.part(CAST[0].ink, (q) =>
    {
        q.ball(12, cy, 6.2 + press * 0.4, 6 - press * 0.3, RAMP.blue);
        q.each(4, 2, 20, 20, (x, y) =>
        {
            //  A white band around the ball, bent to look round, with two thin ones beside it
            const band = (y - cy) + (x - 12) * 0.45 - ((x - 12) / 6) ** 2 * 1.4;
            const lit = x > 16 ? 0x8ca4d8 : x > 14 ? 0xc4d4f4 : 0xffffff;

            return band > -1.5 && band < 1.9 ? lit : (band > 2.8 && band < 3.4) || (band > -3.1 && band < -2.5) ? mix(lit, 0x2f5fd0, 0.35) : null;
        }, true);
        //  The snow wolf's paw as a seal
        q.oval(11.4, cy + 0.5, 1.1, 0.9, 0x2f5fd0, true).dot(10.2, cy - 0.9, 1, 1, 0x2f5fd0, true).dot(11.2, cy - 1.3, 1, 1, 0x2f5fd0, true).dot(12.2, cy - 1.4, 1, 1, 0x2f5fd0, true);
        q.line(8.2, cy - 3, 10, cy - 4.4, 1, 0xffffff, true).dot(7.4, cy - 1.6, 1, 1, 0xffffff, true);
    });
}

/** Fang's bomb: one angry eye on little feet. */
function hunter (p, frame)
{
    const r = [ 7.4, 7.8, 8.3, 7.8 ][frame];
    const step = frame % 2;
    const look = [ 0, 0.4, 0, -0.4 ][frame];

    p.part(INK, (q) => q.ball(8, 21 - step, 2.6, 1.7, RAMP.red).ball(16, 20 + step, 2.6, 1.7, RAMP.red).dot(6.6, 21.4 - step, 1, 1, 0xffe0c0, true).dot(8, 21.6 - step, 1, 1, 0xffe0c0, true).dot(15, 20.6 + step, 1, 1, 0xffe0c0, true).dot(16.6, 20.6 + step, 1, 1, 0xffe0c0, true));
    fuse(p, 13, 6.4, frame);

    //  Two horns
    p.part(INK, (q) => q.poly([ [ 5, 9 ], [ 4.4, 3.6 ], [ 9, 6.6 ] ], 0xb82a3e).poly([ [ 19, 9 ], [ 19.8, 4 ], [ 15.4, 6.6 ] ], 0x7a1c3a));
    p.part(INK, (q) =>
    {
        q.ball(12, 13, r, r - 0.4, [ 0x2a1226, 0x4c1a36, 0x8a2844, 0xe06864 ]);
        q.oval(13, 13, 4.9, 4.3, 0x1c0a1c, true).ball(13, 13, 4.1, 3.6, [ 0xd8a05c, 0xffe890, 0xfffbd8, 0xffffff ], true);
        q.oval(13.6 + look, 13.4, 2.1, 2.5, 0xb01c24, true).oval(13.5 + look, 13.2, 1.7, 2.1, 0xff5a30, true).poly([ [ 13.6 + look, 11.2 ], [ 14.5 + look, 13.4 ], [ 13.6 + look, 15.6 ], [ 12.8 + look, 13.4 ] ], 0x1c0a1c).dot(12.4 + look, 12, 1, 1, 0xffffff);
        q.dot(10, 13.4, 2, 1, 0xf08c70, true).dot(10.6, 14.4, 1, 1, 0xf08c70, true);
        //  Brow, then a mouth full of teeth
        q.poly([ [ 6.4, 7.8 ], [ 18.6, 11 ], [ 18.4, 12.6 ], [ 6.6, 10.4 ] ], 0x1c0a1c, true).line(7.4, 8.2, 13, 9.7, 0.7, 0x8a2844, true);
        q.each(7, 16.6, 18, 20, (x, y) => (Math.abs(y - 18.3 + ((x - 12.4) / 5) ** 2 * 1.1) < 1.1 ? ((x * 1.5 | 0) % 3 ? 0xffffff : 0x1c0a1c) : Math.abs(y - 18.3 + ((x - 12.4) / 5) ** 2 * 1.1) < 1.6 ? 0x1c0a1c : null), true);
        q.line(7, 10.6, 8.2, 8.6, 0.8, 0xffb4a4, true);
    });
}

/** Gloop's bomb: half sunk in slime. */
function sticky (p, frame)
{
    const w = [ 0, 0.5, 1, 0.5 ][frame];

    fuse(p, 13, 6.2, frame);
    p.part(INK, (q) => q.ball(12, 12.5, 7.4 + w * 0.5, 7.2 + w * 0.5, RAMP.iron));
    p.part(CAST[2].ink, (q) =>
    {
        q.each(2, 4, 22, 23, (x, y, ix, iy) =>
        {
            const inBall = Math.hypot(x - 12, y - 12.5) < 7.8;
            const drip = 11 + Math.sin(x * 1.15 + 0.6) * 2.6 + Math.sin(x * 0.5) * 0.8 + w * 0.8;
            const cap = inBall && y < drip && y > 5;
            const pool = ((x - 12) / (9.2 + w * 0.6 + Math.sin(x * 1.7) * 0.2)) ** 2 + ((y - 20.2) / 2.3) ** 2 < 1;

            if (!cap && !pool)
            {
                return null;
            }

            if (cap)
            {
                const light = 1.05 - (x + y - 11) / 20 - (y > drip - 0.9 ? 0.3 : 0) + (y > drip - 2 && y < drip - 1.3 ? 0.25 : 0);
                const at = Math.max(0, Math.min(2.99, light * 3));

                return mix(RAMP.green[Math.floor(at)], RAMP.green[Math.floor(at) + 1], dither(ix, iy, at % 1) ? 1 : 0.3);
            }

            return y < 18.9 ? 0xc8fa98 : y < 20 ? 0x5fd45f : y < 21.2 ? 0x3cb858 : 0x2a9450;
        });

        //  Bubbles rise in the slime
        [ [ 8, 9.4 - w, 0.9 ], [ 14.6, 8 + w * 0.6, 1.1 ], [ 5.4, 20, 0.8 + w * 0.3 ], [ 17.4, 20.4, 1 ] ].forEach(([ x, y, r ]) => q.oval(x, y, r, r, 0x2a9450, true).dot(x - 0.7, y - 0.7, 1, 1, 0xf0ffd0, true));
    });
    p.line(7.6, 9.6, 9.8, 7.4, 1.1, 0xffffff).dot(7, 11, 1, 1, 0xffffff);
    //  Something has been stuck here for a while
    p.line(14.2, 14.4, 16.6, 16, 0.8, 0xf4ecd8).dot(13.6, 13.8, 2, 2, 0xffffff).dot(16.6, 15.8, 2, 2, 0xffffff);
}

/** Rollo's bomb: a wheel with three arms, which shows that it spins. */
function roller (p, frame)
{
    const r = [ 7.6, 8, 8.5, 8 ][frame];

    p.part(INK, (q) =>
    {
        q.ball(12, 12, r, r, RAMP.yellow);
        q.each(2, 2, 22, 22, (x, y, ix, iy) =>
        {
            const d = Math.hypot(x - 12, y - 12);
            const angle = Math.atan2(y - 12, x - 12) / (Math.PI * 2);
            const turn = ((angle + 1.08 + d * 0.015) * 3) % 1;
            const lit = x + y < 21;

            if (d > r - 1.7)
            {
                //  A tyre with a tread, and a thin rim of steel
                return d < r - 1.1 ? (lit ? 0xd8dcf0 : 0x8088ac) : ((angle + 1) * 18) % 1 < 0.3 ? 0x3a201c : lit ? 0x9c6238 : 0x64382a;
            }

            return turn < 0.4 ? (turn < 0.05 || turn > 0.35 ? 0x3a201c : (ix + iy) % 3 ? (lit ? 0x845038 : 0x54302a) : (lit ? 0x74442e : 0x4a2820)) : null;
        }, true);
        q.oval(12, 12, 3, 3, INK, true).oval(12, 12, 2.3, 2.3, 0x9098bc, true).oval(12, 12, 1.6, 1.6, frame % 2 ? 0xffe14a : 0xff8a2a, true).dot(11.2, 11.2, 1, 1, 0xffffff, true);

        for (let i = 0; i < 3; i++)
        {
            q.dot(12 + Math.cos(i * 2.094 + 0.3) * 4.4, 12 + Math.sin(i * 2.094 + 0.3) * 4.4, 1, 1, 0xfff4c0, true);
        }
    });
    p.line(7.4, 8.4, 9.4, 6.9, 1, 0xffffff);
    spark(p, 18, 4, frame);
}

export const BOMBS = [ bouncer, hunter, sticky, roller ];

export const bombs = sheet(4, 4, 24, 24, (p, frame, row) => BOMBS[row](p, frame));

// Flames

/** From the rim to the core. Each chain level is wider and wilder than the last. */
const FLAME_LEVELS = [
    { base: 7.6, wave: 0.9, colors: [ 0x9c1f1c, 0xe8431c, 0xff8f1f, 0xffd640, 0xfffbe0 ] },
    { base: 8.6, wave: 1.2, colors: [ 0x7a1458, 0xd8246e, 0xff5a5a, 0xffb83a, 0xfff6c8 ] },
    { base: 9.6, wave: 1.4, colors: [ 0x2a1c8c, 0x3a5cf0, 0x35b8ff, 0x9cf6ff, 0xffffff ] },
    { base: 10.6, wave: 1.2, colors: [ 0x5a1ca0, 0xe03ae0, 0xff5a6a, 0xffe03a, 0xeaffd8 ] }
];

/** Where each colour starts, as a share of the way from the rim to the core. */
const LAYERS = [ 1, 0.86, 0.66, 0.44, 0.22 ];

/** Size, and how much the core has burnt out, for each of the five frames. */
const LIFE = [ { size: 0.62, cool: 0 }, { size: 1, cool: 0 }, { size: 0.94, cool: 0 }, { size: 0.68, cool: 1 }, { size: 0.36, cool: 2 } ];

export function flame (level)
{
    const { base, wave, colors } = FLAME_LEVELS[level];

    return sheet(5, 3, 24, 24, (p, frame, row) =>
    {
        const { size, cool } = LIFE[frame];
        const phase = frame % 2 ? 1 : -1;

        //  The edge waves, but always meets the tile border at the same height
        const half = (x, lick) => (base + Math.sin(x / 24 * Math.PI * 4) * wave * phase + Math.sin(x / 24 * Math.PI * 12 + frame) * 0.5 * Math.sin(x / 24 * Math.PI) + lick) * size;

        p.each(0, 0, 24, 24, (x, y, ix, iy) =>
        {
            //  Tongues of fire run outwards through the layers
            const run = (along, across) => Math.sin(along * 0.9 - frame * 1.9 + Math.sin(across * 0.8 + frame) * 1.6) * 0.5 + Math.sin(along * 1.7 + across * 1.3 + frame * 2.3) * 0.3;
            const h = Math.abs(y - 12) / half(x, 0);
            const v = Math.abs(x - 12) / half(y, 0);
            let d = h;
            let lick = run(x, y);

            if (row === 0)
            {
                d = Math.min(h, v, Math.hypot(x - 12, y - 12) / ((base + 1.4) * size));
                lick = run(Math.hypot(x - 12, y - 12), Math.atan2(y - 12, x - 12) * 4);
            }
            else if (row === 2)
            {
                //  A pointed tip with a flicker
                const end = 22.5 - (frame === 2 ? 1.5 : 0) - (1 - size) * 9;
                const t = x / end;

                if (t >= 1)
                {
                    return null;
                }

                d = Math.max(h / Math.sqrt(1 - t ** 2.4), t ** 3);
            }

            if (d > 1)
            {
                return null;
            }

            //  Calm at the borders, so that the pieces join
            const calm = Math.min(1, Math.min(x, 24 - x, row === 0 ? Math.min(y, 24 - y) : 99) / 4);
            const inner = d + lick * 0.13 * calm * (d < 0.95 ? 1 : 0);
            let layer = 0;

            while (layer < 4 && inner < LAYERS[layer + 1])
            {
                layer++;
            }

            const c = colors[Math.max(0, layer - cool)];
            const near = layer < 4 ? 1 - (inner - LAYERS[layer + 1]) / (LAYERS[layer] - LAYERS[layer + 1]) : 0;

            return near > 0.55 && dither(ix, iy, (near - 0.55) * 1.3) ? mix(c, colors[Math.max(0, layer + 1 - cool)], 0.6) : c;
        });

        //  Sparks within the fire
        if (frame > 0 && frame < 4)
        {
            for (let i = 0; i < 4; i++)
            {
                p.dot(3 + (i * 7.3 + frame * 3.1) % 18, 12 + Math.sin(i * 2.1 + frame) * base * size * 0.62, 1, i % 2 + 1, colors[4], true);
            }
        }
    });
}

/** The giant blast: a comic flash, a rolling fireball, then smoke. */
export const knallermann = () =>
{
    const SIZE = 192;
    const next = random(77);

    //  Every puff keeps its direction and gets its own delay
    const puffs = Array.from({ length: 120 }, (_, i) =>
    {
        const angle = i * 2.39996 + next() * 0.4;
        const reach = Math.sqrt((i + 0.5) / 120);

        return { angle, reach, size: 9 + next() * 12, late: next() * 0.12 + reach * 0.16 };
    }).sort((a, b) => b.reach - a.reach);

    const heat = [
        [ 0xffc83a, 0xffe97a, 0xffffff, 0xffffff ],
        [ 0xff7a1c, 0xffb02a, 0xffe14a, 0xfffbd0 ],
        [ 0xd82a5a, 0xff5a3a, 0xff962a, 0xffd640 ],
        [ 0x6a1c80, 0xb02a8c, 0xe8484a, 0xff8a3a ],
        [ 0x2c1c4c, 0x4c2c6c, 0x7a3c80, 0xa85a88 ],
        [ 0x241c3c, 0x3a3054, 0x584a74, 0x80709c ]
    ];

    const star = (p, points, outer, inner, turn, color) => p.poly(Array.from({ length: points * 2 }, (_, i) =>
    {
        const a = i / (points * 2) * Math.PI * 2 + turn;
        const r = i % 2 ? inner : outer * (i % 4 ? 0.8 : 1);

        return [ 96 + Math.cos(a) * r, 96 + Math.sin(a) * r ];
    }), color);

    return sheet(8, 1, SIZE, SIZE, (p, frame) =>
    {
        const t = frame / 7;

        if (frame < 3)
        {
            //  Rainbow spikes behind the fireball
            const r = [ 46, 84, 95 ][frame];

            star(p, 14, r, r * 0.62, 0.1, 0x5a1ca0);
            star(p, 14, r * 0.93, r * 0.58, 0.1, 0xe03ae0);
            star(p, 14, r * 0.84, r * 0.54, 0.1, 0x35b8ff);
            star(p, 14, r * 0.74, r * 0.5, 0.1, 0xffe14a);
        }

        if (frame === 0)
        {
            star(p, 10, 32, 18, 0.3, 0xffffff);

            return;
        }

        if (frame > 1 && frame < 6)
        {
            //  Shock ring, thinning as it leaves
            const r = [ 0, 0, 82, 90, 93, 95 ][frame];
            const width = [ 0, 0, 7, 5, 3, 1.5 ][frame];

            p.each(0, 0, SIZE, SIZE, (x, y) =>
            {
                const d = r - Math.hypot(x - 96, y - 96);

                return d >= 0 && d < width ? (d < width / 2 ? 0x9cf6ff : 0xffffff) : null;
            });
        }

        const spread = [ 0, 38, 62, 72, 76, 79, 81, 83 ][frame];
        const swell = [ 0, 0.95, 1.1, 1.08, 0.95, 0.72, 0.46, 0.2 ][frame];

        const cloud = new Pixels(SIZE, SIZE);

        puffs.forEach(({ angle, reach, size, late }) =>
        {
            const r = size * swell * (1 - (frame > 4 ? late : 0));
            const age = Math.min(5, Math.max(0, Math.floor((t + late * 1.6) * 6.2 - 0.9)));

            if (r > 1)
            {
                cloud.ball(96 + Math.cos(angle) * spread * reach, 96 + Math.sin(angle) * spread * reach - Math.max(0, frame - 4) * 3, r, r, heat[age]);
            }
        });

        cloud.outline(frame < 4 ? 0x7a1458 : 0x1c1630);
        p.stamp(cloud, 0, 0);

        //  Sparks fly past the edge
        if (frame > 1)
        {
            for (let i = 0; i < 18; i++)
            {
                const a = i * 2.39996;
                const r = 40 + frame * 7 + (i % 5) * 5;
                const s = Math.max(1, 5 - frame * 0.6 + (i % 2));

                if (r < 93)
                {
                    p.rect(96 + Math.cos(a) * r, 96 + Math.sin(a) * r, s, s, [ 0xffe14a, 0xffffff, 0xff5ae0, 0x9cf6ff ][i % 4]);
                }
            }
        }
    })();
};

/** White disc whose edge dissolves in a dither pattern. */
export const light = () =>
{
    const p = new Pixels(128, 128);

    return p.each(0, 0, 128, 128, (x, y, px, py) => dither(px, py, (63 - Math.hypot(x - 64, y - 64)) / 16) ? 0xffffff : null);
};

/** spark, ember, smoke, two bits of debris, star, confetti, dust */
export const particles = () =>
{
    const p = new Pixels(64, 8);
    const at = (i) => p.view(i * 8, 0);

    at(0).poly(burst(4, 4, 4, 4, 1.1, 0), 0xffe14a).oval(4, 4, 1.3, 1.3, 0xffffff);
    at(1).oval(4, 4, 2.8, 2.8, 0xd8431c).oval(3.8, 3.8, 2.3, 2.3, 0xff8a2a).oval(3.6, 3.6, 1.4, 1.4, 0xffe14a).dot(3, 3, 1, 1, 0xffffff);
    at(3).poly([ [ 1.3, 1.4 ], [ 5.4, 0.8 ], [ 7, 3.4 ], [ 6.4, 6.4 ], [ 3, 6.8 ], [ 1, 4.6 ] ], 0x5c3424).poly([ [ 1.3, 1.4 ], [ 5.4, 0.8 ], [ 6.2, 2.6 ], [ 5.4, 5.2 ], [ 2, 5.4 ], [ 1, 4.6 ] ], 0xa56a3a).line(1.8, 1.8, 5, 1.4, 0.8, 0xe8b880).dot(3.4, 3.6, 2, 1, 0x7c4a2c);
    at(4).poly([ [ 4.6, 0.8 ], [ 6.6, 3 ], [ 4, 6.8 ], [ 1.6, 5 ] ], 0x5c3424).poly([ [ 4.6, 0.8 ], [ 5.4, 2.4 ], [ 3, 5.8 ], [ 1.6, 5 ] ], 0xb87c48).line(4.2, 1.6, 2.2, 4.6, 0.7, 0xf0c898);
    at(5).poly(burst(4, 4.2, 5, 4.1, 1.8, -Math.PI / 2), 0xe5982a).poly(burst(3.9, 4, 5, 3.5, 1.5, -Math.PI / 2), 0xffe14a).oval(3.6, 3.6, 1, 1, 0xffffff);
    at(6).poly([ [ 1.3, 2 ], [ 6, 1.3 ], [ 6.7, 5.4 ], [ 2, 6 ] ], 0xffffff).poly([ [ 1.6, 4.4 ], [ 6.5, 4 ], [ 6.7, 5.4 ], [ 2, 6 ] ], 0xc8d0e4);

    //  A pale puff which thins out at the rim, so that many of them don't hide the board
    for (const [ r, alpha ] of [ [ 3.9, 0.12 ], [ 3.3, 0.2 ], [ 2.6, 0.32 ], [ 1.8, 0.45 ] ])
    {
        const puff = new Pixels(64, 8);

        puff.oval(20, 4, r, r, r > 3 ? 0xa8b4cc : 0xd0d8e8);
        p.stamp(puff, 0, 0, alpha);
    }

    const dust = new Pixels(64, 8);

    dust.ball(60, 4.5, 2.6, 2.4, [ 0xc8b89c, 0xe8dcc4, 0xfff6e4 ]);

    return p.stamp(dust, 0, 0, 0.75);
};
