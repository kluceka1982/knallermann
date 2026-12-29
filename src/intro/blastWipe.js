/** A blast which eats the screen tile by tile, from a centre outwards, and leaves it black. */

const TILE = 24;

/** Goes this far past the edges, so that no gap shows while the camera shakes. */
const MARGIN = TILE * 2;

const COLORS = [ 0xffffff, 0xffe98a, 0xffd03a, 0xff8a2a, 0xd8431c, 0x4a2820, 0x000000 ];

/** The share of the time which passes before the blast reaches the corners. */
const SPREAD = 0.55;

export function drawBlastWipe (graphics, width, height, centerX, centerY, progress)
{
    const reach = Math.hypot(Math.max(centerX, width - centerX), Math.max(centerY, height - centerY));

    for (let y = -MARGIN; y < height + MARGIN; y += TILE)
    {
        for (let x = -MARGIN; x < width + MARGIN; x += TILE)
        {
            const distance = Math.hypot(x + TILE / 2 - centerX, y + TILE / 2 - centerY) / reach;
            const heat = (progress - distance * SPREAD) / (1 - SPREAD);

            if (heat > 0)
            {
                graphics.fillStyle(COLORS[Math.min(COLORS.length - 1, Math.floor(heat * COLORS.length))]);
                graphics.fillRect(x, y, TILE, TILE);
            }
        }
    }
}
