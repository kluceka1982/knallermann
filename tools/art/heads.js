/**
 * The heads of the four characters, drawn from the front, the back and the side.
 *
 * The middle of the skull is (0, 0). The camera looks down a little, so the crown is visible and
 * whatever is further away sits higher. Ears grow out of the sides of the skull, halfway between
 * face and back of the head. That decides what covers what:
 *
 *   front and back   the skull covers the roots of both ears
 *   side             the far ear is behind the skull, in front of the near one and a little higher.
 *                    The near ear lies on the skull, and its fur runs into the cheek
 *
 * Skull and ears share one layer and therefore one outline, so no line cuts an ear off.
 * The side view faces right and shows the character's right half, which is left from the front.
 */
import { curve, mix } from './pixels.js';
import { RAMP } from './palette.js';

/** The same points for the left (-1) or the right (1) half of a face. */
const half = (side, points) => points.map(([ x, y, sharp ]) => [ x * side, y, sharp ]);
const both = (draw) => [ -1, 1 ].forEach(draw);

/** A symmetrical outline from the points of its right half, top to bottom. */
const whole = (points) => curve([ ...points, ...half(-1, points).reverse().filter(([ x ]) => x) ]);

const isShut = (mood) => mood === 'x' || mood === 'none' || mood === 'blink';
const isOut = (mood) => mood === 'x' || mood === 'none';

/** Shades any shape like the ball ( cx, cy, rx, ry ). Every few strands of fur are darker. */
const form = ([ cx, cy, rx, ry ], ramp, strands = 0.14) => (x, y, ix, iy) =>
{
    const nx = (x - cx) / rx;
    const ny = (y - cy) / ry;
    const bend = Math.floor(ix + nx * iy * 0.4 + 500);
    const strand = ((bend * 7 + (Math.floor(iy / 3) + bend) * 5) % 11) / 11 - 0.5;
    const light = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * 0.6 - nx * 0.45 - ny * 0.62 + strand * strands;
    const at = Math.max(0, Math.min(0.999, Math.floor((light + 0.35) / 1.25 * 7) / 6)) * (ramp.length - 1);

    return mix(ramp[Math.floor(at)], ramp[Math.floor(at) + 1], at % 1);
};

/** Eyes which aren't open, w wide and centred on a point. mood: blink, x or happy. */
export function shutEye (p, x, y, w, color, mood)
{
    if (mood === 'blink')
    {
        p.line(x - w / 2, y + 0.6, x, y + 1.3, 0.9, color, true).line(x, y + 1.3, x + w / 2, y + 0.6, 0.9, color, true);
    }
    else if (mood === 'x')
    {
        p.line(x - 1.5, y - 1.5, x + 1.5, y + 1.5, 1, color).line(x + 1.5, y - 1.5, x - 1.5, y + 1.5, 1, color);
    }
}

/** Clenched teeth in a dark mouth, w wide. The corners go up for a nasty grin, or down for a snarl. */
function teeth (p, x, y, w, ink, grin)
{
    const turn = grin ? -1.4 : 1.3;

    p.poly([ [ x - w / 2 - 1.2, y + 1 + turn ], [ x - w / 2 + 0.4, y - 0.3 ], [ x + w / 2 - 0.4, y - 0.3 ], [ x + w / 2 + 1.2, y + 1 + turn ], [ x + w / 2, y + 2.9 ], [ x - w / 2, y + 2.9 ] ], ink, true);
    p.each(x - w / 2 + 0.3, y + 0.4, x + w / 2 - 0.3, y + 2.2, (px, py) => ((Math.round((px - x) * p.s) + 300) % 3 === 0 ? mix(ink, 0xffffff, 0.25) : py > y + 1.5 ? 0xc8d4ee : 0xffffff), true);
}

/** Teeth seen from the side: a dark lip from the front of the snout to the corner of the mouth. */
function sideTeeth (p, x0, y0, x1, y1, ink, grin)
{
    const y2 = y1 + (grin ? -1.6 : 1);
    const lip = (x) => y0 + (y2 - y0) * (x0 - x) / (x0 - x1);

    p.poly([ [ x0, y0 - 0.7 ], [ x1 - 0.6, y2 - 0.6 ], [ x1 - 0.4, y2 + 1 ], [ x1 + 1, y2 + 2 ], [ x0 - 0.6, y0 + 1.9 ] ], ink, true);
    p.each(x1 + 0.7, Math.min(y0, y2) - 1, x0 - 0.5, Math.max(y0, y2) + 3, (x, y, ix) => (y > lip(x) && y < lip(x) + 1.4 ? (ix % 3 ? 0xffffff : mix(ink, 0xffffff, 0.25)) : null), true);
}

/** A shiny nose, wide at the top. */
const nose = (p, x, y, w, ink) => p.poly([ [ x - w / 2, y ], [ x + w / 2, y ], [ x + w * 0.36, y + w * 0.42 ], [ x, y + w * 0.75 ], [ x - w * 0.36, y + w * 0.42 ] ], ink).dot(x - w * 0.25, y + 0.2, p.s > 2 ? 2 : 1, 1, 0xb8c0e0);

/** The same nose at the end of a snout. */
const sideNose = (p, x, y, ink) => p.oval(x, y, 1.7, 1.4, ink).dot(x - 0.7, y - 1, p.s > 2 ? 2 : 1, 1, 0xb8c0e0);

/**
 * An ear which stands on the skull between the points a and b, a being nearer to the forehead.
 * The opening looks the way the face looks, so from behind there is only fur.
 */
function ear (q, a, b, tip, { fur, dark, inner, deep, black, back = false, narrow = 0 })
{
    const middle = [ (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 ];
    //  u runs from a (0) to b (1), v from the root (0) to the tip (1)
    const at = (u, v) => [ 0, 1 ].map((k) => middle[k] + (tip[k] - middle[k]) * v + (b[k] - a[k]) * (u - 0.5) * Math.max(0, 1 - v) ** 0.72);
    const area = (u0, u1, v1, v0 = 0) => [ ...[ 0, 0.25, 0.5, 0.75, 1 ].map((t) => at(u0, v0 + (v1 - v0) * t)), ...[ 1, 0.75, 0.5, 0.25, 0 ].map((t) => at(u1, v0 + (v1 - v0) * t)) ];
    const shadeLeft = b[0] < a[0];

    q.poly(area(0, 1, 1, -0.25), fur);
    //  Light falls from the left
    q.poly(shadeLeft ? area(0, back ? 0.4 : 0.2, 1) : area(back ? 0.5 : 0.76, 1, 1), dark);

    if (black)
    {
        q.poly(area(0, 1, 1, 0.66), black, true);
    }

    if (back)
    {
        //  A ridge of fur runs down the middle
        q.line(...at(0.5, 0.12), ...at(0.5, 0.5), 0.6, dark, true);
    }
    else
    {
        q.poly(area(0.24 + narrow, 0.8, 0.84, 0.06), inner, true);
        q.poly(area(shadeLeft ? 0.58 : 0.24 + narrow, shadeLeft ? 0.8 : 0.46, 0.7, 0.12), deep, true);
        //  Tufts grow over the opening from the side of the forehead
        q.poly([ at(0.12, 0), at(0.2, 0.42), at(0.42, 0.2), at(0.5, 0.36), at(0.66, 0) ], fur, true);
    }
}

/** Lays an ear on the skull. A line sets it off from what is behind it, but not below root, where its fur runs on. */
function rooted (q, line, root, draw)
{
    const layer = q.blank();

    draw(layer);

    const bare = Object.assign(layer.blank(), { color: layer.color.slice() });

    layer.outline(line);
    layer.each(-20, root, 20, 20, (x, y, ix, iy) => bare.get(ix, iy));
    q.stamp(layer, 0, 0);
}

// Boing

/** A snow wolf with a woollen hat between the ears. Its bobble sits on a spring. */
function boingHead (p, ink, facing, mood, squeeze)
{
    const side = facing === 'side';
    const back = facing === 'up';
    const colors = { fur: 0xffffff, dark: 0xb4c4ec, inner: 0x7d98d8, deep: 0x4f69b4 };
    const hx = side ? -1.4 : 0;

    p.part(ink, (q) =>
    {
        const top = -11 + squeeze * 0.7;

        for (let y = top + 1.6; y < -8; y += 1.35)
        {
            q.rect(hx - 1.4, y, 2.8, 0.7, 0xd4e6ff).rect(hx - 0.8, y + 0.7, 1.7, 0.7, 0x4f78c8);
        }

        q.fur(hx, top + 0.4, 2.3, 2.1, RAMP.white, { tuft: 0.12 });
    });

    //  The hat, w wide on each side and curved around the head
    const hat = (q, w, x0, brim, height) =>
    {
        const bend = (x) => (back ? 1 : -1) * ((x - x0) / w) ** 2 * (back ? -1.2 : -1.6);

        q.each(x0 - w, brim - height, x0 + w, brim + 2, (x, y, ix, iy) =>
        {
            const n = (x - x0) / w;
            const at = y - brim - bend(x);

            if (at > 0 || y < brim - height * Math.sqrt(Math.max(0, 1 - n * n)))
            {
                return null;
            }

            const base = [ 0x9ccdff, 0x5f9efc, 0x3c74e0, 0x2850b4 ][n < -0.45 ? 0 : n < 0.15 ? 1 : n < 0.6 ? 2 : 3];

            return Math.abs(at + 2.9) < 0.5 && ix % 4 < 2 ? 0xf0f8ff : ix % 3 === 0 ? mix(base, 0x1a2f7c, 0.4) : (ix + iy) % 3 === 1 ? mix(base, 0xffffff, 0.16) : base;
        });
        //  Its woolly brim, with a shadow on the fur below
        q.each(x0 - w - 0.7, brim - 2, x0 + w + 0.7, brim + 5, (x, y, ix, iy) =>
        {
            const at = y - brim - bend(x);

            return at < -1.2 || at > 1.9 ? null : at > 1.2 ? 0x8fa4d8 : at > 0.6 ? 0xb8c8ec : (ix + 300) % 4 === 0 ? 0xc8d6f4 : 0xffffff;
        });
    };

    p.part(ink, (q) =>
    {
        if (side)
        {
            ear(q, [ 6, -5 ], [ 1, -6.4 ], [ 4.2, -12.6 ], { fur: 0xc8d6f4, dark: 0x8fa4d8, inner: 0x7288c4, deep: 0x4f69b4 });
            q.poly(curve([ [ -1, -8.4 ], [ 3.4, -7.6 ], [ 6, -5 ], [ 7, -1.8 ], [ 9.6, -0.2 ], [ 12.2, 1 ], [ 12.8, 3 ], [ 11.4, 5.8 ], [ 8, 7.6 ], [ 4.6, 8.2 ], [ 2.6, 9.8, 1 ], [ 0.4, 8.4 ], [ -3, 9.6, 1 ], [ -4.8, 7.6 ], [ -8.6, 8, 1 ], [ -8.4, 5 ], [ -10.8, 3.6, 1 ], [ -10, -0.6 ], [ -8.4, -5 ], [ -5, -7.8 ] ]), form([ -1.5, 0, 10, 9 ], RAMP.white));

            //  Grey mask, pale snout
            q.poly([ [ -1.6, -3.4 ], [ 6.4, -4 ], [ 7.4, -1.4 ], [ 8.6, 0 ], [ 6, 2.4 ], [ 3, 3.6 ], [ 0.6, 2.4 ], [ -2.4, 1.6 ], [ -0.8, 0 ] ], 0x8ca4dc, true);
            q.poly(curve([ [ 7.2, 0.2 ], [ 10, 0.4 ], [ 12.4, 1.6 ], [ 12.2, 4 ], [ 9, 7 ], [ 4.6, 7.4 ], [ 3.4, 4.6 ] ]), 0xffffff, true).poly([ [ 4, 6.4 ], [ 11, 5.6 ], [ 9, 7.6 ], [ 4.6, 8 ] ], 0xc4d2f2, true);

            if (isShut(mood))
            {
                shutEye(q, 4, 0.4, 3.6, ink, mood);
            }
            else
            {
                q.poly([ [ 6.6, 1.2 ], [ 2, -1.8 ], [ 1.4, 0.4 ], [ 2.8, 2.5 ], [ 5.4, 2.5 ] ], ink, true);
                q.poly([ [ 6, 1.1 ], [ 2.4, -1 ], [ 2, 0.4 ], [ 3.1, 1.9 ], [ 5.2, 1.9 ] ], 0x5ce0f8, true).poly([ [ 5.8, 1 ], [ 2.4, -1 ], [ 2.2, 0 ], [ 5, 1.2 ] ], 0xd4fcff, true).dot(4.4, 0, 1, 2, ink);
            }

            isOut(mood) || q.poly([ [ 7.6, 1 ], [ 0.6, -3.9 ], [ -0.2, -2.6 ], [ 1.4, -1.5 ], [ 6.8, 1.9 ] ], ink, true);

            if (mood === 'boo')
            {
                q.oval(9.2, 5, 2.3, 1.7, ink, true).oval(8.8, 5.8, 1.4, 0.8, 0xe8487c, true);
            }
            else if (isOut(mood))
            {
                q.line(11.4, 4.4, 7, 5.4, 0.8, ink, true);
            }
            else
            {
                sideTeeth(q, 11.6, 3.9, 5.8, 4.4, ink, mood === 'happy');
            }

            sideNose(q, 12, 1.8, ink);
            hat(q, 6.4, -1, -6, 4.2);
            //  Rooted below the brim, in the fur of the temple
            rooted(q, 0x5f7cc4, -4.6, (l) => ear(l, [ -0.2, -3 ], [ -7.4, -2.4 ], [ -5.4, -12.4 ], colors));
        }
        else
        {
            both((s) => ear(q, [ s * 3.4, -5.6 ], [ s * 9.4, -1.2 ], [ s * 10.6, -12.2 ], { ...colors, back, fur: s < 0 ? 0xffffff : 0xe8f0ff }));
            q.poly(whole([ [ 0, -8.4 ], [ 4.4, -7.8 ], [ 7.8, -5 ], [ 9.2, -1.4 ], [ 9.6, 1.6 ], [ 11.2, 3.8, 1 ], [ 9, 4.6 ], [ 9.4, 6.8, 1 ], [ 6.6, 7 ], [ 4.4, 9, 1 ], [ 2.4, 8.6 ], [ 0, 9 ] ]), form([ 0, 0, 10.4, 9.4 ], RAMP.white));

            if (back)
            {
                //  Parted fur down the neck
                both((s) => q.line(s * 2.4, 2, s * 3.4, 4, 0.6, 0xaebfe8, true).line(s * 5.6, 0.4, s * 7, 2.2, 0.6, 0xaebfe8, true));
                q.line(0, 4.4, 0, 6.6, 0.6, 0x9cb0e0, true);
            }
            else
            {
                boingFace(q, ink, mood);
            }

            hat(q, 5, 0, back ? -5 : -6.2, back ? 5.6 : 4.2);
        }
    });
}

function boingFace (q, ink, mood)
{
    //  Grey mask around the eyes, pale muzzle
    q.poly([ [ -2.6, -2 ], [ -1.6, -6 ], [ 1.6, -6 ], [ 2.6, -2 ] ], 0x9cb0e0, true);
    both((s) => q.poly(half(s, [ [ 0, -2.4 ], [ 4, -3.4 ], [ 8.4, -4 ], [ 9, -0.4 ], [ 7.4, 3 ], [ 6.4, 2.2 ], [ 4, 3.8 ], [ 0, 3 ] ]), s < 0 ? 0x90a8dc : 0x7c94cc, true));
    q.oval(0, 5, 4.8, 3.8, 0xffffff, true).oval(0.8, 6, 3.7, 2.6, 0xe0e8fa, true).oval(-0.4, 4.6, 4, 3, 0xffffff, true);

    both((s) =>
    {
        if (isShut(mood))
        {
            shutEye(q, s * 4.2, 0.4, 4, ink, mood);
        }
        else
        {
            //  An icy stare with tiny pupils. The right one is a little off
            q.poly(half(s, [ [ 1.5, 1 ], [ 6.4, -1.8 ], [ 7, 0.4 ], [ 5.4, 2.4 ], [ 2.6, 2.4 ] ]), ink, true);
            q.poly(half(s, [ [ 2, 0.8 ], [ 6, -1 ], [ 6.4, 0.4 ], [ 5.1, 1.8 ], [ 2.8, 1.8 ] ]), 0x5ce0f8, true).poly(half(s, [ [ 2.2, 0.7 ], [ 6, -1 ], [ 6.2, 0 ], [ 2.8, 1 ] ]), 0xd4fcff, true);
            q.dot(s * 3.6 - 0.3, s < 0 ? 0 : 0.5, 1, s < 0 ? 2 : 1, ink);
        }

        //  Heavy brows run down to the nose. They stay while the eyes blink
        isOut(mood) || q.poly(half(s, [ [ 0.9, 0.6 ], [ 7, -3.6 ], [ 7.8, -2.4 ], [ 6.4, -1.4 ], [ 1.6, 1.4 ] ]), ink, true);
    });

    nose(q, 0, 2.2, 3.6, ink);
    q.line(0, 4, 0, 5, 0.7, ink, true);

    if (mood === 'boo')
    {
        q.oval(0, 6.3, 2.3, 1.9, ink, true).oval(0, 7.2, 1.3, 0.8, 0xe8487c, true);
    }
    else if (isOut(mood))
    {
        q.line(-2, 6.4, 0, 5.8, 0.8, ink, true).line(0, 5.8, 2, 6.6, 0.8, ink, true);
    }
    else
    {
        teeth(q, 0, 4.9, 6.4, ink, mood === 'happy');
    }
}

// Fang

/** A little red wolf with very big ears and a very bad temper. */
function fangHead (p, ink, facing, mood)
{
    const back = facing === 'up';
    const colors = { fur: 0xf05a48, dark: 0xb02638, inner: 0xffb890, deep: 0xc4604c, black: 0x4c1630 };

    p.part(ink, (q) =>
    {
        if (facing === 'side')
        {
            ear(q, [ 5, -5.4 ], [ -1, -6.4 ], [ 3.4, -12.8 ], { ...colors, fur: 0xb82e3e, dark: 0x8c1e38, inner: 0xc4604c, deep: 0x8c3040 });
            q.poly(curve([ [ -1, -8 ], [ 3.2, -7.2 ], [ 5.8, -4.6 ], [ 7, -1.4 ], [ 9.6, 0.4 ], [ 12.2, 1.6 ], [ 12.8, 3.4 ], [ 11.4, 6 ], [ 8, 7.6 ], [ 4.4, 7.8 ], [ 1.6, 9, 1 ], [ 0, 7.6 ], [ -3.6, 8.8, 1 ], [ -5, 6.4 ], [ -9.4, 6.6, 1 ], [ -8.6, 3.4 ], [ -10.8, 1.8, 1 ], [ -9.6, -1.6 ], [ -7.8, -5.2 ], [ -4.6, -7.4 ] ]), form([ -1.5, 0, 10, 8.6 ], RAMP.red));

            //  Pale cheek and snout, dark blaze
            q.poly([ [ 3.4, -7.4 ], [ 6, -4.4 ], [ 7, -1.6 ], [ 5, -3 ], [ 2, -6.4 ] ], 0xa02438, true);
            q.poly([ [ 12.6, 2.6 ], [ 9, 2.2 ], [ 5.4, 3.4 ], [ 2, 1.8 ], [ -1.6, 2.6 ], [ 0.4, 3.6 ], [ -2.4, 5 ], [ 0.4, 5.4 ], [ -0.4, 7.4 ], [ 3.6, 7 ], [ 8, 8 ], [ 12, 6 ] ], 0xffe4c0, true).poly([ [ 1.4, 6.8 ], [ 11.6, 6 ], [ 8, 8 ], [ 3, 8.4 ] ], 0xe0a47c, true);
            q.line(4.6, 4.6, 2.4, 4, 0.6, 0xc87c5c, true).line(4.6, 5.6, 2.8, 6, 0.6, 0xc87c5c, true);

            if (isShut(mood))
            {
                shutEye(q, 4, 0, 3.6, ink, mood);
            }
            else
            {
                q.poly([ [ 6.8, 0.8 ], [ 2, -3 ], [ 1.4, -0.2 ], [ 2.8, 2.7 ], [ 5.6, 3 ] ], ink, true);
                q.poly([ [ 6.3, 0.9 ], [ 2.4, -1.9 ], [ 2, -0.2 ], [ 3.1, 2.1 ], [ 5.4, 2.4 ] ], 0xffc832, true).poly([ [ 6.3, 0.9 ], [ 2.4, -1.9 ], [ 2.2, -0.8 ], [ 5.8, 1.5 ] ], 0xfffab8, true);
                q.poly([ [ 5.3, 0.1 ], [ 4.3, -0.5 ], [ 4.3, 2.2 ], [ 5.1, 2.4 ] ], ink, true);
            }

            isOut(mood) || q.poly([ [ 7.8, 1 ], [ 0.6, -5 ], [ -0.2, -3.4 ], [ 1.6, -2.2 ], [ 6.8, 1.8 ] ], ink, true);

            if (mood === 'boo')
            {
                q.oval(8.8, 5.6, 2.8, 1.9, ink, true).oval(8.4, 6.6, 1.7, 0.8, 0xe8487c, true).poly([ [ 9.6, 3.6 ], [ 11.2, 3.8 ], [ 10.4, 6 ] ], 0xffffff, true);
            }
            else
            {
                const up = mood === 'happy' ? -1.2 : 1;

                q.poly([ [ 12, 4.2 ], [ 5.4, 4.8 + up ], [ 5.6, 6 + up ], [ 7.4, 6.8 ], [ 11.2, 6 ] ], ink, true).rect(7.2, 5.1, 0.8, 0.9, 0xffffff, true).oval(8, 6.4, 1.2, 0.5, 0xc83c5c, true);
                q.poly([ [ 9.2, 4.4 ], [ 11.2, 4.3 ], [ 10, 7.6 ] ], 0xffffff, true);
            }

            sideNose(q, 12, 2.2, ink);
            rooted(q, 0x7a1c3a, -5.4, (l) => ear(l, [ 1.4, -4 ], [ -6.6, -3 ], [ -4.4, -12.8 ], colors));

            return;
        }

        both((s) => ear(q, [ s * 2.2, -6 ], [ s * 9.2, -1.6 ], [ s * 9.8, -12.6 ], { ...colors, back, fur: s < 0 ? 0xf05a48 : 0xdc4440 }));
        q.poly(whole([ [ 0, -8.6 ], [ 4, -7.6 ], [ 7.6, -4.6 ], [ 9, -1 ], [ 9.4, 1 ], [ 11.4, 2.8, 1 ], [ 9, 4 ], [ 9.6, 6.2, 1 ], [ 6.6, 6.6 ], [ 4.6, 8.4, 1 ], [ 2.4, 8.2 ], [ 0, 8.8 ] ]), form([ 0, 0, 10.4, 9 ], RAMP.red));

        if (back)
        {
            //  Dark stripes, broad over the crown
            q.poly([ [ -2.2, -8 ], [ 2.2, -8 ], [ 1.1, -2 ], [ 0, 4 ], [ -1.1, -2 ] ], 0x7a1c3a, true);
            both((s) => q.poly(half(s, [ [ 4, -6.6 ], [ 5.4, -5.8 ], [ 3.4, -0.4 ] ]), 0x8c2038, true).line(s * 5.8, 2, s * 7.2, 4, 0.6, 0x8c2038, true).line(s * 2.8, 4.4, s * 3.6, 6.4, 0.6, 0x8c2038, true));
        }
        else
        {
            fangFace(q, ink, mood);
        }
    });
}

function fangFace (q, ink, mood)
{
    //  A dark blaze on the forehead, pale cheeks with fur, a scar over one eye
    q.poly([ [ -2.2, -8 ], [ 2.2, -8 ], [ 0.8, -4 ], [ 0, -1.6 ], [ -0.8, -4 ] ], 0xa02438, true);
    both((s) => q.poly(half(s, [ [ 0, 1.4 ], [ 3, 2.6 ], [ 8.4, 1 ], [ 6.8, 3 ], [ 8.2, 3.6 ], [ 6.2, 5 ], [ 6.6, 6.2 ], [ 3.6, 8.4 ], [ 0, 9 ] ]), s < 0 ? 0xffe4c0 : 0xf8cca4, true));
    q.oval(0, 7.9, 4.4, 1.1, 0xe0a47c, true);

    both((s) =>
    {
        if (isShut(mood))
        {
            shutEye(q, s * 3.4, 0, 3.6, ink, mood);
        }
        else
        {
            q.poly(half(s, [ [ 1, 0.4 ], [ 6, -3.2 ], [ 6.4, -0.4 ], [ 5, 2.6 ], [ 2, 2.9 ] ]), ink, true);
            q.poly(half(s, [ [ 1.5, 0.6 ], [ 5.6, -2 ], [ 5.8, -0.4 ], [ 4.7, 2 ], [ 2.2, 2.3 ] ]), 0xffc832, true).poly(half(s, [ [ 1.5, 0.6 ], [ 5.6, -2 ], [ 5.6, -0.8 ], [ 2, 1.2 ] ]), 0xfffab8, true);
            q.poly(half(s, [ [ 2.5, -0.6 ], [ 3.7, -1.2 ], [ 3.6, 2 ], [ 2.6, 2.4 ] ]), ink, true).dot(s * 3.1 - 0.3, -0.5, 1, 1, 0xffffff, true);
        }

        isOut(mood) || q.poly(half(s, [ [ 0.6, 0 ], [ 6.8, -5 ], [ 7.4, -3.2 ], [ 5.6, -1.9 ], [ 1.3, 1 ] ]), ink, true);

        //  Whiskers
        q.line(s * 5, 4.6, s * 7.4, 4, 0.6, 0xc87c5c, true).line(s * 5, 5.6, s * 7, 6, 0.6, 0xc87c5c, true);
    });

    mood === 'x' || q.line(5.4, -5.6, 6.8, -1, 0.7, 0xffb8a0, true);
    nose(q, 0, 2.6, 3.2, ink);

    if (mood === 'boo')
    {
        q.oval(0, 5.9, 3.3, 2.2, ink, true).oval(0, 7, 1.8, 0.9, 0xe8487c, true);
    }
    else
    {
        const up = mood === 'happy' ? -1.4 : 0.8;

        q.poly([ [ -4.6, 5.2 + up ], [ -2.8, 4.9 ], [ 0, 4.5 ], [ 2.8, 4.9 ], [ 4.6, 5.2 + up ], [ 3, 7.2 ], [ -3, 7.2 ] ], ink, true).rect(-1.2, 5.2, 0.9, 1, 0xffffff, true).rect(0.5, 5.2, 0.9, 1, 0xffffff, true).oval(0, 6.9, 1.8, 0.6, 0xc83c5c, true);
    }

    //  The fangs themselves
    both((s) => q.poly(half(s, [ [ 1.6, 4.9 ], [ 3.4, 5 ], [ 2.5, 8 ] ]), 0xffffff, true));
}

// Gloop

const SLIME = { dark: 0x2fa055, soft: 0x8ce878, pale: 0xbcf78c, shine: 0xf0ffd8 };

/** A bubble under the skin. */
const bubble = (q, x, y, r) => q.oval(x, y, r, r, SLIME.dark, true).oval(x - 0.2, y - 0.2, r * 0.7, r * 0.7, 0xa8f08c, true).dot(x - r * 0.5, y - r * 0.6, 1, 1, 0xf4ffe0, true);

/** An eyeball with a small pupil somewhere on it. */
const eyeball = (q, x, y, rx, ry, px, py, r, ink) => q.oval(x, y, rx, ry, ink).ball(x, y, rx - 0.7, ry - 0.7, [ 0xa8c4d8, 0xe4f4f4, 0xffffff, 0xffffff ]).oval(px, py, r + 0.4, r + 0.4, 0x7a5a18, true).oval(px, py, r, r, ink, true).dot(px - 0.7, py - 0.9, 1, 1, 0xffffff, true);

/** A wolf made of slime. His right ear stands, the left one melts. Both flow out of the head. */
function gloopHead (p, ink, facing, mood, squeeze)
{
    const k = squeeze * 0.6;
    const skin = form([ 0, 0.4, 10.2, 9.4 ], RAMP.green, 0);

    p.part(ink, (q) =>
    {
        if (facing === 'side')
        {
            //  The far ear melts forwards over the forehead
            q.poly(curve([ [ 0.4, -6 ], [ 2, -9.8 + k ], [ 5, -10.8 + k ], [ 7.4, -9 + k ], [ 8, -6 + k ], [ 7, -4.4 ], [ 4, -4 ] ]), SLIME.dark).line(3, -9.6 + k, 5.2, -10 + k, 0.8, 0x5fd45f, true);

            if (!isShut(mood))
            {
                eyeball(q, 8, -2.2, 2.4, 3, 9, -1.2, 0.7, ink);
            }

            q.poly(curve([ [ -7.6, -6.8 ], [ -7.4, -10.4 + k ], [ -5.6, -13.6 + k ], [ -3.6, -13 + k ], [ -2, -9.6 + k ], [ 0.6, -7.8 ], [ 4, -7 ], [ 6.4, -4.4 ], [ 7.4, -0.6 ], [ 10, 1.6 ], [ 11.8, 3.4 ], [ 11.6, 6 ], [ 9, 7.8 ], [ 4, 8.6 ], [ -2, 8.8 ], [ -7.4, 7 ], [ -9.8, 3 ], [ -9.8, -2 ] ]), skin);
            //  Hollow of the near ear
            q.poly(curve([ [ -5.8, -6 ], [ -5.6, -9.4 + k ], [ -4.7, -11.6 + k ], [ -3.4, -9 + k ], [ -1.8, -6 ], [ -3.8, -4.8 ] ]), 0x35ac58, true).poly([ [ -5.4, -6 ], [ -5, -9.4 + k ], [ -3.9, -6 ] ], 0x23805a, true);
            q.line(-6.7, -9.8 + k, -6.9, -7, 0.8, 0xe4ffc0, true);
            [ [ -6.4, 3.8, 1.4 ], [ -3.6, 6.4, 0.8 ], [ -7.4, 0, 0.7 ], [ 1.4, -5.4, 0.8 ], [ 1.4, 6.6, 1 ] ].forEach(([ x, y, r ]) => bubble(q, x, y, r));
            q.line(-8, -2.8, -7.2, -4.4, 1, SLIME.shine, true);

            if (isShut(mood))
            {
                q.oval(3.4, -0.6, 3.4, 3.7, SLIME.soft, true).oval(3.4, -1, 3, 3, SLIME.pale, true);
                shutEye(q, 3.4, 0, 3.8, ink, mood);
            }
            else
            {
                eyeball(q, 3.4, -0.8, 3.7, 4.2, 2.6, -2.2, 0.9, ink);
                q.dot(4.6, 1, 2, 1, 0xf0a0a8, true).line(0.6, -5.6, 4, -6.3, 1.1, ink, true);
            }

            //  Snout and wavy mouth
            q.poly(curve([ [ 6.8, 2.6 ], [ 10.6, 2.6 ], [ 12, 4 ], [ 11.6, 7 ], [ 7, 8.2 ], [ 3.8, 6 ] ]), 0xc4fa98, true);

            if (mood === 'boo')
            {
                q.oval(8.8, 6.2, 2.2, 1.5, ink, true).oval(8.6, 6.9, 1.3, 0.6, 0xff7aa8, true);
            }
            else
            {
                q.line(11.6, 5.4, 9.8, 6.2, 0.8, ink, true).line(9.8, 6.2, 8.2, 5.4, 0.8, ink, true).line(8.2, 5.4, 6.4, 6.4, 0.8, ink, true).line(6.4, 6.4, 5, 5.6, 0.8, ink, true);

                const long = mood === 'happy' ? 3 : 2.1;

                q.rect(8.2, 6.2, 2, long, 0xf0608c).rect(8.2, 6.2, 1, long - 0.4, 0xff9cbc);
            }

            sideNose(q, 11.2, 3.3, ink);

            return;
        }

        //  From behind, left and right change places
        const flip = facing === 'up' ? -1 : 1;

        q.poly(curve([ [ 0, -7.8 ], [ -2.8, -7.8 ], [ -4.4, -10 + k ], [ -6.4, -13.4 + k ], [ -8.6, -13 + k ], [ -9.6, -9 + k ], [ -9.4, -4 ], [ -9.7, 0 ], [ -9.4, 4 ], [ -6.8, 7.6 ], [ 0, 9 ], [ 6.8, 7.6 ], [ 9.4, 4 ], [ 9.6, 0.4 ], [ 9.7, -1 ], [ 10.4, 0.6 + k ], [ 11.6, 0 + k ], [ 11.6, -4.6 + k ], [ 10.6, -8.2 + k ], [ 7.6, -9.8 + k ], [ 4.6, -9 + k * 0.5 ], [ 2.6, -7.8 ] ].map(([ x, y ]) => [ x * flip, y ])), skin);

        const at = (points) => curve(points.map(([ x, y ]) => [ x * flip, y ]));

        if (facing === 'up')
        {
            //  Backs of the ears, then the skull with something round in it
            q.line(6.8, -11 + k, 6.6, -7, 1, SLIME.soft, true).line(-10.4, -6.4 + k, -10.8, -3.4 + k, 0.8, SLIME.soft, true);
            q.poly(at([ [ 9.4, -7.4 + k ], [ 8.6, -5 ], [ 9.4, -2.6 ], [ 8.2, -4.8 ] ]), 0x23805a, true);
            q.oval(3, 0.6, 1.8, 1.8, SLIME.dark, true).oval(2.7, 0.3, 1.1, 1.1, SLIME.soft, true).oval(-3, 4, 1.2, 1.2, SLIME.dark, true).oval(-3.2, 3.8, 0.7, 0.7, SLIME.soft, true).oval(-1, -3, 0.8, 0.8, SLIME.dark, true);
            q.line(-7, -2.6, -4.4, -5.6, 1.3, SLIME.shine, true).dot(-7.8, -0.8, 1, 2, SLIME.shine, true);

            return;
        }

        //  Hollow of the standing ear, fold of the melted one
        q.poly(at([ [ -8, -5 ], [ -8.2, -9 + k ], [ -7.3, -11.6 + k ], [ -5.8, -9.4 + k ], [ -4.2, -6.4 ], [ -6, -5 ] ]), 0x35ac58, true).poly([ [ -6.4, -5.4 ], [ -7, -10.6 + k ], [ -4.6, -6.4 ] ], 0x23805a, true);
        q.line(-9, -9 + k, -8.9, -6, 0.8, 0xe4ffc0, true);
        q.poly(at([ [ 5.4, -7.6 + k ], [ 8, -8 + k ], [ 10, -6 + k ], [ 10.4, -3.4 + k ], [ 9.2, -4.8 ], [ 7.6, -6 ] ]), 0x35ac58, true).line(6, -8.6 + k * 0.7, 8, -8.8 + k, 0.8, SLIME.soft, true);
        gloopFace(q, ink, mood);
    });
}

function gloopFace (q, ink, mood)
{
    [ [ -6.6, 4.4, 1.4 ], [ 5.6, 6.4, 1.1 ], [ -8, 1, 0.7 ], [ -4.4, 7.2, 0.7 ], [ 7.8, 2.6, 0.8 ], [ 1.4, -6.2, 0.8 ] ].forEach(([ x, y, r ]) => bubble(q, x, y, r));

    if (isShut(mood))
    {
        //  Closed lids, lighter than the skin
        q.oval(-3.5, -0.5, 3.6, 3.7, SLIME.soft, true).oval(-3.5, -0.9, 3.2, 3, SLIME.pale, true).oval(3.8, 0, 2.8, 3, SLIME.soft, true).oval(3.8, -0.4, 2.4, 2.4, SLIME.pale, true);
        shutEye(q, -3.5, 0, 4, ink, mood);
        shutEye(q, 3.8, 0, 3.4, ink, mood);
    }
    else
    {
        //  One eye is bigger than the other, and they never look at the same thing
        eyeball(q, -3.5, -0.5, 3.8, 4.2, -4.4, -2, 0.9, ink);
        eyeball(q, 3.8, 0, 3, 3.4, 4.9, 1.1, 0.7, ink);
        //  Tired veins. One brow wonders about it
        q.dot(-2, 1.4, 2, 1, 0xf0a0a8, true).dot(-1.4, 0.6, 1, 1, 0xf0a0a8, true).dot(2, 1.2, 1, 1, 0xf0a0a8, true);
        q.line(-6.2, -5.4, -3, -6.2, 1.1, ink, true).line(1.8, -3.8, 3.8, -5.2, 1, ink, true).line(3.8, -5.2, 6, -4.6, 1, ink, true);
    }

    //  Muzzle with a shiny nose
    q.oval(0, 5.2, 4, 2.8, SLIME.soft, true).oval(-0.3, 4.9, 3.5, 2.3, 0xc4fa98, true);
    nose(q, 0.3, 2.8, 3, ink);

    if (mood === 'boo')
    {
        q.oval(0, 6.6, 2.5, 1.7, ink, true).oval(0, 7.4, 1.4, 0.7, 0xff7aa8, true);
    }
    else
    {
        //  A wavy mouth with the tongue hanging out
        q.line(-4, 5.6, -2.6, 6.8, 0.8, ink, true).line(-2.6, 6.8, -0.9, 5.8, 0.8, ink, true).line(-0.9, 5.8, 1, 6.8, 0.8, ink, true).line(1, 6.8, 3.8, 5.8, 0.8, ink, true);

        const long = mood === 'happy' ? 3 : 2.1;

        q.rect(0.8, 6.8, 2.2, long, 0xf0608c, true).rect(0.8, 6.8, 1.2, long - 0.4, 0xff9cbc, true).dot(1.8, 7, 1, 2, 0xc83c6c, true);
    }
}

// Rollo

/** The brass frame and thick glass of a goggle. */
function goggle (q, x, y, rx, ry, ink)
{
    q.oval(x, y, rx, ry, ink).oval(x, y, rx - 0.5, ry - 0.5, 0xb87a24).oval(x - 0.2, y - 0.2, rx - 0.7, ry - 0.7, 0xffd870).oval(x, y, rx - 1.2, ry - 1.2, 0x5c98b8).oval(x, y + 0.1, rx - 1.5, ry - 1.5, 0xc8f4ff);
    q.poly([ [ x + rx * 0.15, y + ry * 0.6 ], [ x + rx * 0.6, y + 0.3 ], [ x + rx * 0.48, y + ry * 0.5 ] ], 0x7cc4e4);
}

/** A chubby pup in a flying helmet. The ears come out of it, and their tips flop over. */
function rolloHead (p, ink, facing, mood)
{
    const side = facing === 'side';
    const crest = (q) => (side ? [ [ -7.6, -5.2, 2.2, 2.2 ], [ -4.4, -7.8, 2.4, 2.3 ], [ 0.4, -8.4, 2.4, 2.2 ] ] : [ [ 0, -8, 2.5, 2.8 ] ]).forEach(([ x, y, rx, ry ]) => q.fur(x, y, rx, ry, RAMP.orange, { tuft: 0.2 }));

    /** The stalk stands on the helmet, the flap hangs from its upper end. s mirrors, shade darkens. */
    const flop = (q, x, y, s, shade) =>
    {
        const at = (points) => curve(points.map(([ dx, dy, sharp ]) => [ x + dx * s, y + dy, sharp ]));
        const tone = (c) => mix(c, 0x9c4c18, shade);

        q.poly(at([ [ -3, 1 ], [ -2.6, -2.6 ], [ -1, -5.4 ], [ 2, -5.8 ], [ 3, -2 ], [ 3, 1.6 ] ]), tone(0xf0b030));
        q.poly(at([ [ -0.6, 1 ], [ 0, -3 ], [ 2, -4 ], [ 2.6, 1 ] ]), tone(0xa85a1c), true);
        //  The flap is the back of the ear, so it is plain fur
        q.poly(at([ [ -1.8, -4.4 ], [ -0.4, -6.2 ], [ 2.4, -6 ], [ 5, -3.8 ], [ 6, 1.4, 1 ], [ 3.2, 0.4 ], [ 1, -2.4 ] ]), tone(0xd88a24));
        q.poly(at([ [ -1.4, -4.6 ], [ -0.2, -5.9 ], [ 2.3, -5.6 ], [ 4.6, -3.6 ], [ 5.2, -0.4 ], [ 3, -2.4 ], [ 0.6, -3.6 ] ]), tone(0xffd84a), true).line(x + 0.2 * s, y - 5, x + 2.4 * s, y - 4.8, 0.7, tone(0xfff4a8), true);
    };

    //  Seen from behind the crest comes towards the camera, otherwise it goes away over the crown
    facing === 'up' || p.part(ink, crest);

    p.part(ink, (q) =>
    {
        if (side)
        {
            //  Ears flop outwards. The far one shows only its fold above the crown
            q.poly(curve([ [ 1, -7 ], [ 1.8, -10.2 ], [ 4.4, -11 ], [ 6.8, -9.6 ], [ 7.2, -6.6 ], [ 5, -5 ] ]), 0xc07a22).line(2.8, -9.8, 5, -10, 0.8, 0xe5982a, true);
            q.poly(curve([ [ -1, -8.2 ], [ 3.4, -7.4 ], [ 6.2, -4.8 ], [ 7.2, -1 ], [ 8.6, 1.6 ], [ 11, 2.6 ], [ 12, 4.6 ], [ 11, 7 ], [ 7.6, 8.6 ], [ 2, 8.8 ], [ -4, 8 ], [ -8.4, 5.6 ], [ -10, 1.4 ], [ -9.6, -2.6 ], [ -7.4, -6.2 ], [ -4.6, -7.8 ] ]), form([ -1, 0, 10.4, 9.2 ], RAMP.yellow));

            //  Pale snout, seams, strap
            q.poly(curve([ [ 5, 3.4 ], [ 9, 2.4 ], [ 11.6, 3.4 ], [ 11.8, 6 ], [ 9, 8.4 ], [ 3.4, 8.6 ], [ 2, 6 ] ]), 0xffe2b8, true).poly([ [ 2.4, 7.2 ], [ 11, 6.8 ], [ 8, 8.8 ], [ 3, 9 ] ], 0xf0bd82, true);
            q.line(1.4, 5, -0.4, 8.4, 0.6, 0xc87c22, true).line(-4, -7.4, -5, -3, 0.6, 0xc87c22, true);
            q.dot(5, 5.6, 1, 1, 0xd8935c, true).dot(6.2, 6.6, 1, 1, 0xd8935c, true);
            q.poly([ [ -10.4, -1.6 ], [ 2, -1 ], [ 2, 1.6 ], [ -10.4, 1 ] ], 0x5c3424, true).poly([ [ -10.4, -1.6 ], [ 2, -1 ], [ 2, -0.3 ], [ -10.4, -0.9 ] ], 0xa56a3a, true).rect(-6.4, -1.6, 1.6, 3, 0xd8a83c, true);

            //  The far lens sticks out behind the bridge of the nose
            q.oval(8.2, 0.2, 1.6, 3.4, ink).oval(8.2, 0.2, 1.1, 2.9, 0xe0a83c).oval(8.4, 0.2, 0.7, 2.2, 0xc8f4ff);
            goggle(q, 4.4, 0.4, 3.7, 4.1, ink);

            if (isShut(mood))
            {
                shutEye(q, 4.6, 0.4, 2.8, ink, mood);
            }
            else
            {
                q.oval(4.8, 0.6, 1.7, 1.9, 0x8a4c1c, true).oval(4.8, 0.6, 1.2, 1.4, ink, true).dot(4, -0.5, 1, 1, 0xffffff);
            }

            q.line(2.5, -0.5, 3.5, -1.7, 0.8, 0xffffff, true);
            isOut(mood) || q.line(0.6, -5.6, 6.4, -4, 1.2, ink, true);

            if (mood === 'boo')
            {
                q.oval(8.6, 7, 2.2, 1.4, ink, true).oval(8.4, 7.6, 1.3, 0.6, 0xe8487c, true);
            }
            else if (mood === 'happy')
            {
                sideTeeth(q, 11, 5.8, 5.6, 6, ink, true);
            }
            else
            {
                q.line(11.2, 6.2, 8.4, 6.9, 0.8, ink, true).line(8.4, 6.9, 5.8, 6.1, 0.8, ink, true).rect(9, 6.7, 1.2, 1.5, 0xffffff, true);
            }

            sideNose(q, 11.4, 3.4, ink);
            //  The near one hangs towards the camera, so all of its back is visible
            q.part(0x7a3c1c, (l) =>
            {
                l.poly(curve([ [ -6.4, -7.6 ], [ -5.6, -10.2 ], [ -2.6, -11 ], [ 0.4, -9.8 ], [ 1, -7 ], [ 0.6, -3.4 ], [ -1.6, 0.6, 1 ], [ -4.8, -2.2 ], [ -6.4, -5 ] ]), 0xe8a02c);
                l.poly(curve([ [ -6, -7.8 ], [ -5.2, -9.8 ], [ -2.6, -10.6 ], [ -0.4, -9.4 ], [ -0.2, -6.4 ], [ -1.4, -3 ], [ -3.4, -2.4 ], [ -5.6, -5 ] ]), 0xffd84a, true);
                l.line(-5, -8.9, -2.6, -9.9, 0.9, 0xfff4a8, true).line(-3, -6.4, -2.4, -3.4, 0.6, 0xd88a24, true).line(-1, -7, -1, -4.6, 0.6, 0xc87422, true);
            });

            return;
        }

        both((s) => flop(q, s * 6.2, -6, s, s < 0 ? 0 : 0.14));
        q.poly(whole([ [ 0, -8.2 ], [ 4.6, -7.6 ], [ 8.2, -4.6 ], [ 9.6, 0 ], [ 9.6, 3.4 ], [ 8, 6.8 ], [ 4.4, 8.6 ], [ 0, 9 ] ]), form([ 0, 0, 10.2, 9.2 ], RAMP.yellow));
        //  The stitched band over the middle
        const y1 = facing === 'up' ? 6.4 : -3.4;

        q.rect(-2, -8, 4, y1 + 8, 0xff8a2a, true).rect(-2, -8, 0.8, y1 + 8, 0xffd080, true).rect(1.3, -8, 0.7, y1 + 8, 0xd4541f, true).each(-0.4, -8, 0.27, y1, (x, y, ix, iy) => (iy % 3 ? 0xffe8b0 : null), true);

        if (facing === 'up')
        {
            //  The strap sags around the back of the head
            q.each(-10.4, -2, 10.4, 5, (x, y) =>
            {
                const at = y - 1.6 + (x / 10) ** 2 * 1.8;

                return at < -1.3 || at > 1.4 ? null : at < -0.6 ? 0xa56a3a : 0x74432a;
            }, true);
            q.rect(-1.6, 0, 3.2, 3.4, 0xd8a83c, true).rect(-0.9, 0.7, 1.8, 2, 0x4a2820, true);
            both((s) => q.line(s * 5.4, -6.4, s * 6.2, -1, 0.6, 0xc87c22, true).line(s * 6.2, 3, s * 5, 7, 0.6, 0xc87c22, true));
        }
        else
        {
            rolloFace(q, ink, mood);
        }
    });

    facing === 'up' && p.part(ink, crest);
}

function rolloFace (q, ink, mood)
{
    //  Seams of the helmet, then the pale muzzle and freckles
    both((s) => q.line(s * 8.4, -4.4, s * 7.6, -2, 0.6, 0xc87c22, true));
    q.oval(0, 6, 7.2, 3.8, 0xf0bd82, true).oval(-0.3, 5.8, 6.7, 3.4, 0xffe2b8, true);
    [ [ -5.4, 5.6 ], [ -4.6, 6.8 ], [ 4.6, 5.6 ], [ 5.4, 6.6 ] ].forEach(([ x, y ]) => q.dot(x, y, 1, 1, 0xd8935c, true));
    q.each(-10.4, -4, 10.4, 3, (x, y) =>
    {
        const at = y - 0.4 + (x / 10) ** 2 * 1.4;

        return at < -1.2 || at > 1.2 ? null : at < -0.5 ? 0xa56a3a : 0x5c3424;
    }, true);
    both((s) =>
    {
        goggle(q, s * 3.6, 0.5, 4.1, 4.1, ink);
        isShut(mood) && shutEye(q, s * 3.6, 0.5, 3, ink, mood);
    });

    if (!isShut(mood))
    {
        //  Knocked on the head once too often: one pupil huge, one tiny
        q.oval(-3.3, 0.7, 1.9, 1.9, 0x8a4c1c, true).oval(-3.3, 0.7, 1.4, 1.4, ink, true).dot(-4.3, -0.4, 1, 1, 0xffffff);
        q.oval(4.3, 0, 0.8, 0.9, ink, true);
    }

    both((s) => q.line(s * 3.6 - 2, -0.4, s * 3.6 - 0.9, -1.7, 0.8, 0xffffff, true));
    isOut(mood) || q.line(-7, -5.8, -2, -3.9, 1.2, ink, true).line(2, -5, 4.6, -6, 1.1, ink, true).line(4.6, -6, 6.8, -4.9, 1.1, ink, true);
    nose(q, 0, 3.2, 3.4, ink);

    if (mood === 'boo')
    {
        q.oval(0, 7, 2.2, 1.6, ink, true).oval(0, 7.8, 1.2, 0.6, 0xe8487c, true);
    }
    else if (mood === 'happy')
    {
        //  A grin which doesn't help
        teeth(q, 0, 5.6, 6, ink, true);
    }
    else
    {
        //  A crooked mouth with one tooth
        q.line(-3.8, 7.2, -1.8, 7.4, 0.8, ink, true).line(-1.8, 7.4, 1, 6.4, 0.8, ink, true).line(1, 6.4, 3.8, 5.7, 0.8, ink, true).rect(0.9, 6.7, 1.2, 1.5, 0xffffff, true);
    }
}

export const HEADS = [ boingHead, fangHead, gloopHead, rolloHead ];
