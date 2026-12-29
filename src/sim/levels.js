/**
 * The levels. Each map shows only the top left quarter, including the middle row and
 * column. The rest is mirrored, so every corner is equally fair.
 *
 *   #  wall                      ~  ice
 *   ?  maybe a breakable block   < > ^ v  conveyor belt
 *   X  always a breakable block  T  teleporter, leads to the opposite one
 *   (space) always free          l r u d  turns bombs sliding over it
 */
import { CELL, COLS, DIR, ROWS } from './constants.js';

export const LEVELS = [
    {
        name: 'Wolf Woods', arena: 'garden', map: [
            '#########',
            '#  ??????',
            '# #?#?#?#',
            '#????????',
            '#?#?#?#?#',
            '#????????',
            '#?#?#?#?#' ]
    },
    {
        name: 'Frozen Lake', arena: 'ice', map: [
            '#########',
            '#  ??????',
            '# #?#?#?#',
            '#?????~~~',
            '#?#?#~~~~',
            '#????~~~~',
            '#?#?#~~~#' ]
    },
    {
        name: 'Sled Works', arena: 'factory', map: [
            '#########',
            '#  ??????',
            '# #?#?#?#',
            '#?>>>>>>>',
            '#?#?#?#?#',
            '#????????',
            '#?#?<<<<<' ]
    },
    {
        name: 'Wolf Temple', arena: 'desert', map: [
            '#########',
            '#  ??????',
            '# ##???#?',
            '#?#T???#?',
            '#?????###',
            '#?#??????',
            '#?#??#???' ]
    },
    {
        name: 'Gingerbread House', arena: 'candy', richness: 0.5, map: [
            '#########',
            '#  XXXXXX',
            '# X?#?X?#',
            '#XXXXXXXX',
            '#X#X?X#X?',
            '#XXXXXXXX',
            '#X?X#X?X#' ]
    },
    {
        name: 'Northern Lights', arena: 'space', map: [
            '#########',
            '#  ??????',
            '# ???#???',
            '#??#???#?',
            '#????r???',
            '#?#????#?',
            '#???#???#' ]
    },
    {
        name: 'Pine Maze', arena: 'garden', map: [
            '#########',
            '#  ??#???',
            '# #?????#',
            '#??##?#??',
            '#?????#?#',
            '#?##?????',
            '#????#?##' ]
    },
    {
        name: 'Ice Rinks', arena: 'ice', map: [
            '#########',
            '#  ~~~???',
            '# #~#?#?#',
            '#~~~?????',
            '#?#?#?#~#',
            '#????~~~~',
            '#?#?#~~~~' ]
    },
    {
        name: 'Toboggan Line', arena: 'factory', map: [
            '#########',
            '#  >>>>>>',
            '# #?#?#?#',
            '#??X?X???',
            '#v#?#?#?#',
            '#v???????',
            '# #?#?#?#' ]
    },
    {
        name: 'Moon Shrine', arena: 'desert', map: [
            '#########',
            '#  ??????',
            '# #?#?#?#',
            '#??????T?',
            '#?#?###??',
            '#????#???',
            '#T#?????#' ]
    },
    {
        name: 'Candy Cane Lanes', arena: 'candy', map: [
            '#########',
            '#  ??????',
            '# #?#?#?#',
            '#??r???d?',
            '#?#?#?#?#',
            '#??u???l?',
            '#?#?#?#?#' ]
    },
    {
        name: 'Aurora Ring', arena: 'space', map: [
            '#########',
            '#  ??????',
            '# #?#####',
            '#??d?????',
            '#?#?#?#T#',
            '#?#??????',
            '#???#?#?#' ]
    }
];

export const FEATURE = { NONE: 0, ICE: 1, WARP: 2, BELT: 4, TURNER: 8 };

const DIRECTIONS = {
    '^': [ FEATURE.BELT, DIR.UP ], '>': [ FEATURE.BELT, DIR.RIGHT ], v: [ FEATURE.BELT, DIR.DOWN ], '<': [ FEATURE.BELT, DIR.LEFT ],
    u: [ FEATURE.TURNER, DIR.UP ], r: [ FEATURE.TURNER, DIR.RIGHT ], d: [ FEATURE.TURNER, DIR.DOWN ], l: [ FEATURE.TURNER, DIR.LEFT ]
};

/** What the full map says about one cell: { cell, feature, dir }. A SOFT cell may be `maybe`. */
export function levelCell (level, x, y)
{
    const mirroredX = x > (COLS - 1) / 2;
    const mirroredY = y > (ROWS - 1) / 2;
    const char = level.map[mirroredY ? ROWS - 1 - y : y][mirroredX ? COLS - 1 - x : x];

    if (char === '#')
    {
        return { cell: CELL.HARD, feature: FEATURE.NONE, dir: DIR.NONE };
    }

    if (char === '?' || char === 'X')
    {
        return { cell: CELL.SOFT, maybe: char === '?', feature: FEATURE.NONE, dir: DIR.NONE };
    }

    let [ feature, dir ] = DIRECTIONS[char] ?? [ char === '~' ? FEATURE.ICE : char === 'T' ? FEATURE.WARP : FEATURE.NONE, DIR.NONE ];

    if ((mirroredX && (dir === DIR.LEFT || dir === DIR.RIGHT)) || (mirroredY && (dir === DIR.UP || dir === DIR.DOWN)))
    {
        dir = (dir + 2) % 4;
    }

    return { cell: CELL.FLOOR, feature, dir };
}
