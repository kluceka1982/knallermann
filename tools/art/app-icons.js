/** Icons for the browser tab and the installed web app: a bomb with wolf ears before the moon. */
import { dither, mix, Pixels } from './pixels.js';

const INK = 0x0a0e26;
const IRON = [ 0x1c1a34, 0x2e2d50, 0x4c5080, 0x98a2d0 ];

/** Every pixel becomes a square of n x n, so the icon stays crisp in every size. */
function enlarge (p, n)
{
    const big = new Pixels(p.width * n, p.height * n, 1);

    for (let y = 0; y < big.height; y++)
    {
        for (let x = 0; x < big.width; x++)
        {
            const color = p.get(Math.floor(x / n), Math.floor(y / n));

            if (color !== -1)
            {
                big.put(x, y, color);
            }
        }
    }

    return big;
}

/** The bomb wolf, about 52 units wide, centred on (32, 34). */
function head (p, rim)
{
    p.part(rim, (o) =>
    {
        o.part(INK, (q) => q.line(43, 17, 50, 9, 4, 0xd49c5c));
        o.part(INK, (q) => q
            .poly([ [ 9, 31 ], [ 10, 5 ], [ 28, 17 ] ], 0x5a6298).poly([ [ 13, 23 ], [ 13.5, 11 ], [ 22, 17 ] ], 0xff8a2a)
            .poly([ [ 31, 17 ], [ 45, 6 ], [ 53, 31 ] ], 0x34365e).poly([ [ 37, 17 ], [ 44, 12 ], [ 48, 23 ] ], 0xd8431c));
        o.part(INK, (q) => q.ball(31, 37, 23, 21.5, IRON));

        //  Slanted glowing eyes, then snout, nose and fangs
        for (const side of [ -1, 1 ])
        {
            const at = (points) => points.map(([ x, y ]) => [ 31 + x * side, y ]);

            o.poly(at([ [ 3.5, 37 ], [ 16.5, 28.5 ], [ 16, 38 ], [ 8, 41 ] ]), INK).poly(at([ [ 5.5, 37 ], [ 15, 31 ], [ 14.4, 37 ], [ 8.4, 39.4 ] ]), 0xffd03a);
            o.poly(at([ [ 9, 35 ], [ 12, 33 ], [ 12, 38 ], [ 9, 39 ] ]), INK);
        }

        o.oval(31, 47, 10, 7, 0xecf8ff).oval(33, 49, 8, 5, 0xa8c8e8).oval(31, 46.4, 9, 5.4, 0xecf8ff);
        o.oval(31, 43, 4.4, 2.8, INK).rect(24, 49, 14, 2, INK).poly([ [ 25, 51 ], [ 29, 51 ], [ 27, 56 ] ], 0xffffff).poly([ [ 33, 51 ], [ 37, 51 ], [ 35, 56 ] ], 0xffffff);
    });

    const star = (r, inner) => Array.from({ length: 16 }, (_, i) =>
    {
        const a = i / 16 * Math.PI * 2;

        return [ 52 + Math.cos(a) * (i % 2 ? inner : r), 8 + Math.sin(a) * (i % 2 ? inner : r) ];
    });

    return p.poly(star(9, 4), 0xff8a2a).oval(52, 8, 4.6, 4.6, 0xffd03a).oval(52, 8, 2.6, 2.6, 0xffffff);
}

/** A night tile with moon and northern lights. Without corners it fills the whole square. */
function tile (size, { full = false, scale = 1 } = {})
{
    const p = new Pixels(size, size, 1);
    const v = p.view(0, 0, size / 64);
    const radius = 13;

    v.each(0, 0, 64, 64, (x, y, ix, iy) =>
    {
        const dx = Math.max(radius - x, x - 64 + radius, 0);
        const dy = Math.max(radius - y, y - 64 + radius, 0);
        const d = radius - Math.hypot(dx, dy);

        if (!full && d < 0)
        {
            return null;
        }

        if (!full && d < 2 && (dx > 0 || dy > 0 || Math.min(x, y, 64 - x, 64 - y) < 2))
        {
            return mix(0xb8e4fa, 0x5a9ad8, Math.floor(y / 8) / 8);
        }

        const night = mix(0x0e1c48, 0x2a4a80, y / 64);
        const wave = 1 - Math.abs(y - 40 - Math.sin(x * 0.13) * 6) / 20;

        return dither(ix, iy, wave * 0.9) ? mix(night, x < 32 ? 0x2fd8a8 : 0x8a5ce0, 0.65) : night;
    });

    const inner = v.view(32 - 32 * scale, 32 - 32 * scale, scale);

    inner.oval(32, 31, 27, 27, 0x5a9ad8).ball(32, 31, 25.5, 25.5, [ 0x8cc4ec, 0xc8e8fa, 0xecf8ff, 0xffffff ]);
    head(inner.view(32 * 0.1, 32 * 0.12, 0.9), INK);

    return p;
}

/** For the smallest sizes only the head, with a rim of ice so that it shows on dark tabs too. */
const small = (size) =>
{
    const p = new Pixels(size, size, 1);

    head(p.view(0, 0, size / 62), 0xa8dcf8);

    return p;
};

/** 16 pixels are too few for shapes, so this one is set by hand. */
const tiny = () => new Pixels(16, 16, 1).map(0, 0, [
    '.i.........i.oo.',
    'ibi.......iboyyo',
    'ibbi.....ibbowyo',
    'ibobiiiiiboboyo.',
    'iboobbbbbboobio.',
    'ibbbbbbbbbbbbi..',
    'ibhhbbbbbbbbbbi.',
    'ibhbbbbbbbbbbbi.',
    'ibyybbbbbbyybbi.',
    'ibyyybbbbyyybbi.',
    'ibbyybwwbyybbbi.',
    'ibbbbwkkwbbbbbi.',
    '.ibbwwkkwwbbbi..',
    '.ibbwkwwkwbbi...',
    '..iibbbbbbii....',
    '....iiiiii......'
], { i: 0xa8dcf8, b: 0x2e2d50, h: 0x98a2d0, o: 0xff8a2a, y: 0xffd03a, w: 0xffffff, k: INK });

export const appIcons = {
    'images/app/icon-16.png': tiny,
    'images/app/icon-32.png': () => small(32),
    'images/app/icon-48.png': () => small(48),
    'images/app/icon-96.png': () => tile(96),
    'images/app/icon-192.png': () => enlarge(tile(96), 2),
    'images/app/icon-256.png': () => enlarge(tile(128), 2),
    'images/app/icon-512.png': () => enlarge(tile(128), 4),
    //  The system cuts these into any shape, so everything important stays in the middle
    'images/app/maskable-192.png': () => enlarge(tile(96, { full: true, scale: 0.74 }), 2),
    'images/app/maskable-512.png': () => enlarge(tile(128, { full: true, scale: 0.74 }), 4),
    'images/app/apple-touch-180.png': () => enlarge(tile(90, { full: true, scale: 0.88 }), 2)
};
