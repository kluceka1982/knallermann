/** Power-ups, the mine, and prizes. */
import { mix, sheet } from './pixels.js';
import { INK, RAMP } from './palette.js';
import { icon } from './icons.js';
import { letter } from './lettering.js';
import { paw } from './motifs.js';

/** Kind by kind: icon, then the badge colours from dark to light. */
const BLUE = [ 0x1c2c78, 0x2c48a8, 0x6a9cff ];
const RED = [ 0x6c1c3c, 0x9c2c40, 0xff8a6a ];
const TEAL = [ 0x10504c, 0x1c786c, 0x6ae8c0 ];
const VIOLET = [ 0x3c2070, 0x5a34a0, 0xc896ff ];

const KINDS = [
    [ 'bomb', BLUE ], [ 'fire', BLUE ], [ 'speed', TEAL ], [ 'kick', TEAL ],
    [ 'pierce', RED ], [ 'fullfire', VIOLET ], [ 'shield', [ 0x7a4a10, 0xb87818, 0xffe07a ] ], [ 'skull', null ],
    [ 'glove', BLUE ], [ 'remote', RED ], [ 'mine', VIOLET ], [ 'mole', TEAL ],
    [ 'magnet', TEAL ], [ 'star', RED ], [ 'swap', VIOLET ], [ 'clock', BLUE ]
];

export const powerups = sheet(8, 4, 24, 24, (p, col, row) =>
{
    const [ name, colors ] = KINDS[col + (row > 1 ? 8 : 0)];
    const shimmer = row % 2 === 1;

    if (!colors)
    {
        //  A spiky black badge: hands off
        const [ rim, fill ] = shimmer ? [ 0xff4a6a, 0x4a1040 ] : [ 0xa02050, 0x2c0c30 ];

        p.part(INK, (q) =>
        {
            for (let i = 0; i < 4; i++)
            {
                q.poly([ [ 3 + i * 4.5, 4 ], [ 5.2 + i * 4.5, 1 ], [ 7.5 + i * 4.5, 4 ] ], rim).poly([ [ 3 + i * 4.5, 20 ], [ 5.2 + i * 4.5, 23 ], [ 7.5 + i * 4.5, 20 ] ], rim);
                q.poly([ [ 4, 3 + i * 4.5 ], [ 1, 5.2 + i * 4.5 ], [ 4, 7.5 + i * 4.5 ] ], rim).poly([ [ 20, 3 + i * 4.5 ], [ 23, 5.2 + i * 4.5 ], [ 20, 7.5 + i * 4.5 ] ], rim);
            }

            q.rect(3, 3, 18, 18, rim).dot(3, 3, 27, 1, mix(rim, 0xffffff, 0.45)).dot(3, 3, 1, 27, mix(rim, 0xffffff, 0.45)).rect(4.7, 4.7, 14.6, 14.6, mix(rim, 0x000000, 0.45)).each(5.4, 5.4, 18.6, 18.6, (x, y, ix, iy) => ((ix - iy + 60) % 6 < 2 ? mix(fill, rim, 0.25) : fill));
        });
        icon(p, name, 12, 12, 0x14061c);

        return;
    }

    const [ dark, fill, light ] = colors;

    p.part(INK, (q) =>
    {
        //  A frame with a bevel, rounded corners and rivets around a sunken field
        const low = mix(light, dark, 0.55);

        q.each(2, 2, 22, 22, (x, y, ix, iy) =>
        {
            const [ a, b, c, d ] = [ ix - 3, iy - 3, 32 - ix, 32 - iy ];
            const rim = Math.min(a, b, c, d);

            if (Math.min(a, c) + Math.min(b, d) < 2)
            {
                return null;
            }

            const lit = Math.min(a, b) < Math.min(c, d);

            return rim === 0 ? (lit ? mix(light, 0xffffff, 0.6) : mix(low, dark, 0.35)) : rim === 1 ? (lit ? light : low) : rim === 2 ? mix(light, dark, lit ? 0.3 : 0.45) : rim === 3 ? (lit ? mix(dark, INK, 0.45) : light)
                : (ix + iy) % 6 === 0 ? mix(fill, dark, 0.3) : mix(fill, dark, Math.max(0, Math.min(0.8, 0.75 - (rim - 4) * 0.28)) * (lit ? 1 : 0.35));
        });
        [ [ 3, 3 ], [ 20.34, 3 ], [ 3, 20.34 ], [ 20.34, 20.34 ] ].forEach(([ x, y ]) => q.dot(x, y, 1, 1, 0xffffff));

        if (shimmer)
        {
            //  A band of light runs across the badge
            q.each(2, 2, 22, 22, (x, y, ix, iy) => (x + y > 20 && x + y < 26 || x + y > 28 && x + y < 29.5 ? mix(q.get(ix, iy), 0xffffff, 0.4) : null), true);
        }
    });
    icon(p, name, 12, 12);
});

/** Low and dull, but with a warning light. */
export const mine = sheet(2, 1, 24, 24, (p, frame) =>
{
    p.part(0x2a2438, (q) =>
    {
        for (let i = 0; i < 8; i++)
        {
            const a = (i + 0.5) / 8 * Math.PI * 2;

            q.ball(12 + Math.cos(a) * 7.8, 14 + Math.sin(a) * 4.7, 1.5, 1.4, [ 0x4a4860, 0x8c8aa4, 0xc4c2d8 ]);
        }

        q.ball(12, 14.6, 7.4, 4.8, [ 0x33314a, 0x54526c, 0x7a7892 ]).ball(12, 13.6, 7.2, 4.4, [ 0x46445c, 0x62607c, 0x8a88a2, 0xb4b2c8 ]);
        q.each(5, 9, 19, 18, (x, y, ix) => (Math.abs(Math.hypot((x - 12) / 6, (y - 13.6) / 3.6) - 0.86) < 0.07 ? (ix % 6 < 3 ? 0xd8a83c : 0x2c2a3e) : null), true);
        q.oval(12, 12.8, 3.6, 2.4, 0x2c2a3e, true).oval(12, 12.5, 3, 1.9, 0x54526c, true);
    });
    p.oval(12, 12.6, 2.4, 1.6, frame ? 0xb81c24 : 0x4c1626).oval(11.8, 12.4, 1.9, 1.2, frame ? 0xff5a48 : 0x7a2438).dot(10.8, 11.4, 2, 1, frame ? 0xffffff : 0xa8485c);
});

/** The tournament cup, with a glint travelling over it. */
export const cup = sheet(4, 1, 48, 48, (p, frame) =>
{
    const gold = [ 0x8a4a18, 0xd08422, 0xffc832, 0xfff08a ];
    const ink = 0x4a2410;

    //  Handles
    p.part(ink, (q) => q.each(2, 6, 46, 26, (x, y) =>
    {
        const d = Math.hypot((Math.abs(x - 24) - 13) / 8, (y - 14.5) / 7.5);

        return Math.abs(x - 24) > 12 && d > 0.62 && d < 1 ? (y < 13 ? gold[2] : gold[1]) : null;
    }));

    //  Base
    p.part(ink, (q) => q.rect(14, 40, 20, 6, 0x5c3424).rect(14, 40, 20, 1, 0xa56a3a).rect(19, 42, 10, 3, gold[2]).rect(19, 42, 10, 1, gold[3]));
    p.part(ink, (q) => q.ball(24, 38.5, 7, 2.4, gold).rect(22, 29, 4, 9, gold[1]).rect(22, 29, 2, 9, gold[2]).ball(24, 32, 3.4, 2, gold));

    //  Bowl
    p.part(ink, (q) =>
    {
        q.each(10, 4, 38, 31, (x, y) =>
        {
            const t = Math.max(0, (y - 6) / 24);
            const half = y < 7 ? 13.5 : 12.4 * Math.sqrt(Math.max(0, 1 - t ** 2.6));
            const u = (x - 24) / half;

            if (Math.abs(u) > 1)
            {
                return null;
            }

            if (y > 7 && Math.abs((x + y) - (14 + frame * 13)) < 3)
            {
                return 0xffffff;
            }

            //  Engraved rings and a row of beads under the rim
            if (y > 7.6 && y < 9 && (Math.floor(x * 1.5) % 4 < 2))
            {
                return u < 0.3 ? 0xfffbe0 : gold[2];
            }

            const s = [ [ -1, 1.6 ], [ -0.7, 2.2 ], [ -0.45, 3 ], [ -0.25, 2.5 ], [ 0.1, 2 ], [ 0.6, 1 ], [ 0.85, 0.2 ], [ 1.01, 0.7 ] ];
            const k = s.findIndex(([ at ], n) => u < s[n + 1][0]);
            const at = Math.min(2.99, s[k][1] + (s[k + 1][1] - s[k][1]) * (u - s[k][0]) / (s[k + 1][0] - s[k][0]) - (Math.abs(y - 26) < 0.5 ? 0.8 : 0));

            return y < 5 ? gold[3] : y < 7 ? gold[2] : mix(gold[Math.floor(at)], gold[Math.floor(at) + 1], Math.floor(at % 1 * 3) / 3);
        });

        //  The paw of the den as its crest
        paw(q, 20, 13, 0xfff8c8);
        paw(q, 19, 12, ink);
    });

    //  Twinkles
    const [ x, y ] = [ [ 12, 8 ], [ 37, 26 ], [ 9, 24 ], [ 35, 6 ] ][frame];

    p.dot(x - 2, y, 7, 1, 0xffffff).dot(x, y - 2, 1, 7, 0xffffff).dot(x - 0.67, y - 0.67, 3, 3, 0xffffff);
});

const METALS = [
    [ 0x9a5418, 0xe09a26, 0xffcf3c, 0xfff4a0 ],
    [ 0x5c6890, 0x94a4c8, 0xc8d6ee, 0xffffff ],
    [ 0x6c2c1c, 0xa8522c, 0xd8814a, 0xffc090 ]
];

export const medals = sheet(3, 1, 24, 24, (p, i) =>
{
    p.part(INK, (q) => q.poly([ [ 5, 1 ], [ 10, 1 ], [ 14, 11 ], [ 10, 12 ] ], 0xea4a40).poly([ [ 19, 1 ], [ 14, 1 ], [ 10, 11 ], [ 14, 12 ] ], 0x4f8df5));
    p.part(METALS[i][0], (q) =>
    {
        q.ball(12, 15, 7, 7, METALS[i]);
        q.oval(12, 15, 5.4, 5.4, METALS[i][3], true).oval(12.2, 15.2, 5.1, 5.1, METALS[i][0], true).oval(12.1, 15.1, 4.6, 4.6, METALS[i][1], true);
        letter(q, String(i + 1), 8.6, 11.6, () => METALS[i][0]);
        letter(q, String(i + 1), 8, 11, (t) => (t < 0.5 ? 0xffffff : METALS[i][3]));
    });
    //  Seams of the ribbon and a glint
    p.line(6.4, 1.6, 10.6, 9, 0.7, 0xffb0a0, true).line(17.6, 1.6, 13.4, 9, 0.7, 0xb8dcff, true).line(7.4, 12.6, 9, 10.4, 0.9, 0xffffff, true);
});

/** Most knockouts, longest chain, ghost revenge, blew themselves up, collector, survivor. */
export const awards = sheet(6, 1, 24, 24, (p, i) =>
{
    const rim = [ RAMP.red, RAMP.blue, RAMP.purple, RAMP.orange, RAMP.green, RAMP.yellow ][i];

    p.part(INK, (q) =>
    {
        //  A rosette
        for (let k = 0; k < 12; k++)
        {
            const a = k / 12 * Math.PI * 2;

            q.oval(12 + Math.cos(a) * 8.6, 12 + Math.sin(a) * 8.6, 2.4, 2.4, k % 2 ? rim[2] : rim[1]).line(12 + Math.cos(a) * 9, 12 + Math.sin(a) * 9, 12 + Math.cos(a) * 10.4, 12 + Math.sin(a) * 10.4, 0.7, k % 2 ? rim[3] : rim[2], true);
        }

        q.oval(12, 12, 8.8, 8.8, rim[3]).oval(12.3, 12.3, 8.3, 8.3, rim[1]).oval(12, 12, 7.8, 7.8, rim[0]);
        q.each(4, 4, 20, 20, (x, y, ix, iy) => (Math.hypot(x - 12, y - 12) < 7.4 && (ix + iy) % 4 === 0 ? mix(rim[0], rim[1], 0.35) : null), true);
    });
    icon(p, [ 'target', 'chain', 'ghost', 'bomb', 'gift', 'heart' ][i], 12, 12, rim[0]);
});
