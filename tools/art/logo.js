/** The title lettering: heavy blocks of glowing metal, snowed in, with a lit fuse. */
import { DENSITY, dither, mix, Pixels } from './pixels.js';

/** The size in pixels. All distances below count pixels, except where the fuse is drawn. */
const W = 480;
const H = 144;

/** Letters as solid shapes in a box 40 units high. `cut` shapes are holes. */
const GLYPHS = {
    K: { w: 25, solid: [ [ [ 0, 0 ], [ 9, 0 ], [ 9, 40 ], [ 0, 40 ] ], [ [ 8, 17 ], [ 15, 0 ], [ 25, 0 ], [ 16.5, 19 ], [ 25, 40 ], [ 15, 40 ], [ 8, 25 ] ] ] },
    N: { w: 25, solid: [ [ [ 0, 0 ], [ 9, 0 ], [ 9, 40 ], [ 0, 40 ] ], [ [ 16, 0 ], [ 25, 0 ], [ 25, 40 ], [ 16, 40 ] ], [ [ 0, 0 ], [ 9, 0 ], [ 25, 40 ], [ 16, 40 ] ] ] },
    A: { w: 26, solid: [ [ [ 7, 0 ], [ 19, 0 ], [ 26, 40 ], [ 17, 40 ], [ 16, 33 ], [ 10, 33 ], [ 9, 40 ], [ 0, 40 ] ] ], cut: [ [ [ 12.2, 10 ], [ 13.8, 10 ], [ 15.6, 25 ], [ 10.4, 25 ] ] ] },
    L: { w: 19, solid: [ [ [ 0, 0 ], [ 9, 0 ], [ 9, 31 ], [ 19, 31 ], [ 19, 40 ], [ 0, 40 ] ] ] },
    E: { w: 20, solid: [ [ [ 0, 0 ], [ 20, 0 ], [ 20, 9 ], [ 9, 9 ], [ 9, 16 ], [ 17, 16 ], [ 17, 24 ], [ 9, 24 ], [ 9, 31 ], [ 20, 31 ], [ 20, 40 ], [ 0, 40 ] ] ] },
    R: { w: 25, solid: [ [ [ 0, 0 ], [ 20, 0 ], [ 25, 5 ], [ 25, 19 ], [ 20.5, 23.5 ], [ 25, 40 ], [ 15.5, 40 ], [ 11.5, 25 ], [ 9, 25 ], [ 9, 40 ], [ 0, 40 ] ] ], cut: [ [ [ 9, 8.5 ], [ 16, 8.5 ], [ 16, 16.5 ], [ 9, 16.5 ] ] ] },
    M: { w: 31, solid: [ [ [ 0, 0 ], [ 9, 0 ], [ 9, 40 ], [ 0, 40 ] ], [ [ 22, 0 ], [ 31, 0 ], [ 31, 40 ], [ 22, 40 ] ], [ [ 0, 0 ], [ 9, 0 ], [ 15.5, 15 ], [ 22, 0 ], [ 31, 0 ], [ 31, 10 ], [ 15.5, 34 ], [ 0, 10 ] ] ] }
};

const inPolygon = (points, x, y) =>
{
    let inside = false;

    for (let i = 0, j = points.length - 1; i < points.length; j = i++)
    {
        const [ xi, yi ] = points[i];
        const [ xj, yj ] = points[j];

        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi)
        {
            inside = !inside;
        }
    }

    return inside;
};

/** Chrome in fire colours: bright sky, dark horizon, glowing ground. */
const FACE = [ [ 0, 0xfffbd8 ], [ 0.16, 0xffeb7a ], [ 0.34, 0xffc22e ], [ 0.5, 0xff8f1f ], [ 0.52, 0x8e1a2c ], [ 0.62, 0xc22f22 ], [ 0.8, 0xf5641e ], [ 1, 0xffb63c ] ];

function faceColor (t, x, y)
{
    let i = 0;

    while (i < FACE.length - 2 && t > FACE[i + 1][0])
    {
        i++;
    }

    const steps = 4;
    const s = (t - FACE[i][0]) / (FACE[i + 1][0] - FACE[i][0]) * steps;
    const band = Math.floor(s);

    return mix(FACE[i][1], FACE[i + 1][1], Math.min(1, (dither(x, y, s - band) ? band + 1 : band) / steps));
}

export const logo = () =>
{
    const p = new Pixels(320, 96);
    const word = [ ...'KNALLERMANN' ];
    const gap = 2.6;
    const total = word.reduce((sum, c) => sum + GLYPHS[c].w, 0) + gap * (word.length - 1);
    const scale = 454 / total;

    //  The word bulges at both ends, as if it were blown towards the viewer
    const top = (x) => 37.5 - ((x - 240) / 240) ** 2 * 19.5;
    const bottom = (x) => 103.5 + ((x - 240) / 240) ** 2 * 10.5;

    //  Which letter covers a pixel, and how far down the letter it is
    const owner = new Int8Array(W * H).fill(-1);
    const depth = new Float32Array(W * H);
    let left = 240 - total * scale / 2;

    word.forEach((char, n) =>
    {
        const { w, solid, cut = [] } = GLYPHS[char];

        for (let y = 0; y < H; y++)
        {
            for (let x = Math.floor(left); x <= left + w * scale; x++)
            {
                const u = (x + 0.5 - left) / scale;
                const v = (y + 0.5 - top(x + 0.5)) / (bottom(x + 0.5) - top(x + 0.5));

                if (solid.some((shape) => inPolygon(shape, u, v * 40)) && !cut.some((shape) => inPolygon(shape, u, v * 40)))
                {
                    owner[y * W + x] = n;
                    depth[y * W + x] = v;
                }
            }
        }

        left += (w + gap) * scale;
    });

    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : owner[y * W + x]);
    const near = (x, y, r) =>
    {
        for (let dy = -r; dy <= r; dy++)
        {
            for (let dx = -r; dx <= r; dx++)
            {
                if (dx * dx + dy * dy <= r * r + 1 && at(x + dx, y + dy) >= 0)
                {
                    return true;
                }
            }
        }

        return false;
    };

    const DEEP = 12;
    const all = (paint) => p.each(0, 0, W / DENSITY, H / DENSITY, (_x, _y, x, y) => paint(x, y));

    //  Rim of ice around everything, then the dark outline, then the sides of the blocks
    for (const [ r, color ] of [ [ 5, 0x3c70b4 ], [ 4, 0xa8dcf8 ], [ 3, 0x12082a ] ])
    {
        all((x, y) =>
        {
            for (let d = 0; d <= DEEP; d++)
            {
                if (near(x, y - d, r))
                {
                    return color;
                }
            }

            return null;
        });
    }

    all((x, y) =>
    {
        for (let d = 1; d <= DEEP; d++)
        {
            if (at(x, y - d) >= 0)
            {
                //  Lit where a side turns to the left, glowing towards the lower edge
                const edge = at(x - 1, y - d) < 0;

                return d < 2 ? 0x4a0c30 : edge ? 0xe85a40 : d === DEEP ? 0xe0503c : mix(mix(0x5c1034, 0xb83040, (d - 2) / (DEEP - 2)), 0x2a0820, dither(x, y, 0.3 - d / DEEP * 0.3) ? 0.5 : 0);
            }
        }

        return null;
    });

    //  Faces with a chiselled edge three pixels wide
    all((x, y) =>
    {
        const n = at(x, y);

        if (n < 0)
        {
            return null;
        }

        const open = (dx, dy) => at(x + dx, y + dy) !== n;
        const c = faceColor(depth[y * W + x], x, y);

        if (open(0, -1) || open(-1, 0))
        {
            return mix(c, 0xffffff, 0.85);
        }

        if (open(0, 1) || open(1, 0))
        {
            return mix(c, 0x5a0c28, 0.7);
        }

        if (open(0, -2) || open(-2, 0))
        {
            return mix(c, 0xffffff, 0.4);
        }

        if (open(0, 2) || open(2, 0))
        {
            return mix(c, 0x7a1428, 0.45);
        }

        if (open(0, -3) || open(-3, 0))
        {
            return mix(c, 0xffffff, 0.18);
        }

        //  Scratches and pits in the metal
        const pit = ((x * 73856093 ^ y * 19349663) >>> 0) % 97;

        return open(0, 3) || open(3, 0) ? mix(c, 0x7a1428, 0.2) : pit === 0 ? mix(c, 0x7a1428, 0.35) : pit === 1 ? mix(c, 0xffffff, 0.35) : c;
    });

    //  A streak of reflected light across the upper half
    all((x, y) =>
    {
        const v = at(x, y) < 0 ? 1 : depth[y * W + x];
        const s = (x + y * 0.6) % 111;

        return v > 0.08 && v < 0.5 && (s < 7 || (s > 11 && s < 14)) ? mix(p.get(x, y), 0xffffff, 0.5) : null;
    });

    //  Snow drifts on the shoulders of each letter: rounded heaps with a blue underside
    word.forEach((_, n) =>
    {
        for (let x = 0; x < W; x++)
        {
            for (let y = 1; y < H; y++)
            {
                if (at(x, y) !== n || at(x, y - 1) === n || depth[y * W + x] > 0.2)
                {
                    continue;
                }

                //  Thinner towards the ends of the ledge
                let l = 0;
                let r = 0;

                while (l < 13 && at(x - l - 1, y) === n) { l++; }
                while (r < 13 && at(x + r + 1, y) === n) { r++; }

                const swell = Math.min(1, (Math.min(l, r) + 1) / 6);
                const up = Math.round(swell * (3.6 + Math.sin(x * 0.33 + n) * 1.2 + Math.sin(x * 0.9) * 0.5));
                const down = Math.round(1.5 + swell * (3.4 + Math.sin(x * 0.53 + n * 2) * 2.4 + Math.sin(x * 0.21) * 1.2));

                p.put(x, y - up - 1, 0x12082a);

                for (let i = -up; i < down; i++)
                {
                    p.put(x, y + i, i === down - 1 ? 0x5c98d4 : i === down - 2 ? 0x9cccf0 : i === down - 3 ? 0xd0eafc : i < -up + 2 ? 0xffffff : (x * 7 + i * 13) % 11 === 0 ? 0xdceefa : 0xf4fbff);
                }
            }
        }
    });

    //  Icicles: wide at the root, thin at the tip
    const hang = (x, length) =>
    {
        let y = H - 1;

        while (y > 0 && p.get(x, y) === -1)
        {
            y--;
        }

        for (let i = 0; i < length && y + i < H; i++)
        {
            const t = i / length;

            if (t < 0.6)
            {
                p.put(x - 1, y + i, 0xf4fdff);
                p.put(x + 1, y + i, t < 0.3 ? 0x8cc4ec : 0x5a9ad8);
                t < 0.25 && p.put(x + 2, y + i, 0x5a9ad8);
            }

            p.put(x, y + i, t < 0.75 ? 0xa8dcf8 : 0xffffff);
        }
    };

    [ [ 14, 9 ], [ 22, 6 ], [ 47, 8 ], [ 68, 6 ], [ 84, 9 ], [ 113, 7 ], [ 121, 10 ], [ 142, 8 ], [ 164, 9 ], [ 171, 6 ], [ 196, 9 ], [ 219, 7 ], [ 236, 9 ], [ 262, 7 ], [ 287, 9 ], [ 306, 7 ] ]
        .forEach(([ x, length ]) => hang(Math.round(x * 1.5), Math.round(length * 1.6)));
    [ 33, 58, 101, 132, 153, 183, 208, 228, 250, 275, 296 ].forEach((x, i) => hang(Math.round(x * 1.5), 5 + i % 4 * 2));

    //  Glints
    for (const [ x, y, r ] of [ [ 13, 21, 3 ], [ 118, 33, 2 ], [ 207, 32, 3 ], [ 262, 31, 2 ] ])
    {
        p.dot(x - r, y, r * 3 + 1, 1, 0xffffff).dot(x, y - r, 1, r * 3 + 1, 0xffffff).dot(x - 0.67, y - 0.67, 3, 3, 0xffffff);
    }

    //  The fuse curls out of the last letter
    p.part(0x12082a, (q) => q.line(299, 11, 301, 5, 2.6, 0x8a5430).line(301, 5, 308, 4, 2.6, 0xd49c5c).line(299.4, 9.6, 300.6, 6, 0.7, 0xd49c5c).line(302, 4.4, 307, 3.6, 0.7, 0xffe0a8));
    p.poly(Array.from({ length: 16 }, (_, i) =>
    {
        const a = i / 16 * Math.PI * 2 + 0.2;
        const r = i % 2 ? 3.4 : i % 4 ? 6 : 9;

        return [ 310.5 + Math.cos(a) * r, 7.5 + Math.sin(a) * r ];
    }), 0xff8a2a);
    p.oval(310.5, 7.5, 4.4, 4.4, 0xffd03a).oval(310.5, 7.5, 2.6, 2.6, 0xffffff);

    return p;
};
