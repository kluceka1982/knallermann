/** Menu parts: font, panels, icons and the logo. */
import { mix, Pixels, sheet } from './pixels.js';
import { INK, RAMP } from './palette.js';
import { drawCharacter } from './characters.js';
import { icon } from './icons.js';
import { fontSheet, letter } from './lettering.js';
import { paw } from './motifs.js';

const UI_ICONS = [
    'bomb', 'fire', 'speed', 'keyboard', 'gamepad', 'bot', 'empty', 'trophy',
    'ghost', 'ice', 'belt', 'blackout', 'gravity', 'chain', 'online', 'sound'
];

export const icons = sheet(8, 2, 16, 16, (p, col, row) => icon(p, UI_ICONS[row * 8 + col], 8, 8));

/** One picture for each text size, so that headlines are as finely drawn as small print. */
export const fonts = [ 1, 2, 3, 4 ].map(fontSheet);

/** A frame of 24 x 24 units with cut corners. Its middle parts are plain, so that they can be stretched. */
function frame (p, { ink, rim, rimDark, fill, inner, shine })
{
    const T = 36;

    p.each(0, 0, 24, 24, (x, y, ix, iy) =>
    {
        const [ a, b, c, d ] = [ ix, iy, T - 1 - ix, T - 1 - iy ];
        const cut = Math.min(a, c) + Math.min(b, d);
        const n = Math.min(a, b, c, d, Math.max(0, cut - 3));
        const lit = Math.min(a, b) < Math.min(c, d);

        return cut < 3 ? null : n < 1 ? ink : n < 2 ? (lit ? rim : rimDark) : n < 3 ? (lit ? mix(rim, rimDark, 0.55) : mix(rimDark, ink, 0.35)) : n < 4 ? ink : n < 5 ? inner : n < 6 ? shine : fill;
    });

    //  Brackets with studs hold the corners
    for (const [ x, y ] of [ [ 5, 5 ], [ 29, 5 ], [ 5, 29 ], [ 29, 29 ] ])
    {
        p.dot(x / 1.5, y / 1.5, 2, 2, ink).dot(x / 1.5, y / 1.5, 1, 1, 0xffd03a);
    }
}

export const panel = () =>
{
    const p = new Pixels(24, 24);

    frame(p, { ink: 0x050a1c, rim: 0xd4f2ff, rimDark: 0x5a9ad8, inner: 0x0c1738, shine: 0x1e3768, fill: 0x162850 });

    return p;
};

export const button = sheet(2, 1, 24, 24, (p, selected) =>
{
    frame(p, selected
        ? { ink: 0x340a24, rim: 0xfffac0, rimDark: 0xffa82a, inner: 0x8a1c34, shine: 0xff7a48, fill: 0xd8402c }
        : { ink: 0x050a1c, rim: 0xb8e4fc, rimDark: 0x4478b4, inner: 0x10204a, shine: 0x3a68a8, fill: 0x24487c });

    //  Light along the top, shade along the bottom
    const [ light, half, dark ] = selected ? [ 0xff6a3a, 0xec5432, 0xb02a34 ] : [ 0x305c98, 0x2a528a, 0x1c3866 ];

    p.dot(6 / 1.5, 6 / 1.5, 24, 2, light).dot(6 / 1.5, 8 / 1.5, 24, 1, half).dot(6 / 1.5, 27 / 1.5, 24, 1, mix(dark, half, 0.5)).dot(6 / 1.5, 28 / 1.5, 24, 2, dark);

    for (const [ x, y ] of [ [ 5, 5 ], [ 29, 5 ], [ 5, 29 ], [ 29, 29 ] ])
    {
        p.dot(x / 1.5, y / 1.5, 2, 2, 0x050a1c).dot(x / 1.5, y / 1.5, 1, 1, 0xffd03a);
    }
});

export const cursor = sheet(4, 1, 16, 16, (p, i) =>
{
    p.part(INK, (q) => q.line(9.4, 5.6, 10.6, 3.4, 1.2, 0xb87c44).dot(10, 4, 1, 1, 0xf4d09c));
    p.part(INK, (q) => q.ball(7, 9.5, 5, 5, RAMP.iron));
    p.line(4.2, 8, 5.6, 6.6, 1, 0xffffff).dot(3.8, 9, 1, 1, 0xffffff);

    const star = (r, inner) => Array.from({ length: 8 }, (_, k) => [ 11.6 + Math.cos(k * Math.PI / 4 + i * 0.4) * (k % 2 ? inner : r), 2.8 + Math.sin(k * Math.PI / 4 + i * 0.4) * (k % 2 ? inner : r) ]);

    p.poly(star(i % 2 ? 3 : 2.3, 1), 0xff8a2a).poly(star(i % 2 ? 2 : 1.6, 0.8), 0xffe14a).oval(11.6, 2.8, 0.8, 0.8, 0xffffff).dot([ 14, 9, 14, 13 ][i], [ 1, 1.4, 4, 0.4 ][i], 1, 1, 0xff8a2a);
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
    const name = (text, x, y, color) => p.part(INK, (q) => [ ...text ].forEach((char, i) =>
        letter(q, char, x + i * 8, y, (t) => (t < 0.35 ? mix(color, 0xffffff, 0.75) : t < 0.5 ? mix(color, 0xffffff, 0.3) : t > 0.85 ? mix(color, INK, 0.2) : color))));

    name('WINTERWOLF', 44, 9, 0x8cd0f8);
    name('DEN', 72, 23, 0xffa03a);
    paw(p, 56, 23, 0x8cd0f8);
    paw(p, 104, 23, 0x8cd0f8);

    return p;
};
