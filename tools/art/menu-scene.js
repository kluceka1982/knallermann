/**
 * What passes by at the bottom of the main menu: mountains and woods far away, the village of
 * the Winterwolf Den, its inhabitants, and twigs right in front of the viewer.
 */
import { gradient } from './backgrounds.js';
import { BOMBS } from './effects.js';
import { FONT_5X7 } from './font5x7.js';
import { paw, snowOn, wolfHead } from './motifs.js';
import { INK, RAMP } from './palette.js';
import { dither, mix, Pixels, random, sheet } from './pixels.js';
import { sittingWolf } from './wolf.js';

const H = 360;
const FAR = 640;
const NEAR = 1280;
const GOLD = [ 0x7a3c14, 0xc47a1e, 0xffc832, 0xfff2a0 ];
const WOOD = [ 0x2a1420, 0x4a2830, 0x74432a, 0xa56a3a, 0xd09a5c ];
const STONE = [ 0x141c3c, 0x243658, 0x3c5880, 0x6484ac, 0x9cbcdc ];
const SNOW = [ 0x4c84b8, 0x7cb0dc, 0xb4dcf4, 0xecf8ff, 0xffffff ];

/** Repeats a drawing to the left and right, so the layer tiles. */
const wrapped = (p, x, draw) => [ x - p.width, x, x + p.width ].forEach((at) => draw(p.view(at, 0)));

const tone = (ramp, t, x, y, steps = 2) =>
{
    const s = Math.max(0, Math.min(0.999, t)) * (ramp.length - 1) * steps;
    const n = Math.floor(s) + (dither(x, y, s % 1) ? 1 : 0);
    const i = Math.min(ramp.length - 2, Math.floor(n / steps));

    return mix(ramp[i], ramp[i + 1], n / steps - i);
};

const speck = (x, y) =>
{
    const n = Math.imul(Math.imul(x, 374761393) + Math.imul(y, 668265263) ^ 0x2f6e2b1, 1274126177);

    return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
};

/** Smooth noise from 0 to 1. */
const noise = (x, y) =>
{
    const [ ix, iy ] = [ Math.floor(x), Math.floor(y) ];
    const [ u, v ] = [ x - ix, y - iy ].map((t) => t * t * (3 - 2 * t));

    return (speck(ix, iy) * (1 - u) + speck(ix + 1, iy) * u) * (1 - v) + (speck(ix, iy + 1) * (1 - u) + speck(ix + 1, iy + 1) * u) * v;
};

function write (p, text, x, y, color)
{
    [ ...text ].forEach((char, i) => FONT_5X7[char.charCodeAt(0) - 32].forEach((bits, cx) =>
    {
        for (let row = 0; row < 7; row++)
        {
            if (bits & (1 << row))
            {
                p.rect(x + i * 6 + cx, y + row, 1, 1, color);
            }
        }
    }));
}

/** A fir with drooping boughs, needles and lumps of snow. */
function pine (p, x, base, height, { dark, mid, light, snow, shade, trunk }, seed)
{
    const count = Math.max(4, Math.round(height / 8));

    p.rect(x - 1.5, base - height * 0.2, 3, height * 0.2, trunk).rect(x - 1.5, base - height * 0.2, 1, height * 0.2, mix(trunk, 0xd09a5c, 0.3));

    for (let i = count - 1; i >= 0; i--)
    {
        const at = i / (count - 1);
        const half = 2 + height * 0.28 * at ** 0.85 * (0.88 + speck(seed, i) * 0.24);
        const y0 = base - height + at * height * 0.72;
        const thick = 5 + height * 0.1 * (0.6 + at);

        p.each(x - half, y0 - 1, x + half, y0 + thick + half * 0.6, (px, py, ix, iy) =>
        {
            const u = (px - x) / half;
            const a = Math.abs(u);
            const upper = y0 + a ** 1.25 * half * 0.52;
            const lower = y0 + thick * (1 - a * 0.55) + a * half * 0.42 + (speck(ix, seed + i) - 0.5) * 4;

            if (py < upper || py > lower)
            {
                return null;
            }

            const deep = (py - upper) / (lower - upper);
            const lump = 1 + speck(Math.floor(ix / 3) + seed, i) * 3 - (u > 0.1 ? 1 : 0);

            if (py - upper < lump && speck(Math.floor(ix / 4), i + seed) > 0.18)
            {
                return py - upper < lump - 1.2 ? snow : shade;
            }

            const needle = speck(ix, iy + Math.floor(a * 9)) - 0.5;
            const t = 0.72 - deep * 0.75 - u * 0.28 + needle * 0.4;

            return t > 0.62 ? light : t > 0.3 ? mid : dark;
        });
    }

    return p.rect(x - 0.5, base - height - 2, 1, 3, snow);
}

/** Split stone: every pixel belongs to the closest of some points. inside(x, y) cuts the shape out. */
function masonry (p, x0, y0, x1, y1, size, seed, inside, ramp = STONE)
{
    const next = random(seed);
    const points = Array.from({ length: Math.round((x1 - x0) * (y1 - y0) / size ** 2 * 1.4) }, () => [ x0 + next() * (x1 - x0), y0 + next() * (y1 - y0), next() ]);

    p.each(x0, y0, x1, y1, (x, y, ix, iy) =>
    {
        const light = inside(x, y);

        if (light === null)
        {
            return null;
        }

        let [ a, b, own ] = [ Infinity, Infinity, points[0] ];

        for (const point of points)
        {
            const d = Math.hypot((x - point[0]) * 0.8, y - point[1]);

            if (d < a)
            {
                [ b, a, own ] = [ a, d, point ];
            }
            else if (d < b)
            {
                b = d;
            }
        }

        return tone(ramp, light + (own[2] - 0.5) * 0.2 + ((own[0] - x) * 0.7 + own[1] - y) / size * 0.3 - (b - a < 1 ? 0.3 : 0), ix, iy);
    });
}

/** Boards or logs with grain. */
const planks = (p, x, y, w, h, size, upright = false, lit = 0.5) => p.each(x, y, x + w, y + h, (px, py, ix, iy) =>
{
    const along = upright ? py : px;
    const across = upright ? px - x : py - y;
    const row = Math.floor(across / size);
    const in1 = across / size - row;

    return in1 > 1 - 1 / size ? WOOD[0] : tone(WOOD, lit + 0.22 - in1 * 0.42 + (speck(Math.floor(along / 5) + row * 7, Math.floor(across)) - 0.5) * 0.2, ix, iy);
});

const lantern = (p, x, y) =>
{
    p.part(INK, (q) => q.rect(x - 2, y, 5, 6, 0xffb83a).rect(x - 1, y + 1, 3, 4, 0xfff0a8).rect(x - 2, y - 1, 5, 1, 0x74432a).rect(x - 2, y + 6, 5, 1, 0x74432a));
};

const barrel = (p, x, base) => p.part(INK, (q) =>
{
    q.each(x - 8, base - 17, x + 8, base, (px, py, ix, iy) =>
    {
        const v = (py - base + 8.5) / 8.5;
        const u = (px - x) / (8 - v * v * 1.6);

        return Math.abs(u) > 1 ? null : Math.abs(Math.abs(v) - 0.55) < 0.1 ? tone([ 0x3c4468, 0x8c94b8, 0xd4dcf0 ], 0.6 - u * 0.5, ix, iy) : Math.floor((u + 1) * 3.5) !== Math.floor((u + 1.13) * 3.5) ? WOOD[1] : tone(WOOD, 0.62 - u * 0.4, ix, iy);
    });
});

const crate = (p, x, base, s = 18) => p.part(INK, (q) =>
{
    planks(q, x, base - s, s, s, 5, false, 0.55);
    q.rect(x, base - s, s, 3, WOOD[3]).rect(x, base - 3, s, 3, WOOD[2]).rect(x, base - s, 3, s, WOOD[3]).rect(x + s - 3, base - s, 3, s, WOOD[2]).rect(x + 3, base - s + 3, s - 6, 1, WOOD[0]);
    [ [ 1, 1 ], [ s - 2, 1 ], [ 1, s - 2 ], [ s - 2, s - 2 ] ].forEach(([ dx, dy ]) => q.rect(x + dx, base - s + dy, 1, 1, 0xd4dcf0));
});

/** Snow on everything drawn by draw, then the result goes onto the layer. */
function snowed (p, depth, draw)
{
    const layer = new Pixels(p.width, p.height);

    draw(layer.view(p.ox, p.oy, p.s));
    snowOn(layer, (x) => Math.round(depth + Math.sin(x * 0.45) * depth * 0.25 + Math.sin(x * 0.17) * depth * 0.3), [ 0xf4fbff, 0x9ccced ]);
    p.stamp(layer, 0, 0);
}

const icicles = (p, x0, x1, y, seed) =>
{
    for (let x = x0; x < x1; x += 2 + Math.floor(speck(x, seed) * 5))
    {
        const n = 2 + Math.floor(speck(seed, x) * 6);

        p.rect(x, y, 1, n, 0xb4dcf4).rect(x, y, 1, 1, 0xffffff);
    }
};

/** A log cabin. (0, 0) of the view is the bottom left corner of its wall. */
function cabin (p, base, w, h, { sign = null, windows = [], door = null, chimney = null, seed = 1 })
{
    if (chimney !== null)
    {
        snowed(p, 3, (q) => q.part(INK, (s) => masonry(s, chimney, base - h - 34, chimney + 11, base - h, 5, seed + 9, () => 0.5)));
    }

    p.part(INK, (q) =>
    {
        planks(q, 0, base - h, w, h, 6, false, 0.42);

        //  Round ends of the logs at the corners
        for (let y = base - h + 3; y < base; y += 6)
        {
            [ 0, w ].forEach((x) => q.oval(x, y, 3, 3, WOOD[2]).oval(x - 0.4, y - 0.4, 1.8, 1.8, WOOD[4]).rect(x - 0.5, y - 0.5, 1, 1, WOOD[1]));
        }
    });

    windows.forEach(([ x, y, ww, hh ]) =>
    {
        p.part(INK, (q) => q.rect(x - 2, y - 2, ww + 4, hh + 4, WOOD[3]).each(x, y, x + ww, y + hh, (px, py, ix, iy) => tone([ 0xd86a1c, 0xff9a2a, 0xffd45a, 0xfff6c0 ], 1 - Math.hypot((px - x) / ww - 0.5, (py - y) / hh - 0.7) * 1.1, ix, iy)));
        p.rect(x + ww / 2 - 0.5, y, 1, hh, WOOD[1]).rect(x, y + hh / 2, ww, 1, WOOD[1]).rect(x - 3, y + hh + 2, ww + 6, 2, 0xf4fbff);
        p.poly([ [ x, y ], [ x + 3, y ], [ x, y + hh * 0.7 ] ], 0xb8283c).poly([ [ x + ww, y ], [ x + ww - 3, y ], [ x + ww, y + hh * 0.7 ] ], 0x8c1c38);
    });

    if (door !== null)
    {
        p.part(INK, (q) => planks(q, door, base - 25, 15, 25, 4, true, 0.6));
        p.rect(door, base - 21, 9, 1, 0x3c4468).rect(door, base - 7, 9, 1, 0x3c4468).rect(door + 11, base - 13, 2, 2, 0xffd03a);
        p.part(0x123848, (q) => q.oval(door + 7.5, base - 16, 4, 4, 0x2f7a4c));
        p.oval(door + 7.5, base - 16, 2, 2, WOOD[2]).rect(door + 6.5, base - 13, 2, 2, 0xea4a40);
    }

    //  A roof under far too much snow
    p.part(0x24487c, (q) => q.each(-9, base - h - 27, w + 9, base - h + 7, (x, y, ix, iy) =>
    {
        const u = Math.abs((x - w / 2) / (w / 2 + 8));
        const lump = Math.sin(x * 0.21 + seed) * 1.4 + Math.sin(x * 0.09 + seed * 2) * 1.6;
        const roof = base - h - 22 + u ** 1.5 * 20 + lump;
        const edge = base - h + 2 + Math.sin(x * 0.4 + seed) * 1.8;

        return u > 1 || y < roof || y > edge ? null : tone(SNOW, 0.98 - (y - roof) / 30 - (x - w / 2) / w * 0.35 + (speck(ix, iy) > 0.94 ? 0.2 : 0), ix, iy);
    }));
    icicles(p, -5, w + 6, base - h + 3, seed);

    if (sign)
    {
        const long = sign.length * 6 + 5;
        const x = Math.round((w - long) / 2);

        p.part(INK, (q) => planks(q, x, base - h - 2, long, 12, 12, false, 0.62));
        p.rect(x + 1, base - h - 2, long - 2, 1, WOOD[4]);
        write(p, sign, x + 3, base - h + 1, 0x2a1420);
        write(p, sign, x + 3, base - h, 0xffe08a);
    }
}

/** Mountains, woods and lights in the distance. */
export const menuFar = () =>
{
    const p = new Pixels(FAR, H);
    const next = random(21);

    //  Mountains with ridges and gullies
    const range = (peaks, { snow, blue, lit, shade }, seed) => p.each(0, 180, FAR, H, (x, y, ix, iy) =>
    {
        let best = null;

        for (const [ cx, h, w ] of peaks)
        {
            const dx = ((x - cx + FAR * 1.5) % FAR) - FAR / 2;
            const down = y - (334 - h);
            const rough = Math.sin(dx * 0.3 + seed) * 2.2 + Math.sin(dx * 0.83 + cx) * 1.4;
            const over = down - Math.abs(dx) / w * h - rough;

            if (down > 0 && over > 0 && (!best || over > best.over))
            {
                best = { dx, down, h, w, cx, over };
            }
        }

        if (!best)
        {
            return null;
        }

        //  A main ridge winds down from the top, side ridges branch off
        const { dx, down, h, cx } = best;
        const ridge = Math.sin(down * 0.13 + cx) * 5 + Math.sin(down * 0.41) * 1.6;
        const side = dx < ridge ? 1 : -1;
        const run = Math.abs(dx - ridge) * 1.25 - down * 0.7;
        const gully = (noise(run / 9 + cx + side * 7, down / 26) + noise(run / 4 + cx, down / 11 + side * 5) * 0.6 - 0.8) * 1.5;
        const light = 0.5 + side * 0.27 + gully * 0.3 + (speck(ix, iy) - 0.5) * 0.12;
        const cover = h * 0.62 - down + Math.sin(dx * 0.7) * 5 + gully * 7;
        const haze = Math.min(0.55, Math.max(0, down / h - 0.45));

        return mix(cover > 0 ? tone([ shade, blue, snow, 0xffffff ], light * 0.92, ix, iy) : tone([ shade, lit, blue ], light * 0.75, ix, iy), 0x3c6ea4, dither(ix, iy, haze) ? 0.5 : 0);
    });

    range([ [ 60, 122, 92 ], [ 205, 100, 84 ], [ 330, 130, 104 ], [ 470, 108, 88 ], [ 585, 96, 80 ], [ 268, 82, 60 ], [ 520, 84, 70 ] ], { snow: 0xb4d8f0, blue: 0x5c8cbc, lit: 0x2c5080, shade: 0x1c3864 }, 1);
    range([ [ 130, 76, 80 ], [ 268, 68, 74 ], [ 405, 82, 84 ], [ 530, 70, 72 ], [ 20, 64, 76 ], [ 610, 58, 60 ] ], { snow: 0xe0f2ff, blue: 0x7cacd8, lit: 0x24426c, shade: 0x142850 }, 4);

    //  Two rows of wooded hills with mist between them
    const hill = (y0, a, b, colors, trees, height) =>
    {
        const top = (x) => y0 + Math.sin(x / FAR * Math.PI * 4 + a) * 6 + Math.sin(x / FAR * Math.PI * 10 + b) * 3;

        p.each(0, y0 - 14, FAR, H, (x, y, ix, iy) => (y < top(x) ? null : y < top(x) + 1.5 ? colors.edge : gradient([ [ 0, colors.high ], [ 1, colors.low ] ], (y - top(x)) / 40, ix, iy)));

        for (let i = 0; i < trees; i++)
        {
            const x = Math.floor((i + next() * 0.9) * FAR / trees);
            const y = top(x) + 3 + next() * 9;

            if (Math.sin(x / FAR * Math.PI * 6 + b) > -0.75)
            {
                wrapped(p, x, (q) => pine(q, 0, y, height * (0.65 + next() * 0.7), colors.fir, i * 3));
            }
        }
    };

    hill(296, 0.4, 2, { edge: 0x7cb0dc, high: 0x3c6ea4, low: 0x24487c, fir: { dark: 0x12305c, mid: 0x1a3e6c, light: 0x28527e, snow: 0x7cacd4, shade: 0x4c7cac, trunk: 0x122448 } }, 58, 22);
    p.each(0, 296, FAR, 318, (x, y, ix, iy) => (dither(ix, iy, 0.34 - Math.abs(y - 309) / 26 + Math.sin(x / FAR * Math.PI * 8) * 0.08) ? 0x5c90c4 : null));
    hill(313, 2.2, 0.5, { edge: 0xa8d4f0, high: 0x4c80b4, low: 0x1c3a68, fir: { dark: 0x0e2a48, mid: 0x174058, light: 0x22585f, snow: 0xb8dcf4, shade: 0x6c9cc8, trunk: 0x14203c } }, 40, 34);

    //  Cabins between the trees
    [ [ 62, 0.5 ], [ 178, 0.42 ], [ 292, 0.5 ], [ 431, 0.44 ], [ 548, 0.52 ] ].forEach(([ x, s ], i) => wrapped(p, x, (q) =>
        cabin(q.view(0, 322 - 330 * s, s), 330, 44 + (i % 2) * 14, 26, { chimney: 30, door: 24, windows: [ [ 6, 311, 11, 10 ] ], seed: i + 3 })));

    return p;
};

const FIR = { dark: 0x0a2434, mid: 0x14404c, light: 0x2a7064, snow: 0xecf8ff, shade: 0x8cbce4, trunk: 0x3c2430 };

/** The village of the Winterwolf Den. Everything stands on y 340. */
export const menuNear = () =>
{
    const p = new Pixels(NEAR, H);
    const next = random(8);
    const base = 340;
    const at = (x, draw) => wrapped(p, x, draw);

    //  Woods behind the houses, darker the further back
    for (let i = 0; i < 46; i++)
    {
        const x = Math.floor((i + next() * 0.8) * NEAR / 46);
        const deep = i % 2;

        at(x, (q) => pine(q, 0, base - 3 + (deep ? -3 : 0), 40 + next() * 42, deep ? { dark: 0x0a1e34, mid: 0x103044, light: 0x1c4c58, snow: 0xa4cce8, shade: 0x5c8cbc, trunk: 0x1c1c34 } : FIR, i * 5 + 1));
    }

    //  Snowdrifts
    for (let i = 0; i < 52; i++)
    {
        const x = i * NEAR / 52;
        const h = 7 + next() * 9;

        at(x, (q) => q.each(-32, base - h, 32, base + 8, (px, py, ix, iy) =>
        {
            const top = base - h * (1 - (px / 32) ** 2) + Math.sin(px * 0.5 + i) * 0.6;

            return py < top || Math.abs(px) > 31 ? null : tone(SNOW, 0.95 - (py - top) / 15 - px / 100, ix, iy);
        }));
    }

    //  1. A camp: fire, kettle, tent, logs, and an axe in a stump
    at(96, (q) =>
    {
        snowed(q, 2, (s) =>
        {
            s.part(INK, (t) => t.each(-84, base - 50, -20, base, (x, y, ix, iy) =>
            {
                const u = (x + 52) / 32;
                const top = base - 50 + Math.abs(u) ** 0.9 * 50;

                return y < top ? null : Math.abs(u) < 0.34 - (base - y) / 170 ? 0x1c0a1c : tone([ 0x5c1030, 0x9c2436, 0xd8584c, 0xffa080 ], 0.62 - u * 0.4 + Math.sin(x * 0.9 + y * 0.15) * 0.1, ix, iy);
            }));
            s.line(-56, base - 56, -52, base - 48, 1.6, WOOD[3]).line(-48, base - 56, -52, base - 48, 1.6, WOOD[3]);
        });
        paw(q, -72, base - 17, 0xffd03a);
        paw(q, -41, base - 17, 0xffd03a);
        q.part(INK, (s) => s.line(-15, base, 0, base - 36, 2, WOOD[2]).line(15, base, 0, base - 36, 2, WOOD[3]).line(0, base - 38, 0, base - 27, 1, 0x8c94b8));
        q.part(INK, (s) => s.ball(0, base - 21, 8, 6.5, RAMP.iron).rect(-8, base - 27, 16, 2, 0x8c94b8).oval(0, base - 27, 6, 1.4, 0x7ce04c));
        q.part(INK, (s) => s.line(-9, base, 8, base - 5, 3.4, WOOD[1]).line(-8, base - 5, 9, base, 3.4, WOOD[2]));

        for (let i = -2; i < 3; i++)
        {
            q.part(INK, (s) => s.ball(i * 6, base + 1, 3, 2.2, STONE));
        }

        for (const [ h, w, color ] of [ [ 17, 9, 0xd8431c ], [ 13, 6.6, 0xff8a2a ], [ 9, 4.6, 0xffd03a ], [ 5, 2.6, 0xfff6c8 ] ])
        {
            q.each(-10, base - 2 - h, 10, base - 1, (x, y) =>
            {
                const up = (base - 1 - y) / h;

                return Math.abs(x + Math.sin(y * 0.6 + x * 0.4) * 2 * up) < w * (1 - up ** 1.5) ? color : null;
            });
        }

        snowed(q, 2, (s) => s.part(INK, (t) => t.line(26, base - 4, 46, base - 4, 7, WOOD[2]).line(26, base - 5.4, 46, base - 5.4, 2, WOOD[3]).oval(47, base - 4, 3, 3.6, WOOD[4]).oval(47, base - 4, 1.6, 2, WOOD[2])));
        snowed(q, 2, (s) => s.part(INK, (t) => t.rect(62, base - 11, 13, 11, WOOD[2]).rect(62, base - 11, 3, 11, WOOD[3]).oval(68.5, base - 11, 6.5, 2, WOOD[4])));
        q.part(INK, (s) => s.line(70, base - 13, 82, base - 28, 2, WOOD[3]).poly([ [ 64, base - 16 ], [ 70, base - 21 ], [ 74, base - 15 ], [ 68, base - 9 ] ], 0xb8c4dc));
    });

    //  2. The den: a rock with a gate of carved timber
    at(300, (q) =>
    {
        snowed(q, 11, (s) => masonry(s, -84, base - 84, 84, base + 2, 13, 44, (x, y) =>
        {
            const d = Math.hypot(x / (82 + Math.sin(y * 0.2) * 3), (y - base) / (80 + Math.sin(x * 0.19) * 4 + Math.sin(x * 0.07) * 5));

            return d > 1 ? null : 0.62 - x / 260 - (1 - d) * 0.12 - Math.max(0, d - 0.86) * 1.4;
        }));
        icicles(q, -62, -34, base - 44, 5);
        icicles(q, 36, 64, base - 44, 8);

        q.each(-27, base - 52, 27, base + 2, (x, y, ix, iy) =>
        {
            const arch = y < base - 26 ? Math.hypot(x / 25, (y - base + 26) / 25) : Math.abs(x) / 25;

            return arch > 1 ? null : gradient([ [ 0, 0xfff0a0 ], [ 0.35, 0xffa02a ], [ 0.7, 0xb0401c ], [ 1, 0x38141c ] ], Math.hypot(x / 30, (y - base + 6) / 46), ix, iy);
        });

        //  Somebody is at home
        const guest = new Pixels(q.width, q.height);

        sittingWolf(guest.view(q.ox, 0), 4, base, 0.36);
        guest.recolor(() => 0x200c18);
        q.stamp(guest, 0, 0);

        //  Posts with bands of iron, a beam with horns, and the head of the house
        q.part(INK, (s) =>
        {
            planks(s, -34, base - 50, 9, 50, 9, true, 0.6);
            planks(s, 25, base - 50, 9, 50, 9, true, 0.46);
            planks(s, -40, base - 59, 80, 10, 5, false, 0.62);
            s.poly([ [ -40, base - 58 ], [ -50, base - 68 ], [ -46, base - 54 ], [ -40, base - 50 ] ], 0xfff2dc).poly([ [ 40, base - 58 ], [ 50, base - 68 ], [ 46, base - 54 ], [ 40, base - 50 ] ], 0xd8c4a8);
        });

        for (const x of [ -34, 25 ])
        {
            q.rect(x, base - 40, 9, 2, 0x8c94b8).rect(x, base - 12, 9, 2, 0x8c94b8).rect(x + 4, base - 40, 1, 2, 0xffffff);
        }

        q.part(INK, (s) => s.poly([ [ -13, base - 66 ], [ -13, base - 82 ], [ -4, base - 72 ] ], 0x6c84ac).poly([ [ 13, base - 66 ], [ 13, base - 82 ], [ 4, base - 72 ] ], 0x4c648c).ball(0, base - 63, 14, 11, [ 0x3c5078, 0x6c84ac, 0xa8c0dc, 0xecf8ff ]).ball(0, base - 57, 6.4, 5.6, [ 0x8ca8cc, 0xc4d8ec, 0xffffff ]));
        q.poly([ [ -10, base - 67 ], [ -3, base - 63 ], [ -9, base - 62 ] ], 0xffd03a).poly([ [ 10, base - 67 ], [ 3, base - 63 ], [ 9, base - 62 ] ], 0xffd03a).rect(-7, base - 65, 1, 2, INK).rect(6, base - 65, 1, 2, INK).oval(0, base - 60, 2.6, 1.8, INK).rect(-4, base - 54, 8, 1, INK).rect(-3, base - 54, 1, 3, 0xffffff).rect(2, base - 54, 1, 3, 0xffffff);

        //  Banners, lanterns and a mat
        for (const x of [ -59, 45 ])
        {
            q.part(INK, (s) => s.each(x, base - 40, x + 14, base - 9, (px, py, ix, iy) => (py > base - 14 + Math.abs(px - x - 7) * 0.6 ? null : py < base - 38 || px < x + 1 || px > x + 13 ? 0xffc832 : tone([ 0x5c1030, 0x9c2436, 0xd8584c ], 0.55 + Math.sin(px * 0.7) * 0.25, ix, iy))));
            paw(q, x + 2.5, base - 31, 0xffe08a);
        }

        lantern(q, -40, base - 34);
        lantern(q, 39, base - 34);
        barrel(q, -73, base);
        q.part(INK, (s) => s.rect(-20, base, 40, 3, 0x9c2436).rect(-20, base + 1, 40, 1, 0xffc832));
    });

    //  3. The bomb workshop
    at(424, (q) =>
    {
        cabin(q, base, 92, 38, { sign: 'BOOM & CO', door: 68, windows: [ [ 10, base - 28, 16, 14 ], [ 38, base - 28, 16, 14 ] ], chimney: 66, seed: 6 });
        snowed(q, 2, (s) => { crate(s, 98, base); crate(s, 117, base, 16); crate(s, 103, base - 18, 15); });
        q.part(INK, (s) => s.rect(-24, base - 24, 2, 24, WOOD[2]).rect(-5, base - 24, 2, 24, WOOD[2]).rect(-26, base - 13, 25, 2, WOOD[3]).rect(-26, base - 26, 25, 2, WOOD[3]));

        for (const [ x, y ] of [ [ -19, -17 ], [ -9, -17 ], [ -19, -4 ], [ -9, -4 ] ])
        {
            q.part(INK, (s) => s.ball(x, base + y, 3.8, 3.8, RAMP.iron));
            q.rect(x, base + y - 6, 1, 2, WOOD[4]).rect(x + 1, base + y - 7, 1, 1, 0xffd03a);
        }
    });

    //  4. A frozen pond with a hole for fishing, and a wolf of ice
    at(660, (q) =>
    {
        q.each(-54, base - 6, 54, base + 6, (x, y, ix, iy) =>
        {
            const d = Math.hypot(x / 53, (y - base) / 5.6);

            return d > 1 ? null : d > 0.93 ? 0xffffff : (x + y * 3 + 400) % 34 < 3 ? 0xd4f0fc : tone([ 0x2c5c98, 0x5c9cd0, 0xa4d8f4 ], 0.4 + (y - base) / 16 + Math.sin(x * 0.12) * 0.16, ix, iy);
        });
        q.oval(-14, base, 8, 2.2, 0xffffff).oval(-14, base, 6.6, 1.5, 0x0e1c40);
        snowed(q, 1, (s) => s.part(0x2a4a80, (t) => t.each(26, base - 10, 52, base - 1, (x, y, ix, iy) => tone([ 0x4c8cc4, 0x9cd4f4, 0xe4fafF ], 0.6 - (x - 39) / 50 + ((x + y) % 7 < 1 ? 0.3 : 0), ix, iy))));

        const ice = new Pixels(q.width, q.height);

        sittingWolf(ice.view(q.ox, 0), 38, base - 10, 0.5);
        ice.recolor((c) => { const l = ((c >> 8) & 255) / 255; return mix(mix(0x3c80bc, 0xa8e4fc, Math.min(1, l * 1.8)), 0xffffff, Math.max(0, l * 1.7 - 0.7)); });
        ice.outline(0x24508c);
        q.stamp(ice, 0, 0);
    });

    //  5. A tower to look out for trouble, and a signpost
    at(800, (q) =>
    {
        q.part(INK, (s) =>
        {
            s.line(-17, base, -12, base - 56, 3, WOOD[2]).line(17, base, 12, base - 56, 3, WOOD[2]);

            for (let i = 0; i < 3; i++)
            {
                s.line(-16 + i, base - 4 - i * 17, 14 - i, base - 20 - i * 17, 2, WOOD[1]).line(16 - i, base - 4 - i * 17, -14 + i, base - 20 - i * 17, 2, WOOD[2]);
            }
        });
        q.part(INK, (s) => { planks(s, -19, base - 60, 38, 5, 5, false, 0.6); planks(s, -18, base - 72, 36, 12, 4, true, 0.55); });
        q.rect(-18, base - 73, 36, 1, WOOD[4]);
        q.part(INK, (s) => s.rect(-16, base - 98, 2, 26, WOOD[2]).rect(14, base - 98, 2, 26, WOOD[2]));
        snowed(q, 4, (s) => s.part(INK, (t) => t.poly([ [ -23, base - 95 ], [ 0, base - 108 ], [ 23, base - 95 ] ], WOOD[3])));
        lantern(q, 21, base - 90);
        q.part(INK, (s) => s.rect(38, base - 38, 3, 38, WOOD[2]).poly([ [ 26, base - 36 ], [ 54, base - 36 ], [ 60, base - 31 ], [ 54, base - 26 ], [ 26, base - 26 ] ], WOOD[3]).poly([ [ 54, base - 22 ], [ 26, base - 22 ], [ 20, base - 17 ], [ 26, base - 12 ], [ 54, base - 12 ] ], WOOD[3]));
        write(q, 'DEN', 31, base - 34, 0x2a1420);
        write(q, 'BOOM', 28, base - 20, 0x2a1420);
        q.rect(26, base - 37, 28, 2, 0xf4fbff).rect(27, base - 23, 27, 1, 0xf4fbff);
    });

    //  6. A bath house in a barrel
    at(900, (q) =>
    {
        snowed(q, 6, (s) => s.part(INK, (t) => t.each(0, base - 45, 70, base, (x, y, ix, iy) =>
        {
            const v = (y - base + 22) / 22;

            return Math.abs(v) > 1 || (y > base - 1) ? null : Math.abs((x % 24) - 12) < 1.6 ? tone([ 0x3c4468, 0x8c94b8, 0xd4dcf0 ], 0.6 - v * 0.5, ix, iy) : Math.floor((v + 1) * 6) !== Math.floor((v + 1.09) * 6) ? WOOD[0] : tone(WOOD, 0.6 - v * 0.38 + (speck(Math.floor(x / 6), Math.floor((v + 1) * 6)) - 0.5) * 0.2, ix, iy);
        })));
        q.part(INK, (s) => s.oval(48, base - 22, 9, 9, WOOD[3]).oval(48, base - 22, 7, 7, 0xff9a2a).oval(48, base - 21, 5, 5, 0xffd45a));
        q.oval(48, base - 18, 3.4, 4, 0x5c2418).rect(47.5, base - 29, 1, 14, WOOD[1]).rect(41, base - 22.5, 14, 1, WOOD[1]);
        q.part(INK, (s) => planks(s, 14, base - 29, 15, 29, 4, true, 0.7));
        q.rect(26, base - 15, 2, 2, 0xffd03a);
        q.part(INK, (s) => s.rect(60, base - 58, 5, 16, 0x6c7490).rect(58, base - 60, 9, 3, 0x9ca4c0));
        q.part(INK, (s) => planks(s, 72, base - 40, 34, 11, 11, false, 0.62));
        q.rect(88, base - 29, 2, 29, WOOD[2]);
        write(q, 'SAUNA', 74, base - 38, 0xffe08a);
        q.part(INK, (s) => s.ball(80, base - 5, 6, 5, [ WOOD[1], WOOD[2], WOOD[3] ]).rect(74, base - 9, 12, 2, WOOD[4]).oval(80, base - 9, 5, 1.2, 0x8cd0f8));
    });

    //  7. A fort for snowball fights
    at(1052, (q) =>
    {
        q.part(0x2a4a80, (s) => s.each(0, base - 32, 62, base, (x, y, ix, iy) =>
        {
            const row = Math.floor((y - base) / 7);

            return y < base - 25 && Math.floor(x / 8) % 2 ? null : (y - base) % 7 > -1 || (x + (row & 1) * 6) % 12 < 1 ? 0x7cb0dc : tone(SNOW, 0.9 - (x + (row & 1) * 6) % 12 / 40 + (speck(Math.floor((x + (row & 1) * 6) / 12), row) - 0.5) * 0.4, ix, iy);
        }));
        q.part(INK, (s) => s.rect(50, base - 62, 2, 32, WOOD[3]).poly([ [ 52, base - 62 ], [ 74, base - 58 ], [ 66, base - 54 ], [ 74, base - 49 ], [ 52, base - 46 ] ], 0xb8283c));
        wolfHead(q, 54, base - 60, { fur: 0xffc832, soft: 0xfff2a0, eye: 0x7a142e, nose: INK });

        for (const [ x, y ] of [ [ 80, 0 ], [ 87, 0 ], [ 94, 0 ], [ 83.5, -6 ], [ 90.5, -6 ], [ 87, -12 ] ])
        {
            q.part(0x2a4a80, (s) => s.ball(x, base - 3 + y, 3.8, 3.6, SNOW));
        }
    });

    //  8. A cabin of the pack, a snow wolf and a sledge
    at(1172, (q) =>
    {
        cabin(q, base, 74, 36, { door: 8, windows: [ [ 34, base - 27, 24, 13 ] ], chimney: 14, seed: 13 });
        q.poly([ [ 44, base - 14 ], [ 44, base - 23 ], [ 47, base - 20 ], [ 50, base - 23 ], [ 51, base - 14 ] ], 0x5c1c10);
        q.part(INK, (s) => s.line(82, base - 1, 106, base - 1, 2, WOOD[3]).line(106, base - 1, 111, base - 9, 2, WOOD[3]).rect(85, base - 8, 2, 7, WOOD[2]).rect(101, base - 8, 2, 7, WOOD[2]));
        q.part(INK, (s) => s.rect(83, base - 18, 11, 10, 0x4f8df5).rect(88, base - 18, 2, 10, 0xffd03a).rect(95, base - 15, 9, 7, 0xb8283c).rect(98, base - 15, 2, 7, 0xffffff).rect(83, base - 9, 24, 2, WOOD[4]));
    });

    at(560, (q) =>
    {
        const cold = [ 0x7cb0dc, 0xb8dcf4, 0xecf8ff, 0xffffff ];

        q.part(0x2a4a80, (s) => s.ball(0, base - 9, 12, 11, cold));
        q.part(0x2a4a80, (s) => s.poly([ [ -8, base - 28 ], [ -7, base - 40 ], [ -1, base - 32 ] ], 0xecf8ff).poly([ [ 1, base - 32 ], [ 7, base - 40 ], [ 8, base - 28 ] ], 0xb8dcf4).ball(0, base - 26, 8.4, 7.8, cold));
        q.rect(-5, base - 29, 3, 3, INK).rect(3, base - 28, 2, 2, INK).rect(-6, base - 31, 4, 1, INK).rect(2, base - 31, 4, 1, INK).rect(-1, base - 25, 5, 2, 0xff8a2a).rect(-4, base - 21, 1, 1, INK).rect(-3, base - 22, 6, 1, INK).rect(3, base - 21, 1, 1, INK);
        q.part(INK, (s) => s.rect(-9, base - 19, 18, 3, 0xd8431c).rect(4, base - 17, 4, 9, 0xa8243c));
        q.rect(-0.5, base - 12, 2, 2, INK).rect(-0.5, base - 7, 2, 2, INK).line(-11, base - 12, -20, base - 22, 1.4, WOOD[2]).line(-17, base - 19, -21, base - 17, 1, WOOD[2]).line(11, base - 12, 20, base - 18, 1.4, WOOD[2]);
    });

    //  Fairy lights from house to house
    [ [ 372, 424, 52 ], [ 520, 612, 64 ], [ 612, 782, 54 ], [ 822, 900, 52 ], [ 1009, 1054, 46 ], [ 1104, 1172, 52 ] ].forEach(([ x0, x1, y ], n) =>
    {
        for (const x of [ x0, x1 ])
        {
            at(x, (q) => q.part(INK, (s) => s.rect(-1, base - y - 2, 2, y + 2, WOOD[2])).rect(-2, base - y - 4, 4, 2, 0xf4fbff));
        }

        for (let x = x0; x <= x1; x++)
        {
            const u = (x - x0) / (x1 - x0) * 2 - 1;
            const line = base - y + (1 - u * u) * 13;

            p.rect(x, line, 1, 1, 0x141c3c);

            if ((x - x0) % 9 === 4)
            {
                const color = [ 0xffd03a, 0xff6a5c, 0x6ce08a, 0x7cc8ff ][((x - x0 - 4) / 9 + n) % 4];

                p.rect(x - 1, line + 1, 3, 3, mix(color, 0x141c3c, 0.35)).rect(x, line + 1, 1, 3, color).rect(x, line + 2, 1, 1, 0xffffff);
            }
        }
    });

    //  Trodden snow, blue in the hollows, with grass, stones and tracks
    p.each(0, base - 3, NEAR, H, (x, y, ix, iy) =>
    {
        const top = base - 1 + Math.sin(x / NEAR * Math.PI * 32) * 1.2 + Math.sin(x / NEAR * Math.PI * 74) * 0.7;

        if (y < top)
        {
            return null;
        }

        const wave = Math.sin(x / NEAR * Math.PI * 46 + y * 0.5) * 0.1 + Math.sin(x / NEAR * Math.PI * 110 - y * 0.9) * 0.07;

        return y < top + 1.5 ? 0xffffff : tone(SNOW, 0.86 - (y - top) / 26 + wave + (speck(ix, iy) > 0.97 ? 0.4 : 0), ix, iy);
    });

    for (let i = 0; i < 64; i++)
    {
        const x = Math.floor(next() * NEAR);
        const y = 344 + next() * 14;

        if (i % 4 === 0)
        {
            at(x, (q) => q.ball(0, y, 3 + next() * 3, 2 + next(), STONE).rect(-2, y - 2.5, 4, 1, 0xffffff));
        }
        else if (i % 4 === 1)
        {
            at(x, (q) => q.line(0, y, -3, y - 5, 1, 0x5c7c74).line(1, y, 1, y - 6, 1, 0x7c9c84).line(2, y, 5, y - 4, 1, 0x5c7c74));
        }
        else
        {
            at(x, (q) => q.rect(-3, y, 7, 1, 0x7cb0dc).rect(-1, y + 1, 7, 1, 0xffffff));
        }
    }

    for (let i = 0; i < 40; i++)
    {
        paw(p, i * 32 + 6, 347 + (i % 2) * 5, 0x6ca0d0);
    }

    //  Bombs wait in the snow, one of each kind
    [ [ 190, 0 ], [ 392, 1 ], [ 748, 2 ], [ 868, 3 ] ].forEach(([ x, id ]) =>
    {
        const t = new Pixels(24, 24);

        BOMBS[id](t, 1);
        p.stamp(t, x, 319);
    });

    return p;
};

/** Right in front of the viewer and passing quickly: dark twigs, a fence, snow. */
export const menuFront = () =>
{
    const p = new Pixels(FAR, H);
    const cold = [ 0x0c1838, 0x18305c, 0x2c5488, 0x5c94c8 ];

    //  Posts and twigs, then drifts over their feet
    for (const x of [ 40, 74, 108, 142 ])
    {
        wrapped(p, x, (q) => snowed(q, 2, (s) => s.part(0x070c24, (t) => t.rect(-3, 343 + x % 3, 6, 17, 0x1c1c3c).rect(-3, 343 + x % 3, 2, 17, 0x343460))));
    }

    wrapped(p, 90, (q) => q.part(0x070c24, (t) => t.rect(-56, 350, 114, 3, 0x26264c)).rect(-56, 349, 114, 1, 0xa8d0ec));

    for (const [ x, turn ] of [ [ 262, 1 ], [ 398, -1 ], [ 560, 1 ] ])
    {
        wrapped(p, x, (q) =>
        {
            for (const [ dx, up, lean ] of [ [ 0, 22, 9 ], [ 5, 15, 17 ], [ -4, 14, -6 ] ])
            {
                q.line(dx, 360, dx + lean * turn, 360 - up, 1.6, 0x0c1430);

                for (let i = 3; i < 9; i++)
                {
                    const [ x1, y1 ] = [ dx + lean * turn * i / 9, 360 - up * i / 9 ];

                    q.line(x1, y1, x1 - 5, y1 - 3, 1, 0x14284c).line(x1, y1, x1 + 5, y1 - 3, 1, 0x1c3c60);
                }

                q.rect(dx + lean * turn - 1, 359 - up, 3, 1, 0xbce0f8);
            }
        });
    }

    p.each(0, 344, FAR, H, (x, y, ix, iy) =>
    {
        const top = 355 + Math.sin(x / FAR * Math.PI * 6) * 3 + Math.sin(x / FAR * Math.PI * 14 + 1) * 1.6;

        return y < top ? null : y < top + 1 ? 0x8cbce4 : tone(cold, 0.72 - (y - top) / 12, ix, iy);
    });

    return p;
};

// Those who live there. All stand on the bottom edge of their cell

const penguin = (p, x, y, { hat = 0xb8283c, lean = 0 } = {}) =>
{
    p.part(INK, (q) => q.ball(x - 4, y - 1, 3, 1.6, RAMP.orange).ball(x + 4, y - 1, 3, 1.6, RAMP.orange));
    p.part(INK, (q) => q.ball(x + lean * 0.5, y - 9, 7.4, 8.4, RAMP.iron).oval(x + 1.6 + lean * 0.5, y - 7.6, 4.8, 6.4, 0xffffff, true));
    p.part(INK, (q) => q.ball(x + lean, y - 19, 6, 5.6, RAMP.iron).oval(x + 1.6 + lean, y - 18, 3.8, 3.4, 0xffffff, true));
    p.part(INK, (q) => q.ball(x + lean, y - 24, 5.6, 3, [ mix(hat, 0, 0.4), hat, mix(hat, 0xffffff, 0.35) ]).ball(x + lean - 1, y - 27.4, 2, 2, [ 0xb8dcf4, 0xffffff ]));
    p.rect(x + 1 + lean, y - 20, 1, 2, INK).rect(x + 4 + lean, y - 20, 1, 2, INK).rect(x + 1 + lean, y - 21, 1, 1, INK);
    p.part(INK, (q) => q.poly([ [ x + 4 + lean, y - 18 ], [ x + 9 + lean, y - 16.4 ], [ x + 4 + lean, y - 15 ] ], 0xff9a2a));
};

const pup = (p, x, y, { ears = 0, tail = 0, open = false } = {}) =>
{
    const fur = [ 0x3c5078, 0x6c84ac, 0xa8c0dc, 0xecf8ff ];

    p.part(INK, (q) => q.line(x - 6, y - 6, x - 13, y - 11 + tail, 3.4, 0x8ca4c8).line(x - 12, y - 11 + tail, x - 14, y - 13 + tail, 2, 0xffffff));
    p.part(INK, (q) => q.ball(x - 1, y - 6, 7, 5.6, fur).rect(x - 6, y - 4, 3, 4, 0x8ca4c8).rect(x + 2, y - 4, 3, 4, 0xa8c0dc));
    p.part(INK, (q) => q.poly([ [ x - 2, y - 15 ], [ x - 1 - ears, y - 24 ], [ x + 4, y - 18 ] ], 0x6c84ac).poly([ [ x + 5, y - 18 ], [ x + 9 + ears, y - 24 ], [ x + 10, y - 15 ] ], 0x6c84ac).ball(x + 4, y - 13, 7, 6, fur).ball(x + 7, y - 10.6, 4, 3, [ 0xa8c0dc, 0xffffff ]));
    p.rect(x + 2, y - 15, 2, 2, INK).rect(x + 7, y - 15, 2, 2, INK).rect(x + 1, y - 17, 3, 1, INK).rect(x + 7, y - 17, 3, 1, INK).rect(x + 9, y - 12, 2, 2, INK);

    if (open)
    {
        p.rect(x + 5, y - 9, 5, 2, 0x7a142e).rect(x + 5, y - 9, 1, 1, 0xffffff);
    }
};

/** 40 x 40, 4 frames each: cook, angler, smith, thrower, bather, lookout, slider. The last row holds puffs of smoke. */
export const folk = sheet(4, 8, 40, 40, (p, frame, kind) =>
{
    const bob = [ 0, -1, 0, 1 ][frame];

    [
        () =>
        {
            //  Roasts a fish, turns it, and is not happy with the result
            penguin(p, 12, 39, { hat: 0xffffff, lean: frame === 1 ? 1 : 0 });
            p.part(INK, (q) => q.line(17, 29, 34, 25 + bob, 1.6, WOOD[3]));
            p.part(INK, (q) => q.ball(34, 24 + bob, 4.6, frame % 2 ? 1.6 : 2.8, RAMP.orange).poly([ [ 30, 24 + bob ], [ 27, 21 + bob ], [ 27, 27 + bob ] ], 0xd4541f));
            p.rect(36, 23 + bob, 1, 1, INK);
        },
        () =>
        {
            //  Waits for a bite. In the last frame there is one
            crate(p, 3, 39, 10);
            penguin(p, 9, 32, { hat: 0x3a8a5c, lean: frame === 3 ? -1 : 0 });
            p.part(INK, (q) => q.line(14, 22, 30, frame === 3 ? 15 : 11, 1.6, WOOD[3]));
            p.line(30, frame === 3 ? 15 : 11, 33, 38, 0.8, 0xecf8ff).rect(32, 34 + (frame === 3 ? 3 : bob), 3, 2, 0xea4a40).rect(32, 33 + (frame === 3 ? 3 : bob), 3, 1, 0xffffff);

            if (frame === 3)
            {
                p.rect(6, 1, 2, 4, 0xffd03a).rect(6, 6, 2, 1, 0xffd03a);
            }
        },
        () =>
        {
            //  Hammers on a bomb, which is a bad idea
            p.part(INK, (q) => q.poly([ [ 22, 28 ], [ 38, 28 ], [ 35, 32 ], [ 33, 33 ], [ 35, 39 ], [ 25, 39 ], [ 27, 33 ], [ 24, 32 ] ], 0x6c7490).rect(22, 28, 16, 1, 0xd4dcf0));
            p.part(INK, (q) => q.ball(30, 23, 5, 4.8, RAMP.iron));
            penguin(p, 10, 39, { hat: 0x74432a, lean: frame === 2 ? 1 : 0 });

            const [ x, y ] = [ [ 15, 9 ], [ 20, 8 ], [ 28, 17 ], [ 22, 11 ] ][frame];

            p.part(INK, (q) => q.line(15, 28, x, y, 1.8, WOOD[3]).rect(x - 4, y - 2, 8, 5, 0xb0b8d0).rect(x - 4, y - 2, 8, 1, 0xffffff));

            if (frame === 2)
            {
                [ [ 35, 14 ], [ 37, 18 ], [ 24, 14 ], [ 33, 11 ] ].forEach(([ sx, sy ]) => p.rect(sx, sy, 2, 1, 0xffd03a));
            }
        },
        () =>
        {
            pup(p, 16, 39, { tail: [ 0, 2, 0, -2 ][frame], open: frame === 2, ears: frame === 2 ? 1 : 0 });

            const [ x, y ] = [ [ 27, 32 ], [ 28, 26 ], [ 36, 20 ], [ 27, 34 ] ][frame];

            p.part(0x2a4a80, (q) => q.ball(x, y, 3, 3, SNOW));
        },
        () =>
        {
            //  Sits in a hot tub made of half a barrel, and has gone very red
            p.part(INK, (q) => q.ball(20, 23 + bob, 6.4, 6, [ 0x9c2436, 0xe06a5c, 0xffa890 ]).poly([ [ 14, 21 + bob ], [ 13, 12 + bob ], [ 19, 17 + bob ] ], 0xe06a5c).poly([ [ 26, 21 + bob ], [ 27, 12 + bob ], [ 21, 17 + bob ] ], 0xc84450).rect(15, 15 + bob, 10, 3, 0xffffff));
            p.rect(16, 22 + bob, 3, 1, INK).rect(21, 22 + bob, 3, 1, INK).rect(19, 25 + bob, 2, 1, INK).rect(18, 27 + bob, 4, 1, 0x7a142e);
            p.part(INK, (q) => { planks(q, 6, 28, 28, 11, 4, true, 0.6); q.rect(6, 31, 28, 2, 0x8c94b8); });
            [ [ 9, 27 ], [ 14, 28 ], [ 26, 28 ], [ 31, 27 ] ].forEach(([ x, y ], i) => p.ball(x, y + ((i + frame) % 2 ? -0.7 : 0.3), 3, 2.2, [ 0xb4dcf4, 0xffffff ]));
        },
        () =>
        {
            //  Looks through a telescope: left, up, right, straight at you
            penguin(p, 20, 39, { hat: 0x2f5fd0 });

            if (frame === 3)
            {
                p.part(INK, (q) => q.ball(23, 19, 4, 4, GOLD).oval(23, 19, 2.6, 2.6, 0xbcecff));
                p.rect(22, 18, 2, 2, INK);
            }
            else
            {
                const y = [ 21, 12, 19 ][frame];

                p.part(INK, (q) => q.line(24, 20, 36, y, 3, GOLD[2]).line(32, 20 + (y - 20) * 0.7, 36, y, 4.4, GOLD[1]));
            }
        },
        () =>
        {
            //  Slides on the belly, with a helmet
            const y = 32 + [ 0, -1, -2, -1 ][frame];

            p.part(INK, (q) => q.poly([ [ 4, y ], [ -1, y - 5 + bob ], [ 1, y + 3 ] ], 0xff9a2a).ball(16, y, 13, 6, RAMP.iron).oval(17, y + 3, 11, 3.4, 0xffffff, true));
            p.part(INK, (q) => q.line(12, y - 2, 5, y - 9 + bob * 2, 3, 0x2e2d50));
            p.part(INK, (q) => q.ball(30, y - 4, 6, 5.6, RAMP.iron).oval(32, y - 3, 3.6, 3.4, 0xffffff, true));
            p.part(INK, (q) => q.ball(29, y - 8, 6.4, 4, [ 0x9c2436, 0xea4a40, 0xffa080 ]).rect(24, y - 7, 11, 1, 0xffd03a));
            p.rect(33, y - 5, 1, 2, INK);
            p.part(INK, (q) => q.poly([ [ 35, y - 4 ], [ 39, y - 2 ], [ 35, y - 1 ] ], 0xff9a2a));
        },
        () =>
        {
            const puff = [ 0x6c8cb4, 0x9cbcdc, 0xcce4f8, 0xf4fbff ];

            [ [ 0, 1, 8 ], [ -7, 3, 5.4 ], [ 7, 2, 6 ], [ -3, -5, 6 ], [ 4, -5, 5 ] ].forEach(([ dx, dy, r ], i) =>
            {
                const a = frame * 1.3 + i;

                p.ball(20 + dx + Math.cos(a) * 1.6, 20 + dy + Math.sin(a) * 1.6, r, r * 0.9, puff);
            });
        }
    ][kind]();
});

/** A snowball which has swallowed half the village, 8 frames for one turn. */
export const avalanche = sheet(8, 1, 72, 72, (p, frame) =>
{
    const turn = frame / 8 * Math.PI * 2;
    const spot = (a, r) => [ 36 + Math.cos(a + turn) * r, 37 + Math.sin(a + turn) * r ];
    const out = (a, r0, r1, width, color) => p.part(INK, (q) => q.line(...spot(a, r0), ...spot(a, r1), width, color));

    //  Whatever sticks out
    out(0.3, 24, 34, 2.4, WOOD[2]);
    out(0.52, 28, 33, 1.6, WOOD[2]);
    out(1.75, 24, 33, 4, 0x2e2d50);
    out(2.05, 24, 33, 4, 0x2e2d50);
    [ 1.75, 2.05 ].forEach((a) => p.part(INK, (q) => q.ball(...spot(a, 33), 3.4, 2.4, RAMP.orange)));
    out(3.6, 24, 34, 6, 0x8ca4c8);
    p.part(INK, (q) => q.ball(...spot(3.6, 33.4), 2.6, 2.6, [ 0xb8dcf4, 0xffffff ]));
    p.part(INK, (q) => q.ball(...spot(5, 29), 6, 6, RAMP.iron));

    p.part(0x24487c, (q) => q.each(5, 6, 67, 68, (x, y, ix, iy) =>
    {
        const [ dx, dy ] = [ x - 36, y - 37 ];
        const r = Math.hypot(dx, dy);
        const a = Math.atan2(dy, dx) - turn;

        if (r > 28.4 + Math.sin(a * 7) * 0.9 + Math.sin(a * 13) * 0.6)
        {
            return null;
        }

        //  The light stays, the lumps turn along
        const lump = Math.sin(Math.cos(a) * r * 0.5) * Math.sin(Math.sin(a) * r * 0.46) + Math.sin(Math.cos(a) * r * 0.21 + 2) * 0.5;

        return tone(SNOW, 0.72 - dx / 90 - dy / 60 - (r / 29) ** 4 * 0.22 + lump * 0.16, ix, iy, 3);
    }));

    p.part(INK, (q) => q.ball(...spot(5, 27), 4.6, 4.6, RAMP.iron));

    //  A carrot, a scarf and a pair of eyes which have seen better days
    const [ ex, ey ] = spot(4.2, 13);
    const [ fx, fy ] = spot(4.85, 13);

    p.part(INK, (q) => q.oval(ex, ey, 4, 4, 0xffffff).oval(fx, fy, 3.2, 3.2, 0xffffff));
    p.rect(ex - 1 + (frame % 3) - 1, ey - 1, 2, 2, INK).rect(fx - 1, fy + (frame % 2) - 1, 2, 2, INK);
    p.part(INK, (q) => q.line(...spot(2.2, 3), ...spot(1.4, 9), 3, 0xff8a2a));
    p.part(INK, (q) => q.line(...spot(0.6, 18), ...spot(1.1, 22), 4, 0xd8431c).line(...spot(1.1, 22), ...spot(1.35, 27), 3, 0xa8243c));
});
