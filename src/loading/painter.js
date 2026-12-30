/**
 * Paints the loading screen: the pack walks home through a winter night. The way
 * is the progress bar. Each lantern they pass lights up, and the logo thaws.
 *
 * It uses pictures the game has anyway, on a plain canvas of 640 x 360 pixels,
 * because Phaser isn't there yet. A picture which hasn't arrived is left out.
 */

export const WIDTH = 640;
export const HEIGHT = 360;

const NIGHT = [ '#0a1230', '#14244c', '#2a4a80' ];
const ICE = [ '#5a9ad8', '#a8dcf8', '#ecf8ff' ];

const FILES = {
    night: 'intro/night.png',
    aurora: 'intro/aurora.png',
    far: 'bg/menu-far.png',
    near: 'bg/menu-near.png',
    logo: 'ui/logo.png',
    font: 'ui/font.png',
    wolf0: 'players/player1.png',
    wolf1: 'players/player2.png',
    wolf2: 'players/player3.png',
    wolf3: 'players/player4.png'
};

/** The way from the left edge to the door of the den. */
const WAY = { from: 48, to: 530, ground: 250, lanterns: 8 };

/** Moves the menu's den (door at x 300) to the end of the way. */
const NEAR = { x: WAY.to - 300, y: -100 };
const FAR_Y = -100;

const DOOR = { x: WAY.to, y: 224, depth: 12 };
const PACK = { size: 4, gap: 34 };

/** The whole pack is inside when its leader has gone this many pixels beyond the door. */
export const PACK_LENGTH = (PACK.size - 1) * PACK.gap + DOOR.depth;

/** A paw print as rectangles: the pad, then three toes. */
const PAW = [ [ 0, 1, 3, 3 ], [ 3, 0, 1, 1 ], [ 5, 2, 1, 1 ], [ 3, 4, 1, 1 ] ];

const FRAME = { width: 32, height: 40, feet: 34, side: 2, up: 1 };

const LOGO = { x: 160, y: 14, width: 320, height: 96 };
const TEXT_Y = { status: 284, tipTitle: 316, tip: 331 };

/** 4 x 4 Bayer matrix: turns a soft edge into hard retro pixels. */
const BAYER = [ 0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5 ];
const dither = (x, y, density) => density > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

const clamp = (value) => Math.max(0, Math.min(1, value));

function makeCanvas (width, height)
{
    const canvas = document.createElement('canvas');

    canvas.width = width;
    canvas.height = height;

    return { canvas, pen: canvas.getContext('2d') };
}

/** A copy of a picture in one colour. strength 1 leaves only its shape. */
function tinted (picture, color, strength = 1)
{
    const { canvas, pen } = makeCanvas(picture.width, picture.height);

    pen.drawImage(picture, 0, 0);
    pen.globalCompositeOperation = 'source-atop';
    pen.globalAlpha = strength;
    pen.fillStyle = color;
    pen.fillRect(0, 0, canvas.width, canvas.height);

    return canvas;
}

/** Dithered light round a lantern. */
function makeGlow (radius)
{
    const { canvas, pen } = makeCanvas(radius * 2, radius * 2);

    pen.fillStyle = '#ff8a2a';

    for (let y = 0; y < radius * 2; y++)
    {
        for (let x = 0; x < radius * 2; x++)
        {
            if (dither(x, y, 0.55 * (1 - Math.hypot(x + 0.5 - radius, y + 0.5 - radius) / radius)))
            {
                pen.fillRect(x, y, 1, 1);
            }
        }
    }

    return canvas;
}

/** The snow below the way, fading into the dark so that text can be read on it. */
function makeGround (height)
{
    const { canvas, pen } = makeCanvas(WIDTH, height);
    const steps = [ ICE[0], NIGHT[2], NIGHT[1], NIGHT[0] ];

    for (let y = 0; y < height; y++)
    {
        const depth = Math.min(steps.length - 1.001, y / 9);
        const step = Math.floor(depth);

        for (let x = 0; x < WIDTH; x++)
        {
            pen.fillStyle = steps[step + (dither(x, y, depth - step) ? 1 : 0)];
            pen.fillRect(x, y, 1, 1);
        }
    }

    return canvas;
}

export class Painter
{
    constructor (canvas)
    {
        canvas.width = WIDTH;
        canvas.height = HEIGHT;
        this.pen = canvas.getContext('2d');
        this.pictures = {};
        this.copies = {};
        this.glow = makeGlow(16);
        this.ground = makeGround(HEIGHT - 260);

        for (const [ name, file ] of Object.entries(FILES))
        {
            const picture = new Image();

            picture.onload = () => (this.pictures[name] = picture);
            picture.src = `assets/images/${file}`;
        }
    }

    /**
     * @param {object} view
     * @param {number} view.time seconds since the start
     * @param {number} view.progress 0 to 1
     * @param {boolean} view.walking false while nothing arrives
     * @param {number} view.beyond pixels the leader has gone beyond the door
     * @param {number} view.iris 1 open to 0 closed
     * @param {string} view.status
     * @param {string} view.tip
     * @param {string[]} [view.failed] lines to show instead of status and tip
     */
    paint (view)
    {
        const { pen } = this;
        const { time, progress } = view;
        const leader = WAY.from + (WAY.to - WAY.from) * progress + view.beyond;

        pen.globalAlpha = 1;
        pen.fillStyle = NIGHT[0];
        pen.fillRect(0, 0, WIDTH, HEIGHT);

        this.draw('night', 0, 0);
        pen.globalAlpha = 0.6 + Math.sin(time * 0.9) * 0.2;
        this.drawLooped('aurora', -time * 5, 40);
        pen.globalAlpha = 1;
        this.draw('far', 0, FAR_Y);
        this.drawLooped('near', NEAR.x, NEAR.y);
        pen.drawImage(this.ground, 0, 260);

        this.paintLanterns(leader, time);
        this.paintTrail(leader);
        this.paintPack(leader, view.walking || view.beyond > 0, time);
        this.paintSnow(time);
        this.paintLogo(progress);
        this.paintTexts(view);
        this.paintIris(view.iris);
    }

    draw (name, x, y)
    {
        if (this.pictures[name])
        {
            this.pen.drawImage(this.pictures[name], Math.round(x), Math.round(y));
        }
    }

    /** A picture of any width, repeated sideways until the screen is full. */
    drawLooped (name, x, y)
    {
        const width = this.pictures[name]?.width;

        if (!width)
        {
            return;
        }

        for (let left = ((Math.round(x) % width) + width) % width - width; left < WIDTH; left += width)
        {
            this.draw(name, left, y);
        }
    }

    /** One lantern for every tenth of the way. The last tenth has none, because the den has its own. */
    paintLanterns (leader, time)
    {
        const { pen } = this;
        const rect = (color, x, y, w, h) =>
        {
            pen.fillStyle = color;
            pen.fillRect(x, y, w, h);
        };

        for (let i = 1; i <= WAY.lanterns; i++)
        {
            const x = Math.round(WAY.from + (WAY.to - WAY.from) * i / 10);
            const top = WAY.ground - 38;
            const lit = leader >= x;

            if (lit)
            {
                pen.globalAlpha = 0.75 + Math.sin(time * 6 + i * 2) * 0.15;
                pen.drawImage(this.glow, x - 16, top - 11);
                pen.globalAlpha = 1;
            }

            rect('#4a2820', x - 1, top + 9, 3, 26);
            rect('#74432a', x - 1, top + 9, 1, 26);
            rect('#4a2820', x - 4, top, 9, 10);
            rect(lit ? '#ffd03a' : NIGHT[1], x - 3, top + 1, 7, 8);
            rect(lit ? '#ecf8ff' : NIGHT[2], x - 1, top + 3 + (lit && Math.sin(time * 9 + i) > 0 ? 1 : 0), 3, 4);
            rect(ICE[2], x - 5, top - 2, 11, 2);
            rect(ICE[1], x - 3, top - 3, 7, 1);
            rect(ICE[2], x - 4, WAY.ground - 4, 9, 2);
        }
    }

    /** Small paw prints with the toes towards the den. */
    paintTrail (leader)
    {
        this.pen.fillStyle = NIGHT[2];

        for (let i = 0, x = 6; x < Math.min(leader, WAY.to) - 8; i++, x += 13)
        {
            const y = WAY.ground - 1 + (i % 2) * 6;

            PAW.forEach(([ left, top, width, height ]) => this.pen.fillRect(x + left, y + top, width, height));
        }
    }

    paintPack (leader, walking, time)
    {
        const { pen } = this;

        for (let i = PACK.size - 1; i >= 0; i--)
        {
            const sheet = this.pictures[`wolf${i}`];
            const x = leader - i * PACK.gap;
            const inside = x - WAY.to;

            if (!sheet || inside >= DOOR.depth)
            {
                continue;
            }

            //  At the door they turn away from us and vanish in the warm light
            const entering = inside > 0;
            const blink = (time + i * 1.3) % 3 < 0.12 ? 7 : 6;
            const column = walking ? Math.floor(time * 12 + i * 2) % 6 : blink;
            const row = entering ? FRAME.up : FRAME.side;

            pen.globalAlpha = entering ? Math.ceil((1 - inside / DOOR.depth) * 4) / 4 : 1;
            pen.drawImage(
                sheet, column * FRAME.width, row * FRAME.height, FRAME.width, FRAME.height,
                Math.round(entering ? WAY.to : x) - FRAME.width / 2,
                Math.round(WAY.ground - FRAME.feet - (entering ? inside : 0)), FRAME.width, FRAME.height
            );
            pen.globalAlpha = 1;
        }
    }

    /** The place of each flake depends only on the time, so there is nothing to keep. */
    paintSnow (time)
    {
        for (let i = 1; i <= 90; i++)
        {
            const layer = i % 3;
            const size = layer === 2 && i % 2 ? 2 : 1;
            const x = i * 0.61803 % 1 * WIDTH - time * (5 + layer * 5) + Math.sin(time * 1.3 + i) * (4 + layer * 3);
            const y = i * 0.75488 % 1 * HEIGHT + time * (14 + layer * 13);

            this.pen.fillStyle = ICE[layer];
            this.pen.fillRect(Math.floor(((x % WIDTH) + WIDTH) % WIDTH), Math.floor(y % HEIGHT), size, size);
        }
    }

    /** Frozen at first. It thaws from left to right. */
    paintLogo (progress)
    {
        const { logo } = this.pictures;

        if (!logo)
        {
            return;
        }

        const { pen } = this;
        const { x, y, width, height } = LOGO;
        const warm = Math.round(width * clamp(progress));

        this.copies.logo ??= tinted(logo, NIGHT[2], 0.82);
        pen.drawImage(this.copies.logo, x, y);

        if (warm > 0)
        {
            pen.drawImage(logo, 0, 0, warm, height, x, y, warm, height);
        }
    }

    paintTexts ({ progress, status, tip, failed, time })
    {
        if (failed)
        {
            this.write(failed[0], WIDTH / 2, TEXT_Y.status + 12, '#ff8a2a');

            if (time % 1 < 0.7)
            {
                this.write(failed[1], WIDTH / 2, TEXT_Y.status + 32, ICE[2]);
            }

            return;
        }

        this.write(status, WAY.from, TEXT_Y.status, '#ffd03a', 0);
        this.write(`${Math.floor(progress * 100)}%`, WIDTH - WAY.from, TEXT_Y.status, ICE[2], 1);
        this.write('WISDOM OF THE DEN', WIDTH / 2, TEXT_Y.tipTitle, ICE[0]);
        this.write(tip, WIDTH / 2, TEXT_Y.tip, ICE[1]);
    }

    /** Text in the pixel font. align: 0 left, 0.5 centre, 1 right. */
    write (text, x, y, color, align = 0.5)
    {
        const { pen } = this;
        const left = Math.round(x - text.length * 8 * align);

        if (!this.pictures.font)
        {
            return;
        }

        [ [ NIGHT[0], 1 ], [ color, 0 ] ].forEach(([ tint, offset ]) =>
        {
            const font = (this.copies[`font${tint}`] ??= tinted(this.pictures.font, tint));

            [ ...text ].forEach((letter, i) =>
            {
                const code = letter.charCodeAt(0) - 32;

                pen.drawImage(font, code % 16 * 8, Math.floor(code / 16) * 8, 8, 8, left + i * 8 + offset, y + offset, 8, 8);
            });
        });
    }

    /** A round shutter, which closes on the door of the den. */
    paintIris (open)
    {
        if (open >= 1)
        {
            return;
        }

        const radius = open * 600;

        this.pen.fillStyle = '#000000';

        for (let y = 0; y < HEIGHT; y++)
        {
            const half = Math.round(Math.sqrt(Math.max(0, radius ** 2 - (y - DOOR.y) ** 2)));

            this.pen.fillRect(0, y, Math.max(0, DOOR.x - half), 1);
            this.pen.fillRect(DOOR.x + half, y, WIDTH, 1);
        }
    }
}
