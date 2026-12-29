/** The pictures of the intro which are not part of Phil's logo. */

/** 4 x 4 Bayer matrix: turns a soft gradient into hard retro pixels. */
const BAYER = [ 0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5 ];

/** True where a surface with this density (0 to 1) has a pixel. */
const dither = (x, y, density) => density > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

/** The palette of the Winterwolf Den, see ASSETS.md. */
const NIGHT = [ 0x0a1230, 0x14244c, 0x2a4a80 ];
const ICE = [ 0x5a9ad8, 0xa8dcf8, 0xecf8ff ];
const LIGHTS = [ 0x2fd8a8, 0x7cf0c0, 0x8a5ce0 ];

const W = 640;
const H = 360;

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

    for (let y = 90; y < H; y++)
    {
        for (let x = 0; x < W; x++)
        {
            if (dither(x, y, (y - 90) / 190))
            {
                pen.px(x, y, NIGHT[1]);
            }
        }
    }

    for (let i = 0; i < 130; i++)
    {
        const x = Math.floor(next() * W);
        const y = Math.floor(next() * 230);
        const big = next() < 0.08;

        pen.px(x, y, big ? ICE[2] : [ NIGHT[2], ICE[0], ICE[1] ][Math.floor(next() * 3)]);

        if (big)
        {
            pen.px(x - 1, y, ICE[0]).px(x + 1, y, ICE[0]).px(x, y - 1, ICE[0]).px(x, y + 1, ICE[0]);
        }
    }
}

/** Northern lights: curtains with a bright lower edge. Tiles sideways, so that they can drift. */
function aurora (pen)
{
    const turn = (x, times, shift) => Math.sin(x / W * Math.PI * 2 * times + shift);

    [ [ 74, 46, LIGHTS[2], 0 ], [ 96, 52, LIGHTS[0], 1.9 ] ].forEach(([ base, height, color, shift ]) =>
    {
        for (let x = 0; x < W; x++)
        {
            const bottom = Math.round(base + turn(x, 2, shift) * 13 + turn(x, 5, shift * 2) * 5);
            const strength = 0.45 + turn(x, 3, shift + 1) * 0.22 + turn(x, 40, shift) * 0.08;

            for (let i = 0; i < height; i++)
            {
                if (dither(x, bottom - i, strength * (1 - i / height)))
                {
                    pen.px(x, bottom - i, color === LIGHTS[0] && i < 5 ? LIGHTS[1] : color);
                }
            }
        }
    });
}

/** A fir with snow on its branches. */
function fir (pen, x, ground, height, color, snow)
{
    const tiers = 4;

    pen.rect(x - 1, ground - 4, 3, 5, NIGHT[0]);

    for (let t = 0; t < tiers; t++)
    {
        const top = ground - 4 - height + Math.round(t * height / tiers * 0.86);
        const depth = Math.round(height / tiers * 1.4);
        const half = height * (0.12 + t * 0.075);

        for (let i = 0; i < depth && top + i < ground - 3; i++)
        {
            const w = Math.round(half * i / depth);

            pen.rect(x - w, top + i, w * 2 + 1, 1, color);

            //  Snow on the side of the moon
            if (snow && i > 1)
            {
                pen.rect(x + Math.round(w * 0.3), top + i, Math.max(1, Math.round(w * 0.7)), 1, i > depth - 3 ? ICE[1] : ICE[0]);
            }
        }
    }
}

/** Sits and howls at the moon, 49 x 50, facing left. */
const WOLF = [
    [ 8, 0 ], [ 12, 0 ], [ 17, 8 ], [ 20, 9 ], [ 27, 8 ], [ 24, 14 ], [ 27, 19 ], [ 31, 27 ], [ 35, 36 ], [ 36, 45 ],
    [ 41, 45 ], [ 46, 39 ], [ 49, 41 ], [ 47, 47 ], [ 42, 50 ], [ 10, 50 ], [ 9, 48 ], [ 13, 45 ], [ 13, 37 ],
    [ 9, 32 ], [ 11, 29 ], [ 7, 25 ], [ 9, 22 ], [ 6, 18 ], [ 8, 15 ], [ 4, 7 ], [ 3, 4 ], [ 5, 4 ], [ 10, 9 ], [ 8, 3 ]
];

/** Everything in front of the sky on the start screen: moon, wolf on a rock, firs and snow. */
function den (pen)
{
    const moon = { x: 520, y: 104, r: 50 };

    //  Glow, disc, craters
    for (let y = -90; y <= 90; y++)
    {
        for (let x = -90; x <= 90; x++)
        {
            if (dither(x + moon.x, y + moon.y, 0.4 * (1 - Math.hypot(x, y) / 90)))
            {
                pen.px(moon.x + x, moon.y + y, NIGHT[2]);
            }
        }
    }

    pen.oval(moon.x, moon.y, moon.r, moon.r, ICE[1]);
    pen.oval(moon.x - 3, moon.y - 3, moon.r - 5, moon.r - 5, ICE[2]);
    [ [ -22, -16, 7 ], [ 14, -26, 5 ], [ -30, 10, 4 ], [ 26, -6, 6 ] ]
        .forEach(([ x, y, r ]) => pen.oval(moon.x + x, moon.y + y, r, r - 1, ICE[1]));

    //  Far woods
    const next = random(21);

    for (let x = -4; x < W; x += 9 + Math.floor(next() * 9))
    {
        fir(pen, x, 236, 26 + Math.floor(next() * 26), NIGHT[1], false);
    }

    //  The rock, with snow on top, and the wolf
    polygon(pen, [ [ 640, 150 ], [ 600, 146 ], [ 560, 143 ], [ 492, 146 ], [ 486, 154 ], [ 500, 168 ], [ 508, 190 ], [ 528, 212 ], [ 536, 250 ], [ 640, 250 ] ], NIGHT[0]);
    polygon(pen, [ [ 640, 162 ], [ 590, 160 ], [ 560, 172 ], [ 572, 200 ], [ 600, 250 ], [ 640, 250 ] ], NIGHT[1]);
    polygon(pen, [ [ 640, 146 ], [ 600, 142 ], [ 560, 139 ], [ 492, 142 ], [ 485, 148 ], [ 500, 150 ], [ 530, 148 ], [ 566, 151 ], [ 600, 150 ], [ 640, 156 ] ], ICE[0]);
    polygon(pen, [ [ 640, 146 ], [ 600, 142 ], [ 560, 139 ], [ 492, 142 ], [ 490, 144 ], [ 560, 143 ], [ 640, 150 ] ], ICE[2]);
    polygon(pen.at(498, 92), WOLF, NIGHT[0]);

    //  Ground: rolling snow in the blue of the night
    for (let x = 0; x < W; x++)
    {
        const top = Math.round(228 + Math.sin(x / 90) * 5 + Math.sin(x / 37 + 1) * 2);

        for (let y = top; y < H; y++)
        {
            const depth = (y - top) / (H - top);

            pen.px(x, y, y < top + 2 ? ICE[1] : dither(x, y, 0.55 - depth * 1.5) ? ICE[0] : dither(x, y, 1.5 - depth * 1.6) ? NIGHT[2] : NIGHT[1]);
        }
    }

    //  Near firs frame the picture
    [ [ 34, 250, 120 ], [ 88, 244, 78 ], [ 4, 262, 92 ], [ 136, 238, 52 ], [ 630, 276, 128 ], [ 552, 252, 64 ] ]
        .forEach(([ x, ground, height ]) => fir(pen, x, ground, height, NIGHT[1], true));
}

/** One print of a paw, white, tinted by the game. */
function paw (pen)
{
    pen.rect(3, 4, 5, 3, 0xffffff).rect(2, 5, 7, 2, 0xffffff);
    [ [ 0, 2 ], [ 3, 0 ], [ 6, 0 ], [ 9, 2 ] ].forEach(([ x, y ]) => pen.rect(x, y, 2, 2, 0xffffff));
}

/** The big bomb of the start screen, light from the top left. The fuse is drawn by the game, because it burns down. */
function bomb (pen)
{
    const cx = 48;
    const cy = 44;

    //  Outline, then ever smaller and lighter discs which move towards the light
    pen.oval(cx, cy, 27, 27, 0x140f24);
    pen.oval(cx, cy, 25, 25, 0x1f1a36);
    pen.oval(cx - 2, cy - 2, 22, 22, 0x2b2549);
    pen.oval(cx - 5, cy - 5, 16, 16, 0x393262);
    pen.oval(cx - 8, cy - 8, 9, 9, 0x4d4583);

    //  Warm light from below right, as if something was already burning
    for (let a = 0.15; a < 1.35; a += 0.02)
    {
        pen.px(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24, 0x8a3b2e);
        pen.px(cx + Math.cos(a) * 23, cy + Math.sin(a) * 23, 0x5c2a3a);
    }

    //  Hard highlight
    pen.oval(cx - 11, cy - 11, 4, 3, 0xb9b4ea);
    pen.rect(cx - 13, cy - 12, 3, 2, 0xffffff);
    pen.rect(cx - 17, cy - 5, 2, 3, 0x7f78bd);

    //  Snow on its shoulders
    pen.rect(cx - 21, 27, 7, 3, ICE[2]).rect(cx - 18, 24, 7, 4, ICE[2]).rect(cx - 14, 22, 5, 3, ICE[2]).rect(cx - 22, 30, 5, 1, ICE[1]).rect(cx - 15, 28, 3, 1, ICE[1]);
    pen.rect(cx + 11, 22, 5, 3, ICE[1]).rect(cx + 14, 24, 5, 2, ICE[1]);

    //  Brass cap
    pen.rect(cx - 9, 12, 18, 9, 0x2e1a1c);
    pen.rect(cx - 8, 13, 16, 7, 0xa8692a);
    pen.rect(cx - 8, 13, 16, 2, 0xf0bc55);
    pen.rect(cx - 8, 13, 4, 7, 0xd9963c);
    pen.rect(cx + 5, 15, 3, 5, 0x6e3f22);
    pen.rect(cx - 2, 11, 4, 3, 0x2e1a1c);

    //  It sits in a drift
    pen.oval(cx, 75, 44, 8, ICE[0]);
    pen.oval(cx - 18, 71, 20, 8, ICE[1]).oval(cx + 6, 73, 22, 6, ICE[1]).oval(cx + 24, 72, 15, 7, ICE[1]);
    pen.oval(cx - 20, 70, 15, 6, ICE[2]).oval(cx + 3, 72, 16, 4, ICE[2]).oval(cx + 23, 71, 9, 4, ICE[2]);
}

/** White dithered light, tinted by the game. */
function halo (pen)
{
    const w = 288;
    const h = 192;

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

/** The burning end of the fuse: 4 frames of 16 x 16. */
function spark (pen)
{
    const long = [ 7, 4, 6, 3 ];
    const slant = [ 2, 5, 3, 4 ];

    for (let f = 0; f < 4; f++)
    {
        const p = pen.at(f * 16, 0);

        for (let i = 1; i <= long[f]; i++)
        {
            const color = i > long[f] - 2 ? 0xff7a1f : 0xffd23e;

            p.px(8 + i, 8, color).px(8 - i, 8, color).px(8, 8 + i, color).px(8, 8 - i, color);
        }

        for (let i = 1; i <= slant[f]; i++)
        {
            const color = i > slant[f] - 2 ? 0xe8432a : 0xffa52e;

            p.px(8 + i, 8 + i, color).px(8 - i, 8 + i, color).px(8 + i, 8 - i, color).px(8 - i, 8 - i, color);
        }

        p.rect(7, 7, 3, 3, 0xffffff);
    }
}

export const pictures = {
    'images/intro/bomb.png': { width: 96, height: 88, draw: bomb },
    'images/intro/night.png': { width: W, height: H, draw: night },
    'images/intro/aurora.png': { width: W, height: 120, draw: aurora },
    'images/intro/den.png': { width: W, height: H, draw: den },
    'images/intro/paw.png': { width: 11, height: 7, draw: paw },
    'images/intro/halo.png': { width: 288, height: 192, draw: halo },
    'images/intro/spark.png': { width: 64, height: 16, draw: spark }
};
