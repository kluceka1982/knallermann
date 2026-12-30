/**
 * The six arenas, the overlays for arena events, and things lying on the floor.
 *
 * Tiles are drawn in pixels, not in units: a tile is 36 x 36 pixels, and fine() switches over.
 */
import { DENSITY, dither, mix, Pixels, random, sheet } from './pixels.js';
import { paw, wolfHead } from './motifs.js';
import { INK } from './palette.js';

/** A tile in units and in pixels. */
const S = 24;
const T = 36;

const fine = (p) => p.view(0, 0, 1 / DENSITY);

const speck = (x, y, seed = 0) =>
{
    const n = Math.imul(Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041) ^ 0x2f6e2b1, 1274126177);

    return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
};

/** Smooth noise from 0 to 1. With a period it repeats, so that neighbouring tiles join. */
const noise = (x, y, seed = 0, period = 0) =>
{
    const wrap = (n) => (period ? ((n % period) + period) % period : n);
    const [ ix, iy ] = [ Math.floor(x), Math.floor(y) ];
    const [ u, v ] = [ x - ix, y - iy ].map((t) => t * t * (3 - 2 * t));
    const at = (dx, dy) => speck(wrap(ix + dx), wrap(iy + dy), seed);

    return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
};

/** A colour from a ramp for t from 0 to 1, with dithered steps in between. */
const tone = (ramp, t, x, y, steps = 2) =>
{
    const s = Math.max(0, Math.min(0.999, t)) * (ramp.length - 1) * steps;
    const n = Math.floor(s) + (dither(x, y, s % 1) ? 1 : 0);
    const i = Math.min(ramp.length - 2, Math.floor(n / steps));

    return mix(ramp[i], ramp[i + 1], n / steps - i);
};

/**
 * A solid tile seen slightly from the front: a lit top with a bevel, and a darker face below
 * which lies in its shadow. The dark rim makes it stand out from the floor.
 * grain(x, y) makes the top lighter or darker, front(x, y) the face.
 */
function solid (p, { ink, light, top, shade, face, faceDark }, { depth = 9, grain = () => 0, front = () => 0 } = {})
{
    const edge = T - 1 - depth;
    const by = (c, n) => mix(c, n > 0 ? light : shade, Math.min(0.9, Math.abs(n)));

    p.rect(0, 0, T, T, ink);
    p.each(1, 1, T - 1, edge, (x, y, ix, iy) => by(top, grain(ix, iy) - (ix + iy - 30) / 240));
    p.each(1, edge, T - 1, T - 1, (x, y, ix, iy) => mix(tone([ face, faceDark ], (iy - edge) / depth * 0.8, ix, iy, 3), front(ix, iy) > 0 ? light : ink, Math.abs(front(ix, iy))));

    //  Bevel: bright at the top left, dark at the lower right, and a lip above the face
    p.rect(1, 1, T - 2, 1, light).rect(1, 1, 1, edge - 1, light).rect(2, 2, T - 4, 1, mix(top, light, 0.45)).rect(2, 2, 1, edge - 3, mix(top, light, 0.45));
    p.rect(T - 2, 2, 1, edge - 2, shade).rect(T - 3, 3, 1, edge - 4, mix(top, shade, 0.5)).rect(2, edge - 1, T - 3, 1, mix(top, light, 0.6));
    p.rect(1, edge, T - 2, 1, mix(faceDark, ink, 0.45)).rect(1, T - 2, T - 2, 1, mix(faceDark, ink, 0.35)).rect(1, edge + 1, 1, depth - 1, mix(face, light, 0.25)).rect(T - 2, edge + 1, 1, depth - 1, faceDark);

    //  Rounded corners
    for (const [ x, y ] of [ [ 1, 1 ], [ T - 2, 1 ], [ 1, T - 2 ], [ T - 2, T - 2 ] ])
    {
        p.dot(x, y, 1, 1, ink);
    }

    return p;
}

/** A groove with a lit lower edge, as if cut into the surface. */
const groove = (p, x, y, w, h, dark, light) => p.rect(x, y, w, h, dark).rect(x + (w > h ? 0 : 1), y + (w > h ? 1 : 0), w, h, light);

/** A bolt or nail head of 3 x 3 pixels. */
const bolt = (p, x, y, dark, mid, light) => p.rect(x, y, 3, 3, dark).rect(x, y, 2, 2, mid).rect(x, y, 1, 1, light);

/** Splits a tile into 36 pieces which fly apart, shrinking as they go. */
function crumble (p, tile, step)
{
    const next = random(9);
    const source = new Pixels(S, S);

    tile(source);

    for (let i = 0; i < 36; i++)
    {
        const col = i % 6;
        const row = Math.floor(i / 6);
        const vx = (col - 2.5) * 1.15 + (next() - 0.5) * 1.6;
        const vy = (row - 2.5) * 0.9 - 1.3 + (next() - 0.5) * 1.6;
        const size = Math.round(6 - step * 1.05 + next() * 0.9);
        const x = Math.round(col * 6 + (6 - size) / 2 + vx * step);
        const y = Math.round(row * 6 + (6 - size) / 2 + vy * step + step * step * 0.48);

        for (let py = 0; py < size; py++)
        {
            for (let px = 0; px < size; px++)
            {
                const c = source.get(col * 6 + px, row * 6 + py);
                const rim = step > 0 && (px === size - 1 || py === size - 1);

                p.put(x + px, y + py, step === 0 ? mix(c, 0xffffff, 0.5 + (px + py) % 2 * 0.15) : rim ? mix(c, 0x14183c, 0.35) : c);
            }
        }
    }

    //  Dust
    if (step > 0)
    {
        for (let i = 0; i < 14 - step * 2; i++)
        {
            const a = i * 2.39996;

            p.put(Math.round(18 + Math.cos(a) * (6 + step * 2.6)), Math.round(19 + Math.sin(a) * (4 + step * 2)), i % 2 ? 0xffffff : mix(source.get(18, 12), 0xffffff, 0.5));
        }
    }
}

/** Snow along the top of a solid tile, lumpy, with a blue underside and a few drips. */
function snowTop (p, depth = 4, seed = 0)
{
    p.each(1, 1, T - 1, depth + 8, (x, y, ix, iy) =>
    {
        const edge = depth + 1 + Math.sin(ix * 0.62 + depth + seed) * 1.5 + Math.sin(ix * 0.27 + seed) * 1.6 + (speck(ix >> 1, seed) > 0.8 ? 2 : 0);

        return iy < edge - 2.4 ? (iy < 2 || speck(ix, iy, seed) > 0.1 ? 0xffffff : 0xdcf0fc) : iy < edge - 1 ? 0xe0f2fd : iy < edge ? 0xa4cdec : iy < edge + 1 && speck(ix, 3, seed) > 0.25 ? mix(p.get(ix, iy), 0x1c2c5c, 0.4) : null;
    });
}

const STONE = { ink: 0x23233f, light: 0xeceef8, top: 0xaeb2cc, shade: 0x7a80a2, face: 0x747a9c, faceDark: 0x4c5072 };

/** Rough stone, darker in its pits. */
const rough = (seed, power = 0.5) => (x, y) => (noise(x / 5, y / 4, seed) - 0.5) * power + (speck(x, y, seed) > 0.93 ? -0.3 : 0);

// Garden: a clearing in the wolf woods, with a dusting of snow

const garden = {
    floor (p, odd)
    {
        const [ base, dark, light, frost ] = odd ? [ 0x58a681, 0x478f75, 0x6cb890, 0xcfeaee ] : [ 0x66b48b, 0x529d7c, 0x7cc69b, 0xdcf4f6 ];
        const next = random(odd ? 5 : 12);

        p.each(0, 0, T, T, (x, y, ix, iy) => tone([ dark, base, light ], 0.18 + noise(x / 7, y / 6, odd ? 3 : 8, 0) * 0.62, ix, iy, 4));

        for (let i = 0; i < 11; i++)
        {
            const x = 2 + Math.floor(next() * 30);
            const y = 3 + Math.floor(next() * 29);

            //  A tuft of grass: three blades, one with frost on it
            p.rect(x, y + 1, 1, 3, dark).rect(x + 2, y, 1, 4, mix(dark, 0x2c5c6c, 0.35)).rect(x + 4, y + 1, 1, 3, dark).rect(x + 1, y + 3, 1, 1, light).rect(x + 3, y + 3, 1, 1, light);
            i % 3 || p.rect(x + 2, y, 1, 1, frost).rect(x + 4, y + 1, 1, 1, frost);
        }

        for (let i = 0; i < 7; i++)
        {
            p.rect(Math.floor(next() * 35), Math.floor(next() * 35), 1 + i % 2, 1, frost);
        }

        if (odd)
        {
            paw(p, 20, 19, dark);
        }
    },
    shadow: 0x24505f,
    pillar (p)
    {
        solid(p, STONE, { grain: rough(4), front: (x, y) => (speck(x >> 2, y >> 1, 3) > 0.86 ? -0.25 : 0) });

        //  Carved paw in a sunken field, under a cap of snow
        p.rect(7, 7, 22, 16, STONE.shade).rect(8, 8, 21, 15, 0xd8dcee).rect(8, 8, 20, 14, 0x959ab8).each(8, 8, 28, 22, (x, y, ix, iy) => (speck(ix, iy, 9) > 0.86 ? 0x8a8fae : null));
        paw(p.view(8.6, 9.4, 1.36), 0.55, 0.45, 0xc4c8de);
        paw(p.view(8.6, 9.4, 1.36), 0, 0, 0x575d82);
        p.line(30, 5, 27, 9, 1, STONE.shade).line(27, 9, 29, 13, 1, STONE.shade).line(3, 20, 6, 24, 1, STONE.shade);
        p.rect(12, 27, 1, 7, 0x3c4062).rect(13, 27, 1, 7, 0x8a90b0).rect(24, 27, 1, 7, 0x3c4062).rect(25, 27, 1, 7, 0x8a90b0);
        //  Moss creeps up from the ground
        p.each(1, 28, 35, 35, (x, y, ix, iy) => (iy > 33.5 - noise(ix / 4, 1, 7) * 6 + 1 ? (speck(ix, iy) > 0.5 ? 0x3c8c6c : 0x2c6c5c) : null));
        snowTop(p, 3, 1);
    },
    wall (p, kind)
    {
        //  Fir branches: needles in tufts, each lit from above
        p.each(0, 0, T, T, (x, y, ix, iy) =>
        {
            const row = Math.floor(iy / 6);
            const u = ((ix + (row % 2) * 3) % 6) - 2.5;
            const v = iy % 6;
            const tuft = v - Math.abs(u) * 0.9;
            const n = speck(ix, iy, 2) * 0.3;

            return tone([ 0x0c2c3c, 0x16484c, 0x2a7560, 0x52a87c ], (tuft < 0 ? 0.12 : 0.85 - tuft * 0.16) - n + (noise(ix / 9, iy / 9, 5, 4) - 0.5) * 0.35, ix, iy, 1);
        });

        for (let i = 0; i < 6; i++)
        {
            for (let k = 0; k < 6; k++)
            {
                speck(i, k, 14) > 0.62 && p.rect(k * 6 + (i % 2 ? 0 : 1), i * 6, 3, 1, 0xf4fcff).rect(k * 6 + (i % 2 ? 0 : 1), i * 6 + 1, 2, 1, 0xa8d0e4);
            }
        }

        const berries = (x, y) => p.rect(x, y, 3, 3, 0x9c2038).rect(x, y, 2, 2, 0xf05048).rect(x, y, 1, 1, 0xffc0b0).rect(x + 3, y + 2, 2, 2, 0x9c2038).rect(x + 3, y + 2, 1, 1, 0xf05048);

        if (kind === 'corner')
        {
            //  Stone post with a lantern, always lit
            solid(p, STONE, { grain: rough(6) });
            p.oval(18, 14, 11, 9, 0xc8a88c).oval(18, 14, 9, 7.4, 0xe8b878);
            p.part(0x23233f, (q) => q.rect(12, 7, 12, 14, 0xff8a2a).rect(13, 8, 10, 12, 0xffb83a).rect(14, 10, 8, 9, 0xffd860).oval(18, 15, 2.4, 3.6, 0xfffbe0).rect(17, 7, 1, 14, 0x6c4a3c)
                .rect(10, 5, 16, 2, 0x5c6488).rect(10, 5, 16, 1, 0x9ca4c8).rect(14, 3, 8, 2, 0x5c6488).rect(10, 21, 16, 2, 0x4c5072).rect(10, 21, 16, 1, 0x7c84a8));
            snowTop(p, 1, 3);
        }
        else if (kind === 'h')
        {
            p.each(0, 0, T, 9, (x, y, ix, iy) =>
            {
                const edge = 5 + Math.sin(ix / T * Math.PI * 6) * 1.1 + Math.sin(ix / T * Math.PI * 10 + 1) * 0.8;

                return iy < 1 ? 0x0c2c3c : iy < edge - 1.4 ? 0xffffff : iy < edge ? 0xd4ecf8 : iy < edge + 1 ? 0x8cbcdc : null;
            });
            p.rect(0, 33, T, 1, 0x0e3444).rect(0, 34, T, 2, 0x0a2434);
            berries(7, 14);
            berries(25, 22);
        }
        else
        {
            p.each(0, 0, 9, T, (x, y, ix, iy) =>
            {
                const edge = 5 + Math.sin(iy / T * Math.PI * 6) * 1.2 + Math.sin(iy / T * Math.PI * 10) * 0.8;

                return ix < 1 ? 0x0c2c3c : ix < edge - 1.4 ? 0xf4fbff : ix < edge ? 0xc8e4f4 : ix < edge + 1 ? 0x7cacd0 : null;
            });
            p.rect(33, 0, 1, T, 0x0e3444).rect(34, 0, 2, T, 0x0a2434);
            berries(20, 8);
            berries(14, 26);
        }
    },
    soft (p)
    {
        //  Wooden crate: a frame, boards with grain, and a brace across them
        const wood = { ink: 0x3a1a18, light: 0xf8cc8c, top: 0xc98a4a, shade: 0x8c5026, face: 0x925628, faceDark: 0x63341c };
        const grain = (x, y) => (noise(x / 9, y * 0.9, 5) - 0.5) * 0.5;

        solid(p, wood, { grain, front: (x, y) => (noise(x / 8, y, 6) > 0.62 ? -0.18 : 0) });
        p.rect(6, 6, 24, 16, 0x5c2f1a);
        p.each(7, 7, 29, 21, (x, y, ix, iy) =>
        {
            const v = (iy - 7) % 5;

            return v === 4 ? 0x7a4422 : mix(v === 0 ? 0xd89a58 : 0xb4763c, 0x7a4422, noise(ix / 6, iy * 1.3, 8) > 0.6 ? 0.45 : 0);
        });
        p.line(9, 20, 27, 8, 5.4, 0x6c3c1e, true).line(9, 19.4, 27, 7.4, 4, 0xd89c58, true).line(8.4, 18.4, 26.4, 6.4, 1, 0xf4c684, true).line(12, 18, 22, 11.4, 0.9, 0xb07238, true);
        p.rect(6, 6, 24, 1, 0x7a4422).rect(6, 6, 1, 16, 0x7a4422).rect(30, 6, 1, 17, 0xe0a864).rect(6, 22, 25, 1, 0xe0a864);
        [ [ 3, 3 ], [ 31, 3 ], [ 3, 22 ], [ 31, 22 ] ].forEach(([ x, y ]) => bolt(p, x - 1, y - 1, 0x4a2618, 0xc4c8dc, 0xffffff));
        [ 11, 23 ].forEach((x) => p.rect(x, 27, 1, 7, 0x4a2618).rect(x + 1, 27, 1, 7, 0xb0703a));
        [ 4, 17, 29 ].forEach((x) => p.rect(x, 30, 2, 2, 0x4a2618).rect(x, 30, 1, 1, 0xe8d0b0));
        snowTop(p, 3, 5);
    }
};

// Ice

const FROST = { ink: 0x18245c, light: 0xe4f8ff, top: 0x6aa6ee, shade: 0x3a68c0, face: 0x3458ac, faceDark: 0x223c84 };

const ice = {
    floor (p, odd)
    {
        const [ base, dark, light ] = odd ? [ 0xb2dbf0, 0x9ccae6, 0xd6f0fb ] : [ 0xc6e8f7, 0xb0d9ed, 0xeafaff ];

        //  Polished, with wide streaks of reflected light and air bubbles deep inside
        p.each(0, 0, T, T, (x, y, ix, iy) =>
        {
            const s = (ix + iy + (odd ? 6 : 20)) % 36;
            const streak = s < 5 || (s > 8 && s < 10) ? 0.3 : 0;

            return ix === T - 1 || iy === T - 1 ? dark : ix === 0 || iy === 0 ? light : tone([ dark, base, light ], 0.42 + (noise(ix / 10, iy / 8, odd ? 2 : 6) - 0.5) * 0.45 + streak, ix, iy, 4);
        });

        const crack = odd ? [ [ 24, 8 ], [ 27, 11 ], [ 27, 15 ], [ 31, 18 ] ] : [ [ 5, 26 ], [ 10, 27 ], [ 13, 24 ], [ 17, 25 ] ];

        crack.slice(1).forEach((to, i) => p.line(...crack[i], ...to, 1, mix(dark, 0x5c9cc8, 0.4)).line(crack[i][0], crack[i][1] + 1, to[0], to[1] + 1, 0.8, light));
        p.line(...crack[1], crack[1][0] - 3, crack[1][1] + 4, 0.8, mix(dark, 0x5c9cc8, 0.25));
        (odd ? [ [ 7, 27, 2 ], [ 11, 30, 1 ], [ 14, 26, 1 ] ] : [ [ 26, 9, 2 ], [ 30, 12, 1 ], [ 24, 14, 1 ] ]).forEach(([ x, y, r ]) => p.rect(x, y, r, r, light).rect(x + r, y + r, 1, 1, dark));
    },
    shadow: 0x5c90c0,
    pillar (p)
    {
        solid(p, FROST, { grain: rough(2, 0.3), front: (x, y) => ((x * 2 + y) % 23 < 2 ? 0.35 : 0) });

        //  A cut crystal. Every facet catches another part of the sky
        const facets = [
            [ [ [ 7, 22 ], [ 7, 13 ], [ 13, 13 ], [ 13, 22 ] ], 0x9cd4ff ], [ [ [ 7, 13 ], [ 15, 5 ], [ 18, 9 ], [ 13, 13 ] ], 0xf4fdff ],
            [ [ [ 15, 5 ], [ 29, 5 ], [ 24, 9 ], [ 18, 9 ] ], 0xc8eeff ], [ [ [ 29, 5 ], [ 29, 14 ], [ 24, 14 ], [ 24, 9 ] ], 0x7cb8f4 ],
            [ [ [ 29, 14 ], [ 21, 23 ], [ 18, 18 ], [ 24, 14 ] ], 0x4c84d8 ], [ [ [ 21, 23 ], [ 7, 23 ], [ 13, 18 ], [ 18, 18 ] ], 0x6aa4ec ],
            [ [ [ 13, 13 ], [ 18, 9 ], [ 24, 9 ], [ 24, 14 ], [ 18, 18 ], [ 13, 18 ] ], 0xb0e0ff ]
        ];

        p.part(0x2c50a4, (q) => facets.forEach(([ points, color ]) => q.poly(points, color)));
        p.poly([ [ 14, 13 ], [ 18, 10 ], [ 20, 10 ], [ 14, 16 ] ], 0xffffff).line(26, 7, 28, 6, 1, 0xffffff).rect(10, 9, 1, 3, 0xffffff).rect(9, 10, 3, 1, 0xffffff);
        [ [ 5, 6 ], [ 9, 3 ], [ 25, 4 ], [ 30, 7 ] ].forEach(([ x, h ]) => p.rect(x, 26, 2, h, 0xa8dcff).rect(x, 26, 1, h - 1, 0xffffff).rect(x, 26 + h, 1, 1, 0xa8dcff));
    },
    wall (p, kind)
    {
        //  Glacier wall with snow on top
        if (kind === 'v')
        {
            p.each(0, 0, T, T, (x, y, ix, iy) =>
            {
                const drift = 27 + Math.sin(iy / T * Math.PI * 4) * 2 + Math.sin(iy / T * Math.PI * 10) * 1;

                return ix < 1 || ix > T - 2 ? FROST.ink : ix < 3 ? 0xffffff : ix > drift ? tone([ 0x9cc4e8, 0xc4e0f4 ], 1 - (ix - drift) / 8, ix, iy) : ix > drift - 1 ? 0xffffff : tone([ 0xd0e8f8, 0xecf8ff, 0xffffff ], 0.3 + noise(ix / 6, iy / 6, 3, 6) * 0.6, ix, iy);
            });

            return;
        }

        p.each(0, 0, T, T, (x, y, ix, iy) =>
        {
            const lip = 20 + Math.sin(ix / T * Math.PI * 4) * 1.6 + Math.sin(ix / T * Math.PI * 10 + 2) * 1.1;

            if (iy < 1 || iy > T - 2)
            {
                return FROST.ink;
            }

            if (iy < lip)
            {
                return iy < 3 ? 0xffffff : iy > lip - 1.2 ? 0xa8cdec : iy > lip - 3 ? 0xd4eafa : tone([ 0xd4eaf8, 0xecf8ff, 0xffffff ], 0.35 + noise(ix / 6, iy / 5, 4, 6) * 0.6, ix, iy);
            }

            //  Layers of old ice
            const layer = noise(ix / 12, iy / 2.2, 8, 0);

            return tone([ 0x2c4c98, 0x4872c8, 0x74a8ec ], 0.85 - (iy - lip) / 20 + (layer - 0.5) * 0.5, ix, iy);
        });

        [ [ 1, 5 ], [ 5, 3 ], [ 9, 8 ], [ 14, 4 ], [ 20, 6 ], [ 25, 9 ], [ 30, 4 ], [ 33, 6 ] ].forEach(([ x, h ]) => p.rect(x, 20, 2, h, 0xc8e8fc).rect(x, 20, 1, h + 1, 0xffffff).rect(x + 1, 20 + h, 1, 1, 0x8cbcec));

        if (kind === 'corner')
        {
            p.part(FROST.ink, (q) => q.ball(18, 16.5, 12, 11.2, [ 0x7ca8e0, 0xa8ccf0, 0xe0f2ff, 0xffffff ]));
            p.each(6, 5, 30, 28, (x, y, ix, iy) => (speck(ix, iy, 4) > 0.95 ? 0xffffff : null), true).rect(12, 11, 4, 1, 0xffffff).rect(11, 12, 2, 2, 0xffffff);
        }
    },
    soft (p)
    {
        //  Bricks of packed snow, warm shaded so they differ from the floor
        const brick = { ink: 0x35336e, light: 0xffffff, top: 0xf2f4ff, shade: 0xb0ace0, face: 0xa29ad8, faceDark: 0x7870b4 };

        solid(p, brick, { grain: rough(7, 0.7), front: rough(9, 0.35) });

        const cut = (x, y, w, h) => groove(p, x, y, w, h, 0xa29ed4, 0xffffff);

        cut(1, 12, 33, 1);
        cut(17, 2, 1, 10);
        cut(8, 13, 1, 12);
        cut(26, 13, 1, 12);
        [ [ 4, 5, 6 ], [ 22, 7, 8 ], [ 12, 18, 7 ], [ 29, 20, 3 ], [ 3, 21, 3 ], [ 14, 9, 2 ] ].forEach(([ x, y, w ]) => p.rect(x, y, w, 1, 0xd0d0f2).rect(x + 1, y + 1, w - 1, 1, 0xffffff));
        p.rect(17, 27, 1, 7, 0x655ca4).rect(18, 27, 1, 7, 0xc0b8ec);
        [ [ 5, 29, 4 ], [ 24, 31, 5 ], [ 11, 32, 2 ] ].forEach(([ x, y, w ]) => p.rect(x, y, w, 1, 0xccc4f2));
        [ [ 6, 9 ], [ 29, 5 ], [ 21, 21 ] ].forEach(([ x, y ]) => p.rect(x - 1, y, 3, 1, 0xffffff).rect(x, y - 1, 1, 3, 0xffffff));
    }
};

// Factory

const STEEL = { ink: 0x14101f, light: 0xdce0f2, top: 0x8c90b0, shade: 0x5e6286, face: 0x4c4e70, faceDark: 0x30304a };

const factory = {
    floor (p, odd)
    {
        const [ base, dark, light ] = odd ? [ 0x5d5971, 0x4a465d, 0x716d88 ] : [ 0x696580, 0x545067, 0x7f7b96 ];

        //  Brushed plates with scratches and screws
        p.each(0, 0, T, T, (x, y, ix, iy) => tone([ dark, base, light ], 0.5 + (noise(ix / 14, iy * 0.8, odd ? 4 : 9) - 0.5) * 0.42, ix, iy, 4));
        p.rect(0, 0, T, 1, light).rect(0, 0, 1, T, light).rect(0, T - 1, T, 1, mix(dark, 0x1c1828, 0.4)).rect(T - 1, 0, 1, T, mix(dark, 0x1c1828, 0.4)).rect(1, T - 2, T - 2, 1, dark).rect(T - 2, 1, 1, T - 2, dark);
        [ [ 3, 3 ], [ 30, 3 ], [ 3, 30 ], [ 30, 30 ] ].forEach(([ x, y ]) => p.rect(x, y, 3, 3, dark).rect(x, y, 2, 2, light).rect(x + 1, y + 1, 1, 1, dark));

        if (odd)
        {
            //  Tread pattern
            for (let i = 0; i < 16; i++)
            {
                const x = 9 + (i % 4) * 5;
                const y = 9 + Math.floor(i / 4) * 5;

                (i + Math.floor(i / 4)) % 2 ? p.rect(x, y + 1, 3, 1, light).rect(x, y + 2, 3, 1, dark) : p.rect(x + 1, y, 1, 3, light).rect(x + 2, y, 1, 3, dark);
            }
        }
        else
        {
            p.line(10, 25, 17, 21, 0.8, light).line(20, 11, 26, 14, 0.8, dark).rect(9, 9, 4, 1, dark);
        }
    },
    shadow: 0x282438,
    pillar (p)
    {
        const teal = { ink: 0x101a26, light: 0xc4f8f0, top: 0x4aa8a8, shade: 0x28707c, face: 0x24606c, faceDark: 0x143c48 };

        solid(p, teal, { grain: (x, y) => (noise(x / 12, y * 0.8, 3) - 0.5) * 0.4, front: (x, y) => (y > 28 && y < 32 && x % 6 < 4 && x > 7 && x < 28 ? -0.55 : 0) });
        p.rect(6, 5, 24, 19, 0x1c5866).rect(7, 6, 23, 18, 0x8cdcd4).rect(7, 6, 22, 17, 0x347f8a).each(7, 6, 29, 23, (x, y, ix, iy) => (iy % 2 ? null : 0x2f7580));

        //  The pack's badge in steel, its eyes are lamps
        const badge = p.view(9.4, 6.4, 1.57);

        wolfHead(badge, 0.6, 0.6, { fur: 0x143c48, soft: 0x143c48, eye: 0x143c48, nose: 0x143c48 });
        p.part(0x143c48, (q) => wolfHead(q.view(9.4, 6.4, 1.57), 0, 0, { fur: 0xc8e4ec, soft: 0x86b0bc, eye: 0xff8a2a, nose: 0x101a26 }));
        [ [ 3, 3 ], [ 30, 3 ], [ 3, 22 ], [ 30, 22 ], [ 3, 29 ], [ 30, 29 ] ].forEach(([ x, y ]) => bolt(p, x, y, 0x184854, 0x6cc8c4, 0xe4fff8));
    },
    wall (p, kind)
    {
        if (kind === 'corner')
        {
            solid(p, STEEL, { grain: (x, y) => (noise(x / 12, y, 2) - 0.5) * 0.4 });
            p.oval(18, 14, 10, 10, 0x2c2c44).oval(17.6, 13.6, 9, 9, 0x6c7094).oval(18, 14, 8, 8, 0x2c1420).ball(18, 14, 7.2, 7.2, [ 0x8c1c24, 0xe8432c, 0xff7a4a, 0xffd0a8 ]).rect(13, 9, 4, 2, 0xfff4e4).rect(12, 11, 2, 2, 0xffe0c8);
            p.line(18, 5, 18, 23, 0.9, 0x5c1c2c).line(9, 14, 27, 14, 0.9, 0x5c1c2c);
            [ [ 3, 3 ], [ 30, 3 ], [ 3, 22 ], [ 30, 22 ] ].forEach(([ x, y ]) => bolt(p, x, y, STEEL.shade, 0xb8bcd8, 0xffffff));

            return;
        }

        const across = kind === 'h';

        //  Steel beam with a worn hazard stripe. Stripes repeat every 18 px, so tiles join
        p.each(0, 0, T, T, (x, y, ix, iy) =>
        {
            const u = across ? iy : ix;
            const v = across ? ix : iy;
            const worn = noise(v / 4, u / 3, 5, 9) > 0.78;

            if (u < 1 || u > T - 2)
            {
                return STEEL.ink;
            }

            if (u > 12 && u < 24)
            {
                const stripe = (v + u) % 18;

                return u === 13 ? 0xfff0a8 : stripe < 9 ? (worn ? 0xb88a3c : u > 21 ? 0xd89a1c : 0xffc62a) : worn ? 0x4c4860 : stripe === 9 ? 0x100c18 : 0x2a2438;
            }

            const c = u < 2 ? STEEL.light : u < 11 ? tone([ STEEL.shade, STEEL.top, 0xb8bcd8 ], 0.72 - (u - 2) / 22 + (noise(v / 12, u, 3, 3) - 0.5) * 0.3, ix, iy) : u < 13 || u === 24 ? STEEL.ink : tone([ STEEL.faceDark, STEEL.face, STEEL.shade ], 0.9 - (u - 25) / 12, ix, iy);

            return u === 11 ? 0xa4a8c8 : c;
        });

        for (const at of [ 5, 23 ])
        {
            across ? bolt(p, at, 5, STEEL.shade, 0xd0d4ea, 0xffffff) && bolt(p, at, 28, 0x20203a, 0x9094b4, 0xdce0f2) : bolt(p, 5, at, STEEL.shade, 0xd0d4ea, 0xffffff) && bolt(p, 28, at, 0x20203a, 0x9094b4, 0xdce0f2);
        }
    },
    soft (p)
    {
        //  Rusty container with ribs and a label
        solid(p, { ink: 0x32141c, light: 0xffd09c, top: 0xdc7a44, shade: 0xa04830, face: 0x9c4230, faceDark: 0x682428 }, { grain: rough(3, 0.4), front: (x) => (x % 6 === 1 ? 0.25 : x % 6 === 5 ? -0.35 : 0) });

        for (let x = 5; x < 31; x += 5)
        {
            p.rect(x, 4, 1, 20, 0x8c3c28).rect(x + 1, 4, 2, 20, 0xc4683c).rect(x + 3, 4, 1, 20, 0xffb47c);
        }

        //  Rust runs down from the screws
        [ [ 9, 4, 7 ], [ 21, 4, 5 ], [ 28, 5, 9 ], [ 14, 18, 6 ] ].forEach(([ x, y, h ]) => p.each(x, y, x + 3, y + h, (px, py, ix, iy) => (speck(ix, iy, 4) > 0.45 + (iy - y) / h * 0.4 ? mix(p.get(ix, iy), 0x7c3428, 0.45) : null)));
        p.rect(4, 9, 28, 8, 0x5c2424).rect(5, 9, 26, 7, 0xf4e6c8).rect(5, 15, 26, 1, 0xc8a888).each(5, 9, 31, 16, (x, y, ix, iy) => (speck(ix, iy, 6) > 0.92 ? 0xd4b898 : null));
        p.poly([ [ 9, 10 ], [ 12.6, 15 ], [ 5.6, 15 ] ], 0xe8432c).rect(9, 11, 1, 2, 0xffffff).rect(9, 14, 1, 1, 0xffffff);
        [ [ 15, 11, 6 ], [ 22, 11, 3 ], [ 26, 11, 3 ], [ 15, 13, 4 ], [ 20, 13, 7 ] ].forEach(([ x, y, w ]) => p.rect(x, y, w, 1, 0x742c28));
        [ [ 2, 3 ], [ 31, 3 ], [ 2, 22 ], [ 31, 22 ] ].forEach(([ x, y ]) => bolt(p, x, y, 0x742c28, 0xf0a070, 0xffe4c4));
    }
};

// Desert

const TEMPLE = { ink: 0x40201c, light: 0xfff4cc, top: 0xe4b46c, shade: 0xb07840, face: 0xa86c3c, faceDark: 0x74432c };

const desert = {
    floor (p, odd)
    {
        const [ base, dark, light ] = odd ? [ 0xe8cc8c, 0xd6b475, 0xf6e2ac ] : [ 0xf1d79a, 0xe2c384, 0xffeebc ];

        //  Ripples in the sand, blown by the wind
        p.each(0, 0, T, T, (x, y, ix, iy) =>
        {
            const wave = Math.sin(iy * 0.85 + Math.sin(ix * 0.2 + (odd ? 2 : 0)) * 1.7 + noise(ix / 9, iy / 9, odd ? 3 : 5) * 4);
            const n = speck(ix, iy, odd ? 1 : 2);

            return n > 0.985 ? mix(dark, 0x9c7040, 0.4) : tone([ dark, base, light ], 0.5 + wave * 0.2 * noise(ix / 12, iy / 10, 7) * 1.7 + (n - 0.5) * 0.1, ix, iy, 4);
        });

        (odd ? [ [ 27, 6 ], [ 8, 29 ] ] : [ [ 7, 27 ], [ 29, 14 ] ]).forEach(([ x, y ]) => p.rect(x, y, 3, 2, mix(dark, 0x9c7040, 0.45)).rect(x, y, 2, 1, light).rect(x + 1, y + 2, 3, 1, mix(dark, 0x9c7040, 0.2)));
    },
    shadow: 0x935e40,
    pillar (p)
    {
        solid(p, TEMPLE, { grain: rough(5, 0.6), front: rough(6, 0.3) });

        //  A carved wolf with turquoise eyes, framed by a meander
        p.rect(5, 4, 26, 20, 0x9c6636).rect(6, 5, 25, 19, 0xffe0a4).rect(6, 5, 24, 18, 0xc89450).each(6, 5, 30, 23, (x, y, ix, iy) => (speck(ix, iy, 8) > 0.86 ? 0xb88444 : null));
        const face = { fur: 0xf0c680, soft: 0xfff0c4, eye: 0x2cc4b4, nose: 0x40201c };

        wolfHead(p.view(10, 6.6, 1.57), 0, 0, { fur: 0x7c4a2c, soft: 0x7c4a2c, eye: 0x7c4a2c, nose: 0x7c4a2c });
        wolfHead(p.view(9.2, 5.8, 1.57), 0, 0, face);

        for (let x = 2; x < 33; x += 8)
        {
            p.rect(x, 28, 6, 1, 0xe4b46c).rect(x + 5, 28, 1, 4, 0xe4b46c).rect(x + 2, 31, 4, 1, 0xe4b46c).rect(x + 2, 30, 1, 1, 0xe4b46c).rect(x, 29, 5, 1, 0x64381f);
        }

        p.line(3, 4, 5, 9, 0.9, TEMPLE.shade).line(32, 14, 30, 20, 0.9, TEMPLE.shade);
    },
    wall (p, kind)
    {
        if (kind === 'corner')
        {
            //  A pyramid of steps with an eye at the top
            solid(p, TEMPLE, { grain: rough(8, 0.5) });
            p.part(TEMPLE.ink, (q) =>
            {
                for (let i = 0; i < 6; i++)
                {
                    q.rect(6 + i * 2, 20 - i * 3, 24 - i * 4, 3, 0xf4cc88).rect(6 + i * 2, 20 - i * 3, 24 - i * 4, 1, 0xfff4cc).rect(18 + (6 - i) * 1, 20 - i * 3, 6 - i, 3, 0xb47c44);
                }
            });
            p.oval(18, 14.5, 4, 2.8, TEMPLE.ink).oval(18, 14.5, 3, 1.9, 0xc4fff4).rect(17, 13, 2, 3, 0x1c9c98).rect(17, 13, 1, 1, 0xffffff);

            return;
        }

        const across = kind === 'h';

        //  Big weathered blocks with a turquoise mosaic
        p.each(0, 0, T, T, (x, y, ix, iy) =>
        {
            const u = across ? iy : ix;
            const v = across ? ix : iy;

            if (u < 1 || u > T - 2)
            {
                return TEMPLE.ink;
            }

            if (u > 13 && u < 21)
            {
                const cell = Math.floor(v / 3);

                return u < 15 || u > 19 ? 0x5c2c20 : v % 3 === 2 || u === 17 ? 0x0e5c64 : [ 0x1c9c98, 0x2cc4b4, 0x8cf0dc, 0x1c80a0 ][Math.floor(speck(cell % 12, u > 17 ? 1 : 0, 5) * 4)];
            }

            const joint = (v + (u > 13 ? 18 : 0)) % 36;
            const n = (noise(v / 4, u / 3, 9, 9) - 0.5) * 0.55 + (speck(ix, iy, 9) > 0.94 ? -0.3 : 0);

            return joint < 1 ? 0x64381f : joint < 2 ? TEMPLE.light : u < 2 ? TEMPLE.light : u < 13 ? tone([ TEMPLE.shade, TEMPLE.top, TEMPLE.light ], 0.5 - (u - 5) / 40 + n * 0.7, ix, iy) : u < 14 ? 0x64381f : tone([ TEMPLE.faceDark, TEMPLE.face, TEMPLE.shade ], 0.9 - (u - 21) / 18 + n * 0.7, ix, iy);
        });
    },
    soft (p)
    {
        //  Clay bricks, no two of the same colour
        solid(p, { ink: 0x441a18, light: 0xffc090, top: 0xd4683c, shade: 0x9a3a2a, face: 0x943a2c, faceDark: 0x642220 }, { grain: rough(4, 0.4) });

        for (let row = 0; row < 3; row++)
        {
            for (let i = -1; i < 3; i++)
            {
                const x = i * 12 + (row % 2) * 6 + 1;
                const y = 2 + row * 8;
                const c = mix(0xdc7040, [ 0xb84c30, 0xf09058, 0xc85a34 ][Math.floor(speck(i, row, 3) * 3)], 0.7);
                const [ x0, x1 ] = [ Math.max(2, x), Math.min(34, x + 11) ];

                x1 > x0 && p.rect(x0, y, x1 - x0, 7, c).rect(x0, y, x1 - x0, 1, mix(c, 0xffe0b8, 0.55)).rect(x0, y + 6, x1 - x0, 1, mix(c, 0x641c20, 0.45)).rect(x1 - 1, y, 1, 7, mix(c, 0x641c20, 0.35));
                x1 < 34 && p.rect(x1, y, 1, 7, 0x7c3024);
            }

            p.rect(2, 9 + row * 8, 32, 1, 0x7c3024);
        }

        p.each(2, 2, 34, 25, (x, y, ix, iy) => (speck(ix, iy, 5) > 0.94 ? mix(p.get(ix, iy), 0x641c20, 0.4) : speck(ix, iy, 5) < 0.04 ? mix(p.get(ix, iy), 0xffe0b8, 0.4) : null));
        p.rect(1, 30, 34, 1, 0x541c1c).rect(1, 31, 34, 1, 0xa84c34).rect(12, 27, 1, 3, 0x541c1c).rect(24, 27, 1, 3, 0x541c1c).rect(6, 31, 1, 3, 0x541c1c).rect(18, 31, 1, 3, 0x541c1c).rect(30, 31, 1, 3, 0x541c1c);
    }
};

// Candy: a gingerbread house in the snow

const BISCUIT = { ink: 0x5c2a20, light: 0xfff0c4, top: 0xeeba70, shade: 0xc88644, face: 0xc27e3a, faceDark: 0x915428 };

const candy = {
    floor (p, odd)
    {
        const [ base, dark, light ] = odd ? [ 0xf7c3db, 0xeba9c8, 0xffdeed ] : [ 0xfee3ee, 0xf7cce0, 0xffffff ];

        //  Fondant tiles, soft edges, with sugar grains and pale sprinkles
        p.each(0, 0, T, T, (x, y, ix, iy) =>
        {
            const rim = Math.min(ix, iy, T - 1 - ix, T - 1 - iy);
            const n = speck(ix, iy, odd ? 3 : 4);

            return ix === T - 1 || iy === T - 1 ? dark : rim < 1 ? light : n > 0.975 ? light : n < 0.02 ? dark : tone([ dark, base, light ], 0.5 + (noise(ix / 9, iy / 8, odd ? 6 : 2) - 0.5) * 0.4, ix, iy, 4);
        });

        for (const [ x, y, flat, c ] of odd ? [ [ 7, 9, 1, light ], [ 25, 22, 0, light ], [ 12, 28, 1, dark ], [ 28, 7, 0, dark ], [ 17, 15, 1, light ] ] : [ [ 23, 7, 0, dark ], [ 7, 21, 1, dark ], [ 26, 28, 1, light ], [ 13, 11, 0, dark ], [ 17, 30, 1, dark ] ])
        {
            flat ? p.rect(x, y, 4, 2, c).rect(x, y + 1, 4, 1, mix(c, dark, 0.5)) : p.rect(x, y, 2, 4, c).rect(x + 1, y, 1, 4, mix(c, dark, 0.5));
        }
    },
    shadow: 0xa85c90,
    pillar (p)
    {
        //  A peppermint on a block of icing
        solid(p, { ink: 0x4c1640, light: 0xffffff, top: 0x86e2d6, shade: 0x48acae, face: 0x3c98a0, faceDark: 0x24687c }, { grain: rough(3, 0.25) });
        p.oval(18.6, 14.6, 11.4, 11, 0x3c9ca4);
        p.part(0x7c1840, (q) => q.each(6, 2, 30, 26, (x, y, ix, iy) =>
        {
            const d = Math.hypot(x - 18, y - 13.5);
            const swirl = ((Math.atan2(y - 13.5, x - 18) / (Math.PI * 2) + 1 + d * 0.026) * 8) % 1;
            const lit = 0.72 - (x - 18 + y - 13.5) / 34 - (d / 10.4) ** 4 * 0.25;

            return d > 10.4 ? null : tone(swirl < 0.5 ? [ 0xa81c40, 0xe8385c, 0xff7c94 ] : [ 0xc4b0d4, 0xf4ecfa, 0xffffff ], lit, ix, iy, 2);
        }));
        p.oval(18, 13.5, 1.8, 1.8, 0xffffff).rect(11, 7, 5, 1, 0xffffff).rect(10, 8, 3, 1, 0xffffff).rect(9, 9, 2, 2, 0xffffff);

        //  Sugar pearls, and icing which has run down
        [ 4, 11, 18, 25, 31 ].forEach((x) => p.ball(x, 31, 2, 2, [ 0x5cb8bc, 0xb4f4ec, 0xffffff ]));
        [ [ 7, 3 ], [ 14, 4 ], [ 22, 2 ], [ 28, 3 ] ].forEach(([ x, h ]) => p.rect(x, 26, 3, h, 0x86e2d6).rect(x, 26, 1, h, 0xe0fff8));
    },
    wall (p, kind)
    {
        if (kind === 'corner')
        {
            solid(p, BISCUIT, { grain: rough(3, 0.5) });
            p.oval(18, 15, 11, 10.4, 0xffffff).oval(18, 15.6, 10.6, 10, 0xe4d8f0);
            p.part(0x7c1840, (q) => q.ball(18, 14, 9.4, 9.4, [ 0x9c1c50, 0xe03c6c, 0xff7a9c, 0xffd4e0 ]).rect(12, 8, 5, 2, 0xffffff).rect(11, 10, 2, 2, 0xffffff).rect(23, 20, 3, 1, 0xff9cb8));

            return;
        }

        const across = kind === 'h';

        //  Biscuit with crumbs, under white icing with a wavy edge
        p.each(0, 0, T, T, (x, y, ix, iy) =>
        {
            const u = across ? iy : ix;
            const v = across ? ix : iy;
            const edge = 20 + Math.sin(v / T * Math.PI * 4) * 3.4 + Math.sin(v / T * Math.PI * 8 + 1) * 0.8;

            if (u < 1 || u > T - 2)
            {
                return BISCUIT.ink;
            }

            if (u < edge)
            {
                return u < 3 ? 0xffffff : u > edge - 1.2 ? 0xb09ccc : u > edge - 3 ? 0xdcd0ec : tone([ 0xe4dcf2, 0xf8f4ff, 0xffffff ], 0.4 + noise(v / 6, u / 4, 3, 6) * 0.6, ix, iy);
            }

            const n = speck(ix, iy, 5);

            return u < edge + 1.4 ? BISCUIT.faceDark : n > 0.94 ? BISCUIT.faceDark : n < 0.05 ? BISCUIT.light : tone([ BISCUIT.face, BISCUIT.top, BISCUIT.light ], 0.7 - (u - edge) / 20 + (noise(v / 4, u / 3, 8, 9) - 0.5) * 0.4, ix, iy);
        });

        for (const [ u, v, c, turn ] of [ [ 6, 4, 0xff5a8a, 0 ], [ 12, 9, 0x4cc8e4, 1 ], [ 7, 15, 0xffb02a, 1 ], [ 13, 21, 0x5cd458, 0 ], [ 6, 26, 0xa878f0, 0 ], [ 11, 31, 0xff5a8a, 1 ] ])
        {
            const long = (across ? turn : !turn) ? [ 4, 2 ] : [ 2, 4 ];
            const [ x, y ] = across ? [ v, u ] : [ u, v ];

            p.rect(x, y + 1, long[0], long[1], 0xc4b4dc).rect(x, y, long[0], long[1], c).rect(x, y, Math.min(2, long[0]), 1, mix(c, 0xffffff, 0.6));
        }
    },
    soft (p)
    {
        //  A piece of chocolate, tempered to a shine
        solid(p, { ink: 0x2c0e16, light: 0xe0a474, top: 0x945034, shade: 0x642a26, face: 0x682e28, faceDark: 0x421a1c }, { grain: rough(2, 0.2), front: (x) => (x > 7 && x < 11 ? 0.16 : 0) });

        for (const [ x, y ] of [ [ 4, 4 ], [ 19, 4 ], [ 4, 15 ], [ 19, 15 ] ])
        {
            p.rect(x, y, 13, 9, 0x4c201e).rect(x, y, 12, 8, 0xd49468).rect(x + 1, y + 1, 11, 7, 0x74382a).rect(x + 1, y + 1, 10, 6, 0xb06c46).rect(x + 2, y + 2, 9, 5, 0x9a5638);
            p.each(x + 2, y + 2, x + 11, y + 7, (px, py, ix, iy) => ((ix + iy) % 26 < 3 ? 0xc48658 : null)).rect(x + 2, y + 2, 3, 1, 0xf4c8a0).rect(x + 2, y + 3, 1, 1, 0xf4c8a0);
        }

        p.rect(17, 27, 1, 7, 0x32121a).rect(18, 27, 1, 7, 0x8c4838).rect(4, 28, 6, 1, 0xa8644a);
    }
};

// Space

const HULL = { ink: 0x0f1230, light: 0xffffff, top: 0xc8d0e8, shade: 0x8490bc, face: 0x6c78a8, faceDark: 0x444e7c };

const space = {
    floor (p, odd)
    {
        //  Glass panes in thin frames. Below them are stars and northern lights
        const [ base, dark, light ] = odd ? [ 0x1b3262, 0x11234a, 0x3c6494 ] : [ 0x233e71, 0x172b56, 0x4a78a8 ];

        p.each(0, 0, T, T, (x, y, ix, iy) =>
        {
            if (ix === 0 || iy === 0)
            {
                return light;
            }

            if (ix === T - 1 || iy === T - 1)
            {
                return dark;
            }

            const d = iy - (odd ? 20 : 14) - Math.sin((ix + (odd ? T : 0)) / 72 * Math.PI * 2) * 6;
            const c = tone([ dark, base ], 0.45 + noise(ix / 12, iy / 12, odd ? 2 : 3) * 0.6, ix, iy, 2);
            const glow = d < 0 && d > -13 ? (1 + d / 13) * (0.7 + Math.sin(ix * 0.9) * 0.3) : 0;

            return dither(ix, iy, glow * 0.8) ? mix(c, d < -7 ? 0x6a78e8 : 0x3ce0b0, 0.34) : c;
        });

        for (let i = 0; i < 9; i++)
        {
            const [ x, y ] = [ 3 + Math.floor(speck(i, 1, odd ? 5 : 6) * 30), 3 + Math.floor(speck(i, 2, odd ? 5 : 6) * 30) ];

            p.rect(x, y, 1, 1, [ 0x5c68b8, 0x7c8cdc, 0xc4d4ff ][i % 3]);
            i === 8 && p.rect(x - 1, y, 3, 1, 0x7c8cdc).rect(x, y - 1, 1, 3, 0x7c8cdc).rect(x, y, 1, 1, 0xffffff);
        }

        //  Reflection across the pane, and corner clips
        p.each(2, 2, T - 2, T - 2, (x, y, ix, iy) => ((ix + iy + (odd ? 8 : 0)) % 54 > 50 ? mix(p.get(ix, iy), 0x8cb8e8, 0.16) : null));
        [ [ 1, 1 ], [ 33, 1 ], [ 1, 33 ], [ 33, 33 ] ].forEach(([ x, y ]) => p.rect(x, y, 2, 2, mix(light, 0xffffff, 0.15)));
    },
    shadow: 0x070f28,
    pillar (p)
    {
        solid(p, HULL, { grain: (x) => (x % 11 === 0 ? -0.2 : 0), front: (x, y) => (y === 30 ? -0.4 : 0) });

        //  A glowing paw on a screen with scan lines
        p.rect(6, 4, 24, 20, HULL.shade).rect(7, 5, 23, 19, 0xffffff).rect(7, 5, 22, 18, HULL.ink);
        p.each(8, 6, 28, 22, (x, y, ix, iy) => mix(tone([ 0x06242c, 0x0e4c58 ], 1 - Math.hypot(ix - 18, iy - 14) / 13, ix, iy, 3), 0x04141c, iy % 2 ? 0.4 : 0));
        paw(p.view(11.6, 8.4, 1.45), -0.35, 0, 0x1c8c7c);
        paw(p.view(11.6, 8.4, 1.45), 0, 0, 0x5cf4c0);
        p.each(11, 8, 26, 20, (x, y, ix, iy) => (iy % 2 && p.get(ix, iy) === 0x5cf4c0 ? 0x38c8a0 : null)).rect(9, 7, 4, 1, 0x8cc8d0).rect(9, 8, 1, 2, 0x8cc8d0).rect(25, 20, 2, 1, 0xff6a5c);
        [ [ 3, 3 ], [ 31, 3 ], [ 3, 23 ], [ 31, 23 ] ].forEach(([ x, y ]) => p.rect(x, y, 2, 2, HULL.shade).rect(x, y, 1, 1, 0xffffff));
        [ [ 5, 5 ], [ 15, 6 ], [ 26, 5 ] ].forEach(([ x, w ]) => p.rect(x, 28, w, 1, 0x2c8cb0).rect(x, 29, w, 1, 0x4ce4f4).rect(x, 32, w, 1, 0x343c68));
    },
    wall (p, kind)
    {
        if (kind === 'corner')
        {
            //  A dome of green glass with something growing inside
            solid(p, HULL, { grain: (x, y) => (y % 9 === 0 ? -0.2 : 0) });
            p.oval(18, 14, 11, 10.6, HULL.ink).oval(17.6, 13.6, 10, 9.6, HULL.shade).ball(18, 14, 8.6, 8.4, [ 0x0c3c44, 0x1c7c74, 0x3cc8a4, 0xb8ffe4 ]);
            p.poly([ [ 17, 19 ], [ 12, 14 ], [ 17, 13 ] ], 0x8cf47c).poly([ [ 19, 19 ], [ 24, 12 ], [ 19, 11 ] ], 0x5cd45c).line(18, 21, 18, 13, 1, 0xd8ffb8).rect(12, 8, 4, 1, 0xffffff).rect(11, 9, 2, 2, 0xffffff);
            [ [ 3, 3 ], [ 30, 3 ], [ 3, 22 ], [ 30, 22 ] ].forEach(([ x, y ]) => bolt(p, x, y, HULL.shade, 0xe4eafa, 0xffffff));

            return;
        }

        const across = kind === 'h';

        p.each(0, 0, T, T, (x, y, ix, iy) =>
        {
            const u = across ? iy : ix;
            const v = across ? ix : iy;

            if (u < 1 || u > T - 2)
            {
                return HULL.ink;
            }

            //  A light tube in its groove
            if (u > 13 && u < 22)
            {
                const on = v > 6 && v < 29;
                const d = Math.abs(u - 17.5);

                return u < 15 || u > 20 ? HULL.ink : !on ? (v % 3 ? 0x2c3866 : 0x1c5c64) : d < 1 ? 0xf0fff8 : d < 2 ? 0x8cffd8 : 0x2cb898;
            }

            const panel = u < 14 ? tone([ HULL.shade, HULL.top, 0xf0f4ff ], 0.72 - (u - 2) / 26 + (noise(v / 10, u, 4) - 0.5) * 0.12, ix, iy) : tone([ HULL.faceDark, HULL.face, HULL.shade ], 0.95 - (u - 22) / 15, ix, iy);

            return v < 1 ? HULL.faceDark : v < 2 ? HULL.light : u < 2 ? HULL.light : panel;
        });

        const vent = (u, v) => (across ? p.rect(v, u, 5, 1, HULL.faceDark).rect(v, u + 1, 5, 1, 0xffffff) : p.rect(u, v, 1, 5, HULL.faceDark).rect(u + 1, v, 1, 5, 0xffffff));

        [ 5, 8 ].forEach((u) => { vent(u, 6); vent(u, 25); });
        across ? p.rect(17, 5, 3, 3, 0xff6a5c).rect(17, 5, 1, 1, 0xffffff).rect(8, 27, 20, 1, HULL.ink) : p.rect(5, 17, 3, 3, 0xff6a5c).rect(5, 17, 1, 1, 0xffffff).rect(27, 8, 1, 20, HULL.ink);
    },
    soft (p)
    {
        //  Cargo box with straps and a lock
        solid(p, { ink: 0x28150c, light: 0xfff4bc, top: 0xeca02c, shade: 0xb0681a, face: 0xa85c1c, faceDark: 0x703814 }, { grain: rough(6, 0.35), front: rough(7, 0.2) });
        p.rect(6, 6, 24, 17, 0x8c4c14).rect(7, 7, 23, 16, 0xffdc80).rect(7, 7, 22, 15, 0x4c3420).each(8, 8, 28, 21, (x, y, ix, iy) => tone([ 0xb87420, 0xdc902a, 0xf4b44c ], 0.7 - (iy - 8) / 24 + ((ix - iy + 40) % 8 < 1 ? -0.3 : 0), ix, iy));
        p.rect(1, 12, 8, 4, 0x3c2818).rect(1, 12, 8, 1, 0x7c6040).rect(27, 12, 8, 4, 0x3c2818).rect(27, 12, 8, 1, 0x7c6040);
        p.part(0x1c0e08, (q) => q.rect(14, 10, 8, 8, 0x6c7490).rect(14, 10, 8, 1, 0xd4dcf0).rect(14, 10, 1, 8, 0xa8b0cc)).rect(16, 12, 4, 4, 0x1c3c24).rect(16, 12, 3, 3, 0x6cf47c).rect(16, 12, 1, 1, 0xf0fff0);
        [ [ 8, 5 ], [ 25, 5 ] ].forEach(([ x ]) => p.rect(x, 26, 3, 8, 0x5c2c10).rect(x, 26, 1, 8, 0xc87c30));
        p.rect(14, 29, 8, 3, 0x5c2c10);
        [ 15, 17, 19, 20 ].forEach((x) => p.rect(x, 29, 1, 3, 0xf4d890));
        [ [ 2, 3 ], [ 31, 3 ], [ 2, 22 ], [ 31, 22 ] ].forEach(([ x, y ]) => bolt(p, x, y, 0x8c4c14, 0xffd070, 0xffffff));
    }
};

/** The block which falls in sudden death looks the same everywhere: heavy and hostile. */
function weight (p)
{
    solid(p, { ink: 0x0c0816, light: 0xa8a0c8, top: 0x4c4668, shade: 0x302a48, face: 0x2c2640, faceDark: 0x181426 }, { grain: rough(8, 0.7) });
    p.rect(6, 4, 24, 20, 0x201a34).rect(7, 5, 23, 19, 0x6c6490).rect(7, 5, 22, 18, 0x282240);

    //  Skull
    p.part(0x100c1c, (q) => q.ball(18, 12.4, 8, 6.8, [ 0xa8909c, 0xe8d4c8, 0xfff4e8, 0xffffff ]).rect(14, 17, 8, 5, 0xf4e0d4).rect(20, 17, 2, 5, 0xc4aca8));
    p.oval(14.6, 12.6, 2.5, 2.7, 0x3c0c1c).oval(21.4, 12.6, 2.5, 2.7, 0x3c0c1c).oval(14.9, 13, 1.5, 1.7, 0xff3c2c).oval(21.7, 13, 1.5, 1.7, 0xff3c2c).rect(14, 12, 1, 1, 0xffd0b0).rect(21, 12, 1, 1, 0xffd0b0);
    p.poly([ [ 18, 14.4 ], [ 19.4, 17 ], [ 16.6, 17 ] ], 0x3c0c1c).rect(16, 19, 1, 3, 0x282240).rect(18, 19, 1, 3, 0x282240).rect(20, 19, 1, 3, 0x282240);
    p.each(1, 27, 35, 33, (x, y, ix, iy) => ((ix + iy) % 12 < 6 ? (iy < 28 ? 0xff8a5c : 0xe8432c) : 0x181426));
    [ [ 2, 3 ], [ 31, 3 ], [ 2, 22 ], [ 31, 22 ] ].forEach(([ x, y ]) => bolt(p, x, y, 0x201a34, 0x8c84ac, 0xe0d8f8));
}

export const THEMES = { garden, ice, factory, desert, candy, space };

export function tiles (name)
{
    const theme = THEMES[name];
    const soft = (cell) => theme.soft(fine(cell));

    return sheet(8, 2, S, S, (cell, col, row) =>
    {
        const p = fine(cell);
        const i = row * 8 + col;

        if (i < 4)
        {
            theme.floor(p, i % 2 === 1);

            if (i > 1)
            {
                //  Shadow of the solid tile above, fading out in a dither pattern
                p.recolor((c, x, y) => (y < 7 || dither(x, y, 1 - (y - 6) / 4) ? mix(c, theme.shadow, y < 2 ? 0.8 : 0.66) : c));
            }
        }
        else if (i === 4)
        {
            theme.pillar(p);
        }
        else if (i < 8)
        {
            theme.wall(p, [ 'h', 'v', 'corner' ][i - 5]);
        }
        else if (i === 8)
        {
            soft(cell);
        }
        else if (i < 15)
        {
            crumble(cell, soft, i - 9);
        }
        else
        {
            weight(p);
        }
    });
}

// Arena events

export const events = sheet(8, 2, S, S, (cell, col, row) =>
{
    const p = fine(cell);

    if (row === 0 && col < 2)
    {
        //  Ice, bluer and glossier than the floor of the ice arena
        p.each(0, 0, T, T, (x, y, ix, iy) =>
        {
            const s = (ix + iy + col * 14) % 36;
            const rim = Math.min(ix, iy, T - 1 - ix, T - 1 - iy);

            return tone([ 0x4ca4e4, 0x7cc8f8, 0xb4e8ff, 0xf4fdff ], 0.32 + (noise(ix / 9, iy / 7, col) - 0.5) * 0.4 + (s < 5 || (s > 7 && s < 10) ? 0.42 : 0) + (rim < 1 ? 0.2 : 0), ix, iy);
        });

        const crack = col ? [ [ 22, 8 ], [ 26, 11 ], [ 26, 16 ], [ 30, 19 ] ] : [ [ 6, 25 ], [ 11, 26 ], [ 13, 30 ], [ 19, 30 ] ];

        crack.slice(1).forEach((to, i) => p.line(...crack[i], ...to, 1, 0x3c8cd0).line(crack[i][0], crack[i][1] + 1, to[0], to[1] + 1, 0.8, 0xf4fdff));
        p.line(...crack[1], crack[1][0] - 4, crack[1][1] + 4, 0.8, 0x54a8e4);
    }
    else if (row === 0 && col < 6)
    {
        //  Belt: chevrons repeat every 18 px and move 4.5 px per frame
        const shift = (col - 2) * 4.5;

        p.each(0, 0, T, T, (x, y, ix, iy) =>
        {
            const run = ((ix + 0.5 - shift + 36) % 18);

            if (iy < 1 || iy > T - 2 || iy === 5 || iy === T - 6)
            {
                return INK;
            }

            //  Rails with rollers
            if (iy < 5 || iy > T - 6)
            {
                const roll = (run % 9) / 9;

                return iy === 1 || iy === T - 5 ? 0xd4d8ec : roll < 0.3 ? 0x5a5e80 : roll < 0.45 ? 0xe4e8f8 : 0x9ca0c0;
            }

            const v = (run + Math.abs(iy - 17.5)) % 18;

            return v < 6 ? (v < 1 ? 0xfff0a0 : v > 5 ? 0xd8901c : 0xffc62a) : v < 7 ? 0x1c1a30 : run < 1 ? 0x26243c : tone([ 0x343250, 0x46446a ], 0.8 - Math.abs(iy - 17.5) / 16, ix, iy);
        });
    }
    else if (row === 0)
    {
        const [ main, dark, light ] = col === 6 ? [ 0xff3c32, 0x5c0c20, 0xffa08c ] : [ 0xffe14a, 0x6c3008, 0xffffe0 ];

        p.part(dark, (q) =>
        {
            for (const [ x, y, dx, dy ] of [ [ 3, 3, 1, 1 ], [ 33, 3, -1, 1 ], [ 3, 33, 1, -1 ], [ 33, 33, -1, -1 ] ])
            {
                q.rect(dx > 0 ? x : x - 9, dy > 0 ? y : y - 3, 9, 3, main).rect(dx > 0 ? x : x - 3, dy > 0 ? y : y - 9, 3, 9, main).rect(dx > 0 ? x : x - 9, dy > 0 ? y : y - 3, 9, 1, light);
            }

            q.poly([ [ 14, 7 ], [ 22, 7 ], [ 20, 21 ], [ 16, 21 ] ], main).oval(18, 26, 3, 3, main).rect(15, 8, 1, 9, light).rect(16, 24, 2, 2, light);
        });
    }
    else if (col < 2)
    {
        p.part(0x35205c, (q) =>
        {
            const x = col * 3;

            q.poly([ [ 4 + x, 13 ], [ 15 + x, 13 ], [ 15 + x, 6 ], [ 29 + x, 18 ], [ 15 + x, 30 ], [ 15 + x, 23 ], [ 4 + x, 23 ] ], 0xb880e8);
            q.poly([ [ 4 + x, 13 ], [ 15 + x, 13 ], [ 15 + x, 6 ], [ 28 + x, 17 ], [ 4 + x, 17 ] ], 0xdcb4fc).line(5 + x, 13.6, 16 + x, 13.6, 1, 0xffffff).line(16 + x, 7, 27.5 + x, 17, 1, 0xffffff);
        });
    }
    else if (col < 4)
    {
        //  Teleporter: a glowing whirl set into a ring of stone with runes
        const turn = (col - 2) * 0.17;

        solid(p, { ink: 0x1c0e3c, light: 0x9c84dc, top: 0x54408c, shade: 0x3c2c6c, face: 0x54408c, faceDark: 0x3c2c6c }, { depth: 1, grain: rough(4, 0.6) });
        p.oval(18, 18, 15.6, 15.6, 0x1c0e3c).oval(18, 18, 14.6, 14.6, 0x7a64bc).oval(18.4, 18.4, 14, 14, 0x241448);
        p.each(3, 3, 33, 33, (x, y, ix, iy) =>
        {
            const d = Math.hypot(x - 18, y - 18);
            const arm = ((Math.atan2(y - 18, x - 18) / (Math.PI * 2) + 1 + d * 0.045 - turn) * 3) % 1;

            return d > 13 ? null : d < 2.6 ? 0xffffff : tone([ 0x2c2484, 0x2c6cd8, 0x4cc8f8, 0xc8fcff ], (arm < 0.5 ? arm * 2 : 2 - arm * 2) * 0.95 + (1 - d / 13) * 0.25 - 0.08, ix, iy);
        });

        for (const [ x, y ] of [ [ 2, 2 ], [ 30, 2 ], [ 2, 30 ], [ 30, 30 ] ])
        {
            const c = col === 2 ? 0x9cf6ff : 0xff6ad0;

            p.rect(x, y, 4, 4, 0x1c0e3c).rect(x + 1, y, 2, 4, c).rect(x, y + 1, 4, 2, c).rect(x + 1, y + 1, 1, 1, 0xffffff);
        }
    }
    else if (col < 6)
    {
        //  Bomb turner: an arrow on a floor plate
        const lit = col === 5;

        p.part(0x0e2430, (q) => q.rect(4, 2, 28, 32, 0x2c6c74).rect(2, 4, 32, 28, 0x2c6c74).each(3, 3, 33, 33, (x, y, ix, iy) => tone([ 0x1f545e, 0x34808a ], 0.7 - (ix + iy - 30) / 60 + (iy % 3 ? 0 : -0.15), ix, iy)).rect(4, 2, 28, 1, 0x7cd4cc).rect(2, 4, 1, 28, 0x7cd4cc).rect(4, 33, 28, 1, 0x1c4c54).rect(33, 4, 1, 28, 0x1c4c54));
        [ [ 4, 4 ], [ 29, 4 ], [ 4, 29 ], [ 29, 29 ] ].forEach(([ x, y ]) => bolt(p, x, y, 0x1c4c54, 0x5cb4b0, 0xd0fff4));

        const arrow = [ [ 7, 14 ], [ 18, 14 ], [ 18, 8 ], [ 30, 18 ], [ 18, 28 ], [ 18, 22 ], [ 7, 22 ] ];

        p.poly(arrow.map(([ x, y ]) => [ x + 1, y + 1.4 ]), 0x123840).poly(arrow, lit ? 0xd0ff90 : 0x7cd450).poly([ [ 7, 14 ], [ 18, 14 ], [ 18, 8 ], [ 29, 17 ], [ 7, 16 ] ], lit ? 0xffffff : 0xc0f890);
    }
});

// Things lying on the floor. Pale on purpose, so nobody takes them for a power-up

const DECOR = {
    garden: [
        (p) => p.ball(9, 15, 7, 4, [ 0x9cc8dc, 0xd4ecf8, 0xffffff ]).ball(16, 17, 5, 3, [ 0x9cc8dc, 0xd4ecf8, 0xffffff ]),
        (p) => p.part(0x3a6c70, (q) => q.ball(8, 16, 3, 2, [ 0x7c98a8, 0xa8c0cc ]).ball(13, 18, 2, 1.5, [ 0x7c98a8, 0xa8c0cc ])),
        (p) => p.line(5, 18, 17, 9, 1.4, 0x6c5a50).line(11, 13, 10, 8, 1, 0x6c5a50).line(14, 11, 18, 13, 1, 0x6c5a50),
        (p) => paw(paw(p, 3, 13, 0x48937a), 12, 4, 0x48937a)
    ],
    ice: [
        (p) => p.line(2, 6, 9, 11, 1, 0x84b4d8).line(9, 11, 13, 9, 1, 0x84b4d8).line(13, 9, 21, 17, 1, 0x84b4d8).line(10, 11, 8, 19, 1, 0x84b4d8).line(9, 12, 13, 10, 1, 0xf4fcff),
        (p) => p.ball(12, 16, 8, 4, [ 0xb0d4ec, 0xe4f4fc, 0xffffff ]),
        (p) => p.oval(12, 12, 6, 3, 0x9cc4e0).poly([ [ 17, 12 ], [ 21, 9 ], [ 21, 15 ] ], 0x9cc4e0).rect(8, 11, 1, 1, 0x5c8cb8),
        (p) => p.rect(11, 6, 1, 7, 0xffffff).rect(8, 9, 7, 1, 0xffffff).rect(17, 16, 1, 3, 0xffffff).rect(16, 17, 3, 1, 0xffffff)
    ],
    factory: [
        (p) => p.oval(11, 13, 7, 4, 0x4c485e).oval(15, 16, 4, 2.4, 0x4c485e).oval(9, 12, 2, 1, 0x7c7892),
        (p) => p.part(0x3c384e, (q) => q.oval(8, 9, 2, 2, 0x9c98b4).oval(15, 16, 2, 2, 0x9c98b4)).rect(7, 9, 2, 1, 0x4c485e).rect(15, 15, 1, 2, 0x4c485e),
        (p) => p.each(5, 6, 19, 18, (x, y) => (Math.floor(x) % 3 === 0 ? 0x787490 : 0x3c384e)),
        (p) => p.ball(8, 17, 5, 2.6, [ 0xa8b8cc, 0xe0ecf8, 0xffffff ]).ball(15, 18, 4, 2, [ 0xa8b8cc, 0xe0ecf8, 0xffffff ])
    ],
    desert: [
        (p) => p.line(6, 16, 16, 10, 1.6, 0xfff4d8).oval(6, 15, 1.6, 1.6, 0xfff4d8).oval(7, 18, 1.6, 1.6, 0xfff4d8).oval(16, 8.6, 1.6, 1.6, 0xfff4d8).oval(17.4, 11, 1.6, 1.6, 0xfff4d8),
        (p) => p.part(0xb08858, (q) => q.ball(9, 15, 3.4, 2.2, [ 0xc8a068, 0xe8c890 ]).ball(15, 18, 2, 1.4, [ 0xc8a068, 0xe8c890 ])),
        (p) => p.line(4, 7, 10, 10, 1, 0xc8a064).line(10, 10, 12, 16, 1, 0xc8a064).line(12, 16, 20, 18, 1, 0xc8a064).line(10, 10, 16, 7, 1, 0xc8a064),
        (p) => paw(paw(p, 3, 13, 0xd0ac6c), 12, 4, 0xd0ac6c)
    ],
    candy: [
        (p) => p.rect(6, 8, 3, 1, 0xff9cc0).rect(14, 6, 1, 3, 0x9cdcec).rect(10, 15, 3, 1, 0xffd48c).rect(17, 16, 1, 3, 0xa8e0a0).rect(5, 17, 1, 2, 0x9cdcec),
        (p) => p.ball(8, 15, 2.4, 1.8, [ 0xd8a878, 0xf0cc9c ]).ball(14, 17, 1.6, 1.2, [ 0xd8a878, 0xf0cc9c ]).ball(13, 10, 1.2, 1, [ 0xd8a878, 0xf0cc9c ]),
        (p) => p.ball(12, 14, 7, 4, [ 0xe0d0f0, 0xf8f4ff, 0xffffff ]),
        (p) => paw(paw(p, 3, 13, 0xeca8c8), 12, 4, 0xeca8c8)
    ],
    space: [
        (p) => p.line(3, 5, 9, 12, 1, 0x5c8cc0).line(9, 12, 7, 19, 1, 0x5c8cc0).line(9, 12, 19, 15, 1, 0x5c8cc0),
        (p) => p.rect(10, 11, 4, 1, 0x8cb8e0).rect(11, 10, 2, 3, 0x8cb8e0).rect(11, 11, 1, 1, 0xffffff).rect(4, 18, 1, 1, 0x7cf0c0).rect(19, 5, 1, 1, 0x7cf0c0),
        (p) => p.rect(4, 15, 16, 1, 0x3c6898).rect(4, 15, 1, 5, 0x3c6898).rect(19, 8, 1, 8, 0x3c6898).rect(3, 19, 3, 2, 0x3ce0b0),
        (p) => paw(paw(p, 3, 13, 0x2c6c84), 12, 4, 0x2c6c84)
    ]
};

/** 4 decorations for each arena, one arena per row, in the order of THEMES. */
export const decor = sheet(4, 6, S, S, (p, col, row) => DECOR[Object.keys(THEMES)[row]][col](p));
