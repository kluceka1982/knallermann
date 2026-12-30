/** Full screens of 640 x 360: the menu's sky and the match. The world of the Winterwolf Den. */
import { DENSITY, dither, mix, Pixels, random } from './pixels.js';
import { paw, snowOn } from './motifs.js';
import { standingWolf } from './wolf.js';

const W = 640;
const H = 360;

/** Blends through a list of [ position, colour ] stops, in dithered steps. */
export function gradient (stops, t, x, y, steps = 5)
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

/** A large moon with seas, craters and a dithered halo. */
function moon (p)
{
    const [ cx, cy, r ] = [ 560, 88, 62 ];
    const seas = [ [ 540, 66, 17, 12 ], [ 560, 56, 12, 8 ], [ 588, 74, 14, 17 ], [ 598, 100, 11, 13 ], [ 536, 100, 12, 9 ], [ 566, 118, 15, 8 ], [ 578, 52, 9, 6 ] ];
    const next = random(12);
    const craters = Array.from({ length: 26 }, () => [ cx + (next() - 0.5) * 104, cy + (next() - 0.5) * 104, 1.6 + next() * 3.4 ]);

    p.each(cx - 100, 0, W, cy + 100, (x, y, ix, iy) =>
    {
        const d = Math.hypot(x - cx, y - cy);

        if (d > r)
        {
            const halo = (1 - (d - r) / 38) * 0.6;

            return halo > 0 && dither(ix, iy, halo) ? mix(p.get(ix, iy), 0xc4e4ff, d < r + 12 ? 0.42 : 0.28) : null;
        }

        let light = 0.84 - ((x - cx) * 0.3 + (y - cy) * 0.45) / r * 0.34 - (d / r) ** 5 * 0.24;

        for (const [ sx, sy, rx, ry ] of seas)
        {
            const inside = 1 - Math.hypot((x - sx) / rx, (y - sy) / ry) + Math.sin(x * 0.7 + y * 0.3) * 0.08 + Math.sin(y * 0.9) * 0.06;

            light -= Math.max(0, Math.min(0.24, inside * 0.7));
        }

        for (const [ sx, sy, sr ] of craters)
        {
            const c = Math.hypot(x - sx, y - sy) / sr;

            light += c < 0.75 ? -0.1 : c < 1.2 ? ((x - sx) + (y - sy) < 0 ? -0.14 : 0.16) : 0;
        }

        return gradient([ [ 0, 0x7898c4 ], [ 0.4, 0xa4c4e4 ], [ 0.75, 0xdcf0fc ], [ 1, 0xffffff ] ], light, ix, iy, 4);
    });
}

/** The rock on which the wolf stands, with ledges, cracks, snow and icicles. */
function cliff (p)
{
    const rock = new Pixels(W, H);
    const next = random(31);
    const face = (y) => 516 + Math.max(0, y - 162) * 0.42 + Math.sin(y * 0.09) * 7 + Math.sin(y * 0.31) * 3 + (y < 172 ? (172 - y) * -0.6 : 0);
    const top = (x) => 157 + Math.sin(x * 0.05) * 1.6 + Math.max(0, x - 612) * -0.45;
    const slabs = Array.from({ length: 150 }, () => [ 505 + next() * 140, 158 + next() * 200, next() ]);

    //  Every point belongs to the closest slab, which gives edges like split stone
    rock.each(490, 130, W, H, (x, y, ix, iy) =>
    {
        if (y < top(x) || x < face(y))
        {
            return null;
        }

        let [ a, b, own ] = [ Infinity, Infinity, null ];

        for (const slab of slabs)
        {
            const d = Math.hypot((x - slab[0]) * 0.8 + (y - slab[1]) * 0.3, (y - slab[1]) * 0.62);

            if (d < a)
            {
                [ b, a, own ] = [ a, d, slab ];
            }
            else if (d < b)
            {
                b = d;
            }
        }

        const gap = b - a;
        const tilt = ((own[0] - x) * 0.6 + (own[1] - y)) / 22;
        const rim = Math.max(0, 1 - (x - face(y)) / 16) * 0.3;
        const light = 0.26 + own[2] * 0.2 + tilt * 0.3 + rim - (gap < 0.9 ? 0.34 : 0) - Math.max(0, y - 190) / 420;

        return gradient([ [ 0, 0x070c22 ], [ 0.35, 0x122048 ], [ 0.7, 0x2a4474 ], [ 1, 0x6890bc ] ], light, ix, iy, 3);
    });

    //  Snow on top and on the ledges, icicles below the overhang
    for (let i = 0; i < 15; i++)
    {
        const x = 510 + next() * 130;
        const y = 186 + next() * 130;

        for (let dx = -12; dx < 13; dx++)
        {
            const n = Math.round(3.9 * (1 - (dx / 13) ** 2) + next() * 1.2);

            for (let k = 0; k < n; k++)
            {
                const at = [ Math.round(x * DENSITY + dx), Math.round(y * DENSITY + dx * 0.25 + k) ];

                if (rock.get(...at) !== -1)
                {
                    rock.put(...at, k > 1 ? 0x4a74a8 : k ? 0x7cb0dc : 0xb8dcf4);
                }
            }
        }
    }

    snowOn(rock, (x) => 7 + Math.round(Math.sin(x * 0.25) * 2.4 + Math.sin(x * 0.07) * 2.4 + Math.sin(x * 0.9)), [ 0xecf8ff, 0x7cb0dc ]);

    for (let x = 512; x < 640; x += 4 + Math.floor(next() * 5))
    {
        const y = top(x) + 4;

        rock.poly([ [ x - 1.4, y ], [ x + 1.4, y ], [ x, y + 3 + next() * 8 ] ], x % 2 ? 0xbce4fa : 0x7cb0dc);
    }

    p.stamp(rock, 0, 0);
}

/** Night sky with northern lights, and a wolf howling on a cliff before the moon. */
export const titleWith = (wolf) =>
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

    moon(p);
    cliff(p);
    wolf(p, 568, 158);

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

export const title = () => titleWith(standingWolf);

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
