/**
 * The pictures of the intro which are not part of Phil's logo.
 * One pixel here is 2 x 2 on a full HD screen, so 960 x 540 fill it.
 */

/** 4 x 4 Bayer matrix: turns a soft gradient into hard retro pixels. */
const BAYER = [ 0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5 ];

/** True where a surface with this density (0 to 1) has a pixel. */
const dither = (x, y, density) => density > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

/** The palette of the Winterwolf Den, see ASSETS.md. */
const NIGHT = [ 0x0a1230, 0x14244c, 0x2a4a80 ];
const ICE = [ 0x5a9ad8, 0xa8dcf8, 0xecf8ff ];
const LIGHTS = [ 0x2fd8a8, 0x7cf0c0, 0x8a5ce0 ];

const W = 960;
const H = 540;

/** Seeded random numbers, so that every run gives the same files. */
function random (seed)
{
    return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/** Fills a polygon, row by row. Points are [x, y]. */
function polygon (pen, points, color)
{
    const ys = points.map(([ , y ]) => y);

    for (let y = Math.min(...ys); y <= Math.max(...ys); y++)
    {
        const cuts = [];

        points.forEach(([ x1, y1 ], i) =>
        {
            const [ x2, y2 ] = points[(i + 1) % points.length];

            if ((y1 <= y + 0.5) !== (y2 <= y + 0.5))
            {
                cuts.push(x1 + (y + 0.5 - y1) / (y2 - y1) * (x2 - x1));
            }
        });
        cuts.sort((a, b) => a - b);

        for (let i = 0; i + 1 < cuts.length; i += 2)
        {
            const from = Math.round(cuts[i]);

            pen.rect(from, y, Math.max(1, Math.round(cuts[i + 1]) - from), 1, color);
        }
    }
}

/** Night sky with stars. */
function night (pen)
{
    const next = random(7);

    pen.rect(0, 0, W, H, NIGHT[0]);

    for (let y = 135; y < H; y++)
    {
        for (let x = 0; x < W; x++)
        {
            if (dither(x, y, (y - 135) / 285))
            {
                pen.px(x, y, NIGHT[1]);
            }
        }
    }

    //  A faint band of star dust from the lower left to the upper right
    for (let i = 0; i < 520; i++)
    {
        const along = next();
        const across = (next() + next() + next() - 1.5) * 90;

        pen.px(Math.floor(along * W), Math.floor(300 - along * 250 + across), next() < 0.8 ? NIGHT[1] : NIGHT[2]);
    }

    for (let i = 0; i < 230; i++)
    {
        const x = Math.floor(next() * W);
        const y = Math.floor(next() * 345);
        const kind = next();

        if (kind < 0.05)
        {
            //  A sparkling star
            [ [ 1, ICE[1] ], [ 2, ICE[0] ], [ 3, NIGHT[2] ] ].forEach(([ d, color ]) =>
                pen.px(x - d, y, color).px(x + d, y, color).px(x, y - d, color).px(x, y + d, color));
            pen.px(x, y, ICE[2]);
        }
        else if (kind < 0.2)
        {
            pen.rect(x, y, 2, 2, ICE[1]).px(x, y, ICE[2]);
        }
        else
        {
            pen.px(x, y, [ NIGHT[2], ICE[0], ICE[1] ][Math.floor(next() * 3)]);
        }
    }
}

/** Northern lights: curtains with a bright lower edge. Tiles sideways, so that they can drift. */
function aurora (pen)
{
    const turn = (x, times, shift) => Math.sin(x / W * Math.PI * 2 * times + shift);

    [ [ 111, 69, LIGHTS[2], 0 ], [ 144, 78, LIGHTS[0], 1.9 ] ].forEach(([ base, height, color, shift ]) =>
    {
        for (let x = 0; x < W; x++)
        {
            const bottom = Math.round(base + turn(x, 2, shift) * 19 + turn(x, 5, shift * 2) * 7);
            const folds = turn(x, 40, shift) * 0.08 + turn(x, 97, shift * 3) * 0.05;
            const strength = 0.45 + turn(x, 3, shift + 1) * 0.22 + folds;

            for (let i = 0; i < height; i++)
            {
                if (dither(x, bottom - i, strength * (1 - i / height)))
                {
                    pen.px(x, bottom - i, color === LIGHTS[0] && i < 7 ? LIGHTS[1] : color);
                }
            }
        }
    });
}

/** A fir with ragged branches, and snow on them. */
function fir (pen, x, ground, height, color, snow)
{
    const tiers = 5;
    const next = random(x * 31 + height);

    pen.rect(x - 2, ground - 14, 4, 15, NIGHT[0]);

    for (let t = 0; t < tiers; t++)
    {
        const top = ground - 6 - height + Math.round(t * height / tiers * 0.88);
        const depth = Math.round(height / tiers * 1.4);
        const half = height * (0.11 + t * 0.063);

        for (let i = 0; i < depth && top + i < ground - 4; i++)
        {
            //  Needles stick out by a pixel or two
            const w = Math.round(half * i / depth);
            const left = w + (i > 2 ? Math.floor(next() * 3) : 0);
            const right = w + (i > 2 ? Math.floor(next() * 3) : 0);

            pen.rect(x - left, top + i, left + right + 1, 1, color);

            //  The dark below the tier above
            if (snow && t > 0 && i < depth * 0.45)
            {
                const shade = Math.round(w * 0.8);

                pen.rect(x - shade, top + i, shade * 2, 1, NIGHT[0]);
            }

            //  Snow on the side of the moon, in clumps
            if (snow && i > 1)
            {
                const from = Math.round(w * (0.25 + next() * 0.2));

                pen.rect(x + from, top + i, Math.max(1, right - from), 1, i > depth - 4 ? ICE[1] : ICE[0]);

                if (i === depth - 4)
                {
                    pen.rect(x + from + 1, top + i, Math.max(1, Math.round((right - from) * 0.6)), 1, ICE[2]);
                }

                if (next() < 0.35)
                {
                    pen.rect(x - left + 1, top + i, 1 + Math.floor(next() * 3), 1, NIGHT[2]);
                }
            }
        }
    }
}

/** Sits and howls at the moon, 74 x 75, facing left. */
const WOLF = [
    [ 12, 0 ], [ 15, 0 ], [ 18, 1 ], [ 22, 7 ], [ 26, 12 ], [ 30, 14 ], [ 35, 13 ], [ 41, 12 ], [ 38, 16 ], [ 39, 19 ], [ 36, 21 ],
    [ 39, 26 ], [ 42, 29 ], [ 45, 37 ], [ 48, 44 ], [ 52, 53 ], [ 54, 61 ], [ 54, 68 ], [ 61, 68 ], [ 66, 63 ], [ 69, 58 ],
    [ 74, 60 ], [ 73, 66 ], [ 70, 71 ], [ 63, 75 ], [ 15, 75 ], [ 13, 72 ], [ 19, 68 ], [ 20, 61 ], [ 19, 55 ],
    [ 14, 49 ], [ 16, 46 ], [ 12, 42 ], [ 14, 40 ], [ 10, 37 ], [ 13, 33 ], [ 9, 27 ], [ 12, 22 ], [ 8, 15 ], [ 6, 10 ], [ 4, 6 ],
    [ 7, 5 ], [ 11, 9 ], [ 15, 13 ], [ 13, 7 ]
];

/** Everything in front of the sky on the start screen: moon, wolf on a rock, firs and snow. */
function den (pen)
{
    const moon = { x: 780, y: 156, r: 75 };

    //  Glow, disc, craters
    for (let y = -135; y <= 135; y++)
    {
        for (let x = -135; x <= 135; x++)
        {
            if (dither(x + moon.x, y + moon.y, 0.4 * (1 - Math.hypot(x, y) / 135)))
            {
                pen.px(moon.x + x, moon.y + y, NIGHT[2]);
            }
        }
    }

    pen.oval(moon.x, moon.y, moon.r, moon.r, ICE[1]);
    pen.oval(moon.x - 4, moon.y - 4, moon.r - 7, moon.r - 7, ICE[2]);

    //  The edge away from the light is soft
    for (let y = -moon.r; y <= moon.r; y++)
    {
        for (let x = -moon.r; x <= moon.r; x++)
        {
            const edge = Math.hypot(x + 4, y + 4) / (moon.r - 7);

            if (edge < 1 && x + y > 0 && dither(x + moon.x, y + moon.y, (edge - 0.72) * 2.6))
            {
                pen.px(moon.x + x, moon.y + y, ICE[1]);
            }
        }
    }

    [ [ -33, -24, 10 ], [ 21, -39, 7 ], [ -45, 15, 6 ], [ 39, -9, 9 ], [ -8, -50, 4 ], [ 4, -14, 5 ], [ -54, -8, 3 ], [ 52, 14, 4 ] ]
        .forEach(([ x, y, r ]) => pen.oval(moon.x + x, moon.y + y, r, r - 1, ICE[1])
            .oval(moon.x + x + 1, moon.y + y + 1, Math.max(1, r - 3), Math.max(1, r - 4), 0xc8ecfb));

    //  Far woods in two rows
    const next = random(21);

    for (let x = -6; x < W; x += 12 + Math.floor(next() * 12))
    {
        fir(pen, x, 350, 48 + Math.floor(next() * 42), 0x0f1b3e, false);
    }

    for (let x = -10; x < W; x += 15 + Math.floor(next() * 15))
    {
        fir(pen, x, 354, 32 + Math.floor(next() * 36), NIGHT[1], false);
    }

    //  The rock with its cracks, snow on top, and the wolf
    polygon(pen, [ [ 960, 225 ], [ 900, 219 ], [ 840, 215 ], [ 738, 219 ], [ 729, 231 ], [ 741, 240 ], [ 750, 252 ], [ 752, 268 ], [ 762, 285 ], [ 778, 300 ], [ 792, 318 ], [ 796, 345 ], [ 804, 375 ], [ 960, 375 ] ], NIGHT[0]);
    polygon(pen, [ [ 960, 243 ], [ 885, 240 ], [ 840, 258 ], [ 846, 280 ], [ 858, 300 ], [ 874, 330 ], [ 900, 375 ], [ 960, 375 ] ], NIGHT[1]);
    polygon(pen, [ [ 960, 262 ], [ 918, 256 ], [ 896, 268 ], [ 906, 296 ], [ 930, 330 ], [ 960, 352 ] ], 0x1c3462);
    polygon(pen, [ [ 752, 250 ], [ 790, 246 ], [ 802, 262 ], [ 790, 274 ], [ 768, 268 ] ], NIGHT[1]);
    polygon(pen, [ [ 800, 300 ], [ 822, 292 ], [ 832, 318 ], [ 816, 334 ] ], NIGHT[1]);
    polygon(pen, [ [ 960, 219 ], [ 900, 213 ], [ 840, 208 ], [ 738, 213 ], [ 727, 222 ], [ 750, 226 ], [ 772, 222 ], [ 795, 224 ], [ 820, 229 ], [ 849, 226 ], [ 872, 229 ], [ 900, 225 ], [ 930, 231 ], [ 960, 234 ] ], ICE[0]);
    polygon(pen, [ [ 960, 219 ], [ 900, 213 ], [ 840, 208 ], [ 738, 213 ], [ 733, 217 ], [ 780, 217 ], [ 840, 214 ], [ 900, 219 ], [ 960, 225 ] ], ICE[2]);
    [ [ 744, 5 ], [ 757, 9 ], [ 763, 4 ], [ 806, 6 ], [ 818, 11 ], [ 825, 5 ] ].forEach(([ x, length ]) =>
        pen.rect(x, 225, 2, length, ICE[0]).rect(x, 225 + length, 1, 2, ICE[1]));
    polygon(pen.at(746, 138), WOLF, NIGHT[0]);

    //  Moonlight on the wolf's back
    [ [ 40, 27 ], [ 43, 32 ], [ 45, 37 ], [ 47, 42 ], [ 49, 47 ], [ 51, 52 ], [ 52, 56 ] ].forEach(([ x, y ]) =>
        pen.rect(746 + x, 138 + y, 1, 4, NIGHT[2]));

    //  Ground: rolling snow in the blue of the night
    for (let x = 0; x < W; x++)
    {
        const top = Math.round(342 + Math.sin(x / 135) * 7 + Math.sin(x / 55 + 1) * 3);

        for (let y = top; y < H; y++)
        {
            const depth = (y - top) / (H - top);

            //  Drifts: long soft waves in the snow
            const wave = Math.sin(x / 74 + y / 11) * Math.sin(y / 17 - x / 210) * 0.16;

            pen.px(x, y, y < top + 2 ? ICE[1] : dither(x, y, 0.55 - depth * 1.5 + wave) ? ICE[0]
                : dither(x, y, 1.5 - depth * 1.6 + wave) ? NIGHT[2] : NIGHT[1]);
        }
    }

    //  Crystals which glitter
    for (let i = 0; i < 90; i++)
    {
        pen.px(Math.floor(next() * W), Math.floor(356 + next() ** 2 * 170), next() < 0.4 ? ICE[2] : ICE[1]);
    }

    //  Near firs frame the picture
    [ [ 51, 375, 180 ], [ 132, 366, 117 ], [ 6, 393, 138 ], [ 204, 357, 78 ], [ 945, 414, 192 ], [ 828, 378, 96 ] ]
        .forEach(([ x, ground, height ]) => fir(pen, x, ground, height, NIGHT[1], true));
}

/** One print of a paw, white, tinted by the game. */
function paw (pen)
{
    pen.rect(6, 5, 5, 1, 0xffffff).rect(4, 6, 9, 2, 0xffffff).rect(3, 8, 11, 2, 0xffffff).rect(4, 10, 3, 1, 0xffffff).rect(10, 10, 3, 1, 0xffffff);
    [ [ 0, 3 ], [ 4, 0 ], [ 10, 0 ], [ 14, 3 ] ].forEach(([ x, y ]) => pen.rect(x, y + 1, 3, 2, 0xffffff).rect(x + 1, y, 1, 4, 0xffffff));
}

/** The big bomb of the start screen, light from the top left. The fuse is drawn by the game, because it burns down. */
function bomb (pen)
{
    const cx = 72;
    const cy = 66;
    const shades = [ 0x1f1a36, 0x2b2549, 0x393262, 0x4d4583, 0x665ca6 ];

    //  Outline, then a ball whose shades melt into each other
    pen.oval(cx, cy, 40, 40, 0x140f24);

    for (let y = -38; y <= 38; y++)
    {
        for (let x = -38; x <= 38; x++)
        {
            if (Math.hypot(x, y) > 38)
            {
                continue;
            }

            const light = Math.max(0, 1 - Math.hypot(x + 14, y + 14) / 50) * (shades.length - 0.6);
            const shade = Math.min(shades.length - 1, Math.floor(light) + (dither(x + 40, y + 40, light % 1 * 2 - 0.5) ? 1 : 0));

            pen.px(cx + x, cy + y, shades[shade]);
        }
    }

    //  Warm light from below right, as if something was already burning
    for (let a = 0.05; a < 1.45; a += 0.012)
    {
        const strength = Math.sin((a - 0.05) / 1.4 * Math.PI);

        [ [ 37, 0xb5502e ], [ 36, 0x8a3b2e ], [ 35, 0x5c2a3a ], [ 34, 0x43264a ] ].forEach(([ r, color ], i) =>
        {
            if (strength > i * 0.22)
            {
                pen.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r, color);
            }
        });
    }

    //  Hard highlight, and the moon's light along the edge
    pen.oval(cx - 16, cy - 16, 7, 5, 0x8f86d0).oval(cx - 17, cy - 17, 5, 3, 0xb9b4ea);
    pen.rect(cx - 21, cy - 19, 5, 2, 0xffffff).rect(cx - 20, cy - 20, 3, 1, 0xffffff);
    pen.rect(cx - 26, cy - 8, 2, 5, 0x7f78bd).rect(cx - 25, cy - 11, 2, 3, 0x7f78bd);

    //  Snow on its shoulders, lying on the curve of the ball
    const cap = (from, to, thick) =>
    {
        for (let x = from; x <= to; x++)
        {
            const swell = Math.sin((x - from + 1) / (to - from + 2) * Math.PI);
            const top = cy - Math.round(Math.sqrt(40 ** 2 - x ** 2)) - Math.round(swell * 2);
            const height = Math.round(swell * thick + Math.sin(x * 0.9)) + 2;

            pen.rect(cx + x, top, 1, height, ICE[2]).rect(cx + x, top + height, 1, 1, ICE[1]).rect(cx + x, top + height + 1, 1, 1, ICE[0]);
        }
    };

    cap(-34, -15, 6);
    cap(16, 28, 4);

    //  Brass cap with a rim
    pen.rect(cx - 14, 17, 28, 14, 0x2e1a1c);
    pen.rect(cx - 12, 19, 24, 10, 0xa8692a);
    pen.rect(cx - 12, 19, 24, 2, 0xf0bc55);
    pen.rect(cx - 12, 21, 6, 8, 0xd9963c);
    pen.rect(cx - 10, 20, 2, 8, 0xffe0a0);
    pen.rect(cx + 7, 21, 5, 8, 0x6e3f22);
    pen.rect(cx - 12, 26, 24, 1, 0x6e3f22);
    pen.rect(cx - 4, 15, 8, 4, 0x2e1a1c).rect(cx - 2, 16, 4, 2, 0x6e3f22);

    //  It sits in a drift
    pen.oval(cx, 113, 66, 12, ICE[0]);
    pen.oval(cx - 27, 107, 30, 12, ICE[1]).oval(cx + 9, 110, 33, 9, ICE[1]).oval(cx + 36, 108, 22, 10, ICE[1]);
    pen.oval(cx - 30, 105, 23, 9, ICE[2]).oval(cx + 4, 108, 25, 6, ICE[2]).oval(cx + 35, 106, 14, 6, ICE[2]);

    //  The bottom of the drift fades into blue
    for (let y = 108; y < 126; y++)
    {
        for (let x = cx - 58; x < cx + 58; x++)
        {
            const inside = ((x - cx) / 62) ** 2 + ((y - 113) / 11) ** 2 < 1;

            if (inside && dither(x, y, (y - 110) / 12))
            {
                pen.px(x, y, ICE[0]);
            }
        }
    }
}

/** White dithered light, tinted by the game. */
function halo (pen)
{
    const w = 432;
    const h = 288;

    for (let y = 0; y < h; y++)
    {
        for (let x = 0; x < w; x++)
        {
            const d = Math.hypot((x + 0.5 - w / 2) / (w / 2), (y + 0.5 - h / 2) / (h / 2));

            if ((1 - d) * 0.8 > (BAYER[(y % 4) * 4 + (x % 4)] + 1) / 17)
            {
                pen.px(x, y, 0xffffff);
            }
        }
    }
}

/** The burning end of the fuse: 4 frames of 24 x 24. */
function spark (pen)
{
    const long = [ 11, 6, 9, 5 ];
    const slant = [ 3, 8, 5, 6 ];

    for (let f = 0; f < 4; f++)
    {
        const p = pen.at(f * 24, 0);
        const ray = (length, reach, colors) =>
        {
            for (let i = 1; i <= length; i++)
            {
                const color = colors[Math.min(colors.length - 1, Math.floor(i / length * colors.length))];

                reach(i).forEach(([ x, y ]) => p.px(12 + x, 12 + y, color));
            }
        };

        ray(slant[f], (i) => [ [ i, i ], [ -i, i ], [ i, -i ], [ -i, -i ] ], [ 0xffd23e, 0xffa52e, 0xe8432a ]);
        ray(long[f], (i) => [ [ i, 0 ], [ -i, 0 ], [ 0, i ], [ 0, -i ] ], [ 0xffe98a, 0xffd23e, 0xff7a1f ]);
        p.oval(12, 12, 4, 4, 0xffd23e).oval(12, 12, 3, 3, 0xffe98a).rect(10, 11, 4, 3, 0xffffff).rect(11, 10, 2, 5, 0xffffff);
    }
}

export const pictures = {
    'images/intro/bomb.png': { width: 144, height: 132, draw: bomb },
    'images/intro/night.png': { width: W, height: H, draw: night },
    'images/intro/aurora.png': { width: W, height: 180, draw: aurora },
    'images/intro/den.png': { width: W, height: H, draw: den },
    'images/intro/paw.png': { width: 17, height: 11, draw: paw },
    'images/intro/halo.png': { width: 432, height: 288, draw: halo },
    'images/intro/spark.png': { width: 96, height: 24, draw: spark }
};
