/** The award ceremony: a hall far too grand for four sooty wolves, and the guests who came anyway. */
import { FONT_5X7 } from './font5x7.js';
import { paw, wolfHead } from './motifs.js';
import { RAMP } from './palette.js';
import { brightness, dither, mix, Pixels, sheet } from './pixels.js';
import { standingWolf } from './wolf.js';

const W = 640;
const H = 360;
const INK = 0x1c0a1c;
const GOLD = [ 0x7a3c14, 0xc47a1e, 0xffc832, 0xfff2a0 ];
const VELVET = [ 0x3c0a20, 0x7a142e, 0xb8283c, 0xe8584c ];
const GEMS = [ 0x4f8df5, 0xea4a40, 0x5fd45f, 0xffd03a ];

/** A colour from a ramp for t from 0 to 1, with dithered steps. */
function ramp (colors, t, x, y)
{
    const s = Math.max(0, Math.min(0.999, t)) * (colors.length - 1) * 3;
    const n = Math.floor(s) + (dither(x, y, s % 1) ? 1 : 0);
    const i = Math.min(colors.length - 2, Math.floor(n / 3));

    return mix(colors[i], colors[i + 1], n / 3 - i);
}

const star = (cx, cy, points, outer, inner, turn = 0) => Array.from({ length: points * 2 }, (_, i) =>
{
    const a = i / points * Math.PI + turn;
    const r = i % 2 ? inner : outer;

    return [ cx + Math.cos(a) * r, cy + Math.sin(a) * r ];
});

/** A gem with a glint. */
const gem = (p, x, y, r, color) => p.part(INK, (q) => q.oval(x, y, r, r, mix(color, 0x100820, 0.3)).oval(x - r * 0.2, y - r * 0.2, r * 0.7, r * 0.7, color).rect(x - r * 0.5, y - r * 0.6, 1, 1, 0xffffff));

const flame = (p, x, y) => p.rect(x - 0.5, y - 5, 1, 2, 0xffe88a).rect(x - 1.5, y - 3, 3, 2, 0xffd03a).rect(x - 0.5, y - 3, 1, 2, 0xffffff).rect(x - 1.5, y - 1, 3, 1, 0xff8a2a);

// The hall

function wall (p)
{
    p.each(0, 0, W, 270, (x, y, ix, iy) =>
    {
        const glow = Math.max(0, 1 - Math.hypot((x - 76) / 170, (y - 240) / 120)) + Math.max(0, 1 - Math.hypot((x - 564) / 170, (y - 240) / 120))
            + Math.max(0, 1 - Math.hypot((x - 92) / 120, (y - 74) / 70)) * 0.7 + Math.max(0, 1 - Math.hypot((x - 548) / 120, (y - 74) / 70)) * 0.7;

        if (y > 232)
        {
            //  Dark panelling with gold strips
            const in32 = (x + 8) % 32;
            const edge = in32 < 1 || in32 > 31 || y < 234 || y > 267;
            const inset = in32 > 5 && in32 < 27 && y > 240 && y < 263;
            const line = inset && (in32 < 6.6 || in32 > 25.4 || y < 241.6 || y > 261.4);

            return y < 235 ? ramp(GOLD, 0.35 + glow * 0.4, ix, iy) : line ? ramp(GOLD, 0.1 + glow * 0.4, ix, iy) : ramp([ 0x1c0a1c, 0x3c1828, 0x74402c ], (edge ? 0 : 0.25) + glow * 0.5, ix, iy);
        }

        //  Damask: big blossoms in every other row
        const row = Math.floor(y / 30);
        const u = Math.abs((x + (row % 2) * 20) % 40 - 20) / 20;
        const v = Math.abs(y % 30 - 15) / 15;
        const blossom = u + v < 0.86 && !(u + v > 0.62 && u + v < 0.72) && !(u < 0.12 && v < 0.35);

        return ramp([ 0x2a0818, 0x5c1028, 0x9c2436, 0xd05a3c ], 0.2 + (blossom ? 0.1 : 0) + glow * 0.5, ix, iy);
    });

    for (let row = 1; row < 8; row++)
    {
        for (let x = (row % 2) * 20 + 16; x < W; x += 40)
        {
            paw(p, x - (row % 2) * 40 + 0, row * 30 + 11, 0x7a1830);
        }
    }
}

function floor (p)
{
    p.each(0, 270, W, H, (x, y, ix, iy) =>
    {
        const depth = (y - 270) / 90;
        const at = Math.floor((x - 320) / (26 + depth * 40) + 100);
        const row = Math.floor(6 / (depth + 0.42));
        const shine = Math.max(0, 1 - Math.hypot((x - 320) / 280, (y - 300) / 70)) * 0.5 + Math.max(0, 1 - Math.abs(x - 76) / 150) * 0.35 + Math.max(0, 1 - Math.abs(x - 564) / 150) * 0.35;

        return y < 272 ? 0xffc832 : ramp((at + row) % 2 ? [ 0x5c3a40, 0xb88a70, 0xffe8c0 ] : [ 0x16081c, 0x38102c, 0x701c3c ], 0.2 + shine, ix, iy);
    });

    //  Rug with gold borders, paws and a fringe
    p.each(150, 286, 490, 340, (x, y) =>
    {
        const inside = (inset) => Math.hypot((x - 320) / (168 - inset * 1.6), (y - 312) / (26 - inset)) < 1;

        return !inside(0) ? null : !inside(1) ? INK : !inside(3) ? 0xffc832 : !inside(4) ? 0x5c1030 : inside(6) && !inside(7) ? 0xffc832 : Math.floor(y) % 2 ? 0x8c1c38 : 0x841834;
    });

    for (let i = -6; i <= 6; i++)
    {
        const reach = Math.sqrt(1 - (i * 2 / 26) ** 2) * 168;

        p.rect(320 - reach - 5, 312 + i * 2, 5, 1, 0xffe08a).rect(320 + reach, 312 + i * 2, 5, 1, 0xffe08a);
    }

    for (let i = -4; i <= 4; i++)
    {
        paw(p, 316 + i * 30, 324 - Math.round(i * i * 0.55), 0xc84450);
    }
}

function bigWindow (p)
{
    //  A golden sun as a frame, with a gem on every second ray
    p.part(INK, (q) => q.poly(star(320, 124, 24, 74, 60, 0.13), GOLD[1]));
    p.poly(star(320, 124, 24, 72, 58, 0.13), GOLD[2]).oval(320, 124, 64, 64, INK).oval(320, 124, 63, 63, GOLD[1]).oval(319, 123, 61, 61, GOLD[3]).oval(320, 124, 60, 60, GOLD[2]).oval(320, 124, 57.5, 57.5, INK);

    for (let i = 0; i < 12; i++)
    {
        const a = i / 12 * Math.PI * 2 + 0.13;

        gem(p, 320 + Math.cos(a) * 60, 124 + Math.sin(a) * 60, 2.6, GEMS[i % 4]);
    }

    p.each(264, 68, 376, 180, (x, y, ix, iy) =>
    {
        if (Math.hypot(x - 320, y - 124) > 55.5)
        {
            return null;
        }

        const wave = 1 - Math.abs(y - 112 - Math.sin(x * 0.09) * 12) / 34;
        const night = ramp([ 0x0a1230, 0x14244c, 0x2a4a80 ], (y - 68) / 112, ix, iy);

        return y > 164 + Math.sin(x / 13) * 3 ? 0xb4dcf4 : dither(ix, iy, wave * 0.9) ? mix(night, y < 104 ? 0x8a5ce0 : 0x2fd8a8, 0.55) : night;
    });
}

/** Barley-sugar columns in gold and red. */
function column (p, x)
{
    p.part(INK, (q) =>
    {
        q.each(x - 9, 58, x + 9, 258, (px, py, ix, iy) =>
        {
            const u = (px - x) / 9;
            const twist = (py + Math.asin(Math.max(-1, Math.min(1, u))) * 9) % 26;
            const light = 0.75 - Math.abs(u + 0.35) * 0.62;

            return twist < 13 ? ramp(GOLD, light, ix, iy) : twist < 14.5 || twist > 24.5 ? INK : ramp(VELVET, light, ix, iy);
        });

        for (const [ y, w, h ] of [ [ 44, 15, 5 ], [ 49, 12, 4 ], [ 53, 10, 5 ], [ 257, 11, 5 ], [ 262, 14, 5 ], [ 267, 17, 7 ] ])
        {
            q.each(x - w, y, x + w, y + h, (px, py, ix, iy) => ramp(GOLD, 0.8 - Math.abs((px - x) / w + 0.3) * 0.5 - (py - y) / h * 0.2, ix, iy));
        }
    });
    gem(p, x, 264.5, 2.4, GEMS[1]);
}

/** Honourable ancestors. The left one is a wolf with a monocle, the right one a fish with a crown. */
function portrait (p, x, fish)
{
    p.part(INK, (q) => q.oval(x, 86, 23, 29, GOLD[1]).oval(x - 0.6, 85.4, 21.6, 27.6, GOLD[3]).oval(x, 86, 20.6, 26.6, GOLD[2]).oval(x, 86, 17.4, 23.4, INK).oval(x, 86, 16.6, 22.6, 0x1f3a3c).oval(x - 3, 80, 9, 12, 0x2c5450, true));

    for (const [ dx, dy ] of [ [ 0, -28 ], [ 0, 28 ], [ -22, 0 ], [ 22, 0 ] ])
    {
        gem(p, x + dx, 86 + dy, 2.6, GEMS[dy ? 1 : 2]);
    }

    const own = new Pixels(W, H);

    if (fish)
    {
        own.part(INK, (q) => q.poly([ [ x - 9, 109 ], [ x - 7, 96 ], [ x + 7, 96 ], [ x + 9, 109 ] ], 0x5a3590).rect(x - 7, 97, 14, 3, 0xffffff));
        own.part(INK, (q) => q.ball(x, 86, 10, 11, [ 0x1c6b7a, 0x3aa0a8, 0x7ae0d0, 0xd0fff0 ]));
        own.oval(x - 5, 82, 3.4, 3.4, 0xffffff).oval(x + 5, 82, 3.4, 3.4, 0xffffff).rect(x - 6, 82, 2, 2, INK).rect(x + 5, 80, 2, 2, INK);
        own.oval(x, 91, 4.6, 2.4, 0xff8a8a).rect(x - 3, 91, 6, 1, INK);
        own.part(INK, (q) => q.poly([ [ x - 7, 76 ], [ x - 8, 67 ], [ x - 4, 71 ], [ x, 65 ], [ x + 4, 71 ], [ x + 8, 67 ], [ x + 7, 76 ] ], 0xffc832));
    }
    else
    {
        own.part(INK, (q) => q.poly([ [ x - 10, 109 ], [ x - 8, 97 ], [ x + 8, 97 ], [ x + 10, 109 ] ], 0x2f5fd0).poly([ [ x - 3, 98 ], [ x + 3, 98 ], [ x, 105 ] ], 0xffffff));
        own.part(INK, (q) => q.poly([ [ x - 10, 80 ], [ x - 9, 66 ], [ x - 2, 75 ] ], 0x8c94ac).poly([ [ x + 10, 80 ], [ x + 9, 66 ], [ x + 2, 75 ] ], 0x8c94ac).ball(x, 84, 10.4, 9.4, [ 0x5a6078, 0x8c94ac, 0xc4ccdc, 0xf0f4fc ]));
        own.rect(x - 7, 80, 5, 1, INK).rect(x + 2, 78, 5, 1, INK).rect(x - 5, 82, 2, 2, INK).oval(x + 4.5, 83, 4, 4, 0xffc832).oval(x + 4.5, 83, 2.8, 2.8, 0xe0f8ff).rect(x + 4, 82, 2, 2, INK).line(x + 8, 85, x + 9, 97, 1, 0xffc832);
        own.rect(x - 1.5, 86, 3, 2, INK).poly([ [ x, 88 ], [ x - 10, 93 ], [ x - 11, 88 ], [ x - 5, 89 ] ], 0xffffff).poly([ [ x, 88 ], [ x + 10, 93 ], [ x + 11, 88 ], [ x + 5, 89 ] ], 0xe0e4f0);
    }

    //  Only what fits into the frame
    p.each(x - 17, 62, x + 17, 109, (px, py, ix, iy) => (Math.hypot((px - x) / 16.6, (py - 86) / 22.6) < 1 && own.get(ix, iy) !== -1 ? own.get(ix, iy) : null));
}

/** Hunting trophies nobody should have hunted: a bomb and a fish, both with antlers. */
function trophy (p, x, fish)
{
    p.part(INK, (q) => q.poly([ [ x - 17, 108 ], [ x + 17, 108 ], [ x + 17, 132 ], [ x, 152 ], [ x - 17, 132 ] ], 0x74432a).poly([ [ x - 14, 111 ], [ x + 14, 111 ], [ x + 14, 130 ], [ x, 147 ], [ x - 14, 130 ] ], 0x8a5430));
    p.part(INK, (q) =>
    {
        for (const side of [ -1, 1 ])
        {
            q.line(x + side * 6, 118, x + side * 16, 106, 2.4, 0xe8d0a8).line(x + side * 16, 106, x + side * 27, 102, 2, 0xfff0d0).line(x + side * 14, 108, x + side * 15, 98, 2, 0xfff0d0).line(x + side * 20, 105, x + side * 23, 95, 2, 0xfff0d0).line(x + side * 19, 105, x + side * 26, 110, 1.6, 0xe8d0a8);
        }
    });

    if (fish)
    {
        p.part(INK, (q) => q.ball(x, 126, 12, 9, [ 0x8f2f1c, 0xd4541f, 0xff8a2a, 0xffc060 ]));
        p.oval(x - 6, 123, 4, 4, 0xffffff).oval(x + 6, 123, 4, 4, 0xffffff).rect(x - 5, 124, 2, 2, INK).rect(x + 4, 121, 2, 2, INK).oval(x, 131, 4, 2.6, INK);
    }
    else
    {
        p.part(INK, (q) => q.ball(x, 126, 11, 11, RAMP.iron));
        p.rect(x - 7, 121, 5, 2, 0xffd03a).rect(x + 2, 121, 5, 2, 0xffd03a).rect(x - 5, 123, 2, 2, 0xffd03a).rect(x + 3, 123, 2, 2, 0xffd03a).rect(x - 5, 131, 10, 2, 0xffffff).rect(x - 3, 131, 1, 2, INK).rect(x, 131, 1, 2, INK).rect(x + 3, 131, 1, 2, INK);
    }
}

/** The fire burns in the mouth of a stone wolf. */
function hearth (p, x)
{
    const stone = [ 0x2c2440, 0x5a5478, 0x8c88a8, 0xc8c4dc ];

    p.part(INK, (q) =>
    {
        q.poly([ [ x - 46, 206 ], [ x - 42, 160 ], [ x - 14, 186 ] ], stone[2]).poly([ [ x + 46, 206 ], [ x + 42, 160 ], [ x + 14, 186 ] ], stone[1]);
        q.poly([ [ x - 40, 196 ], [ x - 38, 172 ], [ x - 23, 187 ] ], 0x7a142e).poly([ [ x + 40, 196 ], [ x + 38, 172 ], [ x + 23, 187 ] ], 0x5c1028);
        q.each(x - 48, 180, x + 48, 273, (px, py, ix, iy) =>
        {
            const u = (px - x) / 48;

            if (py < 206 && Math.hypot(u, (py - 206) / 26) > 1)
            {
                return null;
            }

            const row = Math.floor(py / 13);

            return py % 13 < 1 || (px + (row % 2) * 12) % 24 < 1 ? 0x2c2440 : ramp(stone, 0.72 - Math.abs(u + 0.3) * 0.45 - (py - 180) / 400, ix, iy);
        });
    });

    //  Glowing eyes under heavy brows, then the snout
    for (const side of [ -1, 1 ])
    {
        const at = (points) => points.map(([ dx, y ]) => [ x + dx * side, y ]);

        p.poly(at([ [ 8, 208 ], [ 34, 196 ], [ 36, 204 ], [ 24, 213 ] ]), INK).poly(at([ [ 12, 208 ], [ 31, 200 ], [ 32, 204 ], [ 23, 210 ] ]), 0xff8a2a).poly(at([ [ 17, 207 ], [ 27, 203 ], [ 26, 207 ], [ 22, 209 ] ]), 0xfff2a0);
    }

    p.part(INK, (q) => q.ball(x, 216, 13, 8, stone));
    p.oval(x, 213, 7, 4, INK).rect(x - 4, 211, 3, 1, 0x8c88a8);

    //  Wide open mouth
    p.each(x - 32, 218, x + 32, 271, (px, py) => (py > 238 || Math.hypot((px - x) / 32, (py - 238) / 18) < 1 ? 0x1c0610 : null));

    const blaze = (scale, color) => p.each(x - 28, 218, x + 28, 268, (px, py) =>
    {
        const up = (267 - py) / (42 * scale);
        const half = 24 * scale * (1 - up ** 1.5) * (0.85 + Math.sin(px * 0.7 + py * 0.25) * 0.2);

        return up >= 0 && up < 1 && Math.abs(px - x + Math.sin(py * 0.2) * 3) < half ? color : null;
    });

    blaze(1, 0xd8431c);
    blaze(0.78, 0xff8a2a);
    blaze(0.55, 0xffd03a);
    blaze(0.3, 0xfff6c8);

    p.part(INK, (q) =>
    {
        for (const [ dx, top, long ] of [ [ -23, 226, 12 ], [ -12, 222, 7 ], [ 12, 222, 7 ], [ 23, 226, 12 ] ])
        {
            q.poly([ [ x + dx - 4, top ], [ x + dx + 4, top ], [ x + dx, top + long ] ], 0xfff6e0);
        }

        for (const dx of [ -26, -15, 15, 26 ])
        {
            q.poly([ [ x + dx - 4, 272 ], [ x + dx + 4, 272 ], [ x + dx, 260 ] ], 0xf0e0c0);
        }
    });
}

/** Antlers, candles and jewels on a chain. */
function chandelier (p, x)
{
    for (let y = 44; y < 58; y += 4)
    {
        p.part(INK, (q) => q.oval(x, y + 2, 1.6, 2, GOLD[2]));
    }

    p.part(INK, (q) =>
    {
        for (const side of [ -1, 1 ])
        {
            q.line(x, 78, x + side * 22, 82, 3, GOLD[2]).line(x + side * 22, 82, x + side * 38, 72, 3, GOLD[2]).line(x + side * 12, 80, x + side * 18, 70, 2.4, GOLD[1]).line(x + side * 28, 79, x + side * 30, 70, 2.4, GOLD[1]);
        }

        q.ball(x, 78, 7, 6, GOLD).ball(x, 64, 4, 6, GOLD);
    });

    for (const dx of [ -38, -30, -18, 0, 18, 30, 38 ])
    {
        const y = dx === 0 ? 60 : 70;

        p.part(INK, (q) => q.rect(x + dx - 2, y - 7, 4, 7, 0xf8ecd8).rect(x + dx + 1, y - 7, 1, 7, 0xc8a890).rect(x + dx - 3, y, 6, 2, GOLD[2]));
        flame(p, x + dx, y - 8);
    }

    [ -32, -22, -11, 0, 11, 22, 32 ].forEach((dx, i) => gem(p, x + dx, [ 82, 88, 87, 91, 87, 88, 82 ][i], i === 3 ? 4 : 2.4, GEMS[i % 4]));
}

export const hall = () =>
{
    const p = new Pixels(W, H);

    wall(p);
    floor(p);
    trophy(p, 76, false);
    trophy(p, 564, true);
    hearth(p, 76);
    hearth(p, 564);
    chandelier(p, 92);
    chandelier(p, 548);
    portrait(p, 219, false);
    portrait(p, 421, true);
    bigWindow(p);
    column(p, 180);
    column(p, 460);

    //  Velvet across the top. Kept dark, because the headline sits on it
    p.each(0, 0, W, 46, (x, y, ix, iy) =>
    {
        const fold = Math.sin(x * 0.19) * 0.5 + 0.5;
        const hem = 39 + Math.abs(Math.sin(x / 40 * Math.PI)) * 4;

        return y > hem + 3 ? null : y > hem ? (Math.floor(x) % 3 ? GOLD[2] : GOLD[1]) : y > hem - 1 ? INK : ramp([ 0x18061a, 0x34081c, 0x5c1028 ], fold * 0.55 + y / 200, ix, iy);
    });

    return p;
};

// The podium. Its blocks are alive: the medal becomes the nose

/** Where the eyes are, seen from the podium's top left corner. src/fx/stage.js puts the pupils in. */
export const podium = () =>
{
    const p = new Pixels(240, 96);
    const steps = [
        { x: 0, y: 32, digit: '2', metal: [ 0x3c4870, 0x8c9cc4, 0xc8d6ee, 0xffffff ] },
        { x: 160, y: 48, digit: '3', metal: [ 0x5c2418, 0xa8522c, 0xd8814a, 0xffc090 ] },
        { x: 80, y: 8, digit: '1', metal: GOLD }
    ];

    steps.forEach(({ x, y, digit, metal }) =>
    {
        const top = y - 5;
        const nose = top + 29;

        p.rect(x, top + 4, 80, 92 - top, INK);
        p.each(x + 1, top + 12, x + 79, 95, (px, py, ix, iy) =>
        {
            const u = (px - x) / 80;
            const frame = px - x < 4 || x + 80 - px < 4 || py > 91;

            return ramp(metal, (frame ? 0.8 : 0.5) - u * 0.4 + ((px - x < 5 || py > 90) && !(px - x < 4 || py > 91) ? -0.4 : 0), ix, iy);
        });

        //  A velvet cushion with tassels
        p.part(INK, (q) => q.each(x + 1, top, x + 79, top + 14, (px, py, ix, iy) =>
        {
            const v = (py - top - 7) / 7;
            const u = Math.abs(px - x - 40) / 39;

            return u > 1 - Math.abs(v) ** 3 * 0.06 ? null : ramp(VELVET, 0.75 - (v + 1) * 0.3 - u * 0.1, ix, iy);
        }));
        p.rect(x + 3, top + 7, 74, 1, GOLD[2]);

        for (const dx of [ 4, 76 ])
        {
            p.part(INK, (q) => q.ball(x + dx, top + 8, 2.4, 2.4, GOLD).rect(x + dx - 2, top + 10, 4, 6, GOLD[2]).rect(x + dx, top + 10, 1, 6, GOLD[1]));
        }

        //  Eyes without pupils, brows under strain, a clenched mouth
        for (const side of [ -1, 1 ])
        {
            const ex = x + 40 + side * 24;

            p.part(INK, (q) => q.oval(ex, nose, 7, 6.4, 0xffffff));
            p.rect(ex - 7, nose - 9 + (side < 0 ? 0 : 1), 14, 2, INK).rect(side < 0 ? ex + 3 : ex - 7, nose - 7, 4, 2, INK);
        }

        if (nose + 14 < 92)
        {
            const wide = digit === '1' ? 22 : 14;
            const my = digit === '1' ? nose + 28 : nose + 18;
            const mh = digit === '1' ? 7 : 4;

            p.part(INK, (q) => q.oval(x + 40, my, wide, mh, 0x5c0c20));
            p.each(x + 40 - wide, my - mh, x + 40 + wide, my + mh, (px, py) => (Math.abs(py - my) < 0.6 || Math.floor(px - x) % 6 === 0 ? INK : 0xfff6e0), true);
            p.each(x + 40 - wide - 1, my - mh - 1, x + 40 + wide + 1, my + mh + 1, (px, py) =>
            {
                const d = Math.hypot((px - x - 40) / wide, (py - my) / mh);

                return d > 1 && d < 1.25 ? INK : null;
            }, true);
        }

        p.part(INK, (q) => q.ball(x + 40, nose, 12.4, 12.4, metal).oval(x + 40, nose, 9.4, 9.4, metal[0], true));

        FONT_5X7[digit.charCodeAt(0) - 32].forEach((bits, cx) =>
        {
            for (let row = 0; row < 7; row++)
            {
                if (bits & (1 << row))
                {
                    p.rect(x + 35 + cx * 2, nose - 7 + row * 2, 2, 2, 0xffffff);
                }
            }
        });
    });

    return p;
};

// Things which move

/** Something enormous looks in through the window: closed, two steps, open, left, right. */
export const eye = sheet(6, 1, 112, 112, (p, frame) =>
{
    const open = [ 0, 0.3, 0.68, 1, 1, 1 ][frame];
    const look = [ 0, 0, 0, 0, -11, 11 ][frame];

    p.each(0, 0, 112, 112, (x, y, ix, iy) =>
    {
        const r = Math.hypot(x - 56, y - 56);

        if (r > 55.5)
        {
            return null;
        }

        const u = (x - 56) / 52;
        const lid = Math.max(0, 1 - u * u) * 34 * open;
        const fur = ramp([ 0x101a3c, 0x22386c, 0x4a6ca4, 0x8cb0dc ], 0.45 - r / 130 + Math.sin(x * 0.9 + Math.sin(y * 0.35) * 2.4) * 0.16, ix, iy);

        if (Math.abs(y - 56) > lid)
        {
            const edge = Math.abs(y - 56) - lid;

            return Math.abs(u) < 1 && edge < 3 ? 0x0a0818 : Math.abs(u) < 1 && edge < 6 ? 0x34548c : fur;
        }

        const d = Math.hypot(x - 56 - look, y - 56);
        const shade = Math.abs(y - 56) > lid - 4 && y < 56;

        if (d > 29)
        {
            return shade ? 0xd8b48c : d < 31 ? 0x5c1c10 : 0xfff2dc;
        }

        //  A slit pupil in a burning iris
        const slit = 6.4 * Math.sqrt(Math.max(0, 1 - ((y - 56) / 27) ** 2));

        if (Math.abs(x - 56 - look) < slit)
        {
            return 0x0a0410;
        }

        return ramp([ 0xfff2a0, 0xffc832, 0xff8a1f, 0xb8301c ], d / 32 + Math.sin(Math.atan2(y - 56, x - 56 - look) * 22) * 0.1, ix, iy);
    });

    if (frame > 1)
    {
        p.rect(44 + look, 38, 6, 5, 0xffffff).rect(51 + look, 45, 2, 2, 0xffffff);
    }
});

const DARK = [ 0x120a24, 0x241640, 0x3c2860, 0x6c5498 ];

/** Guests seen from behind, dark against the stage. Second row: paws up. */
export const guests = sheet(8, 2, 24, 32, (p, kind, cheer) =>
{
    const rim = 0xffb04a;
    const up = cheer ? -1 : 0;

    p.part(0x0a0616, (q) =>
    {
        if (cheer)
        {
            q.line(6, 24, 3, 12, 3.4, DARK[2]).line(18, 24, 21, 12, 3.4, DARK[1]);
        }

        q.ball(12, 30, 8, 9, DARK);
        q.ball(12, 17 + up, 7, 6.6, DARK);
    });
    p.part(0x0a0616, (q) =>
    {
        const y = 11 + up;
        const ears = () => q.poly([ [ 5, y + 5 ], [ 5, y - 3 ], [ 11, y + 1 ] ], DARK[2]).poly([ [ 19, y + 5 ], [ 19, y - 3 ], [ 13, y + 1 ] ], DARK[1]);

        [
            () => { ears(); q.rect(8, y - 7, 8, 7, 0x3c1030).rect(6, y - 1, 12, 2, 0x5c1840).rect(8, y - 3, 8, 1, 0xffc832); },
            () => q.poly([ [ 7, y + 1 ], [ 8, y - 6 ], [ 16, y - 6 ], [ 17, y + 1 ] ], 0x6c7490).rect(7, y - 1, 10, 1, 0xb0b8d0).line(16, y, 18, y - 6, 1, 0xb0b8d0),
            () => q.poly([ [ 12, y + 2 ], [ 7, y - 6 ], [ 17, y - 6 ] ], 0x2c7a7c).poly([ [ 5, y + 8 ], [ 1, y + 4 ], [ 2, y + 12 ] ], 0x2c7a7c).poly([ [ 19, y + 8 ], [ 23, y + 4 ], [ 22, y + 12 ] ], 0x1c5a60),
            () => q.poly([ [ 6, y + 2 ], [ 5, y - 6 ], [ 9, y - 2 ], [ 12, y - 7 ], [ 15, y - 2 ], [ 19, y - 6 ], [ 18, y + 2 ] ], 0xffc832),
            () => q.line(13, y + 1, 16, y - 4, 2, 0xa56a3a).oval(17, y - 5, 2.6, 2.6, 0xff8a2a).oval(17, y - 5, 1.4, 1.4, 0xfff2a0),
            () => { ears(); q.poly([ [ 8, y + 1 ], [ 12, y - 9 ], [ 16, y + 1 ] ], 0xea4a90).rect(10, y - 3, 4, 1, 0xffe08a).oval(12, y - 9, 1.6, 1.6, 0xffe08a); },
            () => q.line(8, y + 2, 4, y - 5, 2, 0xe8d0a8).line(5, y - 2, 1, y - 4, 1.6, 0xe8d0a8).line(16, y + 2, 20, y - 5, 2, 0xe8d0a8).line(19, y - 2, 23, y - 4, 1.6, 0xe8d0a8),
            () => q.ball(12, y + 1, 8.6, 5, [ 0x7a1c3a, 0xb82a3e, 0xea4a40, 0xff8a62 ]).oval(8, y, 1.6, 1.4, 0xffffff, true).oval(15, y - 1, 1.6, 1.4, 0xffffff, true)
        ][kind]();
    });

    //  Light from the stage along the upper edges
    for (let x = 0; x < 24; x++)
    {
        for (let y = 1; y < 30; y++)
        {
            const c = p.get(x, y);

            if (c !== -1 && c !== 0x0a0616 && p.get(x, y - 1) === 0x0a0616)
            {
                p.put(x, y, mix(c, rim, 0.55));
                break;
            }
        }
    }
});

/** Flying guests of honour: a fish with a crown, a sausage, a holy bomb. 4 beats of the wings each. */
export const flyers = sheet(4, 3, 40, 32, (p, frame, kind) =>
{
    const beat = [ -9, -3, 6, -1 ][frame];
    const wing = (side) => p.part(INK, (q) => q
        .poly([ [ 20 + side * 5, 15 ], [ 20 + side * 11, 13 + beat ], [ 20 + side * 18, 14 + beat * 1.3 ], [ 20 + side * 16, 18 + beat * 0.7 ], [ 20 + side * 12, 20 + beat * 0.3 ], [ 20 + side * 6, 21 ] ], side < 0 ? 0xffffff : 0xd0dcf4)
        .line(20 + side * 8, 18, 20 + side * 15, 16 + beat, 1, 0x9cb0d8, true));

    wing(-1);
    wing(1);

    if (kind === 0)
    {
        p.part(INK, (q) => q.poly([ [ 11, 18 ], [ 5, 13 ], [ 6, 23 ] ], 0xff8a2a).ball(20, 18, 9.6, 6.4, RAMP.orange));
        p.oval(24.5, 16.5, 2.8, 2.8, 0xffffff).rect(25, 16, 2, 2, INK).rect(25, 21, 4, 1, INK).rect(14, 17, 1, 3, 0xffc060).rect(17, 19, 1, 3, 0xffc060);
        p.part(INK, (q) => q.poly([ [ 16, 12 ], [ 15, 6 ], [ 18, 9 ], [ 20, 5 ], [ 22, 9 ], [ 25, 6 ], [ 24, 12 ] ], 0xffd03a));
    }
    else if (kind === 1)
    {
        p.part(INK, (q) => q.line(12, 19, 28, 19, 9, 0xb8482c).line(12, 17.4, 28, 17.4, 5, 0xe87848));
        p.rect(14, 16, 5, 1, 0xffc090).rect(16, 21, 2, 1, 0x7a2818).rect(21, 21, 2, 1, 0x7a2818);
        p.rect(21, 16, 3, 3, 0xffffff).rect(26, 16, 3, 3, 0xffffff).rect(23, 17, 1, 2, INK).rect(26, 17, 1, 2, INK).rect(20, 14, 4, 1, INK).rect(26, 13, 4, 1, INK).rect(23, 21, 5, 1, INK);
    }
    else
    {
        p.part(INK, (q) => q.ball(20, 18, 8, 7.6, RAMP.iron));
        p.rect(15, 16, 3, 1, 0xffd03a).rect(22, 16, 3, 1, 0xffd03a).rect(18, 20, 4, 3, INK).rect(18, 20, 4, 1, 0xff8a8a);
        p.part(0xc47a1e, (q) => q.oval(20, 6.5, 6.4, 2.4, 0xfff2a0));
        p.oval(20, 6.5, 3.6, 0.9, 0x5c3010);
    }
});

/** A golden bath for whoever came last. The bather stands behind it. */
export const tub = sheet(2, 1, 48, 32, (p, frame) =>
{
    p.part(INK, (q) => q.ball(10, 29, 3.4, 2.6, GOLD).ball(38, 29, 3.4, 2.6, GOLD));
    p.part(INK, (q) =>
    {
        q.each(3, 10, 45, 29, (x, y, ix, iy) =>
        {
            const half = 21 - ((y - 10) / 19) ** 2.4 * 7;

            return Math.abs(x - 24) > half ? null : ramp(GOLD, 0.8 - Math.abs((x - 24) / half + 0.35) * 0.5, ix, iy);
        });
        q.rect(1, 9, 46, 3, GOLD[2]).rect(1, 9, 46, 1, GOLD[3]);
    });
    wolfHead(p, 19, 15, { fur: GOLD[1], soft: GOLD[3], eye: 0xea4a40, nose: INK });

    //  Foam and a rubber duck
    for (const [ x, y, r ] of [ [ 7, 8, 4 ], [ 13, 6, 3.6 ], [ 19, 8, 3 ], [ 29, 8, 3.4 ], [ 42, 8, 3.6 ], [ 25, 9, 2.6 ] ])
    {
        p.ball(x, y + (Math.floor(x) % 2 === frame ? -0.6 : 0.4), r, r * 0.9, [ 0x9cc4ec, 0xd4ecfc, 0xffffff ]);
    }

    p.part(0x7a3c14, (q) => q.ball(36, 6 - frame, 3.6, 2.6, RAMP.yellow).ball(34, 2.6 - frame, 2.2, 2.2, RAMP.yellow).rect(30.6, 2.4 - frame, 2, 1, 0xff8a2a));
    p.rect(33, 2 - frame, 1, 1, INK);
});

/** The master of ceremonies: a penguin with a wig and a trumpet. Second frame: he blows it. */
export const herald = sheet(2, 1, 48, 48, (p, blow) =>
{
    p.part(INK, (q) => q.ball(12, 45, 4, 2, RAMP.orange).ball(21, 45, 4, 2, RAMP.orange));
    p.part(INK, (q) => q.ball(16, 34, 10, 11.4, RAMP.iron).oval(18, 35.5, 6.6, 9, 0xffffff, true).oval(20, 37, 4.4, 7, 0xd4ddf0, true));
    p.part(INK, (q) => q.poly([ [ 7, 27 ], [ 25, 27 ], [ 22, 32 ], [ 10, 32 ] ], 0xb8283c).rect(13, 29, 6, 2, 0xffc832));

    //  A judge's wig, one tired eye and one far too awake
    p.part(INK, (q) => q.ball(16, 18, 9, 8.4, RAMP.iron).oval(19, 19.4, 6, 5.4, 0xffffff, true));

    for (const [ x, y ] of [ [ 7, 14 ], [ 6, 19 ], [ 7, 24 ], [ 11, 10 ], [ 17, 8.6 ], [ 23, 11 ] ])
    {
        p.part(0x6c7490, (q) => q.ball(x, y, 3.6, 3.2, [ 0x9ca4c0, 0xd4dcec, 0xffffff ]));
    }

    p.rect(14.5, 17, 4, 2, INK).rect(14.5, 16, 4, 1, 0xa0a8c0).oval(22, 18, 2.6, 2.8, INK).oval(22, 18, 1.8, 2, 0xffffff).rect(22, 17, 1, 1, INK);

    if (blow)
    {
        p.oval(14, 23, 2.2, 1.6, 0xffb0b8);
    }

    const lift = blow ? -7 : 5;

    p.part(INK, (q) => q.line(24, 23, 39, 23 + lift, 2.6, GOLD[2]).poly([ [ 36, 21 + lift * 0.9 ], [ 45, 16 + lift ], [ 46, 29 + lift ], [ 37, 26 + lift * 0.9 ] ], GOLD[2]).poly([ [ 27, 25 + lift * 0.3 ], [ 35, 26 + lift * 0.7 ], [ 34, 37 + lift * 0.6 ], [ 30.5, 34 + lift * 0.5 ], [ 27, 36 + lift * 0.3 ] ], 0x7a142e));
    p.line(25, 22.4, 38, 22.4 + lift, 1, GOLD[3]).rect(44, 19 + lift, 1, 8, INK);
    p.part(INK, (q) => q.line(21, 32, 29, 25 + lift * 0.3, 3.6, 0x2e2d50));
});

/** What rains on a winner: coin, jewel, bone, fish. */
export const treasure = sheet(4, 1, 8, 8, (p, kind) =>
{
    [
        () => p.oval(4, 4, 3.6, 3.6, GOLD[1]).oval(3.6, 3.6, 2.8, 2.8, GOLD[2]).rect(3, 2, 1, 4, GOLD[3]),
        () => p.poly([ [ 0.5, 3 ], [ 2.5, 0.5 ], [ 5.5, 0.5 ], [ 7.5, 3 ], [ 4, 7.8 ] ], 0x3aa0e8).poly([ [ 2.5, 3 ], [ 4, 0.5 ], [ 5.5, 3 ], [ 4, 7 ] ], 0xb0f0ff),
        () => p.line(2, 6, 6, 2, 2, 0xfff2dc).oval(1.6, 5, 1.3, 1.3, 0xffffff).oval(3, 6.4, 1.3, 1.3, 0xe8d0b0).oval(5, 1.6, 1.3, 1.3, 0xffffff).oval(6.4, 3, 1.3, 1.3, 0xe8d0b0),
        () => p.oval(4.6, 4, 3.2, 2, 0x5fc8c0).poly([ [ 2, 4 ], [ 0, 1.6 ], [ 0, 6.4 ] ], 0x3a9898).rect(6, 3, 1, 1, INK).rect(4, 2, 2, 1, 0xc0fff0)
    ][kind]();
});

/** The left half of the curtain. The other half is the same picture, mirrored. */
export const curtain = () =>
{
    const p = new Pixels(336, 360);

    p.each(0, 0, 336, 360, (x, y, ix, iy) =>
    {
        const edge = 328 + Math.sin(y * 0.035) * 4;

        if (x > edge + 4)
        {
            return null;
        }

        if (x > edge - 5)
        {
            return Math.floor(y / 2) % 3 ? GOLD[2] : GOLD[1];
        }

        const fold = Math.sin(x * 0.17 + Math.sin(y * 0.012) * 1.2) * 0.5 + 0.5;
        const hem = y > 338 && y < 346;

        return hem || y > 352 ? ramp(GOLD, 0.25 + fold * 0.6, ix, iy) : ramp(VELVET, 0.08 + fold * 0.62 - y / 1600, ix, iy);
    });

    //  The house's animal, stitched in gold across the velvet
    const wolf = new Pixels(336, 360);

    standingWolf(wolf, 172, 250, 2);
    wolf.recolor((c, x, y) => ramp(GOLD, 0.25 + brightness(c) * 1.5, x, y)).outline(0x5c2410);
    p.stamp(wolf, 0, 0);

    for (let y = 40; y < 340; y += 60)
    {
        for (const x of [ 40, 280 ])
        {
            paw(p, x + (y / 60 % 2 > 1 ? 14 : 0), y, 0xc47a1e);
        }
    }

    return p;
};
