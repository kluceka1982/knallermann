/**
 * The four characters: walking sprites, ghosts and portraits.
 *
 * All of them share one rig, so the animation is written once and each character only
 * describes its own shapes. Their heads are in heads.js.
 */
import { brightness, mix, Pixels, sheet } from './pixels.js';
import { CAST, RAMP } from './palette.js';
import { HEADS, shutEye } from './heads.js';

const SOOT = [ 0x16121e, 0x2a2434, 0x443c50, 0x6a6078 ];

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

    //  Sleeves for Boing, bare fur or slime for the others
    const sleeve = [ RAMP.blue, RAMP.red, RAMP.green, RAMP.yellow ][id];
    const arm = (x0, y0, x, y) =>
    {
        p.part(c.ink, (q) =>
        {
            q.line(x0, y0, x, y, 3.4, sleeve[1]).line(x0 - 0.5, y0 - 0.5, x - 0.5, y - 0.5, 2, sleeve[2], true);
            id === 0 && q.oval(x + (x0 - x) * 0.3, y + (y0 - y) * 0.3, 2, 2, 0xe2ebff, true);
        });
        hand(x, y);
    };

    const hands = () =>
    {
        const reach = (s, x, y) => arm(16 + s * (rx - 1.2), cy - 2.4, 16 + s * x, y);

        if (arms === 'up')
        {
            reach(-1, 12.4, b.head + bob + 2);
            reach(1, 12.4, b.head + bob + 2);
        }
        else if (arms === 'wave')
        {
            reach(-1, b.arm, cy + 1.4);
            reach(1, 12.8, b.head + bob + 1 + swing * 2);
        }
        else if (arms === 'hips')
        {
            reach(-1, b.arm - 1, cy + 2.4 + swing);
            reach(1, b.arm - 1, cy + 2.4 + swing);
        }
        else if (arms === 'shrug')
        {
            reach(-1, b.arm + 2.6, cy - 1.5 + swing);
            reach(1, b.arm + 2.6, cy - 1.5 + swing);
        }
        else if (!side)
        {
            reach(-1, b.arm, cy + 1.4 + swing);
            reach(1, b.arm, cy + 1.4 - swing);
        }
    };

    //  Tails hang behind the body, except when seen from behind. Gloop has melted his
    const fur = [ RAMP.white, RAMP.red, null, RAMP.yellow ][id];
    const tip = [ [ 0x3c5cb0, 0x6c94e4, 0xa8c8fc, 0xe2f0ff ], RAMP.cream, null, RAMP.orange ][id];
    const tail = () => p.part(c.ink, (q) =>
    {
        //  From the side it leaves the hips and swings up. From the front only its end shows
        (side
            ? [ [ 9.6, 2.6, 2.2, 1.8 ], [ 7, 1.4 + swing * 0.4, 2.6, 2.3 ], [ 5.4, -0.8 + swing * 0.6, 2, 2.3, tip ] ]
            : [ [ 22.6, 4, 2.6, 2 ], [ 25.4 + swing * 0.3, 3.4, 2.2, 2 ], [ 27.2 + swing * 0.5, 1.6, 1.6, 1.8, tip ] ]
        ).forEach(([ x, y, w, h, ramp = fur ]) => q.fur(x, cy + y, w, h, ramp, { tuft: 0.18 }));
    });

    if (fur && facing !== 'up')
    {
        tail();
    }

    if (side && arms !== 'up')
    {
        arm(17, cy - 2, 18 - swing * 2.6, cy + 1.4);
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
        arm(15, cy - 2, 14.6 + swing * 2.8, cy + 1.8);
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
        hand(5, 25.4 + y - (frame - 4) * 2);
        hand(26, 26.6 + y - (frame - 4) * 2);
    }
    else
    {
        hand(22, 26.6 + y * 0.7);
    }

    //  Pale and cold, so nobody mistakes a ghost for a living player
    body.recolor((color) => mix(color, 0xffffff, brightness(color) < 0.22 ? 0.18 : 0.38));
    p.stamp(body, 0, 0, 0.92);
});

/** Heads for the score panels: neutral, happy, knocked out. */
export const portraits = sheet(4, 3, 32, 32, (p, id, row) =>
{
    HEADS[id](p.view(16, id === 3 ? 18 : 18.5, id === 3 ? 1.26 : 1.32), CAST[id].ink, 'down', [ 'open', 'happy', 'x' ][row], 2);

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
