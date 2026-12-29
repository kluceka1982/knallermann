/** Bombs, flames, the giant blast, light and particles. */
import { dither, Pixels, random, sheet } from './pixels.js';
import { CAST, INK, RAMP } from './palette.js';

// Bombs

/** A short fuse with a spark which dances over four frames. */
function fuse (p, x, y, frame)
{
    p.part(INK, (q) => q.rect(x, y - 3, 1, 4, 0xd49c5c).rect(x + 1, y - 4, 1, 2, 0xd49c5c));

    const [ sx, sy ] = [ x + 2, y - 5 ];

    spark(p, sx, sy, frame);
}

function spark (p, x, y, frame)
{
    const reach = [ 1, 2, 1, 2 ][frame];

    if (frame % 2)
    {
        p.rect(x - reach, y, reach * 2 + 1, 1, 0xff8a2a).rect(x, y - reach, 1, reach * 2 + 1, 0xff8a2a);
        p.rect(x - 1, y, 3, 1, 0xffe14a).rect(x, y - 1, 1, 3, 0xffe14a);
    }
    else
    {
        p.rect(x - 1, y - 1, 3, 3, 0xffe14a).rect(x - 2 + frame, y - 2, 1, 1, 0xff8a2a).rect(x + 2 - frame, y + 2, 1, 1, 0xff8a2a);
    }

    p.rect(x, y, 1, 1, 0xffffff);
}

/** Boing's bomb: a striped rubber ball on a spring. */
function bouncer (p, frame)
{
    const press = [ 0, 1, 2, 1 ][frame];
    const cy = 9.5 + press * 1.5;

    fuse(p, 13, 5 + Math.round(press * 1.5), frame);

    //  The coil closes up when the ball comes down
    p.part(INK, (q) =>
    {
        for (let y = 21, i = 0; y > cy + 3; y--, i++)
        {
            i % 2 ? q.rect(9, y, 6, 1, 0x55649c) : q.rect(7, y, 10, 1, 0xe2ebff);
        }
    });
    p.part(CAST[0].ink, (q) =>
    {
        q.ball(12, cy, 6 + press * 0.4, 5.9 - press * 0.3, RAMP.blue);
        q.each(4, 2, 20, 20, (x, y) =>
        {
            //  A white band around the ball, bent to look round
            const band = (y - cy) + (x - 12) * 0.45 - ((x - 12) / 6) ** 2 * 1.4;

            return band > -1.6 && band < 2 ? (x > 15 ? 0xaebfe8 : 0xffffff) : null;
        }, true);
        q.rect(8, cy - 4, 2, 1, 0xffffff, true);
    });
}

/** Fang's bomb: one angry eye on little feet. */
function hunter (p, frame)
{
    const r = [ 7.4, 7.8, 8.3, 7.8 ][frame];
    const step = frame % 2;

    p.part(INK, (q) => q.ball(8, 21 - step, 2.4, 1.6, RAMP.red).ball(16, 20 + step, 2.4, 1.6, RAMP.red));
    fuse(p, 13, 6, frame);
    p.part(INK, (q) =>
    {
        q.ball(12, 13, r, r - 0.4, [ 0x2a1226, 0x4c1a36, 0x7a2440, 0xd85a5a ]);
        q.oval(13, 13, 4.5, 4, 0x2a1226, true).oval(13, 13, 3.6, 3.2, 0xfff294, true);
        q.rect(13, 12, 2, 4, 0xe8332c).rect(14, 13, 1, 2, INK);
        //  Brow and teeth
        q.poly([ [ 7, 8 ], [ 18, 11 ], [ 18, 12.5 ], [ 7, 10.6 ] ], 0x2a1226, true);
        q.rect(9, 18, 1, 1, 0xffffff, true).rect(12, 18, 1, 1, 0xffffff, true).rect(15, 18, 1, 1, 0xffffff, true);
    });
}

/** Gloop's bomb: half sunk in slime. */
function sticky (p, frame)
{
    const w = [ 0, 0.5, 1, 0.5 ][frame];

    fuse(p, 13, 6, frame);
    p.part(INK, (q) => q.ball(12, 12.5, 7.4 + w * 0.5, 7.2 + w * 0.5, RAMP.iron));
    p.part(CAST[2].ink, (q) =>
    {
        q.each(2, 4, 22, 22, (x, y) =>
        {
            const inBall = Math.hypot(x - 12, y - 12.5) < 7.8;
            const drip = 11 + Math.sin(x * 1.15 + 0.6) * 2.4 + w * 0.8;
            const cap = inBall && y < drip && y > 5;
            const pool = ((x - 12) / (9 + w * 0.6)) ** 2 + ((y - 20) / 2.2) ** 2 < 1;

            if (!cap && !pool)
            {
                return null;
            }

            return RAMP.green[pool && !cap ? (y < 19.4 ? 2 : 1) : x + y < 17 ? 3 : x + y < 25 ? 2 : 1];
        });
    });
    p.rect(8, 8, 2, 1, 0xffffff).rect(8, 9, 1, 1, 0xffffff);
}

/** Rollo's bomb: a wheel with three arms, which shows that it spins. */
function roller (p, frame)
{
    const r = [ 7.6, 8, 8.5, 8 ][frame];

    p.part(INK, (q) =>
    {
        q.ball(12, 12, r, r, RAMP.yellow);
        q.each(2, 2, 22, 22, (x, y) =>
        {
            const d = Math.hypot(x - 12, y - 12);
            const turn = ((Math.atan2(y - 12, x - 12) / (Math.PI * 2) + 1.08 + d * 0.015) * 3) % 1;

            return d > r - 1.4 ? (x + y < 21 ? 0xa56a3a : 0x74432a) : turn < 0.4 ? (x + y < 22 ? 0x7a4a34 : 0x4a2820) : null;
        }, true);
        q.oval(12, 12, 2.6, 2.6, INK, true).oval(12, 12, 1.6, 1.6, frame % 2 ? 0xffe14a : 0xff8a2a, true);
    });
    p.rect(8, 7, 2, 1, 0xffffff).rect(7, 8, 1, 1, 0xffffff);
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
        const half = (x) => (base + Math.sin(x / 24 * Math.PI * 4) * wave * phase) * size;

        p.each(0, 0, 24, 24, (x, y) =>
        {
            const h = Math.abs(y - 12) / half(x);
            const v = Math.abs(x - 12) / half(y);
            let d = h;

            if (row === 0)
            {
                d = Math.min(h, v, Math.hypot(x - 12, y - 12) / ((base + 1.4) * size));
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

            let layer = 0;

            while (layer < 4 && d < LAYERS[layer + 1])
            {
                layer++;
            }

            return colors[Math.max(0, layer - cool)];
        });
    });
}

/** The giant blast: a comic flash, a rolling fireball, then smoke. */
export const knallermann = () =>
{
    const SIZE = 192;
    const next = random(77);

    //  Every puff keeps its direction and gets its own delay
    const puffs = Array.from({ length: 64 }, (_, i) =>
    {
        const angle = i * 2.39996 + next() * 0.4;
        const reach = Math.sqrt((i + 0.5) / 64);

        return { angle, reach, size: 15 + next() * 11, late: next() * 0.12 + reach * 0.16 };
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
    const key = { W: 0xffffff, Y: 0xffe14a, O: 0xff8a2a, R: 0xd8431c, L: 0xd49c5c, B: 0xa56a3a, D: 0x5c3424, y: 0xe5982a };

    p.map(0, 0, [ '...Y....', '...Y....', '..YWY...', 'YYWWWYY.', '..YWY...', '...Y....', '...Y....' ], key);
    p.map(8, 0, [ '', '', '..OOO...', '.OYYOR..', '.OYYOR..', '.OOORR..', '..RRR...' ], key);
    p.map(24, 0, [ '', '.LLLL...', '.LBBBD..', '.LBBBBD.', '..BBBBD.', '...DDDD.' ], key);
    p.map(32, 0, [ '', '....L...', '...LBD..', '..LBBD..', '..BBD...', '..DD....' ], key);
    p.map(40, 0, [ '...Y....', '...Y....', '.YYWYY..', 'YYWWWYY.', '.YYWYY..', '..YYY...', '.YY.YY..', '.y...y..' ], key);
    p.map(48, 0, [ '', '.WWWWW..', '.WWWWW..', '.WWWWW..', '.WWWWW..' ], key);

    //  A pale puff which thins out at the rim, so that many of them don't hide the board
    for (const [ r, alpha ] of [ [ 3.8, 0.16 ], [ 3, 0.3 ], [ 2, 0.45 ] ])
    {
        const puff = new Pixels(64, 8);

        puff.oval(20, 4, r, r, r > 3 ? 0xa8b4cc : 0xd0d8e8);
        p.stamp(puff, 0, 0, alpha);
    }

    const dust = new Pixels(64, 8);

    dust.ball(60, 4.5, 2.6, 2.4, [ 0xc8b89c, 0xe8dcc4, 0xfff6e4 ]);

    return p.stamp(dust, 0, 0, 0.75);
};
