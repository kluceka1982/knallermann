/**
 * The four characters: walking sprites, ghosts and portraits.
 *
 * Every character has a head, a torso and limbs which share one rig, so the
 * animation is written once and each character only describes its own shapes.
 * Head drawings use the centre of the head as (0, 0) and are about 20 units wide.
 */
import { brightness, mix, Pixels, sheet } from './pixels.js';
import { CAST, RAMP } from './palette.js';

const SOOT = [ 0x16121e, 0x2a2434, 0x443c50, 0x6a6078 ];

/** The same points for the left (-1) or the right (1) half of a face whose middle is x. */
const half = (side, x, points) => points.map(([ dx, y ]) => [ x + dx * side, y ]);
const both = (draw) => [ -1, 1 ].forEach(draw);

/** Eyes which aren't open, w wide and centred on a point. mood: blink, x or happy. */
function shutEye (p, x, y, w, color, mood)
{
    if (mood === 'blink')
    {
        p.line(x - w / 2, y + 0.6, x, y + 1.3, 0.9, color, true).line(x, y + 1.3, x + w / 2, y + 0.6, 0.9, color, true);
    }
    else if (mood === 'x')
    {
        p.line(x - 1.5, y - 1.5, x + 1.5, y + 1.5, 1, color).line(x + 1.5, y - 1.5, x - 1.5, y + 1.5, 1, color);
    }
    else if (mood === 'happy')
    {
        p.line(x - w / 2, y + 1, x, y - 0.8, 0.9, color, true).line(x, y - 0.8, x + w / 2, y + 1, 0.9, color, true);
    }
}

/** Clenched teeth in a dark mouth, w wide. The corners go up for a nasty grin, or down for a snarl. */
function teeth (p, x, y, w, ink, grin)
{
    const turn = grin ? -1.4 : 1.3;

    p.poly([ [ x - w / 2 - 1.2, y + 1 + turn ], [ x - w / 2 + 0.4, y - 0.3 ], [ x + w / 2 - 0.4, y - 0.3 ], [ x + w / 2 + 1.2, y + 1 + turn ], [ x + w / 2, y + 2.9 ], [ x - w / 2, y + 2.9 ] ], ink, true);
    p.each(x - w / 2 + 0.3, y + 0.4, x + w / 2 - 0.3, y + 2.2, (px, py, ix) => ((Math.round((px - x) * p.s) + 300) % 3 === 0 ? mix(ink, 0xffffff, 0.25) : py > y + 1.5 ? 0xc8d4ee : 0xffffff), true);
}

/** A shiny nose, wide at the top. */
const nose = (p, x, y, w, ink) => p.poly([ [ x - w / 2, y ], [ x + w / 2, y ], [ x + w * 0.36, y + w * 0.42 ], [ x, y + w * 0.75 ], [ x - w * 0.36, y + w * 0.42 ] ], ink).dot(x - w * 0.25, y + 0.2, p.s > 2 ? 2 : 1, 1, 0xb8c0e0);

/** A pointed ear with fur inside. lean moves the tip, side tells where the light comes from. */
function ear (q, x, y, tip, { fur, dark, inner, back, wide = 3.5 })
{
    q.poly([ [ x - wide, y ], [ x - wide * 0.72, y - tip[1] * 0.45 ], [ x + tip[0], y - tip[1] ], [ x + wide * 0.86, y - tip[1] * 0.4 ], [ x + wide, y ] ], fur);
    q.poly([ [ x + wide * 0.3, y ], [ x + tip[0] + 0.1, y - tip[1] ], [ x + wide * 0.86, y - tip[1] * 0.4 ], [ x + wide, y ] ], dark);

    if (!back)
    {
        q.poly([ [ x - wide * 0.5, y ], [ x + tip[0] * 0.75, y - tip[1] * 0.78 ], [ x + wide * 0.52, y ] ], inner, true);
        //  Tufts grow over the opening
        q.poly([ [ x - wide * 0.55, y ], [ x - wide * 0.1, y - tip[1] * 0.42 ], [ x + wide * 0.05, y ] ], fur, true);
    }
}

/** Boing: a snow wolf. The bobble of the blue hat sits on a spring. */
function boingHead (p, ink, facing, mood, squeeze)
{
    p.part(ink, (q) =>
    {
        const top = -11.8 + squeeze;

        for (let y = top + 2; y < -7; y += 1.35)
        {
            q.rect(-1.6, y, 3.2, 0.7, 0xd4e6ff).rect(-1, y + 0.7, 2, 0.7, 0x4f78c8);
        }

        q.fur(0, top, 2.6, 2.4, RAMP.white, { tuft: 0.12 });
    });

    p.part(ink, (q) =>
    {
        q.fur(0, 0, 10, 8.6, RAMP.white, { tuft: 0.09 });

        const x = facing === 'side' ? 4 : 0;

        if (facing !== 'up')
        {
            //  Grey mask around the eyes, pale muzzle
            both((side) => q.poly(half(side, x, [ [ 0, -2.4 ], [ 4, -3.4 ], [ 9, -4 ], [ 9.4, -0.4 ], [ 7.4, 3 ], [ 6.4, 2.2 ], [ 4, 3.8 ], [ 0, 3 ] ]), side < 0 ? 0x90a8dc : 0x7c94cc, true));
            q.oval(x, 4.8, 4.6, 3.6, 0xffffff, true).oval(x + 0.8, 5.8, 3.6, 2.4, 0xe0e8fa, true).oval(x - 0.4, 4.4, 3.8, 2.8, 0xffffff, true);

            both((side) =>
            {
                if (mood === 'open' || mood === 'happy' || mood === 'boo')
                {
                    //  An icy stare with tiny pupils. The right one is a little off
                    q.poly(half(side, x, [ [ 1.5, 1 ], [ 6.4, -1.8 ], [ 7, 0.4 ], [ 5.4, 2.4 ], [ 2.6, 2.4 ] ]), ink, true);
                    q.poly(half(side, x, [ [ 2, 0.8 ], [ 6, -1 ], [ 6.4, 0.4 ], [ 5.1, 1.8 ], [ 2.8, 1.8 ] ]), 0x5ce0f8, true).poly(half(side, x, [ [ 2.2, 0.7 ], [ 6, -1 ], [ 6.2, 0 ], [ 2.8, 1 ] ]), 0xd4fcff, true);
                    q.dot(x + side * 3.6 - 0.3, side < 0 ? 0 : 0.5, 1, side < 0 ? 2 : 1, ink);
                }
                else
                {
                    shutEye(q, x + side * 4.2, 0.4, 4, ink, mood);
                }

                //  Heavy brows run down to the nose. They stay while the eyes blink
                if (mood !== 'x' && mood !== 'none')
                {
                    q.poly(half(side, x, [ [ 0.9, 0.6 ], [ 7, -3.6 ], [ 7.8, -2.4 ], [ 6.4, -1.4 ], [ 1.6, 1.4 ] ]), ink, true);
                }
            });

            nose(q, x, 2.2, 3.6, ink);
            q.line(x, 4, x, 5, 0.7, ink, true);

            if (mood === 'boo')
            {
                q.oval(x, 6.3, 2.3, 1.9, ink, true).oval(x, 7.2, 1.3, 0.8, 0xe8487c, true);
            }
            else if (mood !== 'x' && mood !== 'none')
            {
                teeth(q, x, 4.9, 6.4, ink, mood === 'happy');
            }
            else
            {
                q.line(x - 2, 6.4, x, 5.8, 0.8, ink, true).line(x, 5.8, x + 2, 6.6, 0.8, ink, true);
            }
        }

        //  Knitted hat: stitches in columns, with a pattern around it. It hangs lower at the back
        const drop = facing === 'up' ? 3.4 : 0;

        q.each(-10.4, -10, 10.4, drop - 3, (px, py, ix, iy) =>
        {
            if (py > drop - 4.4 - (px / 10) ** 2 * 0.6)
            {
                return null;
            }

            const lit = px < -4 ? 0 : px < 2 ? 1 : px < 6 ? 2 : 3;
            const base = [ 0x9ccdff, 0x5f9efc, 0x3c74e0, 0x2850b4 ][lit];
            const band = Math.abs(py + 6.6 - drop);

            return band < 0.7 && (ix + 300) % 4 < 2 ? 0xf0f8ff : (ix + (iy & 1) + 300) % 3 === 0 ? mix(base, 0x1a2f7c, 0.42) : (ix + iy) % 3 === 1 ? mix(base, 0xffffff, 0.16) : base;
        }, true);

        //  Its woolly brim
        q.each(-10.6, -6, 10.6, drop - 1.6, (px, py, ix, iy) =>
        {
            const y = py - drop + (px / 10) ** 2 * 0.7;

            return y < -4.9 || y > -2.3 ? null : y > -2.7 ? 0x9cb0dc : (ix + 300) % 4 === 0 ? 0xc0d0f0 : (ix * 3 + iy * 5) % 7 === 0 ? 0xdce6fc : 0xffffff;
        }, true);
    });

    //  Big ears poke through the hat
    p.part(ink, (q) => (facing === 'side' ? [ [ -5.5, -1.6 ], [ 1.5, -0.6 ] ] : [ [ -6.4, -1.6 ], [ 6.4, 1.6 ] ]).forEach(([ x, lean ]) =>
        ear(q, x, -4, [ lean, 9.6 ], { fur: 0xffffff, dark: 0xaebfe8, inner: 0x5f7cc4, back: facing === 'up' })));
}

/** Fang: a little red wolf with big ears and a bad temper. */
function fangHead (p, ink, facing, mood)
{
    const ears = facing === 'side' ? [ [ -6, -0.6 ], [ 1, 0 ] ] : [ [ -6, -2.2 ], [ 6, 2.2 ] ];

    p.part(ink, (q) => ears.forEach(([ x, lean ]) =>
    {
        ear(q, x, -4.2, [ lean, 9.4 ], { fur: 0xf05a48, dark: 0xb02638, inner: 0xffb890, back: facing === 'up', wide: 3.7 });
        //  Black tips
        q.each(x - 4, -14, x + 4, -10.8, () => 0x4c1630, true);
    }));

    p.part(ink, (q) =>
    {
        q.fur(0, 0, 9.8, 7.9, RAMP.red, { tuft: 0.13 });

        if (facing === 'up')
        {
            q.poly([ [ -2.4, -8 ], [ 2.4, -8 ], [ 1, -2 ], [ 0, 4 ], [ -1, -2 ] ], 0x7a1c3a, true).poly([ [ -5, -6 ], [ -3.6, -7 ], [ -3, -1 ] ], 0x9c2438, true).poly([ [ 5, -6 ], [ 3.6, -7 ], [ 3, -1 ] ], 0x7a1c3a, true);

            return;
        }

        const x = facing === 'side' ? 4 : 0;

        //  A dark blaze on the forehead, pale cheeks with fur, a scar over one eye
        q.poly([ [ x - 2.2, -8 ], [ x + 2.2, -8 ], [ x + 0.8, -4 ], [ x, -1.6 ], [ x - 0.8, -4 ] ], 0xa02438, true);
        both((side) => q.poly(half(side, x, [ [ 0, 1.4 ], [ 3, 2.6 ], [ 8.4, 1 ], [ 6.8, 3 ], [ 8.2, 3.6 ], [ 6.2, 5 ], [ 6.6, 6.2 ], [ 3.6, 7.8 ], [ 0, 8.4 ] ]), side < 0 ? 0xffe4c0 : 0xf8cca4, true));
        q.oval(x, 7.4, 4.4, 1.3, 0xe0a47c, true);

        both((side) =>
        {
            if (mood === 'x' || mood === 'none' || mood === 'blink')
            {
                shutEye(q, x + side * 3.4, 0, 3.6, ink, mood);
            }
            else
            {
                q.poly(half(side, x, [ [ 1, 0.4 ], [ 6, -3.2 ], [ 6.4, -0.4 ], [ 5, 2.6 ], [ 2, 2.9 ] ]), ink, true);
                q.poly(half(side, x, [ [ 1.5, 0.6 ], [ 5.6, -2 ], [ 5.8, -0.4 ], [ 4.7, 2 ], [ 2.2, 2.3 ] ]), 0xffc832, true).poly(half(side, x, [ [ 1.5, 0.6 ], [ 5.6, -2 ], [ 5.6, -0.8 ], [ 2, 1.2 ] ]), 0xfffab8, true);
                q.poly(half(side, x, [ [ 2.5, -0.6 ], [ 3.7, -1.2 ], [ 3.6, 2 ], [ 2.6, 2.4 ] ]), ink, true).dot(x + side * 3.1 - 0.3, -0.5, 1, 1, 0xffffff, true);
            }

            if (mood !== 'x' && mood !== 'none')
            {
                q.poly(half(side, x, [ [ 0.6, 0 ], [ 6.8, -5 ], [ 7.4, -3.2 ], [ 5.6, -1.9 ], [ 1.3, 1 ] ]), ink, true);
            }

            //  Whiskers
            q.line(x + side * 5, 4.6, x + side * 7.4, 4, 0.6, 0xc87c5c, true).line(x + side * 5, 5.6, x + side * 7, 6, 0.6, 0xc87c5c, true);
        });

        if (mood !== 'x')
        {
            q.line(x + 5.4, -5.6, x + 6.8, -1, 0.7, 0xffb8a0, true);
        }

        nose(q, x, 2.6, 3.2, ink);

        if (mood === 'boo')
        {
            q.oval(x, 5.9, 3.3, 2.2, ink, true).oval(x, 7, 1.8, 0.9, 0xe8487c, true);
        }
        else
        {
            const up = mood === 'happy' ? -1.4 : 0.8;

            q.poly([ [ x - 4.6, 5.2 + up ], [ x - 2.8, 4.9 ], [ x, 4.5 ], [ x + 2.8, 4.9 ], [ x + 4.6, 5.2 + up ], [ x + 3, 7.2 ], [ x - 3, 7.2 ] ], ink, true).rect(x - 1.2, 5.2, 0.9, 1, 0xffffff, true).rect(x + 0.5, 5.2, 0.9, 1, 0xffffff, true).oval(x, 6.9, 1.8, 0.6, 0xc83c5c, true);
        }

        //  The fangs themselves
        both((side) => q.poly(half(side, x, [ [ 1.6, 4.9 ], [ 3.4, 5 ], [ 2.5, 8 ] ]), 0xffffff, true));
    });
}

/** Gloop: a wolf made of slime. One ear stands, the other one melts. */
function gloopHead (p, ink, facing, mood, squeeze)
{
    p.part(ink, (q) =>
    {
        const [ left, right ] = facing === 'side' ? [ -5.5, 1 ] : [ -6, 6 ];

        q.poly([ [ left - 3.4, -3 ], [ left - 2.6, -9 + squeeze ], [ left - 1.4, -12.4 + squeeze ], [ left, -12.6 + squeeze ], [ left + 1.6, -9 + squeeze ], [ left + 3.6, -5 ] ], 0x5fd45f);
        q.poly([ [ left - 1.4, -4 ], [ left - 0.8, -10 + squeeze ], [ left + 1.8, -5 ] ], 0x35ac58);
        q.poly([ [ right - 3.6, -5 ], [ right - 1.4, -8.6 + squeeze ], [ right + 1, -10.2 + squeeze ], [ right + 3.6, -9.2 + squeeze ], [ right + 4.4, -6 ], [ right + 3, -3 ] ], 0x2fa055);
        q.line(left - 1.7, -10.4 + squeeze, left - 2.3, -6 + squeeze, 0.8, 0xe4ffc0, true);

        //  Its tip drips
        q.ball(right + 3.6, -6.5 + squeeze * 0.6, 1.4, 2, RAMP.green).ball(right + 4, -3.4 + squeeze * 1.2, 0.8, 1, RAMP.green);
        q.ball(0, 0.5, 9.4, 8.2, RAMP.green);

        //  Clear at the rim, with bubbles under the skin
        q.each(-10, -9, 10, 9, (x, y) =>
        {
            const d = Math.hypot(x / 9.4, (y - 0.5) / 8.2);

            return d > 0.86 && d < 0.94 && x + y > 3 ? 0x8cf0a0 : null;
        }, true);
        [ [ -6.2, 4.2, 1.4 ], [ 6.2, -4, 0.9 ], [ 4.6, 6.6, 1.1 ], [ -7.6, 0.6, 0.7 ], [ -4, 7, 0.7 ], [ 7.6, 1.6, 0.8 ] ].forEach(([ x, y, r ]) => q.oval(x, y, r, r, 0x2fa055, true).oval(x - 0.2, y - 0.2, r * 0.7, r * 0.7, 0xa8f08c, true).dot(x - r * 0.5, y - r * 0.6, 1, 1, 0xf4ffe0, true));
        //  The big reflection of something wet
        q.line(-6.6, -4.2, -3.4, -6.8, 1.3, 0xf0ffd8, true).dot(-7.6, -2.4, 1, 2, 0xf0ffd8, true);

        if (facing === 'up')
        {
            q.oval(3, 0, 1.8, 1.8, 0x2fa055, true).oval(2.7, -0.3, 1.1, 1.1, 0x8ce878, true).oval(-3, 3.4, 1.2, 1.2, 0x2fa055, true).oval(-1, -4, 0.8, 0.8, 0x2fa055, true);

            return;
        }

        const x = facing === 'side' ? 3.5 : 0;

        //  One eye is bigger than the other
        if (mood === 'open' || mood === 'happy' || mood === 'boo')
        {
            q.oval(x - 3.5, -0.5, 3.8, 4.2, ink, true).ball(x - 3.5, -0.5, 3.1, 3.5, [ 0xa8c4d8, 0xe4f4f4, 0xffffff, 0xffffff ], true);
            q.oval(x + 3.8, 0, 3, 3.4, ink, true).ball(x + 3.8, 0, 2.3, 2.7, [ 0xa8c4d8, 0xe4f4f4, 0xffffff, 0xffffff ], true);
            //  They look anywhere but at the same thing. One brow wonders about it
            q.oval(x - 4.4, -2, 1.3, 1.4, 0x7a5a18, true).oval(x - 4.4, -2, 0.9, 1, ink, true).dot(x - 5, -2.8, 1, 1, 0xffffff, true);
            q.oval(x + 4.9, 1.1, 1.1, 1.2, 0x7a5a18, true).oval(x + 4.9, 1.1, 0.7, 0.8, ink, true).dot(x + 4.4, 0.3, 1, 1, 0xffffff, true);
            //  Tired veins
            q.dot(x - 2, 1.4, 2, 1, 0xf0a0a8, true).dot(x - 1.4, 0.6, 1, 1, 0xf0a0a8, true).dot(x + 2, 1.2, 1, 1, 0xf0a0a8, true);
            q.line(x - 6.2, -5.4, x - 3, -6.2, 1.1, ink, true).line(x + 1.8, -3.8, x + 3.8, -5.2, 1, ink, true).line(x + 3.8, -5.2, x + 6, -4.6, 1, ink, true);
        }
        else
        {
            //  Closed lids, lighter than the skin
            q.oval(x - 3.5, -0.5, 3.6, 3.7, 0x8ce878, true).oval(x - 3.5, -0.9, 3.2, 3, 0xbcf78c, true).oval(x + 3.8, 0, 2.8, 3, 0x8ce878, true).oval(x + 3.8, -0.4, 2.4, 2.4, 0xbcf78c, true);
            shutEye(q, x - 3.5, 0, 4, ink, mood);
            shutEye(q, x + 3.8, 0, 3.4, ink, mood);
        }

        //  Muzzle with a shiny nose
        q.oval(x, 5.2, 4, 2.8, 0x8ce878, true).oval(x - 0.3, 4.9, 3.5, 2.3, 0xc4fa98, true);
        nose(q, x + 0.3, 2.8, 3, ink);

        if (mood === 'boo')
        {
            q.oval(x, 6.6, 2.5, 1.7, ink, true).oval(x, 7.4, 1.4, 0.7, 0xff7aa8, true);
        }
        else
        {
            //  A wavy mouth with the tongue hanging out
            q.line(x - 4, 5.6, x - 2.6, 6.8, 0.8, ink, true).line(x - 2.6, 6.8, x - 0.9, 5.8, 0.8, ink, true).line(x - 0.9, 5.8, x + 1, 6.8, 0.8, ink, true).line(x + 1, 6.8, x + 3.8, 5.8, 0.8, ink, true);

            const long = mood === 'happy' ? 3 : 2.1;

            q.rect(x + 0.8, 6.8, 2.2, long, 0xf0608c, true).rect(x + 0.8, 6.8, 1.2, long - 0.4, 0xff9cbc, true).dot(x + 1.8, 7, 1, 2, 0xc83c6c, true);
        }
    });
}

/** Rollo: a chubby pup in a flying helmet, with goggles and bent ears. */
function rolloHead (p, ink, facing, mood)
{
    //  Crest along the helmet
    p.part(ink, (q) =>
    {
        (facing === 'side' ? [ [ -6.5, -6, 2.4, 2.4 ], [ -2.5, -8.3, 2.6, 2.4 ], [ 2, -8, 2.4, 2.2 ] ] : [ [ 0, -8, 2.7, 3.2 ] ]).forEach(([ x, y, rx, ry ]) => q.fur(x, y, rx, ry, RAMP.orange, { tuft: 0.2 }));
    });

    p.part(ink, (q) =>
    {
        q.fur(0, 0, 10, 8, RAMP.yellow, { tuft: 0.1 });

        const stitch = (x, y0, y1, color) => q.each(x, y0, x + 0.67, y1, (px, py, ix, iy) => (iy % 3 ? color : null), true);

        if (facing === 'up')
        {
            q.rect(-2, -8, 4, 14, 0xff8a2a, true).rect(-2, -8, 0.8, 14, 0xffd080, true).rect(1.3, -8, 0.7, 14, 0xd4541f, true);
            stitch(-0.4, -8, 6, 0xffe8b0);
            q.rect(-10, -1.4, 20, 2.6, 0x74432a, true).rect(-10, -1.4, 20, 0.7, 0xa56a3a, true).rect(-1.6, -1.8, 3.2, 3.4, 0xd8a83c, true).rect(-0.9, -1.1, 1.8, 2, 0x4a2820, true);

            return;
        }

        const x = facing === 'side' ? 3.5 : 0;

        if (facing === 'down')
        {
            q.rect(-2, -8, 4, 4.6, 0xff8a2a, true).rect(-2, -8, 0.8, 4.6, 0xffd080, true).rect(1.3, -8, 0.7, 4.6, 0xd4541f, true);
            stitch(-0.4, -8, -3.6, 0xffe8b0);
        }

        //  Seams of the helmet, then the pale muzzle and freckles
        both((side) => q.line(x + side * 8.4, -5, x + side * 7.4, -2, 0.6, 0xc87c22, true));
        q.oval(x, 6, 7.2, 3.8, 0xf0bd82, true).oval(x - 0.3, 5.8, 6.7, 3.4, 0xffe2b8, true);
        [ [ -5.4, 5.6 ], [ -4.6, 6.8 ], [ 4.6, 5.6 ], [ 5.4, 6.6 ] ].forEach(([ dx, y ]) => q.dot(x + dx, y, 1, 1, 0xd8935c, true));
        q.rect(-10, -1.2, 20, 2.4, 0x5c3424, true).rect(-10, -1.2, 20, 0.7, 0xa56a3a, true);

        for (const side of [ -1, 1 ])
        {
            const cx = x + side * 3.6;

            //  Brass frames around thick glass
            q.oval(cx, 0.5, 4.1, 4.1, ink, true).oval(cx, 0.5, 3.6, 3.6, 0xb87a24, true).oval(cx - 0.2, 0.3, 3.4, 3.4, 0xffd870, true).oval(cx, 0.5, 2.9, 2.9, 0x5c98b8, true).oval(cx, 0.6, 2.6, 2.6, 0xc8f4ff, true);
            q.poly([ [ cx + 0.6, 3 ], [ cx + 2.6, 0.8 ], [ cx + 2, 2.6 ] ], 0x7cc4e4, true);

            if (mood === 'x' || mood === 'none' || mood === 'blink')
            {
                shutEye(q, cx + (facing === 'side' ? 0.6 : 0), 0.5, 3, ink, mood);
            }
        }

        if (mood === 'open' || mood === 'happy' || mood === 'boo')
        {
            //  Knocked on the head once too often: one pupil huge, one tiny
            q.oval(x - 3.3, 0.7, 1.9, 1.9, 0x8a4c1c, true).oval(x - 3.3, 0.7, 1.4, 1.4, ink, true).dot(x - 4.3, -0.4, 1, 1, 0xffffff);
            q.oval(x + 4.3, 0, 0.8, 0.9, ink, true);
        }

        both((side) => q.line(x + side * 3.6 - 2, -0.4, x + side * 3.6 - 0.9, -1.7, 0.8, 0xffffff, true));

        if (mood !== 'x' && mood !== 'none')
        {
            q.line(x - 7, -5.8, x - 2, -3.9, 1.2, ink, true).line(x + 2, -5, x + 4.6, -6, 1.1, ink, true).line(x + 4.6, -6, x + 6.8, -4.9, 1.1, ink, true);
        }

        nose(q, x, 3.2, 3.4, ink);

        if (mood === 'boo')
        {
            q.oval(x, 7, 2.2, 1.6, ink, true).oval(x, 7.8, 1.2, 0.6, 0xe8487c, true);
        }
        else if (mood === 'happy')
        {
            //  A grin which doesn't help
            teeth(q, x, 5.6, 6, ink, true);
        }
        else
        {
            //  A crooked mouth with one tooth
            q.line(x - 3.8, 7.2, x - 1.8, 7.4, 0.8, ink, true).line(x - 1.8, 7.4, x + 1, 6.4, 0.8, ink, true).line(x + 1, 6.4, x + 3.8, 5.7, 0.8, ink, true).rect(x + 0.9, 6.7, 1.2, 1.5, 0xffffff, true);
        }
    });

    //  The tips of the ears still flop over
    p.part(ink, (q) =>
    {
        const flop = (x, out) =>
        {
            q.poly([ [ x - 3.2, -4.5 ], [ x - 2.6 + out, -9 ], [ x - 1.6 + out, -12 ], [ x + 1.8 + out, -12 ], [ x + 2.6 + out * 0.5, -9 ], [ x + 3.2, -4.5 ] ], 0xffcf3c);
            q.poly([ [ x + 0.9, -4.5 ], [ x + 1 + out, -12 ], [ x + 1.8 + out, -12 ], [ x + 3.2, -4.5 ] ], 0xe5982a, true);
            q.poly([ [ x - 1.4, -4.8 ], [ x + out * 0.7, -10 ], [ x + 1.8, -4.8 ] ], 0x9c4c18, true).poly([ [ x - 1.4, -4.8 ], [ x - 0.6 + out * 0.4, -8 ], [ x + 0.1, -4.8 ] ], 0xffcf3c, true);
            q.poly([ [ x - 2.2 + out, -12.5 ], [ x + 2.2 + out, -12.5 ], [ x + 2 + out * 3, -9 ], [ x + out * 4, -6.6 ], [ x - 1.4 + out * 2.6, -9 ] ], 0xe5982a).poly([ [ x - 2.2 + out, -12.5 ], [ x + 2.2 + out, -12.5 ], [ x + 1.4 + out * 2.4, -10.8 ], [ x - 1.4 + out * 2, -11 ] ], 0xffe278);
        };

        if (facing === 'side')
        {
            flop(-5, -1);
        }
        else
        {
            flop(-6.6, -1);
            flop(6.6, 1);
        }
    });
}

const HEADS = [ boingHead, fangHead, gloopHead, rolloHead ];

/** Where the head sits, and how wide the body is. */
const BUILD = [
    { head: 14.5, body: [ 6.2, 5.4 ], arm: 8 },
    { head: 15, body: [ 5.6, 5.4 ], arm: 7.4 },
    { head: 16, body: [ 9.4, 6 ], arm: 9 },
    { head: 14.5, body: [ 8, 6.2 ], arm: 9 }
];

const STILL = { bob: 0, feet: [ 0, 0 ], step: [ 0, 0 ], swing: 0, mood: 'open', arms: 'down', squeeze: 0 };

/** Paints a whole character standing at (16, 34). */
export function drawCharacter (p, id, facing, pose = {})
{
    const { bob, feet, step, swing, mood, arms, squeeze } = { ...STILL, ...pose };
    const c = CAST[id];
    const b = BUILD[id];
    const side = facing === 'side';
    const cy = 25.5 + bob;
    const [ rx, ry ] = b.body;
    const skin = [ RAMP.white, RAMP.red, RAMP.green, RAMP.brown ][id];

    //  Paws, and gloves for Rollo. Short lines show the fingers
    const hand = (x, y) => p.part(c.ink, (q) =>
    {
        id === 2 ? q.ball(x, y, 2.5, 2.4, skin).dot(x - 1, y - 1.3, 1, 1, 0xf0ffd8) : q.fur(x, y, 2.5, 2.4, skin, { tuft: 0.06 });

        const line = mix(skin[0], skin[1], 0.4);

        q.dot(x - 0.9, y + 0.7, 1, 2, line, true).dot(x + 0.6, y + 0.7, 1, 2, line, true);
        id === 3 && q.dot(x - 1.6, y - 1.4, 5, 1, 0xf0d09c, true);
    });

    const hands = () =>
    {
        if (arms === 'up')
        {
            hand(16 - 8.4, b.head + bob - 5);
            hand(16 + 8.4, b.head + bob - 5);
        }
        else if (arms === 'wave')
        {
            hand(16 - b.arm, cy + 0.5);
            hand(16 + 11.2, b.head + bob - 5 + swing * 2);
        }
        else if (arms === 'hips')
        {
            hand(16 - b.arm + 1, cy + 2 + swing);
            hand(16 + b.arm - 1, cy + 2 + swing);
        }
        else if (arms === 'shrug')
        {
            hand(16 - b.arm - 2.6, cy - 2.5 + swing);
            hand(16 + b.arm + 2.6, cy - 2.5 + swing);
        }
        else if (!side)
        {
            hand(16 - b.arm, cy + 0.5 + swing);
            hand(16 + b.arm, cy + 0.5 - swing);
        }
    };

    //  Tails hang behind the body, except when seen from behind. Gloop has melted his
    const fur = [ RAMP.white, RAMP.red, null, RAMP.yellow ][id];
    const tip = [ RAMP.blue, RAMP.cream, null, RAMP.orange ][id];
    const tail = () => p.part(c.ink, (q) =>
    {
        const x = side ? 16 - 7 : 16 + 6.5;

        q.fur(x, cy + 1 + swing * 0.5, 3.2, 2.2, fur, { tuft: 0.16 }).fur(x + (side ? -2.2 : 2.4), cy - 0.6 + swing * 0.5, 1.8, 1.9, tip, { tuft: 0.2 });
    });

    if (fur && facing !== 'up')
    {
        tail();
    }

    if (side && arms !== 'up')
    {
        hand(16 + 2 - swing * 2.2, cy + 0.5);
    }

    //  Feet. Gloop has a puddle instead, which spreads and gathers as it slides
    if (id === 2)
    {
        const spread = Math.min(10.2, 9.6 + (feet[0] + feet[1]) * -0.35);
        const x = 16 + step[0] * 0.2;

        p.part(c.ink, (q) => q.ball(x, 31.4, spread, 2.6, RAMP.green).ball(x - spread + 1.6, 32.4, 1.6, 1, RAMP.green).line(x - spread * 0.6, 30.4, x - spread * 0.1, 29.9, 0.8, 0xf0ffd8, true).dot(x + spread * 0.5, 31.4, 2, 1, 0xa8f08c, true).dot(x + spread * 0.2, 32.4, 1, 1, 0xa8f08c, true));
    }
    else
    {
        [ 1, 0 ].forEach((i) => p.part(c.ink, (q) =>
        {
            const x = side ? 16.5 + step[i] : 16 + (i ? 3.6 : -3.6);
            const y = 31.8 + feet[i];

            //  Boots with a sole and laces
            q.ball(x, y, 3.4, 2.4, c.boots).rect(x - 3, y + 1.2, 6, 1, mix(c.boots[0], 0x0a0818, 0.4), true).dot(x - 1.4, y - 1.3, 2, 1, mix(c.boots[3], 0xffffff, 0.6), true);
            facing === 'up' || q.dot(x + (side ? 0.4 : -0.6), y - 0.8, 2, 1, id === 1 ? 0xb82a3e : 0xffffff, true).dot(x + (side ? 1 : -0.6), y + 0.2, 2, 1, id === 1 ? 0xb82a3e : 0xffffff, true);
        }));
    }

    if (facing === 'up' && arms !== 'up')
    {
        hands();
    }

    p.part(c.ink, (q) =>
    {
        const wide = side ? rx * 0.88 : rx;

        id === 0 || id === 2 ? q.ball(16, cy, wide, ry, id === 0 ? RAMP.blue : c.main) : q.fur(16, cy, wide, ry, c.main, { tuft: 0.08 });

        if (id === 0)
        {
            //  A quilted jacket with seam, buttons, pockets, and a belt with a buckle
            q.each(8, cy - 6, 24, cy + 6, (x, y, ix, iy) => (Math.abs(y - cy + 1.4) < 0.4 && ix % 2 ? 0x264cb0 : Math.abs(y - cy + 3.4) < 0.4 && ix % 2 ? 0x264cb0 : null), true);

            if (facing === 'down')
            {
                q.rect(15.6, cy - 5, 0.8, 7, 0x1f3a93, true).dot(16.6, cy - 3, 1, 1, 0xffe890, true).dot(16.6, cy - 1, 1, 1, 0xffe890, true).rect(11.6, cy - 0.8, 2.4, 0.7, 0xc4e4ff, true).rect(18, cy - 0.8, 2.4, 0.7, 0x1a2f7c, true);
            }

            //  Collar of white fur
            q.each(8, cy - 5.8, 24, cy - 3.2, (x, y, ix) => (y < cy - 4 + (ix % 3 === 0 ? -0.5 : 0.3) ? (ix % 3 ? 0xffffff : 0xc4d4f0) : null), true);
            q.rect(8, cy + 1.5, 16, 2, 0xc4d0ec, true).rect(8, cy + 1.5, 16, 0.7, 0xffffff, true);

            if (facing === 'down')
            {
                q.rect(14, cy + 1, 4, 3, 0xd8861e).rect(14, cy + 1, 3.4, 2.4, 0xffd03a).rect(14, cy + 1, 3.4, 0.7, 0xfff8c8).rect(15.2, cy + 2, 1.6, 1, 0x6c3c10);
            }
        }
        else if (id === 1 && facing !== 'up')
        {
            const x = side ? 18.5 : 16;

            //  Pale fur on the chest in three tufts
            q.oval(x, cy + 1.2, 3.6, 4.2, 0xf0bd92, true).oval(x - 0.3, cy + 0.8, 3.2, 3.8, 0xffe4c0, true);
            [ [ -1.4, 0.4 ], [ 0.8, 1 ], [ -0.4, 2.8 ] ].forEach(([ dx, dy ]) => q.dot(x + dx, cy + dy, 1, 2, 0xe0a47c, true).dot(x + dx + 0.7, cy + dy + 1.2, 1, 1, 0xe0a47c, true));
        }
        else if (id === 2)
        {
            //  A swallowed bone and rising bubbles
            q.line(13, cy + 1.6, 18.4, cy + 0.8, 1.2, 0xd8f4c0, true).oval(12.6, cy + 0.8, 0.9, 0.9, 0xf4ffe4, true).oval(13, cy + 2.6, 0.9, 0.9, 0xf4ffe4, true).oval(18.4, cy - 0.2, 0.9, 0.9, 0xf4ffe4, true).oval(18.9, cy + 1.6, 0.9, 0.9, 0xd8f4c0, true);
            [ [ 9.8, 1.4 - swing, 0.9 ], [ 21.6, 0.6 + swing, 1 ], [ 20.6, -2.6, 0.7 ], [ 11.4, -2.4 + swing * 0.5, 0.6 ], [ 16.4, 4, 0.6 ] ].forEach(([ x, dy, r ]) => q.oval(x, cy + dy, r, r, 0x2a9450, true).dot(x - 0.6, cy + dy - 0.6, 1, 1, 0xd8ffb0, true));
            q.line(9, cy - 1.4, 10, cy - 3, 0.9, 0xf0ffd8, true);
        }
        else if (id === 3 && facing !== 'up')
        {
            q.oval(side ? 19 : 16, cy + 1.7, 5, 4, 0xf0bd6c, true).oval(side ? 18.7 : 15.7, cy + 1.4, 4.6, 3.6, 0xfff6b8, true).dot(side ? 19 : 16, cy + 3, 1, 1, 0xc87c22, true);
        }

        if (id === 1)
        {
            //  Studded collar with a tag
            q.rect(8, cy - 5.4, 16, 2, 0x33203c, true).rect(8, cy - 5.4, 16, 0.7, 0x5c4068, true).each(8, cy - 4.8, 24, cy - 4, (x, y, ix, iy) => (ix % 4 === 0 ? 0xf0f4ff : null), true);
            facing === 'up' || q.rect(side ? 18 : 14.9, cy - 3.8, 2.2, 2.2, 0xd8861e, true).rect(side ? 18 : 14.9, cy - 3.8, 1.5, 1.5, 0xfff08a, true);
        }
        else if (id === 3)
        {
            //  A knitted scarf
            q.each(6, cy - 4.2, 26, cy - 0.9, (x, y, ix, iy) => (y > cy - 1.5 ? 0x8c1c38 : (ix + 30) % 6 < 2 ? 0xfff0d8 : (ix + iy) % 3 === 0 ? 0xc42c3c : 0xf0524a), true);
            facing === 'down' && q.rect(18.6, cy - 1.6, 2.8, 5, 0xe8443e, true).rect(18.6, cy + 1.2, 2.8, 0.8, 0xfff0d8, true).dot(18.6, cy + 3.2, 1, 2, 0xfff0d8, true).dot(20, cy + 3.2, 1, 2, 0xfff0d8, true);
        }
    });

    if (fur && facing === 'up')
    {
        p.part(c.ink, (q) => q.fur(16 + swing, cy + 2, 2.4, 3.2, fur, { tuft: 0.16 }).fur(16 + swing * 1.5, cy + 4.8, 1.7, 1.7, tip, { tuft: 0.2 }));
    }

    if (facing === 'down' && arms !== 'up' && arms !== 'wave')
    {
        hands();
    }

    HEADS[id](p.view(16, b.head + bob), c.ink, facing, mood, squeeze);

    if (arms === 'up' || arms === 'wave')
    {
        hands();
    }
    else if (side)
    {
        hand(16 - 1 + swing * 2.2, cy + 1);
    }
}

/** Six steps, then two idle frames of which the second blinks. */
function walkPose (frame, side)
{
    if (frame === 6)
    {
        return {};
    }

    if (frame === 7)
    {
        return { mood: 'blink', bob: 0.5 };
    }

    const swing = [ 1.6, 0.8, -0.8, -1.6, -0.8, 0.8 ][frame];

    return {
        swing,
        bob: [ 0, -1, 0, 0, -1, 0 ][frame],
        squeeze: [ 0, 0, 1, 0, 0, 1 ][frame],
        step: [ [ 4.5, 2, -2, -4.5, -1.5, 2 ][frame], [ -4.5, -1.5, 2, 4.5, 2, -2 ][frame] ],
        feet: side
            ? [ [ 0, 0, 0, 0, -2, -1.5 ][frame], [ 0, -2, -1.5, 0, 0, 0 ][frame] ]
            : [ [ 0, -2.4, -1.4, 0, 0, 0 ][frame], [ 0, 0, 0, 0, -2.4, -1.4 ][frame] ]
    };
}

/** A cloud which opens up and drifts apart. */
function puff (p, age, colors)
{
    const spread = 3 + age * 3.2;
    const size = [ 6, 5.4, 3.6, 1.6 ][age];

    for (let i = 0; i < 6; i++)
    {
        const a = i / 6 * Math.PI * 2 + 0.4;

        p.ball(16 + Math.cos(a) * spread, 25 - age * 1.5 + Math.sin(a) * spread * 0.75, size, size, colors);
    }

    if (age < 2)
    {
        p.ball(16, 25 - age * 1.5, size, size, colors);
    }
}

/** Knocked out: a jolt, a sooty stare, a wobble, then a puff of smoke. */
function drawKnockout (p, id, frame)
{
    const ink = CAST[id].ink;

    if (frame < 4)
    {
        const body = new Pixels(32, 40);

        drawCharacter(body, id, 'down', { mood: frame === 0 ? 'x' : 'none', arms: frame < 2 ? 'up' : 'down', bob: frame === 0 ? -1 : 0, squeeze: 2 });

        if (frame === 0)
        {
            //  The flash of the blast
            body.recolor((c) => brightness(c) < 0.2 ? 0xea4a40 : mix(c, 0xffffff, 0.75));
        }
        else
        {
            body.recolor((c) => SOOT[Math.min(3, Math.floor(brightness(c) * 4))]);
            crossedEyes(body, id);
        }

        p.stamp(frame < 2 ? body : body.squashed([ 1.06, 1.12 ][frame - 2], [ 0.85, 0.6 ][frame - 2], 16, 35), 0, 0);

        if (frame === 3)
        {
            p.part(ink, (q) => q.ball(7, 14, 2, 2, RAMP.white).ball(24, 11, 1.6, 1.6, RAMP.white));
        }
    }
    else if (frame < 7)
    {
        p.part(0x5a6494, (q) => puff(q, frame - 4, RAMP.white));
    }
}

/** White crosses for eyes, readable on a sooty face. */
function crossedEyes (p, id)
{
    const v = p.view(16, BUILD[id].head);

    shutEye(v, -3.6, 0.6, 3, 0xffffff, 'x');
    shutEye(v, 3.6, 0.6, 3, 0xffffff, 'x');
}

export function player (id)
{
    return sheet(8, 5, 32, 40, (p, frame, row) =>
    {
        if (row < 3)
        {
            drawCharacter(p, id, [ 'down', 'up', 'side' ][row], walkPose(frame, row === 2));
        }
        else if (row === 3)
        {
            drawKnockout(p, id, frame);
        }
        else if (frame < 4)
        {
            drawCharacter(p, id, 'down', [
                { bob: 1, mood: 'happy', squeeze: 1 },
                { bob: -1, feet: [ -1, -1 ], mood: 'happy', arms: 'up', squeeze: 1 },
                { bob: -2, feet: [ -3, -3 ], mood: 'happy', arms: 'up', squeeze: 2 },
                { bob: -1, feet: [ -1, -1 ], mood: 'happy', arms: 'up', squeeze: 1 }
            ][frame]);
        }
    });
}

/** Ghosts keep their owner's head, above a pale body with a waving hem. */
export const ghosts = sheet(6, 4, 32, 40, (p, frame, id) =>
{
    const c = CAST[id];
    const boo = frame > 3;
    const y = [ 0, 1, 2, 1, -1, 0 ][frame];
    const body = new Pixels(32, 40);

    body.part(c.ink, (q) => q.each(3, 18, 28, 38, (x, py) =>
    {
        const t = (py - 18 - y) / 17;

        if (t < 0)
        {
            return null;
        }

        //  The tail trails behind to the left
        const centre = 16 - t * t * 5 + Math.sin(t * 5 + frame * Math.PI / 2) * t * 1.4;
        const half = 7.6 * (1 - t * 0.72);
        const hem = 1 - Math.abs(Math.sin((x + frame * 2) * 0.75)) * 0.22;

        if (t > hem || Math.abs(x - centre) > half)
        {
            return null;
        }

        const lit = (x - centre) / half;

        return c.main[lit < -0.35 ? 3 : lit < 0.45 ? 2 : 1];
    }));

    HEADS[id](body.view(16, 14.5 + y), c.ink, 'side', boo ? 'boo' : 'open', 1);

    const hand = (x, py) => body.part(c.ink, (q) => q.ball(x, py, 2.4, 2.4, c.main));

    if (boo)
    {
        hand(8, 11 + y - (frame - 4));
        hand(25.4, 21 + y - (frame - 4) * 2);
    }
    else
    {
        hand(21.5, 24.5 + y * 0.7);
    }

    //  Pale and cold, so nobody mistakes a ghost for a living player
    body.recolor((color) => mix(color, 0xffffff, brightness(color) < 0.22 ? 0.18 : 0.38));
    p.stamp(body, 0, 0, 0.92);
});

/** Heads for the score panels: neutral, happy, knocked out. */
export const portraits = sheet(4, 3, 32, 32, (p, id, row) =>
{
    HEADS[id](p.view(16, id === 3 ? 17.5 : 18.5, 1.32), CAST[id].ink, 'down', [ 'open', 'happy', 'x' ][row], 2);

    if (row === 2)
    {
        //  Bruised: greyer, with stars circling
        p.recolor((c) => mix(c, 0x4e465c, 0.45));
        p.part(0x4a2410, (q) =>
        {
            for (const [ x, y ] of [ [ 5, 6 ], [ 25, 4 ] ])
            {
                q.poly(Array.from({ length: 10 }, (_, i) => [ x + 0.5 + Math.sin(i * Math.PI / 5) * (i % 2 ? 1.1 : 2.7), y + 0.5 - Math.cos(i * Math.PI / 5) * (i % 2 ? 1.1 : 2.7) ]), 0xffe14a).dot(x, y, 1, 1, 0xffffff);
            }
        });
    }
});
