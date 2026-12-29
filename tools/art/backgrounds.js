/** Full screens of 640 x 360: main menu layers, award ceremony, match. The world of the Winterwolf Den. */
import { dither, mix, Pixels, random } from './pixels.js';
import { BOMBS } from './effects.js';
import { fir, howlingWolf, paw, snowOn, wolfHead } from './motifs.js';
import { INK } from './palette.js';
import { THEMES } from './tiles.js';

const W = 640;
const H = 360;

const FIR_FAR = { dark: 0x122c50, light: 0x1c4064, snow: 0x7cb4d8, trunk: 0x14203c };
const FIR_NEAR = { dark: 0x123848, light: 0x1f5a5c, snow: 0xe4f4ff, trunk: 0x3c2430 };

/** Blends through a list of [ position, colour ] stops, in dithered steps. */
function gradient (stops, t, x, y, steps = 5)
{
    let i = 0;

    while (i < stops.length - 2 && t > stops[i + 1][0])
    {
        i++;
    }

    const [ from, a ] = stops[i];
    const [ to, b ] = stops[i + 1];
    const s = Math.max(0, Math.min(1, (t - from) / (to - from))) * steps;
    const band = Math.floor(s);

    return mix(a, b, Math.min(1, (dither(x, y, s - band) ? band + 1 : band) / steps));
}

/** Repeats a drawing to the left and right, so the layer tiles. */
function wrapped (p, x, draw)
{
    [ x - W, x, x + W ].forEach((at) => draw(p.view(at, 0)));
}

/** Breaks a rock face up into slabs: a lit edge above, a shaded side below. */
function rocks (p, x, y, w, h, count, light, dark)
{
    const next = random(count * 7);

    for (let i = 0; i < count; i++)
    {
        const cx = x + next() * w;
        const cy = y + next() * h;
        const a = 6 + next() * 12;
        const b = 4 + next() * 7;

        p.poly([ [ cx - a, cy ], [ cx - a * 0.3, cy - b ], [ cx + a * 0.7, cy - b * 0.7 ], [ cx + a, cy + b * 0.3 ], [ cx + a * 0.2, cy + b ] ], dark, true);
        p.line(cx - a, cy, cx - a * 0.3, cy - b, 1.4, light, true).line(cx - a * 0.3, cy - b, cx + a * 0.7, cy - b * 0.7, 1.4, light, true);
    }
}

/** How brightly the northern lights glow at a point, and how far up the curtain it is. */
function aurora (x, y)
{
    let glow = 0;
    let rise = 0;

    for (const [ base, sway, length, phase, height, power ] of [ [ 168, 24, 210, 0.4, 118, 0.85 ], [ 116, 18, 150, 2.4, 92, 0.6 ], [ 206, 14, 260, 4.1, 70, 0.5 ] ])
    {
        const edge = base + Math.sin(x / length * Math.PI * 2 + phase) * sway + Math.sin(x / length * Math.PI * 5 + phase * 2) * sway * 0.35;
        const up = (edge - y) / height;

        if (up > -0.05 && up < 1)
        {
            //  Bright lower hem, streaks fading upwards
            const streak = 0.72 + Math.sin(x * 0.19 + Math.sin(x * 0.043) * 5) * 0.28;
            const g = (up < 0 ? 1 + up * 20 : (1 - up) ** 1.7) * streak * power;

            if (g > glow)
            {
                glow = g;
                rise = Math.max(0, up);
            }
        }
    }

    return [ glow, rise ];
}

/** Night sky with northern lights, and a wolf howling on a cliff before the moon. */
export const title = () =>
{
    const p = new Pixels(W, H);
    const next = random(4);
    const sky = [ [ 0, 0x070c24 ], [ 0.45, 0x0e1c40 ], [ 0.8, 0x1a3866 ], [ 1, 0x2c5c8c ] ];

    p.each(0, 0, W, H, (x, y, ix, iy) => gradient(sky, y / 300, ix, iy));

    for (let i = 0; i < 150; i++)
    {
        const x = Math.floor(next() * W);
        const y = Math.floor(next() ** 1.4 * 230);

        p.rect(x, y, 1, 1, [ 0x3c5c94, 0x7ca0d4, 0xe4f0ff ][Math.floor(next() * 3)]);

        if (i % 19 === 0)
        {
            p.rect(x - 1, y, 3, 1, 0x7ca0d4).rect(x, y - 1, 1, 3, 0x7ca0d4).rect(x, y, 1, 1, 0xffffff);
        }
    }

    //  Northern lights: green at the hem, violet at the top
    p.each(0, 0, W, 240, (x, y, ix, iy) =>
    {
        const [ glow, rise ] = aurora(x, y);
        const levels = glow * 5;
        const level = Math.floor(levels) + (dither(ix, iy, levels % 1) ? 1 : 0);

        return level ? mix(p.get(ix, iy), rise < 0.3 ? 0x2fd8a8 : rise < 0.62 ? 0x2c94b8 : 0x7a50d0, Math.min(0.66, level * (0.125 + rise * 0.12))) : null;
    });

    //  Moon with a dithered halo
    p.each(450, 0, W, 170, (x, y, ix, iy) =>
    {
        const d = Math.hypot(x - 552, y - 78);

        return d < 62 && dither(ix, iy, (1 - (d - 38) / 24) * 0.45) ? mix(p.get(ix, iy), 0xc4e4ff, 0.4) : null;
    });
    p.ball(552, 78, 39, 39, [ 0xa8c8e8, 0xd0e6f8, 0xeef8ff, 0xffffff ]);
    p.oval(536, 62, 7, 5, 0xc4dcf0, true).oval(566, 58, 5, 4, 0xc4dcf0, true).oval(572, 86, 8, 6, 0xb4d0ea, true).oval(530, 90, 4, 3, 0xc4dcf0, true);

    //  The cliff reaches in from the right
    const cliff = new Pixels(W, H);

    cliff.poly([ [ 640, 132 ], [ 606, 128 ], [ 590, 120 ], [ 556, 118 ], [ 526, 122 ], [ 532, 134 ], [ 548, 146 ], [ 552, 176 ], [ 572, 200 ], [ 578, 250 ], [ 600, 300 ], [ 640, 330 ] ], 0x0c1838);
    rocks(cliff, 520, 118, 120, 210, 26, 0x18305c, 0x132850);
    snowOn(cliff, (x) => 4 + Math.round(Math.sin(x * 0.4) * 1.4), [ 0xecf8ff, 0x7cb0dc ]);
    p.stamp(cliff, 0, 0);
    howlingWolf(p, 553, 120, 1.12, 0x070c24);

    //  Snowfields keep the bottom calm and dark
    p.each(0, 240, W, H, (x, y, ix, iy) =>
    {
        const far = 292 + Math.sin(x / 47) * 6 + Math.sin(x / 19 + 1) * 2;
        const near = 318 + Math.sin(x / 61 + 2) * 8 + Math.sin(x / 23) * 2;

        if (y >= near)
        {
            return y < near + 1 ? 0x6ca4d4 : gradient([ [ 0, 0x24487c ], [ 1, 0x0c1838 ] ], (y - near) / 40, ix, iy);
        }

        return y < far ? null : y < far + 1 ? 0x5a94c4 : 0x1c3a68;
    });

    return p;
};

/** Mountains, fir woods and a village of cabins in the distance. */
export const menuFar = () =>
{
    const p = new Pixels(W, H);
    const next = random(21);

    //  Mountains: lit from the left, snow on their heads
    const peak = (x, h, w, colors) => wrapped(p, x, (q) => q.each(-w, 330 - h, w, H, (px, py) =>
    {
        const down = py - (330 - h);
        const ridge = Math.sin(down * 0.22) * 4;
        const half = down / h * w * (0.92 + Math.sin(down * 0.5) * 0.03);

        if (Math.abs(px) > half)
        {
            return null;
        }

        const lit = px < ridge;
        const snowline = h * 0.36 + Math.abs(((px + 200) % 14) - 7) * 1.6;

        return down < snowline ? (lit ? colors.snow : colors.snowShade) : lit ? colors.lit : colors.shade;
    }));

    const back = { snow: 0xb4d8f0, snowShade: 0x6c9cc8, lit: 0x2c5080, shade: 0x203c68 };
    const front = { snow: 0xd8eefc, snowShade: 0x84b4dc, lit: 0x24426c, shade: 0x182e54 };

    [ [ 60, 118, 88 ], [ 205, 96, 84 ], [ 330, 126, 100 ], [ 470, 104, 86 ], [ 585, 92, 80 ] ].forEach(([ x, h, w ]) => peak(x, h, w, back));
    [ [ 130, 78, 74 ], [ 268, 70, 66 ], [ 405, 84, 78 ], [ 530, 72, 66 ], [ 20, 66, 70 ] ].forEach(([ x, h, w ]) => peak(x, h, w, front));

    //  Snowy ground, then trees in two rows
    p.each(0, 296, W, H, (x, y, ix, iy) =>
    {
        const top = 306 + Math.sin(x / W * Math.PI * 6) * 5 + Math.sin(x / W * Math.PI * 14) * 2;

        return y < top ? null : y < top + 2 ? 0x9ccced : gradient([ [ 0, 0x4478ac ], [ 1, 0x1c3a68 ] ], (y - top) / 46, ix, iy);
    });

    for (let i = 0; i < 34; i++)
    {
        const x = Math.floor(i * W / 34 + next() * 9);
        const h = 24 + next() * 26;

        if (i % 7 !== 3)
        {
            wrapped(p, x, (q) => fir(q, 0, 312 + (i % 3) * 5, h, FIR_FAR));
        }
    }

    //  Cabins with warm windows
    [ [ 78, 0 ], [ 212, 1 ], [ 346, 0 ], [ 478, 1 ], [ 600, 0 ] ].forEach(([ x, kind ]) => wrapped(p, x, (q) =>
    {
        const w = kind ? 34 : 27;

        q.rect(w - 9, 291, 4, 12, 0x3c2838).rect(w - 10, 290, 6, 2, 0xecf8ff);
        q.ball(w - 5, 284, 3, 2.4, [ 0x5a84b4, 0x8cb4d8 ]).ball(w - 1, 278, 4, 3, [ 0x5a84b4, 0x8cb4d8 ]).ball(w + 5, 271, 5, 3.4, [ 0x4c74a4, 0x74a0c8 ]);
        q.rect(0, 308, w, 16, 0x4a2c30).rect(0, 311, w, 1, 0x38202c).rect(0, 315, w, 1, 0x38202c).rect(0, 319, w, 1, 0x38202c);
        q.poly([ [ -4, 309 ], [ w / 2, 293 ], [ w + 4, 309 ] ], 0xecf8ff).poly([ [ w / 2, 293 ], [ w + 4, 309 ], [ w / 2 + 3, 309 ] ], 0x9ccced);
        q.rect(4, 312, 6, 6, 0xffb83a).rect(5, 313, 2, 2, 0xfff0a8).rect(7, 312, 1, 6, 0x7a4420);
        q.rect(w - 11, 312, 6, 12, 0x74432a).rect(w - 7, 317, 1, 1, 0xffd03a);

        if (kind)
        {
            q.rect(14, 312, 6, 6, 0xffb83a).rect(15, 313, 2, 2, 0xfff0a8).rect(17, 312, 1, 6, 0x7a4420);
        }
    }));

    return p;
};

/** The front: the entrance of the den, firs, snowed-in crates and waiting bombs. Lowest 110 px. */
export const menuNear = () =>
{
    const p = new Pixels(W, H);
    const next = random(8);

    const tile = (paint, x, y, shade = 0) =>
    {
        const t = new Pixels(24, 24);

        paint(t);
        t.recolor((c) => mix(c, 0x0c1838, shade));
        [ x - W, x, x + W ].forEach((at) => p.stamp(t, at, y));
    };

    //  Firs behind everything
    [ [ 14, 70 ], [ 40, 54 ], [ 150, 62 ], [ 172, 80 ], [ 196, 58 ], [ 398, 56 ], [ 420, 78 ], [ 446, 62 ], [ 560, 82 ], [ 586, 60 ], [ 612, 74 ] ]
        .forEach(([ x, h ]) => wrapped(p, x, (q) => fir(q, 0, 342, h, FIR_NEAR)));

    //  Snowdrifts
    for (let i = 0; i < 24; i++)
    {
        const x = (i % 12) * (W / 12) + (i < 12 ? 0 : W / 24);

        wrapped(p, x, (q) => q.ball(0, 346, 34, 9 + next() * 7, [ 0x4c84b8, 0x7cb0dc, 0xb4dcf4, 0xecf8ff ]));
    }

    //  The den: a mound of rock and snow with firelight inside
    wrapped(p, 300, (q) =>
    {
        const mound = new Pixels(W, H);
        const m = mound.view(q.ox, 0);

        m.ball(0, 340, 66, 62, [ 0x1c2c50, 0x2a4068, 0x3c5880, 0x54749c ]);
        rocks(m, -64, 280, 128, 60, 18, 0x6484ac, 0x243658);
        snowOn(mound, (x) => 9 + Math.round(Math.sin(x * 0.32) * 2.4 + Math.sin(x * 0.13) * 2), [ 0xecf8ff, 0x7cb0dc ]);
        p.stamp(mound, 0, 0);

        //  Doorway and glow
        q.each(-26, 296, 26, 342, (x, y, ix, iy) =>
        {
            const d = Math.hypot(x / 24, (y - 342) / 40);

            return d > 1 ? null : d > 0.9 ? 0x140c1c : gradient([ [ 0, 0xffe07a ], [ 0.4, 0xff9a2a ], [ 0.75, 0xa83c1c ], [ 1, 0x38141c ] ], Math.hypot(x / 24, (y - 338) / 40), ix, iy);
        });

        //  Somebody is at home
        howlingWolf(q, 2, 342, 0.42, 0x1c0c18);

        //  Sign with a paw, and two lanterns
        q.part(INK, (s) => s.rect(-10, 284, 20, 11, 0x74432a).rect(-10, 284, 20, 1, 0xa56a3a));
        paw(q, -4, 286, 0xffd03a);

        for (const x of [ -36, 31 ])
        {
            q.part(INK, (s) => s.rect(x, 312, 5, 7, 0xffb83a).rect(x + 1, 313, 3, 5, 0xfff0a8).rect(x, 311, 5, 1, 0x74432a));
        }
    });

    //  A campfire with logs to sit on
    wrapped(p, 156, (q) =>
    {
        q.part(INK, (s) => s.rect(-24, 334, 13, 5, 0x74432a).rect(-24, 334, 13, 1, 0xecf8ff).rect(13, 334, 13, 5, 0x74432a).rect(13, 334, 13, 1, 0xecf8ff));
        q.part(INK, (s) => s.line(-7, 339, 6, 335, 3, 0x5c3424).line(-6, 335, 7, 339, 3, 0x74432a));

        for (const [ h, w, color ] of [ [ 21, 7, 0xd8431c ], [ 16, 5.4, 0xff8a2a ], [ 11, 3.8, 0xffd03a ], [ 6, 2, 0xfff6c8 ] ])
        {
            q.each(-8, 336 - h, 8, 337, (x, y) =>
            {
                const up = (337 - y) / h;

                return Math.abs(x + Math.sin(y * 0.5) * 1.6 * up) < w * (1 - up ** 1.6) ? color : null;
            });
        }
    });

    //  A snow wolf, built by the pups
    wrapped(p, 494, (q) =>
    {
        const cold = [ 0x7cb0dc, 0xb8dcf4, 0xecf8ff, 0xffffff ];

        q.part(0x2a4a80, (s) => s.ball(0, 331, 11, 10, cold));
        q.part(0x2a4a80, (s) => s.poly([ [ -8, 312 ], [ -7, 300 ], [ -1, 308 ] ], 0xecf8ff).poly([ [ 1, 308 ], [ 7, 300 ], [ 8, 312 ] ], 0xb8dcf4).ball(0, 314, 8, 7.4, cold));
        q.rect(-4, 312, 2, 2, INK).rect(2, 312, 2, 2, INK).rect(-1, 315, 3, 2, 0xff8a2a).rect(-3, 318, 1, 1, INK).rect(-2, 319, 4, 1, INK).rect(2, 318, 1, 1, INK);
        q.part(INK, (s) => s.rect(-8, 321, 16, 3, 0xd8431c).rect(4, 323, 3, 7, 0xa8243c));
        q.rect(-0.5, 327, 2, 2, INK).rect(-0.5, 332, 2, 2, INK).line(-11, 328, -18, 320, 1.4, 0x5c3424).line(11, 328, 18, 322, 1.4, 0x5c3424);
    });

    [ [ 66, 2, 's' ], [ 91, 1, 's' ], [ 222, 1, 'p' ], [ 372, 1, 'p' ], [ 526, 2, 's' ], [ 551, 1, 'p' ] ].forEach(([ x, n, kind ]) =>
    {
        for (let i = 0; i < n; i++)
        {
            tile(kind === 's' ? THEMES.garden.soft : THEMES.garden.pillar, x, 317 - i * 24, 0.16);
        }
    });

    //  Snow on the ground, with tracks of the pack
    p.each(0, 336, W, H, (x, y, ix, iy) =>
    {
        const top = 339 + Math.sin(x / W * Math.PI * 16) * 1.2;

        return y < top ? null : y < top + 3 ? 0xffffff : gradient([ [ 0, 0xd4ecfc ], [ 0.5, 0x8cbce4 ], [ 1, 0x4c84b8 ] ], (y - top) / 22, ix, iy);
    });

    for (let i = 0; i < 20; i++)
    {
        paw(p, i * 32 + 6, 347 + (i % 2) * 5, 0x74a8d4);
    }

    //  Bombs wait in the snow, one of each kind
    [ [ 122, 0 ], [ 246, 1 ], [ 346, 2 ], [ 452, 3 ] ].forEach(([ x, id ]) => tile((t) => BOMBS[id](t, 1), x, 319, 0));

    return p;
};

/** The great hall of the den: timber, banners, two hearths and a glossy floor. */
export const ceremony = () =>
{
    const p = new Pixels(W, H);

    p.each(0, 0, W, H, (x, y, ix, iy) =>
    {
        //  Firelight from both hearths, a cool gleam in the middle
        const fire = Math.max(0, 1 - Math.hypot((x - 76) / 170, (y - 240) / 130)) + Math.max(0, 1 - Math.hypot((x - 564) / 170, (y - 240) / 130));

        if (y >= 270)
        {
            const depth = (y - 270) / 90;
            const at = (x - 320) / (30 + depth * 36) + 100;
            const seam = at % 1 < 0.05;
            const spot = Math.max(0, 1 - Math.hypot((x - 320) / 230, (y - 300) / 60));

            return y < 272 ? 0xd49c5c : seam ? 0x24101c : gradient([ [ 0, 0x3c1c20 ], [ 0.5, 0x74432a ], [ 1, 0xc88448 ] ], Math.max(fire * 0.8, spot * 0.8) + (Math.floor(at) % 2 ? 0.07 : 0), ix, iy);
        }

        //  Log wall
        const log = y % 18;
        const round = log < 2 ? -0.22 : log < 7 ? 0.1 : log > 15 ? -0.16 : 0;

        return gradient([ [ 0, 0x1c1024 ], [ 0.4, 0x4a2828 ], [ 1, 0xb06a38 ] ], 0.24 + round + fire * 0.55, ix, iy);
    });

    //  A round window: snow and northern lights
    p.oval(320, 124, 68, 68, 0x24101c).oval(320, 124, 65, 65, 0x8a5430).oval(320, 124, 58, 58, 0x24101c);
    p.each(264, 68, 376, 180, (x, y, ix, iy) =>
    {
        if (Math.hypot(x - 320, y - 124) > 55.5)
        {
            return null;
        }

        const [ glow, rise ] = aurora(x * 1.4, y + 32);
        const night = gradient([ [ 0, 0x0a1230 ], [ 1, 0x2a4a80 ] ], (y - 68) / 112, ix, iy);

        return dither(ix, iy, glow * 1.1) ? mix(night, rise < 0.35 ? 0x2fd8a8 : 0x8a5ce0, 0.55) : night;
    });
    p.each(264, 150, 376, 180, (x, y) => (Math.hypot(x - 320, y - 124) < 55.5 && y > 164 + Math.sin(x / 13) * 3 ? 0xb4dcf4 : null));
    p.rect(318, 68, 4, 112, 0x5c3424).rect(264, 122, 112, 4, 0x5c3424).rect(318, 68, 1, 112, 0x8a5430).rect(264, 122, 112, 1, 0x8a5430);

    //  Banners of the pack
    [ [ 196, 0xb82a3e, 0x7a1c3a ], [ 444, 0x2f5fd0, 0x1f3a93 ] ].forEach(([ x, color, dark ]) =>
    {
        p.part(0x1c1024, (q) =>
        {
            q.poly([ [ x - 22, 56 ], [ x + 22, 56 ], [ x + 22, 142 ], [ x, 128 ], [ x - 22, 142 ] ], color).rect(x + 16, 56, 6, 80, dark, true);
            q.rect(x - 22, 60, 44, 2, 0xffd03a).rect(x - 26, 54, 52, 3, 0x8a5430);
        });

        //  The badge in double size
        const badge = p.view(x - 11, 78, 2);

        wolfHead(badge, 0, 0, { fur: 0xecf8ff, soft: 0xa8c8e8, eye: 0xff8a2a, nose: 0x1c1024 });
    });

    //  Hearths
    for (const x of [ 76, 564 ])
    {
        p.part(0x1c1024, (q) =>
        {
            q.each(x - 44, 176, x + 44, 272, (px, py) =>
            {
                const row = Math.floor(py / 12);
                const joint = py % 12 < 1 || (px + (row % 2) * 10) % 20 < 1;

                return joint ? 0x3c3448 : (row * 7 + Math.floor((px + (row % 2) * 10) / 20) * 5) % 3 ? 0x6c6480 : 0x7c7490;
            });
            q.rect(x - 50, 170, 100, 7, 0x8a5430).rect(x - 50, 170, 100, 2, 0xc88448);
        });
        p.each(x - 28, 200, x + 28, 271, (px, py) => (py > 228 || Math.hypot((px - x) / 28, (py - 228) / 26) < 1 ? 0x1c0c14 : null));

        const blaze = (scale, color) => p.each(x - 26, 200, x + 26, 266, (px, py) =>
        {
            const up = (264 - py) / (46 * scale);
            const half = 22 * scale * (1 - up ** 1.5) * (0.85 + Math.sin(px * 0.7 + py * 0.25) * 0.2);

            return up >= 0 && up < 1 && Math.abs(px - x + Math.sin(py * 0.2) * 3) < half ? color : null;
        });

        blaze(1, 0xd8431c);
        blaze(0.78, 0xff8a2a);
        blaze(0.55, 0xffd03a);
        blaze(0.3, 0xfff6c8);
        p.part(0x1c0c14, (q) => q.line(x - 18, 266, x + 14, 262, 5, 0x74432a).line(x - 14, 262, x + 18, 266, 5, 0x8a5430));

        //  Stockings of the pack, and holly on the shelf
        [ 0x4f8df5, 0xea4a40, 0x5fd45f, 0xffd03a ].forEach((color, i) =>
        {
            const sx = x - 38 + i * 23;

            p.part(0x1c1024, (q) => q.rect(sx, 178, 6, 9, color).rect(sx, 185, 9, 4, color).rect(sx, 178, 6, 3, 0xffffff));
        });

        for (let i = 0; i < 24; i++)
        {
            p.rect(x - 49 + i * 4, 169 + (i % 2), 4, 2, i % 2 ? 0x1f5a5c : 0x2c7a5c).rect(x - 48 + i * 4, 171, 1, 1, i % 4 === 0 ? 0xf05048 : 0x1f5a5c);
        }

        //  Candles on the shelf
        for (const cx of [ x - 38, x - 28, x + 32 ])
        {
            p.rect(cx, 162, 3, 8, 0xf0e4d0).rect(cx + 1, 158, 1, 3, 0xffd03a).rect(cx + 1, 160, 1, 1, 0xff8a2a);
        }
    }

    //  Shelves with cups, books and jars from earlier hunts
    for (const [ x, y ] of [ [ 34, 96 ], [ 86, 124 ], [ 522, 124 ], [ 556, 96 ] ])
    {
        p.part(0x1c1024, (q) => q.rect(x, y, 50, 4, 0x8a5430).rect(x, y, 50, 1, 0xc88448));

        for (let i = 0; i < 5; i++)
        {
            const kind = (i * 3 + x) % 4;
            const at = x + 3 + i * 9;

            p.part(0x1c1024, (q) =>
            {
                if (kind === 0)
                {
                    q.rect(at, y - 9, 6, 4, 0xffd03a).rect(at + 2, y - 5, 2, 3, 0xd08422).rect(at + 1, y - 2, 4, 1, 0xd08422).rect(at, y - 9, 2, 3, 0xfff4b0);
                }
                else if (kind === 1)
                {
                    q.rect(at, y - 10, 3, 9, 0xb82a3e).rect(at + 3, y - 9, 3, 8, 0x2f5fd0).rect(at, y - 8, 3, 1, 0xffd03a);
                }
                else if (kind === 2)
                {
                    q.rect(at, y - 7, 6, 6, 0x3c9c90).rect(at + 1, y - 9, 4, 2, 0xa56a3a).rect(at + 1, y - 6, 1, 4, 0xa8f0d8);
                }
                else
                {
                    q.ball(at + 3, y - 4, 3.4, 3.4, [ 0x1c1a34, 0x2e2d50, 0x4c5080, 0x98a2d0 ]).rect(at + 4, y - 9, 1, 2, 0xd49c5c);
                }
            });
        }
    }

    //  Roof beam with fairy lights. Kept dark, because the headline sits on it
    p.rect(0, 0, W, 44, 0x24141c).rect(0, 2, W, 1, 0x4a2828).rect(0, 38, W, 5, 0x5c3424).rect(0, 38, W, 1, 0x8a5430).rect(0, 43, W, 1, 0x140a14);

    for (let i = 0; i < 40; i++)
    {
        const x = i * 16 + 8;
        const y = 45 + Math.sin((i % 8 + 0.5) / 8 * Math.PI) * 8;

        p.rect(x - 8, y, 16, 1, 0x1c3c38).rect(x - 1, y + 1, 3, 3, [ 0xffd03a, 0x7cf0c0, 0xff6a5a, 0xa8dcf8 ][i % 4]).rect(x - 1, y + 1, 1, 1, 0xffffff);
    }

    //  Rug under the podium
    p.each(150, 286, 490, 340, (x, y) =>
    {
        const inside = (inset) => Math.hypot((x - 320) / (168 - inset * 1.6), (y - 312) / (26 - inset)) < 1;

        return !inside(0) ? null : !inside(1) ? 0x1c1024 : !inside(3) ? 0xffd03a : !inside(4) ? 0x5c1030 : inside(6) && !inside(7) ? 0xd8584c : Math.floor(y) % 2 ? 0xa02840 : 0x982440;
    });

    //  Fringe at both ends, and paws woven along the front
    for (let i = -6; i <= 6; i++)
    {
        const reach = Math.sqrt(1 - (i * 2 / 26) ** 2) * 168;

        p.rect(320 - reach - 4, 312 + i * 2, 4, 1, 0xffe08a).rect(320 + reach, 312 + i * 2, 4, 1, 0xffe08a);
    }

    for (let i = -4; i <= 4; i++)
    {
        paw(p, 316 + i * 30, 324 - Math.round(i * i * 0.55), 0xc84450);
    }

    return p;
};

/** Behind the arena. Quiet, with a snowed-in frame around the playing field at 116, 40. */
export const match = () =>
{
    const p = new Pixels(W, H);

    p.each(0, 0, W, H, (x, y, ix, iy) => gradient([ [ 0, 0x1c3a68 ], [ 0.6, 0x102048 ], [ 1, 0x0a1230 ] ], y / H, ix, iy));

    //  Tracks across the night, barely visible
    for (let y = 6, row = 0; y < H; y += 26, row++)
    {
        for (let x = (row % 2) * 20 + 4; x < W; x += 40)
        {
            paw(p, x, y, mix(0x24487c, 0x10204a, y / H));
        }
    }

    p.each(100, 24, 540, H, (x, y, ix, iy) =>
    {
        const d = Math.max(116 - x, x - 524, 40 - y, y - 352);

        return d > 0 && d < 14 && dither(ix, iy, (1 - d / 14) * 0.8) ? 0x070c24 : null;
    });
    p.rect(112, 36, 416, 320, 0x070c24).rect(113, 37, 414, 318, 0xa56a3a).rect(114, 38, 413, 317, 0x74432a).rect(115, 39, 410, 314, 0x070c24);

    //  Snow along the top beam
    for (let x = 111; x < 529; x++)
    {
        const n = 3 + Math.round(Math.sin(x * 0.17) * 1.2 + Math.sin(x * 0.41));

        p.rect(x, 37 - n, 1, n, 0xffffff).rect(x, 37, 1, 1, 0xa8dcf8);
    }

    for (const [ x, y ] of [ [ 110, 351 ], [ 524, 351 ] ])
    {
        p.rect(x, y, 6, 6, 0x070c24).rect(x + 1, y + 1, 4, 4, 0xffd03a).rect(x + 1, y + 1, 2, 2, 0xfff294);
    }

    return p;
};
