/**
 * The four characters: walking sprites, ghosts and portraits.
 *
 * Every character has a head, a torso and limbs which share one rig, so the
 * animation is written once and each character only describes its own shapes.
 * Head drawings use the centre of the head as (0, 0) and are about 20 px wide.
 */
import { brightness, mix, Pixels, sheet } from './pixels.js';
import { CAST, RAMP } from './palette.js';

const SOOT = [ 0x16121e, 0x2a2434, 0x443c50, 0x6a6078 ];

/** One eye. mood: open, blink, x, happy, boo or none. */
function eye (p, x, y, w, h, color, mood)
{
    if (mood === 'none')
    {
        return;
    }

    if (mood === 'blink')
    {
        p.rect(x, y + h - 2, w, 1, color);
    }
    else if (mood === 'x')
    {
        for (const [ dx, dy ] of [ [ 0, 0 ], [ 2, 0 ], [ 1, 1 ], [ 0, 2 ], [ 2, 2 ] ])
        {
            p.rect(x + w / 2 - 1.5 + dx, y + h / 2 - 1.5 + dy, 1, 1, color);
        }
    }
    else if (mood === 'happy')
    {
        p.rect(x + w / 2 - 1.5, y + h / 2, 1, 1, color).rect(x + w / 2 - 0.5, y + h / 2 - 1, 1, 1, color).rect(x + w / 2 + 0.5, y + h / 2, 1, 1, color);
    }
    else
    {
        p.rect(x, y, w, h, color);
    }
}

/** Heavy brows which run down to the nose. They stay while the eyes blink. */
function scowl (p, x, y, ink, mood)
{
    if (mood !== 'x' && mood !== 'none')
    {
        p.rect(x - 7, y, 3, 1, ink, true).rect(x - 5, y + 1, 3, 1, ink, true).rect(x - 3, y + 2, 2, 1, ink, true);
        p.rect(x + 4, y, 3, 1, ink, true).rect(x + 2, y + 1, 3, 1, ink, true).rect(x + 1, y + 2, 2, 1, ink, true);
    }
}

/** Clenched teeth, w wide. The corners go up for a nasty grin, or down for a snarl. */
function teeth (p, x, y, w, ink, grin)
{
    const corner = grin ? y - 1 : y + 2;

    p.rect(x - w / 2, y, w, 3, ink, true).rect(x - w / 2 - 1, corner, 1, 2, ink, true).rect(x + w / 2, corner, 1, 2, ink, true);

    for (let i = 0; i < w; i += 2)
    {
        p.rect(x - w / 2 + i + 0.2, y + 1, 1.2, 1, 0xffffff, true);
    }
}

/** Boing: a snow wolf. The bobble of the blue hat sits on a spring. */
function boingHead (p, ink, facing, mood, squeeze)
{
    p.part(ink, (q) =>
    {
        const top = -11.5 + squeeze;

        q.rect(-1.5, -9, 3, 1, 0x9ccdff).rect(-0.5, top + 1.5, 1, 3, 0x4f8df5);
        q.ball(0, top, 2.2, 2, RAMP.white);
    });

    p.part(ink, (q) =>
    {
        q.ball(0, 0, 10, 8.6, RAMP.white);

        const x = facing === 'side' ? 4 : 0;

        if (facing !== 'up')
        {
            //  Grey mask around the eyes, pale muzzle
            q.poly([ [ x - 9, -3 ], [ x, -1 ], [ x + 9, -3 ], [ x + 7, 2 ], [ x + 2, 3 ], [ x - 2, 3 ], [ x - 7, 2 ] ], 0x8ca4d8, true);
            q.oval(x, 4.6, 4, 3.4, 0xffffff, true);

            //  An icy stare with tiny pupils. The right one is a little off
            if (mood === 'open' || mood === 'happy' || mood === 'boo')
            {
                q.rect(x - 6, -1, 4, 3, 0xc8fbff, true).rect(x + 2, -1, 4, 3, 0xc8fbff, true);
                q.rect(x - 6, 1, 4, 1, 0x7af0ff, true).rect(x + 2, 1, 4, 1, 0x7af0ff, true);
                q.rect(x - 4, 0, 1, 2, ink).rect(x + 3, 0, 1, 1, ink);
            }
            else
            {
                eye(q, x - 6, -1, 3, 4, ink, mood);
                eye(q, x + 3, -1, 3, 4, ink, mood);
            }

            scowl(q, x, -2, ink, mood);
            q.rect(x - 1.5, 2, 3, 2, ink);

            if (mood === 'boo')
            {
                q.oval(x, 6, 2, 1.8, ink, true);
            }
            else if (mood !== 'x' && mood !== 'none')
            {
                teeth(q, x, 5, 6, ink, mood === 'happy');
            }
            else
            {
                q.rect(x - 2, 6, 4, 1, ink, true);
            }
        }

        //  Knitted hat with a white brim
        q.each(-10, -9, 10, -3, (px, py) => (py < -4.4 ? (Math.floor(px + 20) % 3 === 0 ? (px < -3 ? 0x6cacf8 : px < 4 ? 0x3c74e0 : 0x264cb0) : px < -3 ? 0x9ccdff : px < 4 ? 0x5a98fa : 0x2f5fd0) : null), true);
        q.each(-10, -5, 10, -2, (px, py) => (py > -4.6 && py < -2.4 ? (Math.floor(px) % 2 ? 0xe2ebff : 0xffffff) : null), true);
        q.each(-10, -2.5, 10, -1.5, (px, py) => (py > -2.4 && py < -1.5 && facing === 'up' ? 0x7484bc : null), true);
    });

    //  Big ears poke through the hat
    p.part(ink, (q) => (facing === 'side' ? [ [ -5.5, -1.6 ], [ 1.5, -0.6 ] ] : [ [ -6.4, -1.6 ], [ 6.4, 1.6 ] ]).forEach(([ x, lean ]) =>
    {
        q.poly([ [ x - 3.4, -4 ], [ x + lean, -13.4 ], [ x + 3.4, -4.6 ] ], 0xffffff);
        q.poly([ [ x + 0.6, -4 ], [ x + lean + 0.4, -13.4 ], [ x + 3.4, -4.6 ] ], 0xaebfe8);

        if (facing !== 'up')
        {
            q.poly([ [ x - 1.6, -4.6 ], [ x + lean * 0.7, -10 ], [ x + 1.7, -4.8 ] ], 0x5f7cc4);
        }
    }));
}

/** Fang: a little red wolf with big ears and a bad temper. */
function fangHead (p, ink, facing, mood)
{
    const ears = facing === 'side' ? [ [ -6, -0.6 ], [ 1, 0 ] ] : [ [ -6, -1 ], [ 6, 1 ] ];

    p.part(ink, (q) => ears.forEach(([ x, lean ]) =>
    {
        q.poly([ [ x - 3.6, -4 ], [ x + lean * 2.4, -13.5 ], [ x + 3.6, -5 ] ], 0xea4a40);
        q.poly([ [ x, -4 ], [ x + lean * 2.4 + 0.3, -13.5 ], [ x + 3.6, -5 ] ], 0xb82a3e);

        if (facing !== 'up')
        {
            q.poly([ [ x - 1.6, -5 ], [ x + lean * 1.6, -10.5 ], [ x + 1.8, -5 ] ], 0xffb08a);
        }
    }));

    p.part(ink, (q) =>
    {
        q.ball(0, 0, 9.8, 7.8, RAMP.red);

        if (facing === 'up')
        {
            q.poly([ [ -2, -8 ], [ 2, -8 ], [ 0, 3 ] ], 0x7a1c3a, true);

            return;
        }

        const x = facing === 'side' ? 4 : 0;

        //  A dark blaze on the forehead, pale cheeks, then angry eyes under heavy brows
        q.poly([ [ x - 2, -8 ], [ x + 2, -8 ], [ x, -2 ] ], 0xb82a3e, true);
        q.oval(x, 4, 7, 4, 0xffdfb8, true).oval(x, 6.8, 5, 1.4, 0xf0bd92, true);
        q.rect(x - 5, -2, 4, 5, 0xfff294, true).rect(x + 1, -2, 4, 5, 0xfff294, true);
        q.rect(x - 5, 2, 1, 1, 0xffdfb8, true).rect(x + 4, 2, 1, 1, 0xffdfb8, true);
        const stare = mood === 'happy' ? 'open' : mood;

        eye(q, x - 3, -1, 2, 4, ink, stare);
        eye(q, x + 1, -1, 2, 4, ink, stare);

        if (mood !== 'x')
        {
            q.rect(x - 6, -4, 2, 2, ink, true).rect(x - 4, -3, 2, 2, ink, true).rect(x - 2, -2, 1, 1, ink, true);
            q.rect(x + 4, -4, 2, 2, ink, true).rect(x + 2, -3, 2, 2, ink, true).rect(x + 1, -2, 1, 1, ink, true);
        }

        //  Whiskers of fur on the cheeks
        q.rect(x - 7, 3, 2, 1, 0xf0bd92, true).rect(x - 6, 5, 1, 1, 0xf0bd92, true).rect(x + 5, 3, 2, 1, 0xf0bd92, true).rect(x + 5, 5, 1, 1, 0xf0bd92, true);
        q.rect(x - 1.5, 3, 3, 1, ink).rect(x - 1, 4, 2, 1, ink).rect(x - 1, 3, 1, 1, 0xa87090);

        if (mood === 'boo')
        {
            q.oval(x, 5.5, 3, 2, ink, true);
        }
        else
        {
            q.rect(x - 4, mood === 'happy' ? 4 : 6, 1, 1, ink, true).rect(x + 3, mood === 'happy' ? 4 : 6, 1, 1, ink, true);
            q.rect(x - 3, 5, 6, 2, ink, true).rect(x - 1, 5, 1, 1, 0xffffff, true).rect(x + 1, 5, 1, 1, 0xffffff, true);
        }

        q.rect(x - 3, 5, 1, 2, 0xffffff, true).rect(x + 2, 5, 1, 2, 0xffffff, true);
    });
}

/** Gloop: a wolf made of slime. One ear stands, the other one melts. */
function gloopHead (p, ink, facing, mood, squeeze)
{
    p.part(ink, (q) =>
    {
        const [ left, right ] = facing === 'side' ? [ -5.5, 1 ] : [ -6, 6 ];

        q.poly([ [ left - 3.4, -3 ], [ left - 1.6, -12 + squeeze ], [ left + 0.4, -12 + squeeze ], [ left + 3.6, -5 ] ], 0x5fd45f);
        q.poly([ [ right - 3.6, -5 ], [ right + 1, -10 + squeeze ], [ right + 3.6, -9 + squeeze ], [ right + 4, -6 ], [ right + 3, -3 ] ], 0x2fa055);
        q.rect(left - 1.6, -10 + squeeze, 1, 4, 0xbcf78c, true);
        q.ball(right + 3.6, -6.5 + squeeze * 0.6, 1.3, 1.8, RAMP.green);
        q.ball(0, 0.5, 9.4, 8.2, RAMP.green);

        //  Bubbles under the skin
        q.oval(-6, 4.5, 1.2, 1.2, 0xbcf78c, true).rect(6, -4, 1, 1, 0xbcf78c, true).rect(4, 7, 2, 1, 0x2fa055, true);

        if (facing === 'up')
        {
            q.oval(3, 0, 1.6, 1.6, 0x2fa055, true).rect(-3, 3, 2, 2, 0x2fa055, true);

            return;
        }

        const x = facing === 'side' ? 3.5 : 0;

        //  One eye is bigger than the other
        if (mood === 'open' || mood === 'happy' || mood === 'boo')
        {
            q.oval(x - 3.5, -0.5, 3.6, 4, ink, true).oval(x - 3.5, -0.5, 2.8, 3.2, 0xffffff, true);
            q.oval(x + 3.8, 0, 2.8, 3.2, ink, true).oval(x + 3.8, 0, 2, 2.4, 0xffffff, true);
            //  They look anywhere but at the same thing. One brow wonders about it
            q.rect(x - 5, -3, 2, 2, ink).rect(x + 4, 0, 2, 2, ink);
            q.rect(x - 6, -6, 4, 1, ink, true).rect(x + 2, -4, 2, 1, ink, true).rect(x + 4, -5, 2, 1, ink, true);
        }
        else
        {
            //  Closed lids, lighter than the skin
            q.oval(x - 3.5, -0.5, 3.6, 3.6, 0xbcf78c, true).oval(x + 3.8, 0, 2.8, 3, 0xbcf78c, true);
            eye(q, x - 5, -2, 3, 4, ink, mood);
            eye(q, x + 2, -2, 3, 4, ink, mood);
        }

        //  Muzzle with a shiny nose
        q.oval(x, 5, 3.6, 2.6, 0xbcf78c, true).rect(x - 1, 3, 3, 2, ink).rect(x - 1, 3, 1, 1, 0xffffff);

        if (mood === 'boo')
        {
            q.oval(x, 6.4, 2.4, 1.6, ink, true);
        }
        else
        {
            //  A wavy mouth with the tongue hanging out
            q.rect(x - 4, 6, 2, 1, ink, true).rect(x - 2, 5, 1, 1, ink, true).rect(x - 2, 6, 2, 1, ink, true).rect(x, 5.5, 2, 1, ink, true).rect(x + 2, 6, 2, 1, ink, true);
            q.rect(x + 1, 6.5, 2, mood === 'happy' ? 3 : 2, 0xff7aa8, true).rect(x + 1, 6.5, 1, 1, 0xffb4cc, true);
        }
    });
}

/** Rollo: a chubby pup in a flying helmet, with goggles and bent ears. */
function rolloHead (p, ink, facing, mood)
{
    //  Crest along the helmet
    p.part(ink, (q) =>
    {
        if (facing === 'side')
        {
            q.ball(-6.5, -6, 2.4, 2.4, RAMP.orange).ball(-2.5, -8.3, 2.6, 2.4, RAMP.orange).ball(2, -8, 2.4, 2.2, RAMP.orange);
        }
        else
        {
            q.ball(0, -8, 2.6, 3, RAMP.orange);
        }
    });

    p.part(ink, (q) =>
    {
        q.ball(0, 0, 10, 8, RAMP.yellow);

        if (facing === 'up')
        {
            q.rect(-2, -8, 4, 14, 0xff8a2a, true).rect(-2, -8, 1, 14, 0xffc060, true).rect(1, -8, 1, 14, 0xd4541f, true);
            q.rect(-10, -1, 20, 2, 0x74432a, true);

            return;
        }

        const x = facing === 'side' ? 3.5 : 0;

        if (facing === 'down')
        {
            q.rect(-2, -8, 4, 5, 0xff8a2a, true).rect(-2, -8, 1, 5, 0xffc060, true);
        }

        q.oval(x, 6, 7, 3.6, 0xffdfb8, true);
        q.rect(-10, -1, 20, 2, 0x74432a, true);

        for (const side of [ -3.6, 3.6 ])
        {
            q.oval(x + side, 0.5, 3.9, 3.9, ink, true).oval(x + side, 0.5, 3, 3, 0xc8f4ff, true);
            q.rect(x + side - 2, -1.5, 1.5, 1, 0xffffff, true).rect(x + side - 2, -0.5, 1, 1, 0xffffff, true).rect(x + side + 1, 2, 1, 1, 0x7ac0e8, true);

            if (mood === 'x' || mood === 'none' || mood === 'blink')
            {
                eye(q, x + side - 1 + (facing === 'side' ? 1 : 0), -1, 2, 3, ink, mood);
            }
        }

        if (mood === 'open' || mood === 'happy' || mood === 'boo')
        {
            //  Knocked on the head once too often: one pupil huge, one tiny
            q.rect(x - 5, -1, 3, 3, ink).rect(x - 5, -1, 1, 1, 0xffffff).rect(x + 4, -1, 1, 2, ink);
        }

        if (mood !== 'x' && mood !== 'none')
        {
            q.rect(x - 7, -6, 2, 1, ink, true).rect(x - 6, -5, 3, 1, ink, true).rect(x - 4, -4, 3, 1, ink, true);
            q.rect(x + 2, -6, 4, 1, ink, true).rect(x + 5, -5, 2, 1, ink, true);
        }

        q.rect(x - 1.5, 3, 3, 2, ink, true);

        if (mood === 'boo')
        {
            q.oval(x, 6.6, 2, 1.4, ink, true);
        }
        else
        {
            //  A crooked mouth, or a grin which doesn't help
            if (mood === 'happy')
            {
                teeth(q, x, 5, 6, ink, true);
            }
            else
            {
                q.rect(x - 4, 7, 2, 1, ink, true).rect(x - 2, 6, 3, 1, ink, true).rect(x + 1, 5, 3, 1, ink, true).rect(x + 1, 6, 1, 2, 0xffffff, true);
            }
        }
    });

    //  The tips of the ears still flop over
    p.part(ink, (q) =>
    {
        const ear = (x, out) =>
        {
            q.poly([ [ x - 3, -4.5 ], [ x - 1.6 + out, -12 ], [ x + 1.8 + out, -12 ], [ x + 3, -4.5 ] ], 0xffd03a);
            q.poly([ [ x - 1.2, -5 ], [ x + out * 0.7, -10 ], [ x + 1.6, -5 ] ], 0xb0621a);
            q.poly([ [ x - 2 + out, -12.4 ], [ x + 2 + out, -12.4 ], [ x + out * 4, -6.8 ] ], 0xe5982a);
        };

        if (facing === 'side')
        {
            ear(-5, -1);
        }
        else
        {
            ear(-6.6, -1);
            ear(6.6, 1);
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

    const hand = (x, y) => p.part(c.ink, (q) => q.ball(x, y, 2.4, 2.4, [ RAMP.white, RAMP.red, RAMP.green, RAMP.brown ][id]));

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

        q.ball(x, cy + 1 + swing * 0.5, 3, 2, fur).ball(x + (side ? -1.8 : 2), cy - 0.5 + swing * 0.5, 1.6, 1.6, tip);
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
        const spread = 9.6 + (feet[0] + feet[1]) * -0.35;

        p.part(c.ink, (q) => q.ball(16 + (step[0] * 0.2), 31.4, Math.min(10.2, spread), 2.6, RAMP.green));
    }
    else
    {
        [ 1, 0 ].forEach((i) => p.part(c.ink, (q) =>
        {
            const x = side ? 16.5 + step[i] : 16 + (i ? 3.6 : -3.6);

            q.ball(x, 31.8 + feet[i], 3.3, 2.2, c.boots);
        }));
    }

    if (facing === 'up' && arms !== 'up')
    {
        hands();
    }

    p.part(c.ink, (q) =>
    {
        q.ball(16, cy, side ? rx * 0.88 : rx, ry, id === 0 ? RAMP.blue : c.main);

        if (id === 0)
        {
            //  Jacket seam, pockets, and a belt with a buckle
            if (facing === 'down')
            {
                q.rect(15.5, cy - 5, 1, 7, 0x1f3a93, true).rect(12, cy - 1, 2, 1, 0x9ccdff, true).rect(18, cy - 1, 2, 1, 0x1f3a93, true);
            }

            q.rect(8, cy - 5.4, 16, 1.6, 0xecf4ff, true);
            q.rect(8, cy + 1.5, 16, 2, 0xe2ebff, true);

            if (facing === 'down')
            {
                q.rect(14, cy + 1, 4, 3, 0xffd03a).rect(14, cy + 1, 3, 1, 0xfff4b0).rect(15, cy + 2, 2, 1, 0x8a5418);
            }
        }
        else if (id === 1 && facing !== 'up')
        {
            q.oval(side ? 18.5 : 16, cy + 1, 3.4, 4, 0xffdfb8, true).rect(side ? 18 : 15, cy + 3, 2, 1, 0xf0bd92, true).rect(side ? 19 : 17, cy + 1, 1, 1, 0xf0bd92, true);

            //  Studded collar with a tag
            q.rect(8, cy - 5.4, 16, 1.8, 0x33203c, true).rect(side ? 18 : 15, cy - 4, 2, 2, 0xffd03a, true);
        }
        else if (id === 2)
        {
            //  A swallowed bone and rising bubbles
            q.rect(13, cy + 1, 5, 1, 0xe4ffd0, true).rect(12, cy, 1, 1, 0xe4ffd0, true).rect(12, cy + 2, 1, 1, 0xe4ffd0, true).rect(18, cy, 1, 1, 0xe4ffd0, true).rect(18, cy + 2, 1, 1, 0xe4ffd0, true);
            q.rect(9.5, cy + 1 - swing, 1.4, 1.4, 0xbcf78c, true).rect(21, cy + swing, 1.4, 1.4, 0xbcf78c, true).rect(20, cy - 3, 1, 1, 0xbcf78c, true);
        }
        else if (id === 3)
        {
            if (facing !== 'up')
            {
                q.oval(side ? 19 : 16, cy + 1.5, 5, 4, 0xfff294, true);
            }

            //  Scarf
            q.rect(6, cy - 4, 20, 2.6, 0xea4a40, true).rect(6, cy - 2.4, 20, 1, 0xa8243c, true).rect(10, cy - 4, 2, 1, 0xff9a7a, true);

            for (const sx of [ 9, 13, 17, 21 ])
            {
                q.rect(sx, cy - 4, 1, 2.6, 0xffe0c0, true);
            }
        }
    });

    if (fur && facing === 'up')
    {
        p.part(c.ink, (q) => q.ball(16 + swing, cy + 2, 2.2, 3, fur).ball(16 + swing * 1.5, cy + 4.6, 1.5, 1.5, tip));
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
            body.recolor((c) => c === 0x7af0ff ? 0xffffff : SOOT[Math.min(3, Math.floor(brightness(c) * 4))]);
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

    eye(v, -5, -1, 3, 4, 0xffffff, 'x');
    eye(v, 2, -1, 3, 4, 0xffffff, 'x');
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
                q.rect(x, y - 1, 1, 3, 0xffe14a).rect(x - 1, y, 3, 1, 0xffe14a);
            }
        });
    }
});
