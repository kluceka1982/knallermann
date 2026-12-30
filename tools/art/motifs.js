/** Signs of the Winterwolf Den, used all over the game: paw, wolf head, snow. */

/** The print of a paw, 9 x 7 units. */
export function paw (p, x, y, color)
{
    const v = p.view(x, y);

    return v.oval(3, 1.4, 1.15, 1.55, color).oval(6, 1.4, 1.15, 1.55, color).oval(1.05, 3.4, 1.05, 1.4, color).oval(7.95, 3.4, 1.05, 1.4, color)
        .oval(4.5, 4.8, 2, 1.7, color).oval(3.1, 5.9, 1.5, 1.15, color).oval(5.9, 5.9, 1.5, 1.15, color) && p;
}

/** The house's animal from the front, 11 x 10 units. */
export function wolfHead (p, x, y, { fur, soft, eye, nose })
{
    const v = p.view(x + 5.5, y);
    const both = (draw) => [ -1, 1 ].forEach((side) => draw((points) => points.map(([ dx, dy ]) => [ dx * side, dy ]), side));

    both((at) => v.poly(at([ [ 0, 3 ], [ 2, 2.6 ], [ 5.2, -0.4 ], [ 5.6, 4.4 ], [ 5, 7 ], [ 3, 8.2 ], [ 1.6, 9.8 ], [ 0, 10.1 ] ]), fur));
    both((at) => v.poly(at([ [ 2.8, 3 ], [ 4.8, 1 ], [ 4.9, 4 ] ]), soft));
    v.poly([ [ -1, 6 ], [ 1, 6 ], [ 2, 8 ], [ 1, 10 ], [ -1, 10 ], [ -2, 8 ] ], soft);
    both((at, side) => v.poly(at([ [ 1.2, 6 ], [ 4.2, 4.4 ], [ 3.8, 6 ], [ 2.4, 6.6 ] ]), eye).dot(side < 0 ? -1.4 : 0.7, 3, 1, 1, soft));
    v.oval(0, 8, 0.95, 0.75, nose);

    return p;
}

/** Lays snow on everything which has air above it. depth(x) tells how thick, all in pixels. */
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
