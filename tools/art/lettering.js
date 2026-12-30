/**
 * The game's pixel font in any size. The 5 x 7 font only says which points of a letter are
 * joined. A pen draws along these lines, so big letters get smooth curves instead of big squares.
 */
import { FONT_5X7 } from './font5x7.js';
import { mix, Pixels } from './pixels.js';

/** Where the pen touches down for each column and row of the 5 x 7 font, in pixels at size 1. */
const COLUMN = [ 0, 2, 4, 6, 8 ];
const TIGHT = [ 0, 1.5, 3, 4.5, 6 ];
const ROW = [ 0, 1.5, 3, 4.5, 6, 7.5, 9, 10 ];

/** These would clog up with the broad pen, and so would everything in the smallest size. */
const NARROW = '#%@&$*MWmw';

/** Slanted letters need a path of their own, as [ column, row ]. A V would look like a U otherwise. */
const PATHS = {
    V: [ [ 0, 0 ], [ 0, 1 ], [ 2, 6 ], [ 4, 1 ], [ 4, 0 ] ],
    W: [ [ 0, 0 ], [ 0, 3 ], [ 1, 6 ], [ 2, 3 ], [ 3, 6 ], [ 4, 3 ], [ 4, 0 ] ],
    M: [ [ 0, 6 ], [ 0, 0 ], [ 2, 3 ], [ 4, 0 ], [ 4, 6 ] ],
    N: [ [ 0, 6 ], [ 0, 0 ], [ 4, 6 ], [ 4, 0 ] ],
    v: [ [ 0, 2 ], [ 0, 3 ], [ 2, 6 ], [ 4, 3 ], [ 4, 2 ] ]
};

/** Every pixel which a letter covers, as [ x, y ]. The cell is 12 x 12 pixels times size. */
function strokes (char, size, broad, tight)
{
    const column = tight ? TIGHT : COLUMN;
    const bits = FONT_5X7[char.charCodeAt(0) - 32] ?? [];
    const on = (c, r) => c >= 0 && r >= 0 && c < 5 && r < 8 && Boolean(bits[c] & (1 << r));
    const wide = (!broad || size === 1 || NARROW.includes(char) ? 2 : 3) * size;
    const high = (broad ? 2 : 1.5) * size;
    const cut = size > 1 ? size * 0.75 : 0;
    const spots = new Map();

    const touch = (x, y) =>
    {
        const [ x0, y0 ] = [ Math.round(x * size), Math.round(y * size) ];

        for (let dy = 0; dy < Math.round(high); dy++)
        {
            for (let dx = 0; dx < Math.round(wide); dx++)
            {
                const corner = Math.min(dx, Math.round(wide) - 1 - dx) + Math.min(dy, Math.round(high) - 1 - dy);

                if (corner >= cut - 0.5)
                {
                    spots.set(`${x0 + dx},${y0 + dy}`, [ x0 + dx, y0 + dy ]);
                }
            }
        }
    };

    const join = (c0, r0, c1, r1) =>
    {
        for (let i = 0; i <= 12 * size; i++)
        {
            const t = i / (12 * size);

            touch(column[c0] + (column[c1] - column[c0]) * t, ROW[r0] + (ROW[r1] - ROW[r0]) * t);
        }
    };

    if (PATHS[char])
    {
        PATHS[char].slice(1).forEach((to, i) => join(...PATHS[char][i], ...to));

        return [ ...spots.values() ];
    }

    for (let c = 0; c < 5; c++)
    {
        for (let r = 0; r < 8; r++)
        {
            if (!on(c, r))
            {
                continue;
            }

            touch(column[c], ROW[r]);
            on(c + 1, r) && join(c, r, c + 1, r);
            on(c, r + 1) && join(c, r, c, r + 1);

            //  Diagonals only where there is no way round the corner
            for (const side of [ -1, 1 ])
            {
                on(c + side, r + 1) && !on(c + side, r) && !on(c, r + 1) && join(c, r, c + side, r + 1);
            }
        }
    }

    return [ ...spots.values() ];
}

/**
 * Paints one letter with its cell's corner at a point in units.
 * @param {function} paint (t, x, y) => colour, where t runs from 0 at the top to 1 at the foot
 */
export function letter (p, char, x, y, paint, { size = 1, broad = true, tight = false } = {})
{
    const x0 = Math.round(p.ox + x * p.s);
    const y0 = Math.round(p.oy + y * p.s);

    strokes(char, size, broad, tight).forEach(([ dx, dy ]) => p.put(x0 + dx, y0 + dy, paint(dy / (11 * size), dx, dy)));

    return p;
}

/** Narrow letters for signs, 6 units apart. */
export function write (p, text, x, y, color)
{
    [ ...text ].forEach((char, i) => letter(p, char, x + i * 6, y, () => color, { broad: false, tight: true }));

    return p;
}

/** All letters from the space to ~ in cells of 12 x 12 pixels times size. White, so that the game can tint them. */
export const fontSheet = (size) => () =>
{
    const cell = 12 * size;
    const p = new Pixels(cell * 16, cell * 6, 1);

    for (let i = 0; i < 95; i++)
    {
        const one = new Pixels(cell, cell, 1);
        const shade = size === 1 ? 0xd4dcf0 : 0xa8b4d8;

        letter(one, String.fromCharCode(32 + i), 0, 0, (t) => mix(0xffffff, shade, Math.max(0, Math.floor((t - 0.4) * 4 * size) / (2.4 * size))), { size });

        //  Big letters catch the light along their upper edges and lose it at the lower ones
        if (size > 1)
        {
            const copy = one.color.slice();
            const at = (x, y) => (x < 0 || y < 0 || x >= cell || y >= cell ? -1 : copy[y * cell + x]);

            one.recolor((c, x, y) => (at(x, y - 1) === -1 || at(x - 1, y) === -1 ? 0xffffff : at(x, y + 1) === -1 || at(x + 1, y) === -1 ? 0x7c8cb8 : c));
        }

        p.stamp(one, (i % 16) * cell, Math.floor(i / 16) * cell);
    }

    return p;
};
