/**
 * The game thinks in units: 640 x 360 fill the screen, and every unit is 3 x 3 screen pixels at
 * full HD. The pictures are finer than that. They have DENSITY pixels for every unit, so each
 * of their pixels is 2 x 2 screen pixels.
 *
 * Only this file and the scene which loads the pictures know about it. Positions, sizes and
 * frames stay in units everywhere else. The one exception is setCrop(), which counts the
 * pixels of the picture.
 */
export const DENSITY = 1.5;

/** Tells Phaser how large a loaded picture, and each of its frames, is in units. */
export function applyDensity (texture)
{
    texture.source.forEach((source) => (source.resolution = DENSITY));

    for (const frame of Object.values(texture.frames))
    {
        const width = frame.cutWidth / DENSITY;
        const height = frame.cutHeight / DENSITY;

        //  How much is cut out of the file stays as it is. Only the size on the screen changes
        Object.assign(frame, { width, height, halfWidth: width / 2, halfHeight: height / 2, centerX: width / 2, centerY: height / 2 });
        Object.assign(frame.data.sourceSize, { w: width, h: height });
    }
}

/**
 * The browser stretches the canvas to the window. At a whole multiple the pixels stay hard. At any
 * other size hard pixels would come out unevenly wide, so there the browser smooths them.
 */
export function keepPixelsEven (game)
{
    const update = () =>
    {
        const { canvas, scale } = game;
        const stretch = scale.displaySize.width * window.devicePixelRatio / canvas.width;
        const even = stretch > 0.99 && Math.abs(stretch - Math.round(stretch)) < 0.01;

        canvas.style.imageRendering = even ? 'pixelated' : 'auto';
    };

    game.events.once('ready', update);
    game.scale.on('resize', update);
}
