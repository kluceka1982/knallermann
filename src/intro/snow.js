/** Falling snow in three distances. The place of each flake depends only on the time, so there is nothing to keep. */

const LAYERS = [
    { count: 50, size: 1, speed: 14, sway: 4, color: 0x5a9ad8 },
    { count: 32, size: 1, speed: 26, sway: 7, color: 0xa8dcf8 },
    { count: 14, size: 2, speed: 42, sway: 11, color: 0xecf8ff }
];

/** Spreads the flakes evenly, but without a visible pattern. */
const scatter = (n, factor) => (n * factor) % 1;

export function drawSnow (graphics, width, height, time)
{
    LAYERS.forEach(({ count, size, speed, sway, color }, layer) =>
    {
        graphics.fillStyle(color);

        for (let i = 1; i <= count; i++)
        {
            const x = scatter(i + layer * 100, 0.61803) * width - time * speed * 0.35 + Math.sin(time * 1.3 + i) * sway;
            const y = scatter(i + layer * 100, 0.75488) * height + time * speed;

            graphics.fillRect(Math.floor(((x % width) + width) % width), Math.floor(y % height), size, size);
        }
    });
}
