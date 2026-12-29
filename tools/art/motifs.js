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

/** A sitting wolf howling to the left, 46 units high. The feet are at (0, 0). */
export function howlingWolf (p, x, y, scale, color)
{
    const outline = [
        [ 4, 3 ], [ 7, 1 ], [ 15, 7 ], [ 22, 7 ], [ 20, 13 ], [ 26, 21 ], [ 31, 31 ], [ 33, 41 ], [ 42, 38 ], [ 45, 40 ], [ 40, 45 ], [ 30, 46 ],
        [ 7, 46 ], [ 8, 43 ], [ 12, 42 ], [ 13, 33 ], [ 9, 25 ], [ 10, 21 ], [ 8, 18 ], [ 11, 13 ], [ 6, 10 ], [ 5, 8 ], [ 10, 8 ]
    ];

    return p.poly(outline.map(([ px, py ]) => [ x + (px - 20) * scale, y + (py - 46) * scale ]), color);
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
