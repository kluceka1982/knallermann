/**
 * Small pictograms, drawn around (0, 0) and up to 13 units wide. Shared by menus, power-ups
 * and awards.
 */
import { INK, RAMP } from './palette.js';

const STEEL = [ 0x3c4070, 0x7c8cc0, 0xc4d2f4, 0xffffff ];
const GOLD = [ 0x9a5418, 0xd8861e, 0xffd03a, 0xfff294 ];
const ICE = [ 0x2a52b8, 0x35b8ff, 0x7af0ff, 0xffffff ];

const turned = (points, angle) => points.map(([ x, y ]) => [ x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle) ]);
const mirrored = (points) => points.map(([ x, y ]) => [ -x, y ]);

const star = (points, outer, inner, turn = -Math.PI / 2, cx = 0, cy = 0) => Array.from({ length: points * 2 }, (_, i) =>
{
    const a = i / points * Math.PI + turn;
    const r = i % 2 ? inner : outer;

    return [ cx + Math.cos(a) * r, cy + Math.sin(a) * r ];
});

/** A flame with its foot at (0, y). Every layer lies inside the one before. */
const blaze = (p, y, h, w, colors) => colors.forEach((color, i) =>
{
    const s = 1 - i * 0.24;

    p.each(-w - 1, y - h, w + 1, y, (px, py) =>
    {
        const up = (y - i * 0.5 - py) / (h * s);
        const sway = Math.sin(up * 4.2 + 0.5) * 0.9 * up;

        return up > 0 && up < 1 && Math.abs(px - sway) < w * s * Math.sqrt(up * 3.2 + 0.25) * (1 - up) ** 0.85 * 1.05 ? color : null;
    });
});

const ICONS = {
    bomb: (p) => p.line(1.5, -3.6, 3.4, -5.4, 1.3, 0xe0ac6c).ball(-0.6, 1, 4.9, 4.9, RAMP.iron).dot(-3.4, -1.7, 3, 1, 0xffffff).dot(-3.8, -1, 1, 2, 0xffffff).dot(-2.6, -0.8, 1, 1, 0xc4d2f4)
        .poly(star(4, 2.4, 0.8, 0, 4.4, -5.3), 0xff8a2a).oval(4.4, -5.3, 1, 1, 0xfff294),
    fire: (p) =>
    {
        blaze(p, 6.2, 12.6, 4.6, [ 0xd8322c, 0xff7a24, 0xffc832, 0xfffbd8 ]);
        p.poly([ [ -4.6, 2 ], [ -5.6, -2.4 ], [ -2.6, 0.4 ] ], 0xf05048).poly([ [ 4.4, 2 ], [ 5.6, -3.4 ], [ 2.8, -0.4 ] ], 0xd8322c);
    },
    speed: (p) =>
    {
        p.poly([ [ -1.6, -5 ], [ 2.4, -5 ], [ 2.6, -0.4 ], [ 6, 1.4 ], [ 6.4, 3.4 ], [ -1.8, 3.4 ] ], 0xf05048).poly([ [ 1, -3.4 ], [ 2.4, -3.4 ], [ 2.8, -0.2 ], [ 6, 1.6 ], [ 6.3, 3 ], [ 1.6, 1.4 ] ], 0xa8243c);
        p.poly([ [ -1.6, -5 ], [ -0.6, -5 ], [ -0.4, 3 ], [ -1.8, 3 ] ], 0xff8a7a).rect(-1.8, -5.2, 4.4, 1.4, 0xffffff).dot(1.4, -1, 3, 1, 0xffffff).dot(2.2, 0.4, 3, 1, 0xffffff).rect(-2, 3.2, 8.6, 1.5, 0xc4d2f4).dot(-2, 3.2, 12, 1, 0xffffff);
        [ [ -6, -3.6, 5 ], [ -4.8, -1.2, 3 ], [ -6.4, 1.2, 6 ], [ -5, 3.4, 3 ] ].forEach(([ x, y, w ]) => p.dot(x, y, w, 1, 0xffffff));
    },
    kick: (p) =>
    {
        p.poly([ [ -5.8, -5 ], [ -1.8, -5 ], [ -1.4, 0.6 ], [ 2, 2 ], [ 2.4, 4.4 ], [ -5.8, 4.4 ] ], 0xb0733e).poly([ [ -5.8, -5 ], [ -4.6, -5 ], [ -4.4, 4 ], [ -5.8, 4 ] ], 0xe0ac6c).poly([ [ -2.6, -4 ], [ -1.8, -4 ], [ -1.4, 0.6 ], [ 2, 2 ], [ 2.4, 3.4 ], [ -1, 2.4 ] ], 0x74432a);
        p.rect(-6, -5.2, 4.4, 1.3, 0xf0d09c).rect(-6, 4, 8.6, 1.3, 0x3c2430).dot(-3.6, -2.2, 2, 1, 0xfff0d0).dot(-3.4, -0.8, 2, 1, 0xfff0d0).dot(-2.8, 0.6, 2, 1, 0xfff0d0);
        p.poly(star(8, 4, 1.7, 0.2, 3.4, -0.8), 0xff8a2a).poly(star(8, 2.8, 1.3, 0.2, 3.4, -0.8), 0xffd03a).oval(3.4, -0.8, 1.1, 1.1, 0xffffff);
    },
    pierce: (p) =>
    {
        p.poly([ [ -6.6, -2.8 ], [ -3, -1.6 ], [ 1, -1.4 ], [ 1, 1.4 ], [ -3, 1.6 ], [ -6.6, 2.8 ], [ -4.8, 0 ] ], 0xf05048).poly([ [ -5, -1.4 ], [ 1.4, -1.1 ], [ 1.4, 1.1 ], [ -5, 1.4 ], [ -3.6, 0 ] ], 0xffa02a).poly([ [ -2.6, -0.8 ], [ 1.6, -0.8 ], [ 1.6, 0.8 ], [ -2.6, 0.8 ] ], 0xfff294);
        p.poly([ [ 0.4, -4.6 ], [ 6.8, 0 ], [ 0.4, 4.6 ], [ 1.8, 0 ] ], 0x35b8ff).poly([ [ 0.8, -3.8 ], [ 6.4, 0 ], [ 2, 0 ] ], 0x7af0ff).poly([ [ 1.6, -2.6 ], [ 5.4, -0.2 ], [ 2.4, -0.4 ] ], 0xffffff);
    },
    fullfire: (p) =>
    {
        for (const [ out, half, color ] of [ [ 6.6, 2.7, 0xd8322c ], [ 5.9, 2, 0xff8a2a ], [ 4.9, 1.3, 0xffd03a ] ])
        {
            for (let i = 0; i < 4; i++)
            {
                p.poly(turned([ [ 0, -half ], [ out * 0.6, -half * 1.05 ], [ out, 0 ], [ out * 0.6, half * 1.05 ], [ 0, half ] ], i * Math.PI / 2), color);
            }

            p.poly(star(4, half * 2.1, half * 1.2, Math.PI / 4), color);
        }

        p.oval(0, 0, 1.7, 1.7, 0xffffff);
    },
    shield: (p) =>
    {
        const half = [ [ 0, -5.8 ], [ 5.4, -5 ], [ 5.2, 0.6 ], [ 3.4, 3.8 ], [ 0, 6.2 ] ];
        const small = (points) => points.map(([ x, y ]) => [ x * 0.74, y * 0.76 ]);

        p.poly(half, 0xc4d2f4).poly(mirrored(half), 0xffffff).poly(small(half), 0x2a52b8).poly(small(mirrored(half)), 0x35b8ff);
        p.poly([ [ -3.6, 0.4 ], [ 0, 0.4 ], [ 0, 4.6 ], [ -2.4, 2.8 ] ], 0x4f8df5).poly([ [ 0, -4.3 ], [ 3.9, -3.7 ], [ 3.8, 0.4 ], [ 0, 0.4 ] ], 0x4f8df5).dot(-3.2, -2.8, 2, 2, 0xffffff).dot(-3.2, -0.8, 1, 2, 0xc8fbff);
    },
    skull: (p) =>
    {
        p.ball(0, -1, 5.4, 4.9, [ 0x8c98c8, 0xc4d2f4, 0xffffff, 0xffffff ]).rect(-2.8, 2, 5.6, 3.6, 0xe8eefc).rect(1.4, 2, 1.4, 3.6, 0xb8c4e8);
        p.oval(-2.3, -0.6, 1.7, 1.9, 0x5c0c24).oval(2.3, -0.6, 1.7, 1.9, 0x5c0c24).oval(-2.1, -0.3, 1, 1.1, 0xff3c4c).oval(2.5, -0.3, 1, 1.1, 0xff3c4c).dot(-2.4, -1, 1, 1, 0xffd0d0).dot(2.2, -1, 1, 1, 0xffd0d0);
        p.poly([ [ 0, 1 ], [ 0.9, 2.6 ], [ -0.9, 2.6 ] ], INK);
        [ -1.8, -0.4, 1 ].forEach((x) => p.dot(x, 3.8, 1, 3, INK));
    },
    glove: (p) => p.ball(0.4, -1, 5, 4.4, RAMP.red).ball(-4, 0.4, 1.9, 2.4, RAMP.red).ball(-1.8, -4, 1.9, 2, RAMP.red).ball(1.2, -4.4, 1.9, 2, RAMP.red).ball(4, -3.4, 1.7, 2, RAMP.red)
        .dot(-0.6, -3.2, 1, 3, 0xa8243c).dot(2.6, -3.2, 1, 3, 0xa8243c).rect(-3, 2.8, 6.6, 1.6, 0xffffff).rect(-2.6, 4.4, 5.8, 1.6, 0xd8322c).rect(1.6, 2.8, 2, 1.6, 0xc4d2f4),
    remote: (p) =>
    {
        p.line(1.4, -2.8, 3, -6, 0.8, 0x7c8cc0).oval(3, -6, 1, 1, 0xf05048);
        p.rect(-3.4, -3.2, 7, 9, 0xc4d2f4).rect(-3.4, -3.2, 1.2, 9, 0xffffff).rect(2.4, -3.2, 1.4, 9, 0x7c8cc0).rect(-3.4, 5, 7.2, 0.8, 0x7c8cc0);
        p.oval(-0.3, -0.6, 2, 2, 0xa8243c).oval(-0.5, -0.9, 1.5, 1.5, 0xff5a50).dot(-1.4, -1.6, 1, 1, 0xffffff);
        [ [ -2, 2.2, 0x6cdc62 ], [ 0.4, 2.2, 0xffd03a ], [ -2, 3.8, 0x4f8df5 ], [ 0.4, 3.8, 0x7af0ff ] ].forEach(([ x, y, c ]) => p.dot(x, y, 2, 1, c));
    },
    mine: (p) =>
    {
        [ -5, -2.4, 2.4, 5 ].forEach((x) => p.line(x * 0.6, 1.4, x * 1.16, 3.8, 1.1, 0x7c8cc0));
        p.ball(0, 1, 5.8, 3, STEEL).rect(-5.6, 1, 11.2, 1.2, 0x3c4070).ball(0, -1.4, 2.4, 2, RAMP.red).dot(-1, -2.4, 2, 1, 0xffd0c0);
        [ -4, 0, 3.4 ].forEach((x) => p.dot(x, 1.2, 1, 1, 0xffd03a));
    },
    mole: (p) =>
    {
        p.each(-5, -5.6, 5, 5, (x, y) =>
        {
            const top = y < 0 ? Math.hypot(x / 4.9, y / 5.4) : Math.abs(x) / 4.9;

            return top > 1 || y > 3.2 + Math.abs(Math.sin(x * 0.95 + 0.8)) * 1.6 ? null : x < -2.6 && y < 1 ? 0xf0dcff : x > 2.8 ? 0x8a55c8 : 0xd0a4f8;
        });
        p.oval(-1.8, -1.2, 1.5, 1.9, 0xffffff).oval(2, -1.2, 1.5, 1.9, 0xffffff).dot(-1.6, -1.6, 2, 2, INK).dot(2.2, -1.6, 2, 2, INK).dot(-0.6, 1.4, 2, 1, INK);
    },
    magnet: (p) =>
    {
        p.each(-5.4, -5.6, 5.4, 5.6, (x, y) =>
        {
            const d = y > 0 ? Math.hypot(x, y) : Math.abs(x);

            return d > 5.2 || d < 2 ? null : y < -2.8 ? (x < 0 && d > 4 ? 0xffffff : d < 3 ? 0x8c9cc8 : 0xdce6fc) : y < -2 ? 0x7a1c3a : x < 0 && d > 3.9 ? 0xff9a8a : x > 0 && d > 3.6 ? 0xa8243c : 0xf05048;
        });
        p.dot(-1, -5.2, 1, 2, 0x7af0ff).dot(0.4, -4.4, 1, 2, 0x7af0ff);
    },
    star: (p) => p.poly(star(5, 6.8, 3, -Math.PI / 2, 0, 0.4), 0xd8861e).poly(star(5, 6, 2.7, -Math.PI / 2, -0.2, 0), 0xffd03a).poly([ [ -0.2, -6 ], [ -1.8, -2.2 ], [ -5.6, -1.8 ], [ -2.8, 0.8 ], [ -0.2, 0 ] ], 0xfff294)
        .dot(-1.8, -0.8, 1, 2, INK).dot(1, -0.8, 1, 2, INK).dot(-1, 1.6, 3, 1, INK).dot(-1.6, 1, 1, 1, INK).dot(1, 1, 1, 1, INK),
    swap: (p) =>
    {
        const arrow = [ [ -5.6, -3.8 ], [ 1.6, -3.8 ], [ 1.6, -6 ], [ 6.2, -2.7 ], [ 1.6, 0.6 ], [ 1.6, -1.5 ], [ -5.6, -1.5 ] ];
        const back = arrow.map(([ x, y ]) => [ -x, -y ]);

        p.poly(arrow, 0x6cdc62).poly([ [ -5.6, -3.8 ], [ 1.6, -3.8 ], [ 1.6, -6 ], [ 5.6, -3.2 ], [ -5.6, -3 ] ], 0xc8ffb0).poly(back, 0xe8487c).poly([ [ 5.6, 1.5 ], [ -1.6, 1.5 ], [ -1.6, -0.4 ], [ -5.6, 2.4 ], [ 5.6, 2.3 ] ], 0xffb4cc);
    },
    clock: (p) =>
    {
        p.oval(0, 0, 6, 6, 0x35b8ff).oval(-0.3, -0.3, 5.5, 5.5, 0x9cf6ff).oval(0, 0, 4.8, 4.8, 0xffffff).oval(0.6, 0.6, 4.2, 4.2, 0xe4eefc);

        for (let i = 0; i < 12; i++)
        {
            p.dot(Math.sin(i / 6 * Math.PI) * 4 - 0.3, -Math.cos(i / 6 * Math.PI) * 4 - 0.3, 1, 1, i % 3 ? 0xa8bce0 : 0x2a52b8);
        }

        p.line(0, 0, 0, -3, 1, 0x2a52b8).line(0, 0, 2.2, 1.2, 1, 0x2a52b8).dot(-0.4, -0.4, 1, 1, 0xf05048);
    },
    keyboard: (p) =>
    {
        p.rect(-6.6, -3.8, 13.2, 8, 0xc4d2f4).rect(-6.6, -3.8, 13.2, 0.8, 0xffffff).rect(-6.6, 3.4, 13.2, 0.9, 0x7c8cc0);

        for (let row = 0; row < 3; row++)
        {
            for (let x = -5.4 + row * 0.6; x < 5; x += 2)
            {
                (row < 2 || x < -4 || x > 3) && p.dot(x, -2.4 + row * 2, 2, 2, 0x3c4070).dot(x, -2.4 + row * 2, 2, 1, 0x5c68a0);
            }
        }

        p.dot(-2.4, 1.6, 8, 2, 0x3c4070).dot(-2.4, 1.6, 8, 1, 0x5c68a0);
    },
    gamepad: (p) =>
    {
        p.oval(-3.6, -0.6, 3, 3, 0xc4d2f4).oval(3.6, -0.6, 3, 3, 0xc4d2f4).rect(-3.6, -3.4, 7.2, 5, 0xc4d2f4).poly([ [ -6.4, 0 ], [ -2.6, 1.4 ], [ -4.4, 4.6 ], [ -6.4, 4.4 ] ], 0xa8b8e0).poly([ [ 6.4, 0 ], [ 2.6, 1.4 ], [ 4.4, 4.6 ], [ 6.4, 4.4 ] ], 0x7c8cc0);
        p.rect(-4.6, -3.6, 9.2, 0.8, 0xffffff).rect(-5, -1.4, 3.2, 1.1, 0x3c4070).rect(-3.9, -2.4, 1.1, 3.2, 0x3c4070);
        p.dot(3.4, -2.6, 2, 2, 0xffd03a).dot(3.4, 0.2, 2, 2, 0x6cdc62).dot(2, -1.2, 2, 2, 0x4f8df5).dot(4.8, -1.2, 2, 2, 0xf05048).dot(-0.6, -0.8, 2, 1, 0x7c8cc0);
    },
    bot: (p) =>
    {
        p.line(0, -3, 0, -5, 0.8, 0x7c8cc0).oval(0, -5.6, 1.1, 1.1, 0xf05048).rect(-6, -0.8, 1.6, 2.8, 0x7c8cc0).rect(4.6, -0.8, 1.6, 2.8, 0x7c8cc0);
        p.rect(-4.4, -3.4, 9, 8.6, 0xc4d2f4).rect(-4.4, -3.4, 9, 0.9, 0xffffff).rect(-4.4, -3.4, 0.9, 8.6, 0xffffff).rect(3.6, -2.6, 1, 7.8, 0x7c8cc0).rect(-4.4, 4.4, 9, 0.9, 0x7c8cc0);
        p.rect(-3.2, -1.8, 6.4, 2.8, 0x1c2048).rect(-2.6, -1.4, 2, 2, 0x35d8ff).rect(0.8, -1.4, 2, 2, 0x35d8ff).dot(-2.6, -1.4, 1, 1, 0xffffff).dot(0.8, -1.4, 1, 1, 0xffffff);
        p.rect(-2.6, 2.2, 5.4, 1.4, 0x3c4070);
        [ -2, -0.6, 0.8, 2 ].forEach((x) => p.dot(x, 2.2, 1, 2, 0xffffff));
    },
    empty: (p) =>
    {
        p.oval(0, -1.8, 2.2, 2.2, 0x7c8cc0).each(-4, 0.8, 4, 5, (x, y) => (Math.hypot(x / 3.8, (y - 4.6) / 3.8) < 1 ? 0x7c8cc0 : null));

        for (let i = 0; i < 20; i += 2)
        {
            const a = i / 20 * Math.PI * 2;

            p.line(Math.cos(a) * 6, Math.sin(a) * 6, Math.cos(a + 0.24) * 6, Math.sin(a + 0.24) * 6, 0.7, 0x7c8cc0);
        }
    },
    trophy: (p) =>
    {
        for (const side of [ -1, 1 ])
        {
            p.line(side * 3.4, -4, side * 5.6, -3.6, 0.9, GOLD[2]).line(side * 5.6, -3.6, side * 5, -0.8, 0.9, GOLD[side < 0 ? 2 : 1]).line(side * 5, -0.8, side * 2.4, 0.6, 0.9, GOLD[1]);
        }

        p.each(-4, -5.6, 4, 2.4, (x, y) =>
        {
            const half = 3.9 * Math.sqrt(Math.max(0, 1 - (Math.max(0, y + 4) / 6.2) ** 2.4));

            return Math.abs(x) > half ? null : y < -4.8 ? GOLD[3] : x < -1.8 && x > -2.7 ? 0xffffff : x < 1.2 ? GOLD[2] : GOLD[1];
        });
        p.rect(-0.7, 2, 1.4, 2, GOLD[1]).rect(-2, 3.4, 4, 1, GOLD[2]).rect(-3, 4.4, 6, 1.6, 0x74432a).dot(-3, 4.4, 9, 1, 0xb0733e);
    },
    ghost: (p) =>
    {
        p.each(-5, -5.6, 5, 6, (x, y) =>
        {
            const top = y < -1 ? Math.hypot(x / 4.7, (y + 1) / 4.5) : Math.abs(x) / 4.7;

            return top > 1 || y > 3.8 + Math.abs(Math.sin(x * 0.95 + 0.8)) * 1.9 ? null : x > 2.8 || y > 3.4 ? 0xb4c4ec : x < -2.4 && y < 0 ? 0xffffff : 0xe8f0ff;
        });
        p.oval(-1.7, -0.8, 1.3, 1.8, INK).oval(1.9, -0.8, 1.3, 1.8, INK).dot(-2, -1.8, 1, 1, 0xffffff).dot(1.6, -1.8, 1, 1, 0xffffff).oval(0.1, 2.2, 1, 1, INK);
    },
    ice: (p) =>
    {
        for (let i = 0; i < 6; i++)
        {
            const a = i / 6 * Math.PI * 2 - Math.PI / 2;
            const at = (r, turn = 0) => [ Math.cos(a + turn) * r, Math.sin(a + turn) * r ];

            p.line(0, 0, ...at(6), 1, ICE[1]).line(...at(3.4), ...at(5.2, 0.42), 0.8, ICE[2]).line(...at(3.4), ...at(5.2, -0.42), 0.8, ICE[2]);
        }

        for (let i = 0; i < 6; i++)
        {
            const a = i / 6 * Math.PI * 2 - Math.PI / 2;

            p.line(0, 0, Math.cos(a) * 3.6, Math.sin(a) * 3.6, 0.7, 0xffffff);
        }
    },
    belt: (p) =>
    {
        p.rect(-6.4, -4.4, 12.8, 6.6, 0x3c4070);
        [ -6.2, -2, 2.2 ].forEach((x) => p.poly([ [ x, -4.4 ], [ x + 2, -4.4 ], [ x + 4, -1.1 ], [ x + 2, 2.2 ], [ x, 2.2 ], [ x + 2, -1.1 ] ], 0xffd03a).poly([ [ x, -4.4 ], [ x + 2, -4.4 ], [ x + 4, -1.1 ], [ x + 2, -1.1 ] ], 0xfff294));
        p.rect(-6.4, 2.2, 12.8, 1, 0xc4d2f4);
        [ -4.4, 0, 4.4 ].forEach((x) => p.oval(x, 4, 1.7, 1.7, 0x7c8cc0).oval(x, 4, 0.8, 0.8, 0xffffff));
    },
    blackout: (p) =>
    {
        p.each(-6, -6, 6, 6, (x, y) => (Math.hypot(x, y) > 5.9 || Math.hypot(x - 2.7, y + 1.7) < 4.5 ? null : Math.hypot(x, y) > 5 && x < 0 ? 0xfff8c8 : Math.hypot(x - 2.2, y + 1.4) < 5.2 ? 0xe0a832 : 0xfff294));
        p.dot(-4, 0, 2, 2, 0xe0c05a).dot(-2, 3.4, 2, 1, 0xe0c05a).poly(star(4, 2, 0.6, 0, 3.4, -2.8), 0xffffff);
    },
    gravity: (p) =>
    {
        p.poly([ [ -1.5, -6 ], [ 1.5, -6 ], [ 1.5, -0.6 ], [ 4.4, -0.6 ], [ 0, 4 ], [ -4.4, -0.6 ], [ -1.5, -0.6 ] ], 0xc896f8).poly([ [ -1.5, -6 ], [ -0.4, -6 ], [ -0.4, 0.4 ], [ -4, -0.4 ], [ -1.5, -0.6 ] ], 0xf4e0ff).poly([ [ 0, 4 ], [ 4.4, -0.6 ], [ 1, 0.6 ] ], 0x8a55c8);
        p.rect(-6, 4.8, 12, 1.2, 0x8a55c8);
        [ -5, 5 ].forEach((x) => p.dot(x - 0.3, -5, 1, 4, 0xc896f8).dot(x - 0.3, -1.4, 1, 2, 0x8a55c8));
    },
    chain: (p) => [ [ -3.2, -3.2 ], [ 3.2, 3.2 ], [ 0, 0 ] ].forEach(([ cx, cy ], i) => p.each(cx - 4, cy - 4, cx + 4, cy + 4, (x, y) =>
    {
        const u = ((x - cx) + (y - cy)) / 1.414;
        const v = ((x - cx) - (y - cy)) / 1.414;
        const d = Math.hypot(Math.max(0, Math.abs(u) - 1.4), v);

        return d > 2.4 || d < 1.1 ? null : i === 2 ? (v > 0 ? 0xffffff : 0xc4d2f4) : v > 0 ? 0xc4d2f4 : 0x7c8cc0;
    })),
    online: (p) =>
    {
        p.ball(0, 0, 6, 6, [ 0x1c3a90, 0x2a62d0, 0x4f9df5, 0xa8dcff ]);
        p.poly([ [ -4.6, -3 ], [ -1, -5 ], [ 0.6, -3.4 ], [ -1, -1.4 ], [ -3, 0 ], [ -5, -0.6 ] ], 0x6cdc62, true).poly([ [ 1.6, -2.6 ], [ 4.8, -2.8 ], [ 5.6, 0.4 ], [ 3, 0.6 ] ], 0x3cae54, true).poly([ [ -2, 1 ], [ 1.4, 1.4 ], [ 1.6, 3.6 ], [ -0.4, 5.2 ], [ -2, 3.6 ] ], 0x4cc05a, true).dot(-3.6, -3, 2, 1, 0xc8ffb0, true);
        p.each(-6, -6, 6, 6, (x, y) => (Math.abs(Math.hypot(x, y) - 5.6) < 0.4 && x + y < -3 ? 0xffffff : null), true);
    },
    sound: (p) =>
    {
        p.rect(-6, -1.8, 3, 3.8, 0xc4d2f4).poly([ [ -3.4, -1.8 ], [ 0.6, -5.4 ], [ 0.6, 5.6 ], [ -3.4, 2 ] ], 0xe8f0ff).poly([ [ -3.4, 1 ], [ 0.6, 2.6 ], [ 0.6, 5.6 ], [ -3.4, 2 ] ], 0x7c8cc0).rect(-6, 1.2, 3, 0.8, 0x7c8cc0);

        for (const r of [ 3, 5.4 ])
        {
            p.each(1, -6, 7, 6, (x, y) => (Math.abs(Math.hypot(x - 0.6, y) - r) < 0.5 && Math.abs(y) < (x - 0.6) * 1.1 ? 0x7af0ff : null));
        }
    },
    target: (p) => [ [ 6.2, 0xd8322c ], [ 5, 0xffffff ], [ 3.8, 0xf05048 ], [ 2.6, 0xffffff ], [ 1.4, 0xd8322c ] ].forEach(([ r, color ]) => p.oval(0, 0, r, r, color))
        ?? p.dot(-0.3, -6.2, 1, 3, INK).dot(-0.3, 4.4, 1, 3, INK).dot(-6.2, -0.3, 3, 1, INK).dot(4.4, -0.3, 3, 1, INK),
    heart: (p) =>
    {
        const beat = (s, color, dx = 0, dy = 0) => p.each(-7, -7, 7, 7, (x, y) =>
        {
            const u = (x - dx) / (5.2 * s);
            const v = -(y - dy + 0.4) / (5 * s);

            return (u * u + v * v - 0.9) ** 3 - u * u * v ** 3 * 1.4 < 0 ? color : null;
        });

        beat(1, 0xa8243c);
        beat(0.92, 0xf05048, -0.3, -0.3);
        p.oval(-2.6, -2.2, 1.5, 1.3, 0xff9ab0).dot(-3.2, -2.8, 2, 1, 0xffffff);
    },
    gift: (p) =>
    {
        p.rect(-5, -0.6, 10, 6, 0xb478e8).rect(2.4, -0.6, 2.6, 6, 0x8a55c8).rect(-5, -0.6, 0.8, 6, 0xe0c4ff).rect(-5.8, -2.8, 11.6, 2.4, 0xd0a4f8).dot(-5.8, -2.8, 17, 1, 0xf4e8ff).rect(-1, -2.8, 2, 8.2, 0xffd03a).dot(-1, -2.8, 1, 12, 0xfff294);
        p.poly([ [ 0, -2.8 ], [ -4.4, -3.4 ], [ -3.4, -6 ] ], 0xffd03a).poly([ [ 0, -2.8 ], [ 4.4, -3.4 ], [ 3.4, -6 ] ], 0xe0982a).poly([ [ -1.2, -3.4 ], [ -3.4, -3.6 ], [ -2.9, -4.8 ] ], 0xa86a1c).poly([ [ 1.2, -3.4 ], [ 3.4, -3.6 ], [ 2.9, -4.8 ] ], 0x8a5418).oval(0, -3, 1.1, 1.1, 0xfff294);
    }
};

/** Paints an icon around a centre point, with a dark outline. */
export function icon (p, name, cx, cy, ink = INK)
{
    return p.part(ink, (q) => ICONS[name](q.view(cx, cy)));
}
