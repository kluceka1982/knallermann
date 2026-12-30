/** Falling snow in three distances. The place of each flake depends only on the time, so there is nothing to keep. */
import { PIXEL } from './assets.js';

/** Sizes in fine pixels. */
const LAYERS = [
    { count: 70, size: 1, speed: 14, sway: 4, color: 0x5a9ad8 },
    { count: 40, size: 2, speed: 26, sway: 7, color: 0xa8dcf8 },
    { count: 16, size: 3, speed: 42, sway: 11, color: 0xecf8ff }
];

/** Spreads the flakes evenly, but without a visible pattern. */
const scatter = (n, factor) => (n * factor) % 1;

const snap = (value) => Math.floor(value / PIXEL) * PIXEL;

export function drawSnow (graphics, width, height, time)
{
    LAYERS.forEach(({ count, size, speed, sway, color }, layer) =>
    {
        graphics.fillStyle(color);

        for (let i = 1; i <= count; i++)
        {
            const x = scatter(i + layer * 100, 0.61803) * width - time * speed * 0.35 + Math.sin(time * 1.3 + i) * sway;
            const y = scatter(i + layer * 100, 0.75488) * height + time * speed;

            graphics.fillRect(snap(((x % width) + width) % width), snap(y % height), size * PIXEL, size * PIXEL);
        }
    });
}
