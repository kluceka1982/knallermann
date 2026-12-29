/** Power-ups, the mine, and prizes. */
import { mix, sheet } from './pixels.js';
import { INK, RAMP } from './palette.js';
import { icon } from './icons.js';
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

            q.rect(3, 3, 18, 18, rim).rect(5, 5, 14, 14, fill);
        });
        icon(p, name, 12, 12, 0x14061c);

        return;
    }

    const [ dark, fill, light ] = colors;

    p.part(INK, (q) =>
    {
        q.rect(3, 2, 18, 20, light).rect(2, 3, 20, 18, light);
        q.rect(3, 20, 18, 2, mix(light, dark, 0.45)).rect(20, 3, 2, 18, mix(light, dark, 0.3));
        q.rect(4, 4, 16, 16, fill).rect(4, 4, 16, 2, dark).rect(4, 4, 2, 16, dark);

        if (shimmer)
        {
            //  A band of light runs across the badge
            q.each(2, 2, 22, 22, (x, y) => (x + y > 20 && x + y < 27 ? mix(fill, 0xffffff, 0.4) : null), true);
            q.rect(3, 2, 18, 1, 0xffffff).rect(2, 3, 1, 18, 0xffffff);
        }
    });
    icon(p, name, 12, 12);
});

/** Low and dull, but with a warning light. */
export const mine = sheet(2, 1, 24, 24, (p, frame) =>
{
    p.part(0x2a2438, (q) =>
    {
        for (let i = 0; i < 6; i++)
        {
            const a = i / 6 * Math.PI * 2;

            q.ball(12 + Math.cos(a) * 7.4, 14 + Math.sin(a) * 4.4, 1.6, 1.4, [ 0x5a5870, 0x8c8aa4 ]);
        }

        q.ball(12, 14, 7, 4.6, [ 0x46445c, 0x62607c, 0x85839c ]);
        q.oval(12, 13, 3.4, 2.2, 0x3a384e, true);
    });
    p.oval(12, 13, 2.2, 1.5, frame ? 0xff4a40 : 0x7a2438);

    if (frame)
    {
        p.rect(11, 12, 1, 1, 0xffffff);
    }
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

            return y < 5 ? gold[3] : y < 7 ? gold[2] : gold[u < -0.7 ? 2 : u < -0.35 ? 3 : u < 0.3 ? 2 : u < 0.75 ? 1 : 0];
        });

        //  The paw of the den as its crest
        paw(q, 20, 13, 0xfff8c8);
        paw(q, 19, 12, ink);
    });

    //  Twinkles
    const [ x, y ] = [ [ 12, 8 ], [ 37, 26 ], [ 9, 24 ], [ 35, 6 ] ][frame];

    p.rect(x - 2, y, 5, 1, 0xffffff).rect(x, y - 2, 1, 5, 0xffffff);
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
        q.oval(12, 15, 4.8, 4.8, METALS[i][1], true);
        q.map(10, 12, [ [ '.WW', 'WWW', '.WW', '.WW', '.WW', 'WWWW' ], [ 'WWW.', '..WW', '.WW.', 'WW..', 'WW..', 'WWWW' ], [ 'WWW.', '..WW', '.WW.', '..WW', '..WW', 'WWW.' ] ][i], { W: 0xffffff });
    });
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

            q.oval(12 + Math.cos(a) * 8.6, 12 + Math.sin(a) * 8.6, 2.2, 2.2, k % 2 ? rim[2] : rim[1]);
        }

        q.oval(12, 12, 8.8, 8.8, rim[3]).oval(12, 12, 7.8, 7.8, rim[0]);
    });
    icon(p, [ 'target', 'chain', 'ghost', 'bomb', 'gift', 'heart' ][i], 12, 12, rim[0]);
});
