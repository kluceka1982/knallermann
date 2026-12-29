/** Menu parts: font, panels, icons and the logo. */
import { dither, mix, Pixels, sheet } from './pixels.js';
import { INK, RAMP } from './palette.js';
import { drawCharacter } from './characters.js';
import { FONT_5X7 } from './font5x7.js';
import { icon } from './icons.js';
import { paw } from './motifs.js';

const UI_ICONS = [
    'bomb', 'fire', 'speed', 'keyboard', 'gamepad', 'bot', 'empty', 'trophy',
    'ghost', 'ice', 'belt', 'blackout', 'gravity', 'chain', 'online', 'sound'
];

export const icons = sheet(8, 2, 16, 16, (p, col, row) => icon(p, UI_ICONS[row * 8 + col], 8, 8));

/** Letters which would clog up or look alike in bold, drawn by hand. */
const WIDE = {
    G: [ '.#####.', '##...##', '##.....', '##.####', '##...##', '##...##', '.######' ],
    M: [ '##...##', '###.###', '#######', '##.#.##', '##...##', '##...##', '##...##' ],
    W: [ '##...##', '##...##', '##...##', '##.#.##', '#######', '###.###', '##...##' ],
    m: [ '', '', '###.##.', '#######', '##.#.##', '##.#.##', '##.#.##' ],
    w: [ '', '', '##...##', '##.#.##', '##.#.##', '#######', '.##.##.' ],
    '#': [ '.##.##.', '#######', '.##.##.', '.##.##.', '#######', '.##.##.', '' ],
    '%': [ '##...##', '##..##.', '...##..', '..##...', '.##....', '##..##.', '#...##.' ],
    '@': [ '.#####.', '##...##', '##.####', '##.####', '##.###.', '##.....', '.#####.' ],
    '&': [ '.###...', '##.##..', '.###...', '####.##', '##.###.', '##.##..', '.###.##' ]
};

/** The 5 x 7 font in bold: every column is drawn twice, one pixel apart. */
export const font = sheet(16, 6, 8, 8, (p, col, row) => letter(p, String.fromCharCode(32 + row * 16 + col)));

function letter (p, char)
{
    const code = char.charCodeAt(0);

    if (char in WIDE)
    {
        p.map(0, 0, WIDE[char], { '#': 0xffffff });

        return;
    }

    (FONT_5X7[code - 32] ?? []).forEach((bits, x) =>
    {
        for (let y = 0; y < 8; y++)
        {
            if (bits & (1 << y))
            {
                p.rect(x + 1, y, 2, 1, 0xffffff);
            }
        }
    });
}

/** A frame with cut corners. Edges are plain so they can be stretched. */
function frame (p, { ink, rim, rimDark, fill, inner })
{
    const box = (i, color) => p.rect(i + 2, i, 20 - i * 2, 24 - i * 2, color).rect(i + 1, i + 1, 22 - i * 2, 22 - i * 2, color).rect(i, i + 2, 24 - i * 2, 20 - i * 2, color);

    box(0, ink);
    box(1, rimDark);
    p.rect(3, 1, 18, 1, rim).rect(1, 3, 1, 18, rim).rect(2, 2, 1, 1, rim);
    box(2, inner);
    box(3, fill);
}

export const panel = () =>
{
    const p = new Pixels(24, 24);

    frame(p, { ink: 0x060c20, rim: 0xc4ecff, rimDark: 0x5a9ad8, inner: 0x0a1230, fill: 0x162850 });

    //  Rivets in the corners
    for (const [ x, y ] of [ [ 5, 5 ], [ 18, 5 ], [ 5, 18 ], [ 18, 18 ] ])
    {
        p.rect(x, y, 1, 1, 0xffd03a);
    }

    return p;
};

export const button = sheet(2, 1, 24, 24, (p, selected) =>
{
    frame(p, selected
        ? { ink: 0x3c0e28, rim: 0xfff294, rimDark: 0xffb02a, inner: 0x8a1c34, fill: 0xd8402c }
        : { ink: 0x060c20, rim: 0xa8dcf8, rimDark: 0x4478b4, inner: 0x10204a, fill: 0x24487c });

    //  Light along the top, shade along the bottom
    p.rect(5, 3, 14, 2, selected ? 0xff6a3a : 0x305c98).rect(5, 19, 14, 2, selected ? 0xb02a34 : 0x1c3866);
});

export const cursor = sheet(4, 1, 16, 16, (p, i) =>
{
    p.part(INK, (q) => q.rect(10, 4, 1, 2, 0xd49c5c).rect(11, 3, 1, 1, 0xd49c5c));
    p.part(INK, (q) => q.ball(7, 9.5, 5, 5, RAMP.iron));
    p.rect(4, 7, 2, 1, 0xffffff).rect(4, 8, 1, 1, 0xffffff);

    const wide = i % 2;

    p.rect(12 - wide, 2, 1 + wide * 2, 1, 0xffe14a).rect(12, 2 - wide, 1, 1 + wide * 2, 0xffe14a).rect(12, 2, 1, 1, 0xffffff);
    p.rect([ 14, 10, 14, 10 ][i], [ 1, 1, 4, 0 ][i], 1, 1, 0xff8a2a);
});

/** The four in double size, each with a pose of its own. */
export const characters = sheet(4, 2, 64, 80, (p, id, row) =>
{
    const v = p.view(0, 8, 2);

    drawCharacter(v, id, 'down', [
        { arms: 'wave', bob: row ? 0.5 : 0, squeeze: row, swing: row ? 1 : 0 },
        { bob: row ? 0.5 : 0, swing: row ? 0.5 : -0.5, arms: 'hips' },
        { bob: row ? 1 : 0, swing: row ? -1 : 1, squeeze: row ? 1.5 : 0 },
        { arms: 'shrug', bob: row ? 0.5 : 0, swing: row ? 0.5 : 0 }
    ][id]);
});

// Emblem

/** The emblem of the Winterwolf Den: a wolf before the moon, with the name beside it. */
export const emblem = () =>
{
    const p = new Pixels(128, 40);

    //  Round badge: night sky, moon and a rope of ice around it
    p.oval(20, 20, 19.5, 19.5, INK).oval(20, 20, 18.5, 18.5, 0xa8dcf8).oval(20, 20, 17, 17, 0x5a9ad8).oval(20, 20, 16, 16, 0x0e1c40);
    p.ball(20, 16, 11.5, 11.5, [ 0x8a5ce0, 0x2fa0b8, 0x2fd8a8, 0x7cf0c0 ]);

    //  Half the face catches the light
    const badge = new Pixels(128, 40);
    const half = (side) =>
    {
        const at = (points) => points.map(([ x, y ]) => [ 20 + x * side, y ]);
        const [ fur, soft, inner ] = side < 0 ? [ 0xecf8ff, 0xffffff, 0x5a7cb8 ] : [ 0xa8c8e8, 0xd0e4f6, 0x34548c ];

        badge.poly(at([ [ 0, 12 ], [ 4, 11 ], [ 10.5, 2.5 ], [ 11.5, 13 ], [ 14, 21 ], [ 11, 22 ], [ 11, 26 ], [ 7, 27 ], [ 3, 34 ], [ 0, 35.5 ] ]), fur);
        badge.poly(at([ [ 6, 11.5 ], [ 9.6, 6 ], [ 10, 13.5 ] ]), inner);
        badge.poly(at([ [ 0, 17 ], [ 2, 20 ], [ 9.5, 22 ], [ 6, 26 ], [ 2.4, 33 ], [ 0, 34 ] ]), soft);
        badge.poly(at([ [ 0, 13 ], [ 3, 13 ], [ 1.4, 20 ], [ 0, 21 ] ]), side < 0 ? 0x8cb0dc : 0x6c90c4);
        badge.poly(at([ [ 2.6, 20.6 ], [ 8.6, 16.8 ], [ 7.6, 20.4 ], [ 4.4, 21.6 ] ]), INK);
        badge.rect(side < 0 ? 14 : 24, 19, 2, 1, 0xff8a2a);
    };

    half(-1);
    half(1);
    badge.rect(18, 29, 4, 2, INK).rect(19, 31, 2, 2, INK);
    badge.outline(INK);
    p.stamp(badge, 0, 0);

    //  Name in two lines
    const write = (text, x, y, color) => p.part(INK, (q) => [ ...text ].forEach((char, i) =>
    {
        const glyph = new Pixels(8, 8);

        letter(glyph, char);
        glyph.recolor((c, gx, gy) => (gy < 3 ? mix(color, 0xffffff, 0.75) : color));
        q.stamp(glyph, x + i * 8, y);
    }));

    write('WINTERWOLF', 44, 9, 0x8cd0f8);
    write('DEN', 72, 23, 0xffa03a);
    paw(p, 56, 23, 0x8cd0f8);
    paw(p, 104, 23, 0x8cd0f8);

    return p;
};

// Ceremony

/** Three blocks of 80 px. The tops, where the winners stand, are at y 32, 8 and 48. */
export const podium = () =>
{
    const p = new Pixels(240, 96);
    const steps = [
        { x: 0, y: 32, digit: '2', ramp: [ 0x5c6890, 0x8c9cc4, 0xc8d6ee, 0xffffff ] },
        { x: 160, y: 48, digit: '3', ramp: [ 0x6c2c1c, 0xa8522c, 0xd8814a, 0xffc090 ] },
        { x: 80, y: 8, digit: '1', ramp: [ 0x9a5418, 0xd88a24, 0xffcf3c, 0xfff4a0 ] }
    ];

    steps.forEach(({ x, y, digit, ramp }) =>
    {
        const top = y - 5;

        p.rect(x, top, 80, 96 - top, INK);
        //  Top face, metal edge, then the front
        p.rect(x + 1, top + 1, 78, 9, 0xe4f4ff).rect(x + 1, top + 1, 78, 2, 0xffffff);
        p.rect(x + 1, top + 10, 78, 5, ramp[2]).rect(x + 1, top + 10, 78, 1, ramp[3]).rect(x + 1, top + 14, 78, 1, ramp[0]);
        p.each(x + 1, top + 15, x + 79, 96, (px, py, ix, iy) =>
        {
            const t = (px - x) / 80;

            //  Planks
            return mix((py - top - 15) % 12 < 1 ? 0x4a2820 : dither(ix, iy, t * 0.8) ? 0x643820 : 0x784628, 0x2c1420, (py - top) / 260);
        });
        p.rect(x + 1, 93, 78, 2, 0x2c1420);

        //  Snow hangs over the edge
        for (let px = 1; px < 79; px++)
        {
            const drop = 2 + Math.round(Math.abs(Math.sin(px * 0.3 + x)) * 3);

            p.rect(x + px, top + 10, 1, drop, 0xffffff).rect(x + px, top + 10 + drop, 1, 1, 0xa8dcf8);
        }

        paw(p, x + 8, 82, 0x3c1c1c);
        paw(p, x + 64, 82, 0x3c1c1c);

        //  Number on a round plate
        const cy = Math.min(top + 33, 76);

        p.part(INK, (q) => q.ball(x + 40, cy, 13, 13, ramp).oval(x + 40, cy, 10, 10, ramp[0], true));

        const bits = FONT_5X7[digit.charCodeAt(0) - 32];

        bits.forEach((column, cx) =>
        {
            for (let row = 0; row < 7; row++)
            {
                if (column & (1 << row))
                {
                    p.rect(x + 35 + cx * 2, cy - 7 + row * 2, 2, 2, 0xffffff);
                }
            }
        });
    });

    return p;
};
