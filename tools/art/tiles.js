/** The three arenas and the overlays for arena events. */
import { mix, Pixels, random, sheet } from './pixels.js';
import { paw, wolfHead } from './motifs.js';
import { INK } from './palette.js';

const S = 24;

/**
 * A solid tile seen slightly from the front: a lit top and a darker face below,
 * with a dark rim so it stands out from the floor.
 */
function solid (p, { ink, light, top, shade, face, faceDark }, depth = 6)
{
    p.rect(0, 0, S, S, ink);
    p.rect(1, 1, 22, 22 - depth, top).rect(1, 1, 22, 1, light).rect(1, 1, 1, 22 - depth, light);
    p.rect(22, 2, 1, 21 - depth, shade).rect(2, 22 - depth, 21, 1, shade);
    p.rect(1, 23 - depth, 22, depth, face).rect(1, 22, 22, 1, faceDark);
}

/** Fine grain and soft shade at the lower right, so that large faces don't look flat. */
function finish (p, strength, seed)
{
    const next = random(seed);

    return p.recolor((c, x, y) =>
    {
        const grain = next();
        const shade = Math.max(0, (x + y - 24) / 22) * strength;
        const d = mix(c, 0x14183c, shade * 0.22);

        return grain < 0.13 ? mix(d, 0xffffff, strength * 0.2) : grain > 0.87 ? mix(d, 0x14183c, strength * 0.2) : d;
    });
}

/** Splits a tile into 16 pieces which fly apart, shrinking as they go. */
function crumble (p, tile, step)
{
    const next = random(9);
    const source = new Pixels(S, S);

    tile(source);

    for (let i = 0; i < 16; i++)
    {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const vx = (col - 1.5) * 1.1 + (next() - 0.5);
        const vy = (row - 1.5) * 0.9 - 0.8 + (next() - 0.5);
        const size = Math.round(6 - step * 1.1 + next() * 0.8);
        const x = Math.round(col * 6 + (6 - size) / 2 + vx * step);
        const y = Math.round(row * 6 + (6 - size) / 2 + vy * step + step * step * 0.32);

        for (let py = 0; py < size; py++)
        {
            for (let px = 0; px < size; px++)
            {
                const c = source.get(col * 6 + px, row * 6 + py);

                p.put(x + px, y + py, step === 0 ? mix(c, 0xffffff, 0.55) : c);
            }
        }
    }
}

/** Snow along the top of a solid tile, with a soft lower edge. */
function snowTop (p, depth = 3)
{
    p.each(1, 1, 23, depth + 4, (x, y) =>
    {
        const edge = depth + 1 + Math.sin(x * 0.9 + depth) * 1.3;

        return y < edge - 1 ? 0xffffff : y < edge ? 0xb4d8f4 : null;
    });
}

// Garden: a clearing in the wolf woods, with a dusting of snow

const garden = {
    floor (p, odd)
    {
        const [ base, dark, light ] = odd ? [ 0x5aa884, 0x48937a, 0xd8f0f4 ] : [ 0x68b68e, 0x54a080, 0xe8f8fc ];
        const next = random(odd ? 5 : 12);

        p.rect(0, 0, S, S, base);

        for (let i = 0; i < 6; i++)
        {
            const x = 2 + Math.floor(next() * 18);
            const y = 2 + Math.floor(next() * 19);

            //  A tuft of grass
            p.rect(x, y, 1, 2, dark).rect(x + 2, y, 1, 2, dark).rect(x + 1, y + 1, 1, 1, light);
        }

        if (odd)
        {
            paw(p, 13, 13, dark);
        }
    },
    shadow: 0x2c5c6c,
    pillar (p)
    {
        solid(p, { ink: 0x2c2c48, light: 0xe6e8f4, top: 0xb4b8d0, shade: 0x8288a8, face: 0x767c9e, faceDark: 0x565a7c });
        //  Carved paw under a cap of snow
        p.rect(6, 5, 12, 8, 0x8288a8).rect(7, 6, 11, 7, 0xc8ccde).rect(7, 6, 10, 6, 0x9da2c0);
        p.rect(4, 19, 1, 3, 0x565a7c).rect(12, 18, 1, 2, 0x565a7c).rect(18, 19, 1, 3, 0x565a7c);
        paw(p, 8, 6, 0x6c7298);
        snowTop(p, 2);
    },
    wall (p, kind)
    {
        //  Fir branches with snow on them
        p.rect(0, 0, S, S, 0x14404c);

        const next = random(kind.length * 31);

        for (let i = 0; i < 25; i++)
        {
            //  Leaves in staggered rows, wrapped round so that neighbours join
            const y = Math.floor(i / 5) * 5;
            const x = (i % 5) * 5 + (Math.floor(i / 5) % 2 ? 2 : 0) + Math.floor(next() * 2);

            p.rect(x, y + 1, 4, 3, 0x246454).rect(x + 1, y, 2, 1, i % 3 ? 0x3c8c6c : 0xffffff).rect(x, y + 1, 2, 1, i % 3 ? 0x4ca47c : 0xd4ecf8).rect(x + 1, y + 4, 2, 1, 0x1c5048);
        }

        if (kind === 'corner')
        {
            //  Stone post
            solid(p.view(0, 0), { ink: 0x2c2c48, light: 0xe6e8f4, top: 0xb4b8d0, shade: 0x8288a8, face: 0x767c9e, faceDark: 0x565a7c });
            //  A lantern, always lit
            p.part(0x2c2c48, (q) => q.rect(8, 5, 8, 9, 0xff8a2a).rect(9, 6, 6, 7, 0xffd03a).rect(11, 7, 2, 4, 0xfff6c8).rect(7, 4, 10, 1, 0x565a7c).rect(7, 14, 10, 1, 0x565a7c));
            snowTop(p, 1);
        }
        else if (kind === 'h')
        {
            p.rect(0, 0, S, 1, 0x0c2c3c).rect(0, 1, S, 2, 0xffffff).rect(0, 3, S, 1, 0xb4d8f4).rect(0, 22, S, 2, 0x0c2c3c);
            p.rect(5, 9, 2, 2, 0xf05048).rect(17, 14, 2, 2, 0xf05048);
        }
        else
        {
            p.rect(0, 0, 1, S, 0x0c2c3c).rect(1, 0, 2, S, 0xe8f6ff).rect(23, 0, 1, S, 0x0c2c3c).rect(22, 0, 1, S, 0x14404c);
            p.rect(15, 5, 2, 2, 0xf05048);
        }
    },
    soft (p)
    {
        //  Wooden crate
        solid(p, { ink: 0x43201c, light: 0xf0bd78, top: 0xc88848, shade: 0x945828, face: 0x945828, faceDark: 0x6c3a20 });
        p.rect(4, 4, 16, 10, 0x945828).rect(5, 5, 14, 9, 0xb87a40);
        p.rect(5, 8, 14, 1, 0x945828).rect(5, 11, 14, 1, 0x945828);
        p.line(6, 13, 18, 5.5, 3, 0xdca05c, true).line(6, 14.4, 18, 7, 1, 0x8a5026, true);

        for (const [ x, y ] of [ [ 2, 2 ], [ 20, 2 ], [ 2, 14 ], [ 20, 14 ] ])
        {
            p.rect(x, y, 2, 2, 0x5c3424).rect(x, y, 1, 1, 0xfff0c8);
        }

        p.rect(8, 18, 1, 4, 0x6c3a20).rect(16, 18, 1, 4, 0x6c3a20);
        snowTop(p, 2);
    }
};

// Ice

const ice = {
    floor (p, odd)
    {
        const [ base, dark, light ] = odd ? [ 0xb4dcf0, 0x9ecbe6, 0xd2eefa ] : [ 0xc6e8f6, 0xb0d8ec, 0xe4f7ff ];

        p.rect(0, 0, S, S, base).rect(0, 23, S, 1, dark).rect(23, 0, 1, S, dark);

        //  Glints and a hairline crack
        if (odd)
        {
            p.rect(4, 15, 1, 1, light).rect(5, 14, 1, 1, light).rect(6, 13, 1, 1, light).rect(6, 16, 1, 1, light).rect(7, 15, 1, 1, light).rect(8, 14, 1, 1, light).rect(9, 13, 1, 1, light);
            p.rect(16, 6, 2, 1, dark).rect(18, 7, 1, 2, dark).rect(19, 9, 2, 1, dark);
        }
        else
        {
            p.rect(14, 8, 1, 1, light).rect(15, 7, 1, 1, light).rect(16, 6, 1, 1, light).rect(16, 9, 1, 1, light).rect(17, 8, 1, 1, light).rect(18, 7, 1, 1, light);
            p.rect(5, 17, 3, 1, dark).rect(8, 16, 1, 1, dark);
        }
    },
    shadow: 0x6a9cc8,
    pillar (p)
    {
        solid(p, { ink: 0x1c2c6c, light: 0xd8f4ff, top: 0x6aa4ec, shade: 0x3c6cc4, face: 0x3458ac, faceDark: 0x24408c });
        //  Facets
        p.poly([ [ 5, 14 ], [ 5, 9 ], [ 10, 4 ], [ 18, 4 ], [ 18, 9 ], [ 13, 14 ] ], 0x8cc4fa);
        p.poly([ [ 5, 14 ], [ 5, 9 ], [ 10, 4 ], [ 13, 4 ] ], 0xc4ecff);
        p.rect(4, 18, 1, 4, 0x6aa4ec).rect(5, 18, 1, 2, 0x6aa4ec).rect(17, 18, 1, 3, 0x24408c);
    },
    wall (p, kind)
    {
        //  Glacier wall with snow on top
        const c = { ink: 0x1c2c6c, light: 0xffffff, top: 0xe8f6ff, shade: 0xb0d0ee, face: 0x4c78cc, faceDark: 0x34549c };

        if (kind === 'v')
        {
            p.rect(0, 0, S, S, 0xe8f6ff).rect(0, 0, 1, S, c.ink).rect(23, 0, 1, S, c.ink).rect(1, 0, 2, S, 0xffffff).rect(20, 0, 3, S, 0xb0d0ee);
            p.rect(8, 6, 4, 1, 0xc8e0f4).rect(12, 16, 5, 1, 0xc8e0f4).rect(19, 3, 1, 5, 0xb0d0ee).rect(19, 14, 1, 6, 0xb0d0ee);

            return;
        }

        p.rect(0, 0, S, S, c.top).rect(0, 0, S, 1, c.ink).rect(0, 1, S, 2, 0xffffff);
        p.rect(0, 14, S, 9, c.face).rect(0, 14, S, 1, c.shade).rect(0, 23, S, 1, c.ink).rect(0, 21, S, 2, c.faceDark);

        //  Snow hangs over the edge, with icicles
        [ [ 0, 4, 3 ], [ 6, 2, 5 ], [ 10, 5, 2 ], [ 17, 2, 6 ], [ 20, 3, 3 ] ].forEach(([ x, w, h ]) => p.rect(x, 14, w, h, 0xe8f6ff).rect(x + w - 1, 14, 1, h, 0xb0d0ee));

        if (kind === 'corner')
        {
            p.part(c.ink, (q) => q.ball(12, 11, 8, 7.5, [ 0x8cb4e4, 0xb8d8f4, 0xe8f6ff, 0xffffff ]));
        }
    },
    soft (p)
    {
        //  Packed snow bricks, warm shaded so they differ from the floor
        solid(p, { ink: 0x3c3a78, light: 0xffffff, top: 0xf4f6ff, shade: 0xb4b0e0, face: 0xa49cd8, faceDark: 0x7c74b8 });
        p.rect(1, 8, 22, 1, 0xb4b0e0).rect(1, 9, 22, 1, 0xffffff).rect(11, 1, 1, 7, 0xb4b0e0).rect(12, 2, 1, 6, 0xffffff);
        p.rect(6, 9, 1, 7, 0xb4b0e0).rect(17, 9, 1, 7, 0xb4b0e0).rect(3, 4, 4, 1, 0xd8d8f4).rect(14, 5, 5, 1, 0xd8d8f4).rect(9, 12, 5, 1, 0xd8d8f4);
        p.rect(11, 17, 1, 5, 0x7c74b8).rect(4, 19, 3, 1, 0xc4bcf0);
    }
};

// Factory

const factory = {
    floor (p, odd)
    {
        const [ base, dark, light ] = odd ? [ 0x5e5a72, 0x4e4a62, 0x6e6a84 ] : [ 0x6a667e, 0x565268, 0x7c7892 ];

        p.rect(0, 0, S, S, base).rect(0, 0, S, 1, light).rect(0, 0, 1, S, light).rect(0, 23, S, 1, dark).rect(23, 0, 1, S, dark);

        for (const [ x, y ] of [ [ 3, 3 ], [ 20, 3 ], [ 3, 20 ], [ 20, 20 ] ])
        {
            p.rect(x, y, 1, 1, dark).rect(x - 1, y - 1, 1, 1, light);
        }

        if (odd)
        {
            //  Tread pattern
            for (let i = 0; i < 6; i++)
            {
                const x = 7 + (i % 3) * 4;
                const y = 9 + Math.floor(i / 3) * 5;

                p.rect(x, y + 1, 1, 1, light).rect(x + 1, y, 1, 1, light);
            }
        }
    },
    shadow: 0x322e44,
    pillar (p)
    {
        solid(p, { ink: 0x14202c, light: 0xb4f0e8, top: 0x4ca8a8, shade: 0x2c7480, face: 0x24606c, faceDark: 0x184450 });
        //  The pack's badge in steel
        wolfHead(p, 7, 5, { fur: 0x1c4c5c, soft: 0x1c4c5c, eye: 0x1c4c5c, nose: 0x1c4c5c });
        wolfHead(p, 6, 4, { fur: 0xc4e0e8, soft: 0x84acb8, eye: 0xff8a2a, nose: 0x14202c });
        p.rect(4, 19, 2, 2, 0x4ca8a8).rect(18, 19, 2, 2, 0x4ca8a8);
    },
    wall (p, kind)
    {
        const steel = { ink: 0x181428, light: 0xd0d4e8, top: 0x8c90b0, shade: 0x64688c, face: 0x4c4e70, faceDark: 0x34344c };

        if (kind === 'corner')
        {
            solid(p, steel);
            p.oval(12, 9, 6, 6, 0x34344c).oval(12, 9, 5, 5, 0xe8432c).oval(11, 8, 2.4, 2.4, 0xffb08a);

            return;
        }

        const across = kind === 'h';

        //  Steel beam with a hazard stripe. Stripes repeat every 12 px, so tiles join
        p.each(0, 0, S, S, (x, y) =>
        {
            const u = across ? y : x;
            const v = across ? x : y;

            if (u < 1 || u > 23)
            {
                return steel.ink;
            }

            if (u > 8 && u < 16)
            {
                return (v + u) % 12 < 6 ? 0xffc62a : 0x2a2438;
            }

            return u < 2 ? steel.light : u < 7 ? steel.top : u < 8 || u < 17 ? steel.ink : u < 21 ? steel.shade : steel.face;
        });

        for (const at of [ 5, 17 ])
        {
            across ? p.rect(at, 4, 2, 2, steel.light).rect(at, 18, 2, 2, steel.light) : p.rect(4, at, 2, 2, steel.light).rect(18, at, 2, 2, steel.light);
        }
    },
    soft (p)
    {
        //  Rusty container
        solid(p, { ink: 0x3c1820, light: 0xffc890, top: 0xe08048, shade: 0xa84c30, face: 0xa04430, faceDark: 0x742c28 });

        for (let x = 4; x < 20; x += 4)
        {
            p.rect(x, 3, 2, 12, 0xb85c38).rect(x + 2, 3, 1, 12, 0xf4a468);
        }

        p.rect(3, 7, 18, 4, 0xf0e0c0).rect(3, 10, 18, 1, 0xc8a888).rect(6, 8, 2, 1, 0x742c28).rect(9, 8, 5, 1, 0x742c28).rect(15, 8, 3, 1, 0x742c28);
        p.rect(5, 18, 1, 4, 0x742c28).rect(11, 18, 1, 4, 0x742c28).rect(17, 18, 1, 4, 0x742c28);
    }
};

// Desert

const TEMPLE = { ink: 0x4c2820, light: 0xfff0c0, top: 0xe4b46c, shade: 0xb47c44, face: 0xa86c3c, faceDark: 0x7c4a30 };

const desert = {
    floor (p, odd)
    {
        const [ base, dark, light ] = odd ? [ 0xe8cc8c, 0xd4b272, 0xf6e0a8 ] : [ 0xf2d89c, 0xe0c080, 0xffecb8 ];

        p.rect(0, 0, S, S, base);

        //  Ripples in the sand
        for (const [ x, y, w ] of odd ? [ [ 3, 6, 6 ], [ 9, 7, 4 ], [ 14, 17, 6 ], [ 4, 20, 3 ] ] : [ [ 12, 4, 7 ], [ 2, 13, 5 ], [ 7, 14, 6 ], [ 17, 20, 4 ] ])
        {
            p.rect(x, y, w, 1, dark).rect(x, y + 1, w - 1, 1, light);
        }

        p.rect(odd ? 19 : 5, odd ? 4 : 19, 2, 1, dark);
    },
    shadow: 0xa06c48,
    pillar (p)
    {
        solid(p, TEMPLE);
        //  A carved wolf with turquoise eyes
        p.rect(4, 4, 16, 10, 0xb47c44).rect(5, 5, 15, 9, 0xf4cc88);
        wolfHead(p, 7, 4, { fur: 0x9c6034, soft: 0xf4cc88, eye: 0x2cc4b4, nose: 0x4c2820 });
        p.rect(4, 19, 16, 1, 0x7c4a30).rect(8, 18, 1, 4, 0x7c4a30).rect(15, 18, 1, 4, 0x7c4a30);
    },
    wall (p, kind)
    {
        if (kind === 'corner')
        {
            solid(p, TEMPLE);
            p.part(TEMPLE.ink, (q) => q.poly([ [ 12, 2 ], [ 20, 15 ], [ 4, 15 ] ], 0xf4cc88).poly([ [ 12, 2 ], [ 20, 15 ], [ 12, 15 ] ], 0xb47c44));
            p.rect(11, 9, 2, 2, 0x2cc4b4);

            return;
        }

        const across = kind === 'h';

        //  Big blocks with a turquoise band
        p.each(0, 0, S, S, (x, y) =>
        {
            const u = across ? y : x;
            const v = across ? x : y;

            if (u < 1 || u > 23)
            {
                return TEMPLE.ink;
            }

            if (u > 9 && u < 14)
            {
                return u < 10 || u > 13 ? TEMPLE.ink : v % 8 < 4 ? 0x1c9c98 : 0x2cc4b4;
            }

            const joint = (v + (u > 13 ? 12 : 0)) % 24;

            return joint < 1 ? TEMPLE.faceDark : u < 2 ? TEMPLE.light : u < 9 ? TEMPLE.top : u < 10 || u < 15 ? TEMPLE.faceDark : u < 21 ? TEMPLE.shade : TEMPLE.face;
        });
    },
    soft (p)
    {
        //  Clay bricks
        solid(p, { ink: 0x50201c, light: 0xffb080, top: 0xd4683c, shade: 0x9c3c2c, face: 0x943a2c, faceDark: 0x6c2824 });
        p.rect(1, 6, 22, 1, 0x9c3c2c).rect(1, 11, 22, 1, 0x9c3c2c).rect(1, 7, 22, 1, 0xf08c58).rect(1, 12, 22, 1, 0xf08c58);
        p.rect(8, 1, 1, 5, 0x9c3c2c).rect(16, 1, 1, 5, 0x9c3c2c).rect(5, 7, 1, 4, 0x9c3c2c).rect(12, 7, 1, 4, 0x9c3c2c).rect(19, 7, 1, 4, 0x9c3c2c).rect(8, 12, 1, 4, 0x9c3c2c).rect(16, 12, 1, 4, 0x9c3c2c);
        p.rect(6, 17, 1, 5, 0x6c2824).rect(17, 17, 1, 5, 0x6c2824);
    }
};

// Candy: a gingerbread house in the snow

const BISCUIT = { ink: 0x6c3424, light: 0xffeab8, top: 0xf0be74, shade: 0xcc8c48, face: 0xc4803c, faceDark: 0x985a2c };

const candy = {
    floor (p, odd)
    {
        const [ base, dark, light ] = odd ? [ 0xf8c4dc, 0xeca8c8, 0xffdcec ] : [ 0xffe4ee, 0xf8cce0, 0xffffff ];

        p.rect(0, 0, S, S, base).rect(0, 23, S, 1, dark).rect(23, 0, 1, S, dark);

        //  Sugar sprinkles, pale so nobody takes them for an item
        for (const [ x, y, flat, c ] of odd ? [ [ 5, 6, 1, light ], [ 16, 15, 0, light ], [ 8, 18, 1, dark ] ] : [ [ 15, 5, 0, dark ], [ 5, 14, 1, dark ], [ 17, 18, 1, light ] ])
        {
            p.rect(x, y, flat ? 3 : 1, flat ? 1 : 3, c);
        }
    },
    shadow: 0xb46c9c,
    pillar (p)
    {
        //  A peppermint on a block of icing
        solid(p, { ink: 0x5c1c4c, light: 0xffffff, top: 0x86e0d4, shade: 0x4cb0b0, face: 0x3c98a0, faceDark: 0x2c7484 });
        p.part(0x8c1c44, (q) => q.each(4, 1, 20, 17, (x, y) =>
        {
            const d = Math.hypot(x - 12, y - 9);
            const swirl = ((Math.atan2(y - 9, x - 12) / (Math.PI * 2) + 1 + d * 0.035) * 6) % 1;

            return d > 6.4 ? null : swirl < 0.5 ? (x + y > 24 ? 0xd4304c : 0xf4506c) : (x + y > 24 ? 0xe4d0e4 : 0xffffff);
        }));
        p.rect(4, 19, 2, 2, 0x86e0d4).rect(11, 19, 2, 2, 0x86e0d4).rect(18, 19, 2, 2, 0x86e0d4);
    },
    wall (p, kind)
    {
        if (kind === 'corner')
        {
            solid(p, BISCUIT);
            p.part(0x8c1c44, (q) => q.ball(12, 9, 6.4, 6.4, [ 0xa82454, 0xe0406c, 0xff7a9c, 0xffd0dc ]));

            return;
        }

        const across = kind === 'h';

        //  Biscuit under white icing with a wavy edge
        p.each(0, 0, S, S, (x, y) =>
        {
            const u = across ? y : x;
            const v = across ? x : y;
            const edge = 13 + Math.sin(v / 24 * Math.PI * 4) * 2.4;

            if (u < 1 || u > 23)
            {
                return BISCUIT.ink;
            }

            return u < 2 ? 0xffffff : u < edge - 1 ? 0xf4f0ff : u < edge ? 0xc4b0dc : u < edge + 1 ? BISCUIT.faceDark : u < 21 ? BISCUIT.top : BISCUIT.shade;
        });

        for (const [ u, v, c ] of [ [ 4, 3, 0xff6a94 ], [ 8, 9, 0x5cd4e8 ], [ 5, 15, 0xffb83a ], [ 9, 20, 0x6cdc62 ] ])
        {
            across ? p.rect(v, u, 3, 1, c) : p.rect(u, v, 1, 3, c);
        }
    },
    soft (p)
    {
        //  A piece of chocolate
        solid(p, { ink: 0x38141c, light: 0xd89868, top: 0x9c5438, shade: 0x6c3028, face: 0x6c3028, faceDark: 0x4c2020 });

        for (const [ x, y ] of [ [ 3, 3 ], [ 13, 3 ], [ 3, 10 ], [ 13, 10 ] ])
        {
            p.rect(x, y, 8, 5, 0x6c3028).rect(x, y, 7, 4, 0xc07c50).rect(x + 1, y + 1, 6, 3, 0x9c5438);
        }

        p.rect(12, 17, 1, 5, 0x4c2020);
    }
};

// Space

const HULL = { ink: 0x14183c, light: 0xffffff, top: 0xc8d0e8, shade: 0x8c98c0, face: 0x6c78a8, faceDark: 0x4c5684 };

const space = {
    floor (p, odd)
    {
        //  Glass panes. Below them are stars and northern lights
        const [ base, dark, light ] = odd ? [ 0x1c3464, 0x142850, 0x3c6494 ] : [ 0x244074, 0x1a305c, 0x4874a4 ];

        p.rect(0, 0, S, S, base).rect(0, 0, S, 1, light).rect(0, 0, 1, S, light).rect(0, 23, S, 1, dark).rect(23, 0, 1, S, dark);

        p.each(1, 1, 23, 23, (x, y, ix, iy) =>
        {
            const d = y - (odd ? 13 : 9) - Math.sin((x + (odd ? 24 : 0)) / 48 * Math.PI * 2) * 4;

            return d < 0 && d > -7 && (ix + iy) % 2 ? mix(base, 0x3ce0b0, 0.34 + d * 0.035) : null;
        });

        for (const [ x, y, c ] of odd ? [ [ 6, 5, 0xb4c4ff ], [ 17, 12, 0x7c8cdc ], [ 9, 18, 0x7c8cdc ], [ 13, 8, 0x5c68b8 ] ] : [ [ 15, 6, 0x7c8cdc ], [ 5, 14, 0xb4c4ff ], [ 18, 19, 0x7c8cdc ], [ 9, 9, 0x5c68b8 ] ])
        {
            p.rect(x, y, 1, 1, c);
        }
    },
    shadow: 0x081430,
    pillar (p)
    {
        solid(p, HULL);
        //  A glowing paw on a screen
        p.rect(5, 3, 14, 12, 0x14183c).rect(6, 4, 12, 10, 0x0c3c4c);
        paw(p, 8, 5, 0x5cf4c0);
        p.rect(4, 19, 3, 1, 0x4ce4f4).rect(10, 19, 4, 1, 0x4ce4f4).rect(17, 19, 3, 1, 0x4ce4f4);
    },
    wall (p, kind)
    {
        if (kind === 'corner')
        {
            solid(p, HULL);
            p.rect(5, 4, 14, 11, HULL.ink).rect(6, 5, 12, 9, 0x146058).rect(6, 5, 12, 2, 0x2c9c88).rect(9, 8, 6, 3, 0x3ce0b0).rect(10, 9, 4, 1, 0xffffff);

            return;
        }

        const across = kind === 'h';

        p.each(0, 0, S, S, (x, y) =>
        {
            const u = across ? y : x;
            const v = across ? x : y;

            if (u < 1 || u > 23)
            {
                return HULL.ink;
            }

            if (u > 9 && u < 14)
            {
                return u < 10 || u > 13 ? HULL.ink : v > 4 && v < 19 ? (u < 11 ? 0xc4ffe4 : 0x3ce0b0) : 0x1c5c64;
            }

            return v < 1 ? HULL.shade : u < 2 ? HULL.light : u < 9 ? HULL.top : u < 15 ? HULL.ink : u < 21 ? HULL.shade : HULL.face;
        });
    },
    soft (p)
    {
        //  Cargo box
        solid(p, { ink: 0x301c10, light: 0xffeca0, top: 0xf0a430, shade: 0xb46c1c, face: 0xa85c1c, faceDark: 0x7c4018 });
        p.rect(4, 4, 16, 10, 0xb46c1c).rect(5, 5, 14, 8, 0x4c3420).rect(6, 6, 12, 6, 0xd88c28);
        p.rect(1, 8, 4, 2, 0x4c3420).rect(19, 8, 4, 2, 0x4c3420).rect(10, 7, 4, 4, 0x301c10).rect(11, 8, 2, 2, 0x6cf47c);
        p.rect(5, 17, 2, 5, 0x7c4018).rect(17, 17, 2, 5, 0x7c4018);
    }
};

/** The block which falls in sudden death looks the same everywhere: heavy and hostile. */
function weight (p)
{
    solid(p, { ink: 0x100c1c, light: 0x9890b8, top: 0x4c4668, shade: 0x342e4c, face: 0x2c2640, faceDark: 0x1c182c });
    p.rect(5, 4, 14, 11, 0x2c2640);
    //  Skull
    p.rect(8, 5, 8, 5, 0xffe8d8).rect(9, 10, 6, 3, 0xffe8d8).rect(9, 7, 2, 2, 0xe8332c).rect(13, 7, 2, 2, 0xe8332c).rect(11, 11, 1, 2, 0x2c2640).rect(13, 11, 1, 2, 0x2c2640);

    for (let x = 1; x < 23; x++)
    {
        for (let y = 18; y < 21; y++)
        {
            p.rect(x, y, 1, 1, (x + y) % 8 < 4 ? 0xe8432c : 0x1c182c);
        }
    }
}

export const THEMES = { garden, ice, factory, desert, candy, space };

export function tiles (name)
{
    const theme = THEMES[name];
    const soft = (p) =>
    {
        theme.soft(p);
        finish(p, 0.6, 7);
    };

    return sheet(8, 2, S, S, (p, col, row) =>
    {
        const i = row * 8 + col;

        if (i < 4)
        {
            theme.floor(p, i % 2 === 1);
            finish(p, 0.22, 3 + i % 2);

            if (i > 1)
            {
                //  Shadow of the solid tile above, with a stepped edge
                p.recolor((c, x, y) => y < 5 ? mix(c, theme.shadow, 0.72) : y === 5 && x % 2 ? mix(c, theme.shadow, 0.5) : c);
            }
        }
        else if (i === 4)
        {
            finish(theme.pillar(p) ?? p, 0.6, 5);
        }
        else if (i < 8)
        {
            theme.wall(p, [ 'h', 'v', 'corner' ][i - 5]);
            finish(p, i === 7 ? 0.5 : 0.25, i);
        }
        else if (i === 8)
        {
            soft(p);
        }
        else if (i < 15)
        {
            crumble(p, soft, i - 9);
        }
        else
        {
            weight(p);
            finish(p, 0.6, 9);
        }
    });
}

// Arena events

export const events = sheet(8, 2, S, S, (p, col, row) =>
{
    if (row === 0 && col < 2)
    {
        //  Ice, bluer and glossier than the floor of the ice arena
        p.rect(0, 0, S, S, col ? 0x7cc8f8 : 0x88d0fc);

        for (const [ x, y, n ] of col ? [ [ 3, 9, 6 ], [ 5, 10, 5 ], [ 15, 20, 5 ] ] : [ [ 9, 13, 8 ], [ 11, 14, 7 ], [ 3, 7, 4 ] ])
        {
            for (let i = 0; i < n; i++)
            {
                p.rect(x + i, y - i, 1, 1, 0xf0fcff);
            }
        }

        p.rect(col ? 15 : 4, col ? 6 : 17, 3, 1, 0x54a8e4).rect(col ? 18 : 7, col ? 7 : 18, 1, 2, 0x54a8e4).rect(col ? 19 : 8, col ? 9 : 19, 2, 1, 0x54a8e4);
    }
    else if (row === 0 && col < 6)
    {
        //  Belt: chevrons repeat every 12 px and move 3 px per frame
        const shift = (col - 2) * 3;

        p.each(0, 0, S, S, (x, y) =>
        {
            if (y < 1 || y > 23)
            {
                return INK;
            }

            if (y < 3 || y > 21)
            {
                return (x - shift + 24) % 6 < 2 ? 0x6a6e90 : 0xa8acc8;
            }

            if (y < 4 || y > 20)
            {
                return INK;
            }

            const v = (x - shift + Math.abs(y - 12) + 24) % 12;

            return v < 4 ? 0xffc62a : v < 5 ? 0xa86a1c : (x - shift + 24) % 12 < 1 ? 0x2c2a44 : 0x3c3a58;
        });
    }
    else if (row === 0)
    {
        const [ main, dark ] = col === 6 ? [ 0xff3c32, 0x6c1024 ] : [ 0xffe14a, 0x7a3c10 ];

        p.part(dark, (q) =>
        {
            for (const [ x, y, dx, dy ] of [ [ 2, 2, 1, 1 ], [ 22, 2, -1, 1 ], [ 2, 22, 1, -1 ], [ 22, 22, -1, -1 ] ])
            {
                q.rect(dx > 0 ? x : x - 6, dy > 0 ? y : y - 2, 6, 2, main).rect(dx > 0 ? x : x - 2, dy > 0 ? y : y - 6, 2, 6, main);
            }

            q.rect(10, 5, 4, 7, main).rect(11, 12, 2, 2, main).rect(10, 16, 4, 3, main);
        });
    }
    else if (col < 2)
    {
        p.part(0x35205c, (q) =>
        {
            const x = col * 2;

            q.poly([ [ 3 + x, 9 ], [ 10 + x, 9 ], [ 10 + x, 4 ], [ 19 + x, 12 ], [ 10 + x, 20 ], [ 10 + x, 15 ], [ 3 + x, 15 ] ], 0xc896f0);
            q.poly([ [ 3 + x, 9 ], [ 10 + x, 9 ], [ 10 + x, 4 ], [ 18 + x, 11 ], [ 3 + x, 11 ] ], 0xf4e0ff);
        });
    }
    else if (col < 4)
    {
        //  Teleporter: a glowing whirl set into a stone ring
        const turn = (col - 2) * 0.17;

        p.rect(0, 0, S, S, 0x241448).rect(1, 1, 22, 22, 0x54408c).rect(1, 1, 22, 1, 0x8a70cc).rect(1, 1, 1, 22, 0x8a70cc);
        p.oval(12, 12, 10, 10, 0x241448);
        p.each(3, 3, 21, 21, (x, y) =>
        {
            const d = Math.hypot(x - 12, y - 12);
            const arm = ((Math.atan2(y - 12, x - 12) / (Math.PI * 2) + 1 + d * 0.06 - turn) * 3) % 1;

            return d > 9 ? null : d < 2 ? 0xffffff : arm < 0.35 ? 0x9cf6ff : arm < 0.65 ? 0x2c9ce8 : 0x3c34a4;
        });

        for (const [ x, y ] of [ [ 2, 2 ], [ 20, 2 ], [ 2, 20 ], [ 20, 20 ] ])
        {
            p.rect(x, y, 2, 2, col === 2 ? 0x9cf6ff : 0xff6ad0);
        }
    }
    else if (col < 6)
    {
        //  Bomb turner: an arrow on a floor plate
        const lit = col === 5;

        p.part(0x14303c, (q) => q.rect(3, 2, 18, 20, 0x2c6c74).rect(2, 3, 20, 18, 0x2c6c74).rect(3, 2, 18, 1, 0x5cb4b0).rect(2, 3, 1, 18, 0x5cb4b0));
        p.poly([ [ 5, 9 ], [ 12, 9 ], [ 12, 5 ], [ 19.5, 12 ], [ 12, 19 ], [ 12, 15 ], [ 5, 15 ] ], lit ? 0xeaffb0 : 0x8ce05c);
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
