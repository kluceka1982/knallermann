/** Signs of the Winterwolf Den, used all over the game: paw, wolf head, snow. */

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
