/** The fuses of the intro: where they run, and how they look while they burn down. */
import { PIXEL } from './assets.js';

const ROPE = [ 0xc79c64, 0xa98250, 0x8a6638, 0x5e4429 ];

/** Colours of the glowing rest behind the spark, from fresh to cold. */
const GLOW = [ 0xffffff, 0xffe98a, 0xffb52e, 0xff7a1f, 0xd43a24, 0x7a2430, 0x3a1a28 ];

/** Samples a curve (0 to 1 -> [x, y]) into neighbouring fine pixels, without doubles. */
export function tracePixels (curve, steps = 3000)
{
    const pixels = [];
    let last = null;

    for (let i = 0; i <= steps; i++)
    {
        const [ x, y ] = curve(i / steps).map((value) => Math.round(value / PIXEL) * PIXEL);

        if (!last || last.x !== x || last.y !== y)
        {
            last = { x, y };
            pixels.push(last);
        }
    }

    return pixels;
}

/** The curled fuse on top of the big bomb, from its tip down to the cap at (x, y). */
export function bombFuse (x, y)
{
    return tracePixels((t) =>
    {
        const up = 1 - t;

        return [ x + up * 44, y - Math.sin(up * 2.7) * 26 ];
    });
}

/**
 * The fuse of the logo. The cable of the controller comes out of the dark on the
 * left, then runs once round the loaf, on the same path as the light in Biostorm:
 * a superellipse, which hugs the loaf closer than an ellipse would.
 */
export function logoFuse (ring, cable)
{
    const from = Math.PI * 0.7;
    const to = Math.PI * 2.3;
    const power = 2 / 3;

    const round = (t) =>
    {
        const a = from + (to - from) * t;
        const c = Math.cos(a);
        const s = Math.sin(a);

        return [
            ring.x + ring.a * Math.sign(c) * Math.abs(c) ** power,
            ring.y + ring.b * Math.sign(s) * Math.abs(s) ** power
        ];
    };

    const [ endX, endY ] = round(0);

    const lead = (t) => [
        cable.x + (endX - cable.x) * t,
        cable.y + (endY - cable.y) * t + Math.sin(t * 15) * 7 * (1 - t)
    ];

    return [ ...tracePixels(lead), ...tracePixels(round) ];
}

/**
 * Draws a fuse.
 *
 * @param burnt how many of its pixels have burnt already
 * @param tail how many pixels behind the spark still glow
 */
export function drawFuse (graphics, pixels, burnt, tail = 135)
{
    pixels.forEach(({ x, y }, i) =>
    {
        if (i >= burnt)
        {
            //  A twisted rope, three pixels thick
            graphics.fillStyle(ROPE[Math.floor(i / 2) % ROPE.length]).fillRect(x, y, PIXEL * 3, PIXEL * 3);

            return;
        }

        const age = (burnt - i) / tail;

        if (age < 1)
        {
            graphics.fillStyle(GLOW[Math.floor(age * GLOW.length)]).fillRect(x, y, PIXEL * 2, PIXEL * 2);
        }
    });
}

/** Lights up the whole path at once and lets it cool down. heat runs from 1 to 0. */
export function drawAfterglow (graphics, pixels, heat)
{
    const step = Math.min(GLOW.length - 1, Math.floor((1 - heat) * GLOW.length));

    graphics.fillStyle(GLOW[step]);
    pixels.forEach(({ x, y }) => graphics.fillRect(x, y, PIXEL * 3, PIXEL * 3));
}
