/**
 * A small pixel canvas. All sprites are painted here first, because outlines and
 * shading need to read pixels back. studio.js then turns the result into a PNG with PixiJS.
 *
 * Coordinates are continuous: pixel (3, 5) covers 3..4 and 5..6, so a shape centred on
 * 16 is symmetrical in a 32 px frame. view() moves and scales the coordinate system, which
 * lets one drawing serve as a small sprite, a portrait and a large title figure.
 */
const EMPTY = -1;

export class Pixels
{
    constructor (width, height)
    {
        this.width = width;
        this.height = height;
        this.color = new Int32Array(width * height).fill(EMPTY);
        this.alpha = new Float32Array(width * height).fill(1);
        this.ox = 0;
        this.oy = 0;
        this.s = 1;
    }

    /** The same pixels with a different origin and scale. */
    view (x, y, scale = 1)
    {
        const v = Object.create(Pixels.prototype);

        return Object.assign(v, this, { ox: this.ox + x * this.s, oy: this.oy + y * this.s, s: this.s * scale });
    }

    // Raw access, ignoring the view

    get (x, y)
    {
        return x < 0 || y < 0 || x >= this.width || y >= this.height ? EMPTY : this.color[y * this.width + x];
    }

    put (x, y, color, alpha = 1)
    {
        if (x >= 0 && y >= 0 && x < this.width && y < this.height)
        {
            this.color[y * this.width + x] = color;
            this.alpha[y * this.width + x] = alpha;
        }
    }

    // Shapes, in view coordinates

    /**
     * Visits every pixel of a box. The callback gets the pixel centre in view
     * coordinates and returns a colour, or null to leave the pixel alone.
     * clip: paint only where something is already painted.
     */
    each (x0, y0, x1, y1, paint, clip = false)
    {
        const left = Math.max(0, Math.floor(this.ox + x0 * this.s));
        const top = Math.max(0, Math.floor(this.oy + y0 * this.s));
        const right = Math.min(this.width, Math.ceil(this.ox + x1 * this.s));
        const bottom = Math.min(this.height, Math.ceil(this.oy + y1 * this.s));

        for (let y = top; y < bottom; y++)
        {
            for (let x = left; x < right; x++)
            {
                if (clip && this.get(x, y) === EMPTY)
                {
                    continue;
                }

                const c = paint((x + 0.5 - this.ox) / this.s, (y + 0.5 - this.oy) / this.s, x, y);

                if (c !== null && c !== undefined)
                {
                    this.put(x, y, c);
                }
            }
        }

        return this;
    }

    rect (x, y, w, h, color, clip = false)
    {
        //  Round the edges, so scaled details keep an even thickness
        const x0 = Math.round(this.ox + x * this.s);
        const y0 = Math.round(this.oy + y * this.s);
        const x1 = Math.max(x0 + 1, Math.round(this.ox + (x + w) * this.s));
        const y1 = Math.max(y0 + 1, Math.round(this.oy + (y + h) * this.s));

        for (let py = y0; py < y1; py++)
        {
            for (let px = x0; px < x1; px++)
            {
                if (!clip || this.get(px, py) !== EMPTY)
                {
                    this.put(px, py, color);
                }
            }
        }

        return this;
    }

    oval (cx, cy, rx, ry, color, clip = false)
    {
        return this.each(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 ? color : null, clip);
    }

    /**
     * An ellipse shaded like a ball. ramp runs from dark to light. Large balls get steps in
     * between, and the shaded side catches a little cold light from the snow.
     */
    ball (cx, cy, rx, ry, ramp, clip = false)
    {
        const size = Math.min(rx, ry) * this.s;
        const steps = size > 14 ? 11 : size > 4.5 ? 7 : ramp.length;

        return this.each(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) =>
        {
            const nx = (x - cx) / rx;
            const ny = (y - cy) / ry;
            const d = nx * nx + ny * ny;

            if (d > 1)
            {
                return null;
            }

            const light = Math.sqrt(1 - d) * 0.6 - nx * 0.45 - ny * 0.66;

            const step = Math.max(0, Math.min(steps - 1, Math.floor((light + 0.3) / 1.25 * steps)));
            const at = step / (steps - 1) * (ramp.length - 1);
            const i = Math.min(ramp.length - 2, Math.floor(at));
            const c = mix(ramp[i], ramp[i + 1], at - i);

            return steps > ramp.length && d > 0.7 && nx * 0.5 + ny * 0.75 > 0.5 ? mix(c, 0x8cc0f4, 0.28) : c;
        }, clip);
    }

    /** A filled polygon, points as [ x, y ]. */
    poly (points, color, clip = false)
    {
        const xs = points.map((p) => p[0]);
        const ys = points.map((p) => p[1]);

        return this.each(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y) =>
        {
            let inside = false;

            for (let i = 0, j = points.length - 1; i < points.length; j = i++)
            {
                const [ xi, yi ] = points[i];
                const [ xj, yj ] = points[j];

                if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi)
                {
                    inside = !inside;
                }
            }

            return inside ? color : null;
        }, clip);
    }

    /** A line with round ends. */
    line (x0, y0, x1, y1, width, color, clip = false)
    {
        const r = width / 2;

        return this.each(Math.min(x0, x1) - r, Math.min(y0, y1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + r,
            (x, y) => distanceToSegment(x, y, x0, y0, x1, y1) <= r ? color : null, clip);
    }

    /** Text art: one character per pixel, looked up in key. Unknown characters stay empty. */
    map (x, y, rows, key)
    {
        rows.forEach((row, dy) => [ ...row ].forEach((char, dx) =>
        {
            if (char in key)
            {
                this.rect(x + dx, y + dy, 1, 1, key[char]);
            }
        }));

        return this;
    }

    // Whole layers

    /** Puts a one pixel line around everything painted so far, a little lighter where light falls on it. */
    outline (color)
    {
        const spots = [];

        for (let y = 0; y < this.height; y++)
        {
            for (let x = 0; x < this.width; x++)
            {
                if (this.get(x, y) === EMPTY && (this.get(x - 1, y) !== EMPTY || this.get(x + 1, y) !== EMPTY || this.get(x, y - 1) !== EMPTY || this.get(x, y + 1) !== EMPTY))
                {
                    const lit = this.get(x + 1, y) !== EMPTY ? this.get(x + 1, y) : this.get(x, y + 1);

                    spots.push([ x, y, lit === EMPTY ? color : mix(color, lit, 0.3) ]);
                }
            }
        }

        spots.forEach(([ x, y, c ]) => this.put(x, y, c));

        return this;
    }

    /** Draws one body part on its own layer, outlines it, and lays it on top. */
    part (color, draw)
    {
        const layer = Object.assign(new Pixels(this.width, this.height), { ox: this.ox, oy: this.oy, s: this.s });

        draw(layer);
        layer.outline(color);

        return this.stamp(layer, 0, 0);
    }

    /** Copies another canvas onto this one at a raw position. */
    stamp (source, dx, dy, alpha = null)
    {
        for (let y = 0; y < source.height; y++)
        {
            for (let x = 0; x < source.width; x++)
            {
                const i = y * source.width + x;

                if (source.color[i] !== EMPTY)
                {
                    this.put(x + dx, y + dy, source.color[i], alpha ?? source.alpha[i]);
                }
            }
        }

        return this;
    }

    /** Recolours every painted pixel. */
    recolor (change)
    {
        for (let i = 0; i < this.color.length; i++)
        {
            if (this.color[i] !== EMPTY)
            {
                this.color[i] = change(this.color[i], i % this.width, Math.floor(i / this.width));
            }
        }

        return this;
    }

    /** A copy squashed or stretched around a fixed point. */
    squashed (sx, sy, ax, ay)
    {
        const copy = new Pixels(this.width, this.height);

        for (let y = 0; y < this.height; y++)
        {
            for (let x = 0; x < this.width; x++)
            {
                const c = this.get(Math.floor((x + 0.5 - ax) / sx + ax), Math.floor((y + 0.5 - ay) / sy + ay));

                if (c !== EMPTY)
                {
                    copy.put(x, y, c);
                }
            }
        }

        return copy;
    }
}

export function distanceToSegment (x, y, x0, y0, x1, y1)
{
    const dx = x1 - x0;
    const dy = y1 - y0;
    const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)));

    return Math.hypot(x - x0 - t * dx, y - y0 - t * dy);
}

/** Lays frames out as a sheet. draw(pixels, index) paints one frame, clipped to its cell. */
export function sheet (columns, rows, w, h, draw)
{
    return () =>
    {
        const result = new Pixels(columns * w, rows * h);

        for (let i = 0; i < columns * rows; i++)
        {
            const cell = new Pixels(w, h);

            draw(cell, i % columns, Math.floor(i / columns));
            result.stamp(cell, (i % columns) * w, Math.floor(i / columns) * h);
        }

        return result;
    };
}

// Colour and pattern helpers

export function mix (a, b, t)
{
    const channel = (shift) => Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t) << shift;

    return channel(16) | channel(8) | channel(0);
}

export function brightness (c)
{
    return (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255;
}

const BAYER = [ 0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5 ];

/** Ordered dithering: true for a share of pixels equal to amount. */
export function dither (x, y, amount)
{
    return amount > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
}

/** Seeded random numbers, so every run gives the same files. */
export function random (seed)
{
    let a = seed >>> 0;

    return () =>
    {
        a = (a + 0x6d2b79f5) >>> 0;

        let t = Math.imul(a ^ (a >>> 15), a | 1);

        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
