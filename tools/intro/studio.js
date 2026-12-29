/** Turns drawing functions into PNG files, using PixiJS. Its own small copy, so that tools/art can change freely. */
import { Application, Graphics, Rectangle } from 'pixi.js';

let app;

export async function startStudio ()
{
    app = new Application();

    //  Hard pixel edges: no antialiasing, one texture pixel per art pixel
    await app.init({ width: 16, height: 16, antialias: false, resolution: 1, backgroundAlpha: 0, autoStart: false });
}

/** A pen which only draws whole pixels, with its own origin inside a sheet. */
class Pen
{
    constructor (graphics, ox = 0, oy = 0)
    {
        this.graphics = graphics;
        this.ox = ox;
        this.oy = oy;
    }

    at (x, y)
    {
        return new Pen(this.graphics, this.ox + x, this.oy + y);
    }

    rect (x, y, w, h, color)
    {
        this.graphics.rect(Math.round(x) + this.ox, Math.round(y) + this.oy, w, h).fill(color);

        return this;
    }

    px (x, y, color)
    {
        return this.rect(x, y, 1, 1, color);
    }

    /** A filled ellipse made of pixel rows. */
    oval (cx, cy, rx, ry, color)
    {
        for (let y = -ry; y <= ry; y++)
        {
            const half = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry)));

            if (half > 0)
            {
                this.rect(cx - half, cy + y, half * 2, 1, color);
            }
        }

        return this;
    }
}

/** Draws one picture and returns it as a canvas. */
export function render ({ width, height, draw })
{
    const graphics = new Graphics();

    draw(new Pen(graphics));

    const canvas = app.renderer.extract.canvas({
        target: graphics,
        frame: new Rectangle(0, 0, width, height),
        resolution: 1,
        antialias: false
    });

    graphics.destroy();

    return canvas;
}

/** Saves a file into assets/ through the dev server. */
export async function save (path, blob)
{
    const response = await fetch(`/__assets/save?path=${encodeURIComponent(path)}`, {
        method: 'POST',
        headers: { 'x-asset-studio': '1' },
        body: blob
    });

    if (!response.ok)
    {
        throw new Error(`${path}: ${await response.text()}`);
    }
}
