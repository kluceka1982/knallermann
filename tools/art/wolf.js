/**
 * The howling wolf before the moon. Not made of flat shapes like the small signs in motifs.js:
 * the body is modelled from tapered limbs with a depth, fur strands break up its surface and its
 * outline, and the moon behind it lights the edges.
 *
 * All poses look to the left. (0, 0) is the ground below the middle of the body.
 */
import { dither, mix } from './pixels.js';

/** From the shadow to the edge which catches the moon. */
const COAT = [ 0x070b1e, 0x0f1836, 0x1a2850, 0x2a3e70, 0x43608f, 0x6c8db8, 0xa2c4e4, 0xe0f3ff ];

const hash = (x, y) =>
{
    const n = Math.imul(x * 374761393 + y * 668265263 ^ 0x5bf03635, 1274126177);

    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

/** Smooth noise from 0 to 1. */
const noise = (x, y) =>
{
    const [ ix, iy ] = [ Math.floor(x), Math.floor(y) ];
    const [ u, v ] = [ x - ix, y - iy ].map((t) => t * t * (3 - 2 * t));

    return (hash(ix, iy) * (1 - u) + hash(ix + 1, iy) * u) * (1 - v) + (hash(ix, iy + 1) * (1 - u) + hash(ix + 1, iy + 1) * u) * v;
};

/**
 * One limb: [ x, y, radius ] at both ends, z towards the viewer, tone for lighter or darker
 * fur, fur for the length of the strands. They lie from the first end to the second,
 * or along lie.
 */
const limb = (a, b, { z = 0, tone = 0, fur = 3, lie = null } = {}) =>
{
    const [ dx, dy ] = lie ?? [ b[0] - a[0], b[1] - a[1] ];
    const length = Math.hypot(dx, dy) || 1;

    return { a, b, z, tone, fur, lie: [ dx / length, dy / length ] };
};

function surface ({ a, b, z }, x, y)
{
    const [ dx, dy ] = [ b[0] - a[0], b[1] - a[1] ];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    const r = a[2] + (b[2] - a[2]) * t;
    const d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);

    return d < r ? z + Math.sqrt(r * r - d * d) : -Infinity;
}

/** Paints limbs which grow together. scale changes the size of the body, never that of the strands. */
function flesh (p, x0, y0, scale, limbs, { shade = 0, rim = 1 } = {})
{
    const height = (x, y) =>
    {
        let sum = 0;
        let top = -Infinity;

        for (const one of limbs)
        {
            const h = surface(one, x, y);

            if (h > -Infinity)
            {
                sum += Math.exp(h * 0.55);
                top = Math.max(top, h);
            }
        }

        return top === -Infinity ? top : Math.log(sum) / 0.55;
    };

    const xs = limbs.flatMap(({ a, b }) => [ a[0] - a[2], b[0] - b[2], a[0] + a[2], b[0] + b[2] ]);
    const ys = limbs.flatMap(({ a, b }) => [ a[1] - a[2], b[1] - b[2], a[1] + a[2], b[1] + b[2] ]);
    const v = p.view(x0, y0, scale);

    v.each(Math.min(...xs) - 6, Math.min(...ys) - 6, Math.max(...xs) + 6, Math.max(...ys) + 6, (x, y, ix, iy) =>
    {
        //  The limb which lies closest decides about the fur here
        let near = null;
        let best = Infinity;

        for (const one of limbs)
        {
            const [ dx, dy ] = [ one.b[0] - one.a[0], one.b[1] - one.a[1] ];
            const t = Math.max(0, Math.min(1, ((x - one.a[0]) * dx + (y - one.a[1]) * dy) / (dx * dx + dy * dy || 1)));
            const d = Math.hypot(x - one.a[0] - dx * t, y - one.a[1] - dy * t) - one.a[2] - (one.b[2] - one.a[2]) * t - one.z * 0.4;

            if (d < best)
            {
                best = d;
                near = one;
            }
        }

        const [ lx, ly ] = near.lie;
        const across = (ix * -ly + iy * lx) / 1.7;
        const along = (ix * lx + iy * ly) / 7;
        const strand = noise(across + noise(along * 0.7, across * 0.3) * 1.6, along);
        const reach = (strand - 0.35) * near.fur / scale ** 0.5;

        //  Strands carry the surface along with them, which frays the outline
        const [ sx, sy ] = [ x - lx * reach, y - ly * reach ];
        const h = height(sx, sy);

        if (h === -Infinity)
        {
            return null;
        }

        const e = 0.9;
        const slope = (hx, hy) => (hx === -Infinity ? h - 3.2 : hx) - (hy === -Infinity ? h - 3.2 : hy);
        const gx = slope(height(sx - e, sy), height(sx + e, sy)) / (2 * e);
        const gy = slope(height(sx, sy - e), height(sx, sy + e)) / (2 * e);
        const k = 1 / Math.hypot(gx, gy, 1);
        const [ nx, ny, nz ] = [ gx * k, gy * k, k ];

        //  Soft light from the snow and sky, and the moon around the edges
        const sky = Math.max(0, -ny * 0.55 - nx * 0.5 + nz * 0.4);
        const edge = Math.max(0, 1 - nz * 1.35) ** 1.5 * Math.max(0, 0.35 - ny * 0.75 - nx * 0.45) * rim;
        const light = 0.15 + sky * 0.46 + edge * 1.3 + near.tone + (strand - 0.5) * 0.24 - shade;
        const s = Math.max(0, Math.min(0.999, light)) * (COAT.length - 1) * 2;
        const step = Math.floor(s) + (dither(ix, iy, s % 1 * 0.9) ? 1 : 0);
        const i = Math.min(COAT.length - 2, Math.floor(step / 2));

        return mix(COAT[i], COAT[i + 1], step / 2 - i);
    });
}

/** Skull, muzzle, open jaw and ears, seen from the side, with the nose to the sky. angle turns it. */
function head (p, x0, y0, scale, angle)
{
    const [ c, s ] = [ Math.cos(angle), Math.sin(angle) ];

    //  Drawn looking left, level. Positive y is the throat
    const at = (x, y, r) => [ x * c - y * s, x * s + y * c, r ];
    const away = (x, y) => { const [ a, b ] = at(x, y, 0); return [ a, b ]; };
    const back = away(1, 0.25);
    const v = p.view(x0, y0, scale);

    //  Far ear and the dark inside of the mouth
    flesh(p, x0, y0, scale, [ limb(at(5, -7, 3.6), at(13, -14, 0.5), { fur: 1, tone: -0.1 }) ]);
    v.poly([ [ -5, 3 ], [ -23, -0.4 ], [ -20.5, 7 ], [ -8, 8 ] ].map(([ x, y ]) => at(x, y)), 0x2c0c20);

    //  Lower jaw with teeth
    flesh(p, x0, y0, scale, [ limb(at(0, 6, 4.4), at(-9, 7.6, 2.8), { lie: back, fur: 1.4, tone: 0.1 }), limb(at(-9, 7.6, 2.8), at(-19.5, 8.3, 1.5), { lie: back, fur: 0.8, tone: 0.16 }) ]);
    v.poly([ [ -18.6, 7.4 ], [ -17.8, 3.8 ], [ -16.8, 7.2 ] ].map(([ x, y ]) => at(x, y)), 0xf4fbff);

    flesh(p, x0, y0, scale, [
        limb(at(-1, -0.5, 8), at(4, 0, 8.4), { lie: back, tone: -0.02 }),
        limb(at(-6, 0.2, 5.6), at(-14, -0.2, 3.9), { lie: back, z: 1, fur: 1.4, tone: 0.07 }),
        limb(at(-14, -0.2, 3.9), at(-23.4, -0.9, 2.7), { lie: back, z: 1, fur: 0.8, tone: 0.12 }),
        //  Cheek
        limb(at(1, 5, 5.4), at(8, 9, 3.4), { z: 3, fur: 4.6, tone: 0.16 })
    ]);
    v.poly([ [ -21.5, 1 ], [ -20.3, 5 ], [ -19.2, 1.4 ] ].map(([ x, y ]) => at(x, y)), 0xf4fbff);

    //  Near ear, laid back while it howls
    flesh(p, x0, y0, scale, [ limb(at(4, -5.4, 4.3), at(9, -10.4, 2.8), { fur: 1, z: 6, tone: -0.04 }), limb(at(9, -10.4, 2.8), at(16, -14, 0.4), { fur: 1, z: 6 }) ]);
    v.poly([ [ 4.6, -5.4 ], [ 8.2, -10 ], [ 14, -12.6 ], [ 9.4, -7.4 ] ].map(([ x, y ]) => at(x, y)), 0x0f1836);

    //  Nose, lips and a closed eye
    const dot = at(-24.8, -1.6, 0);

    v.oval(dot[0], dot[1], 2.1, 1.9, 0x04060f).rect(dot[0] - 0.6, dot[1] - 1.4, 1, 1, 0x6c8db8);

    const draw = (points, width, color) => points.slice(1).forEach((q, i) => v.line(...away(...points[i]), ...away(...q), width, color));

    draw([ [ -21, 1.9 ], [ -13, 3.4 ], [ -6, 4.8 ], [ -3.6, 3.6 ] ], 0.9, 0x04060f);
    draw([ [ -8.6, -2.6 ], [ -6, -1.4 ], [ -3.4, -1.9 ] ], 1.1, 0x04060f);
    draw([ [ -9, -4.4 ], [ -6, -3.6 ] ], 0.9, 0xa2c4e4);
}

/** Standing with all fours on the ridge, 108 high. */
export function standingWolf (p, x, y, scale = 1)
{
    const far = { shade: 0.13, rim: 0.7 };
    const down = [ 0.75, 0.65 ];

    //  Far legs
    flesh(p, x, y, scale, [ limb([ -24, -40, 8 ], [ -25, -27, 5 ], { fur: 2 }), limb([ -25, -27, 5 ], [ -28, -12, 3 ], { fur: 1.4 }), limb([ -28, -12, 3 ], [ -29, -3, 2.7 ], { fur: 0.6 }), limb([ -29, -2.6, 2.6 ], [ -33, -2, 2.1 ], { fur: 0.3 }) ], far);
    flesh(p, x, y, scale, [ limb([ 34, -40, 10 ], [ 35, -25, 6 ], { fur: 2 }), limb([ 35, -25, 6 ], [ 45, -14, 3 ], { fur: 1.6 }), limb([ 45, -14, 3 ], [ 43, -3, 2.6 ], { fur: 0.6 }), limb([ 43, -2.6, 2.6 ], [ 38, -2, 2.1 ], { fur: 0.3 }) ], far);

    //  Tail
    flesh(p, x, y, scale, [ limb([ 40, -49, 4.4 ], [ 50, -37, 6 ], { fur: 4 }), limb([ 50, -37, 6 ], [ 55, -22, 5.4 ], { fur: 5 }), limb([ 55, -22, 5.4 ], [ 55, -9, 1 ], { fur: 5, tone: -0.08 }) ]);

    //  Trunk, belly, neck and mane, with the near legs growing out of them
    flesh(p, x, y, scale, [
        limb([ -20, -44, 14.5 ], [ 6, -45, 12 ], { lie: down, fur: 5 }),
        limb([ 6, -46, 11.5 ], [ 30, -47, 11 ], { lie: down, fur: 4, tone: -0.02 }),
        limb([ -16, -34, 8 ], [ 16, -39, 6 ], { lie: [ 1, 0.5 ], fur: 5, tone: 0.09 }),
        limb([ -24, -60, 13 ], [ -20, -48, 15 ], { lie: [ 0.35, 1 ], fur: 7, z: 1 }),
        limb([ -34, -76, 9.5 ], [ -26, -62, 12.5 ], { lie: [ 0.4, 1 ], fur: 7, z: 1 }),
        limb([ -40, -73, 5 ], [ -34, -50, 9 ], { lie: [ 0.1, 1 ], fur: 7, z: 2, tone: 0.17 }),
        limb([ -18, -44, 9 ], [ -14, -31, 6.4 ], { fur: 4, z: 7 }),
        limb([ -14, -31, 6 ], [ -16, -14, 3.6 ], { fur: 2, z: 7, tone: 0.07 }),
        limb([ -16, -14, 3.4 ], [ -17, -3, 3 ], { fur: 0.7, z: 7, tone: 0.12 }),
        limb([ -17, -2.8, 2.8 ], [ -22, -2.2, 2.3 ], { fur: 0.3, z: 7, tone: 0.14 }),
        limb([ 31, -45, 11 ], [ 24, -29, 8 ], { fur: 4, z: 6 }),
        limb([ 24, -29, 7.4 ], [ 34, -15, 3.8 ], { fur: 2.4, z: 7, tone: 0.04 }),
        limb([ 34, -15, 3.6 ], [ 32, -3, 2.9 ], { fur: 0.7, z: 7, tone: 0.1 }),
        limb([ 32, -2.8, 2.8 ], [ 27, -2.2, 2.3 ], { fur: 0.3, z: 7, tone: 0.14 })
    ]);

    head(p, x - 38 * scale, y - 87 * scale, scale * 1.14, 0.98);

    return p;
}

/** Sitting upright, 104 high. */
export function sittingWolf (p, x, y, scale = 1)
{
    const far = { shade: 0.13, rim: 0.7 };

    flesh(p, x, y, scale, [ limb([ 22, -8, 5 ], [ 36, -4, 5.4 ], { fur: 4 }), limb([ 36, -4, 5.4 ], [ 48, -7, 5 ], { fur: 5 }), limb([ 48, -7, 5 ], [ 57, -14, 1 ], { fur: 4 }) ]);
    flesh(p, x, y, scale, [ limb([ -14, -38, 7 ], [ -18, -18, 4 ], { fur: 2 }), limb([ -18, -18, 4 ], [ -20, -3, 2.8 ], { fur: 0.8 }), limb([ -20, -2.6, 2.6 ], [ -25, -2.2, 2.2 ], { fur: 0.3 }) ], far);
    flesh(p, x, y, scale, [
        limb([ -3, -46, 14 ], [ 10, -26, 15 ], { fur: 5 }),
        limb([ 10, -26, 15 ], [ 16, -14, 14 ], { fur: 4 }),
        limb([ -6, -58, 13 ], [ -4, -44, 14 ], { lie: [ 0.3, 1 ], fur: 7, z: 1 }),
        limb([ -14, -74, 9 ], [ -8, -60, 12 ], { lie: [ 0.4, 1 ], fur: 7, z: 1 }),
        limb([ -20, -71, 5 ], [ -14, -46, 9 ], { lie: [ 0.1, 1 ], fur: 7, z: 2, tone: 0.17 }),
        limb([ -12, -40, 8 ], [ -4, -24, 6 ], { fur: 5, tone: 0.1 }),
        limb([ -5, -42, 8.6 ], [ -7, -26, 5.4 ], { fur: 4, z: 7 }),
        limb([ -7, -26, 5.2 ], [ -9, -10, 3.4 ], { fur: 1.4, z: 7, tone: 0.08 }),
        limb([ -9, -10, 3.4 ], [ -10, -3, 3 ], { fur: 0.6, z: 7, tone: 0.12 }),
        limb([ -10, -2.8, 2.8 ], [ -16, -2.2, 2.3 ], { fur: 0.3, z: 7, tone: 0.14 }),
        limb([ 17, -17, 13 ], [ 9, -11, 9 ], { fur: 4, z: 7 }),
        limb([ 13, -4.4, 4.2 ], [ 3, -2.6, 2.6 ], { fur: 0.8, z: 12, tone: 0.1 })
    ]);
    head(p, x - 18 * scale, y - 85 * scale, scale * 1.14, 0.98);

    return p;
}

/** Only mane and head, as large as life. (0, 0) is the middle of the chest. */
export function wolfBust (p, x, y, scale = 1)
{
    flesh(p, x, y, scale, [
        limb([ 2, -8, 16 ], [ 12, 14, 20 ], { lie: [ 0.6, 1 ], fur: 8 }),
        limb([ -7, -28, 11 ], [ 2, -10, 15 ], { lie: [ 0.5, 1 ], fur: 8 }),
        limb([ -14, -27, 6 ], [ -9, 6, 11 ], { lie: [ 0.1, 1 ], fur: 8, z: 2, tone: 0.17 })
    ]);
    head(p, x - 11 * scale, y - 39 * scale, scale, 0.98);

    return p;
}
