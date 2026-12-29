/** Signs of the Winterwolf Den, used all over the game: paw, wolf head, howling wolf, firs, snow. */

const PAW = [ '..##.##..', '..##.##..', '##.....##', '##.###.##', '..#####..', '.#######.', '.#######.' ];

const WOLF_HEAD = [
    '#.........#',
    '##.......##',
    '#s#.....#s#',
    '#ss#####ss#',
    '###########',
    '##e#####e##',
    '#####s#####',
    '.###sss###.',
    '..##sns##..',
    '....sss....'
];

/** 9 x 7 pixels. */
export function paw (p, x, y, color)
{
    return p.map(x, y, PAW, { '#': color });
}

/** 11 x 10 pixels. */
export function wolfHead (p, x, y, { fur, soft, eye, nose })
{
    return p.map(x, y, WOLF_HEAD, { '#': fur, s: soft, e: eye, n: nose });
}

//  The howling wolf sits in profile and looks up to the left. (0, 0) is the ground between its paws
const WOLF = {
    tail: [ [ 14, -9 ], [ 22, -5 ], [ 29, -5 ], [ 36, -9 ], [ 41, -15 ], [ 42, -8 ], [ 39, -2 ], [ 32, 2 ], [ 20, 2 ], [ 12, 1 ] ],
    farLeg: [ [ -6, -22 ], [ -1, -20 ], [ -4, -4 ], [ -4, 1 ], [ -11, 1 ], [ -10, -2 ], [ -8, -4 ] ],
    body: [
        [ -9, -42 ], [ 3, -45 ], [ 9, -40 ], [ 13, -38 ], [ 12, -34 ], [ 17, -31 ], [ 16, -27 ], [ 21, -20 ], [ 23, -11 ], [ 22, -3 ], [ 18, 2 ],
        [ 1, 2 ], [ 0, -1 ], [ 5, -3 ], [ 3, -10 ], [ -2, -15 ], [ -8, -17 ], [ -13, -23 ], [ -11, -26 ], [ -15, -30 ], [ -12, -33 ], [ -14, -37 ], [ -10, -39 ]
    ],
    leg: [ [ -12, -24 ], [ -3, -22 ], [ -6, -12 ], [ -7, -3 ], [ -7, 2 ], [ -16, 2 ], [ -16, 0 ], [ -13, -2 ], [ -12, -12 ] ],
    haunch: [ [ 6, -16 ], [ 13, -18 ], [ 19, -13 ], [ 20, -5 ], [ 16, 1 ], [ 6, 1 ], [ 4, -7 ] ],
    head: [ [ -10, -38 ], [ -13, -44 ], [ -21, -51 ], [ -20, -54 ], [ -14, -51 ], [ -19, -61 ], [ -16, -64 ], [ -13, -62 ], [ -9, -54 ], [ -3, -52 ], [ 3, -48 ], [ 7, -41 ], [ 3, -36 ] ],
    ear: [ [ -2, -52 ], [ 11, -56 ], [ 5, -45 ] ]
};

/** A sitting wolf howling to the left, 64 units high. With a colour it is only a silhouette. */
export function howlingWolf (p, x, y, scale, color = null)
{
    const v = p.view(x, y, scale);

    if (color !== null)
    {
        Object.values(WOLF).forEach((shape) => v.poly(shape, color));

        return p;
    }

    const ink = 0x070c24;
    const [ back, fur, light, pale ] = [ 0x22386c, 0x3a5a94, 0x7ca4d8, 0xd4eafc ];

    //  Locks of fur, each a short stroke which follows the body
    const locks = (q, list, tone) => list.forEach(([ lx, ly, dx, dy ]) => q.line(lx, ly, lx + dx, ly + dy, 1.3, tone, true));

    p.part(ink, (q) =>
    {
        const w = q.view(x, y, scale);

        w.poly(WOLF.tail, fur);
        locks(w, [ [ 22, 0, 9, -2 ], [ 30, -1, 7, -6 ] ], back);
        w.poly([ [ 35, -9 ], [ 41, -15 ], [ 42, -8 ], [ 39, -4 ] ], pale, true);
        w.poly(WOLF.farLeg, back);
    });
    p.part(ink, (q) =>
    {
        const w = q.view(x, y, scale);

        w.poly(WOLF.body, fur);
        w.poly([ [ 3, -47 ], [ 14, -39 ], [ 26, -20 ], [ 24, 3 ], [ 17, 3 ], [ 19, -12 ], [ 13, -25 ], [ 5, -36 ] ], back, true);
        w.poly([ [ -10, -42 ], [ -3, -40 ], [ -1, -30 ], [ -4, -18 ], [ -14, -20 ], [ -16, -31 ] ], light, true);
        w.poly([ [ -12, -40 ], [ -7, -38 ], [ -6, -28 ], [ -9, -20 ], [ -16, -22 ], [ -17, -36 ] ], pale, true);
        locks(w, [ [ 0, -37, 3, 5 ], [ 4, -31, 3, 5 ], [ 0, -27, 2, 5 ], [ 8, -25, 3, 4 ] ], back);
        locks(w, [ [ -9, -34, 2, 4 ], [ -8, -27, 2, 4 ] ], light);
        locks(w, [ [ 11, -35, 3, 5 ], [ 16, -27, 3, 6 ] ], fur);
    });
    p.part(ink, (q) => q.view(x, y, scale).poly(WOLF.haunch, fur).line(8, -14, 14, -15, 1.6, light, true).line(6, -10, 7, -5, 1.4, light, true).line(16, -4, 14, 0, 1.6, back, true));
    p.part(ink, (q) => q.view(x, y, scale).poly(WOLF.leg, light).line(-11.6, -22, -12, -1, 2.4, pale, true).line(-5, -20, -7, -6, 1.6, fur, true));
    p.part(ink, (q) => q.view(x, y, scale).poly([ [ 16, 2 ], [ 0, 2 ], [ -1, 0 ], [ 3, -2 ], [ 15, -2 ] ], light).line(0, 0, 5, -1, 1.6, pale, true));
    p.part(ink, (q) =>
    {
        const w = q.view(x, y, scale);

        w.poly(WOLF.head, fur);
        w.poly([ [ -22, -53 ], [ -13, -51 ], [ -6, -44 ], [ -2, -36 ], [ -12, -36 ], [ -14, -44 ] ], pale, true);
        w.poly([ [ -20, -62 ], [ -17, -60 ], [ -12, -51 ], [ -8, -46 ], [ -14, -51 ] ], light, true);
        w.poly([ [ 0, -51 ], [ 8, -44 ], [ 3, -35 ], [ 1, -43 ] ], back, true);
        locks(w, [ [ -3, -43, 3, 4 ] ], light);
    });
    p.part(ink, (q) => q.view(x, y, scale).poly(WOLF.ear, back).poly([ [ 1, -51 ], [ 8, -54 ], [ 4, -48 ] ], fur, true));

    //  Fur hides the seams at the neck and the shoulder
    v.poly([ [ -11, -40 ], [ -4, -40 ], [ -3, -36 ], [ -6, -32 ], [ -8, -35 ], [ -11, -32 ], [ -11, -36 ] ], pale);
    v.poly([ [ -5, -40 ], [ 1, -40 ], [ 2, -36 ], [ 0, -31 ], [ -2, -35 ], [ -4, -32 ] ], light);
    v.poly([ [ 0, -41 ], [ 5, -41 ], [ 6, -36 ], [ 5, -31 ], [ 3, -35 ], [ 1, -32 ] ], fur);
    v.poly([ [ -12, -27 ], [ -8, -27 ], [ -8, -21 ], [ -10, -17 ], [ -12, -21 ] ], pale);
    v.poly([ [ -8, -27 ], [ -4, -26 ], [ -4, -20 ], [ -6, -16 ], [ -8, -21 ] ], light);

    //  Nose and an eye closed with devotion
    v.oval(-17.5, -62.5, 2, 1.8, ink).line(-8.5, -50, -5, -47.6, 1.2, ink);

    return p;
}

/** A fir tree with snow on its branches. */
export function fir (p, x, base, height, { dark, light, snow, trunk })
{
    p.rect(x - 1, base - 4, 3, 4, trunk);

    const layers = Math.max(3, Math.round(height / 11));

    for (let i = layers - 1; i >= 0; i--)
    {
        const top = base - height + i * (height - 4) / layers * 0.92;
        const h = (height - 4) / layers * 1.5;
        const half = height * 0.09 + i * height * 0.26 / layers + 2;

        p.each(x - half, top, x + half + 1, Math.min(base - 3, top + h), (px, py) =>
        {
            const t = (py - top) / h;
            const u = (px - x - 0.5) / (half * t + 0.6);

            if (Math.abs(u) > 1)
            {
                return null;
            }

            //  Snow lies on the left shoulders, where the moon shines
            return t > 0.86 && Math.floor(px) % 3 === 0 ? null : Math.abs(u) > 0.62 && t < 0.92 ? (u < 0 ? snow : light) : u < 0.15 ? light : dark;
        });
    }

    return p.rect(x, base - height - 1, 1, 3, snow);
}

/** Lays snow on everything which has air above it. depth(x) tells how thick. */
export function snowOn (p, depth, colors = [ 0xffffff, 0xa8dcf8 ])
{
    const tops = [];

    for (let y = 0; y < p.height; y++)
    {
        for (let x = 0; x < p.width; x++)
        {
            if (p.get(x, y) !== -1 && p.get(x, y - 1) === -1)
            {
                tops.push([ x, y ]);
            }
        }
    }

    tops.forEach(([ x, y ]) =>
    {
        const n = depth(x, y);

        for (let i = 0; i < n; i++)
        {
            if (p.get(x, y + i) !== -1)
            {
                p.put(x, y + i, i === n - 1 ? colors[1] : colors[0]);
            }
        }
    });

    return p;
}
