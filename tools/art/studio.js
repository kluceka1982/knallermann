/**
 * The art studio: turns painted pixels into PNG files, using PixiJS.
 */
import { Application, Container, Graphics, Rectangle } from 'pixi.js';

let app;

export async function startStudio ()
{
    app = new Application();

    //  Hard pixel edges: no antialiasing, one texture pixel per art pixel
    await app.init({ width: 16, height: 16, antialias: false, resolution: 1, backgroundAlpha: 0, autoStart: false });
}

/** Draws a Pixels canvas with Pixi Graphics and returns it as an HTML canvas. */
export function render (pixels)
{
    const { width, height } = pixels;
    const root = new Container();

    //  Neighbours of the same colour in a row become one rectangle, grouped by colour
    const runs = new Map();

    for (let y = 0; y < height; y++)
    {
        for (let x = 0; x < width;)
        {
            const i = y * width + x;
            const color = pixels.color[i];
            const alpha = pixels.alpha[i];
            let end = x + 1;

            while (end < width && pixels.color[y * width + end] === color && pixels.alpha[y * width + end] === alpha)
            {
                end++;
            }

            if (color >= 0)
            {
                const key = `${color}/${alpha}`;

                if (!runs.has(key))
                {
                    runs.set(key, { color, alpha, rects: [] });
                }

                runs.get(key).rects.push([ x, y, end - x ]);
            }

            x = end;
        }
    }

    for (const { color, alpha, rects } of runs.values())
    {
        const graphics = new Graphics();

        rects.forEach(([ x, y, w ]) => graphics.rect(x, y, w, 1));
        graphics.fill({ color, alpha });
        root.addChild(graphics);
    }

    const canvas = app.renderer.extract.canvas({
        target: root,
        frame: new Rectangle(0, 0, width, height),
        resolution: 1,
        antialias: false
    });

    root.destroy({ children: true });

    return canvas;
}

/** Saves a canvas into assets/ through the dev server. */
export async function save (path, canvas)
{
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));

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
