/**
 * Paints the loading screen: the pack walks home through a winter night. The way
 * is the progress bar. Each lantern they pass lights up, and the logo thaws.
 *
 * It uses pictures the game has anyway, on a plain canvas of 960 x 540 pixels,
 * because Phaser isn't there yet. A picture which hasn't arrived is left out.
 * The size of a picture on the screen is set here, not by its file.
 */

export const WIDTH = 960;
export const HEIGHT = 540;

/** The visible canvas has the size of the game's, so that both look the same in any window. */
const ENLARGE = 2;

const NIGHT = [ '#0a1230', '#14244c', '#2a4a80' ];
const ICE = [ '#5a9ad8', '#a8dcf8', '#ecf8ff' ];

/** The files, and how high each is on the screen. */
const FILES = {
    night: [ 'intro/night.png', HEIGHT ],
    aurora: [ 'intro/aurora.png', 180 ],
    far: [ 'bg/menu-far.png', HEIGHT ],
    near: [ 'bg/menu-near.png', HEIGHT ],
    logo: [ 'ui/logo.png', 144 ],
    font: [ 'ui/font.png' ],
    wolf0: [ 'players/player1.png' ],
    wolf1: [ 'players/player2.png' ],
    wolf2: [ 'players/player3.png' ],
    wolf3: [ 'players/player4.png' ]
};

/** The way from the left edge to the door of the den. */
const WAY = { from: 72, to: 795, ground: 375, lanterns: 8 };

/** Moves the menu's den (door at x 450) to the end of the way. */
const NEAR = { x: WAY.to - 450, y: -150 };
const FAR_Y = -150;

/** Below this line lies the snow on which the texts stand. */
const GROUND_Y = 390;

const DOOR = { x: WAY.to, y: 336, depth: 18 };
const PACK = { size: 4, gap: 51 };

/** The whole pack is inside when its leader has gone this many pixels beyond the door. */
export const PACK_LENGTH = (PACK.size - 1) * PACK.gap + DOOR.depth;

/** A paw print as rectangles: the pad, then three toes. */
const PAW = [ [ 0, 2, 6, 3 ], [ 1, 1, 4, 5 ], [ 5, -1, 2, 2 ], [ 8, 2, 2, 3 ], [ 5, 6, 2, 2 ] ];

/** A wolf on the screen, and where to find it in its sheet. */
const FRAME = { width: 48, height: 60, feet: 51, columns: 8, rows: 5, side: 2, up: 1 };

const LETTER = { size: 12, columns: 16 };
const LOGO = { x: 240, y: 21 };
const TEXT_Y = { status: 426, tipTitle: 474, tip: 496 };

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
        const depth = Math.min(steps.length - 1.001, y / 14);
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
        canvas.width = WIDTH * ENLARGE;
        canvas.height = HEIGHT * ENLARGE;
        this.screen = canvas.getContext('2d');
        this.screen.imageSmoothingEnabled = false;
        this.pen = makeCanvas(WIDTH, HEIGHT).pen;
        this.pen.imageSmoothingEnabled = false;
        this.pictures = {};
        this.copies = {};
        this.glow = makeGlow(24);
        this.ground = makeGround(HEIGHT - GROUND_Y);

        for (const [ name, [ file ] ] of Object.entries(FILES))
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
        this.drawLooped('aurora', -time * 8, 60);
        pen.globalAlpha = 1;
        this.draw('far', 0, FAR_Y);
        this.drawLooped('near', NEAR.x, NEAR.y);
        pen.drawImage(this.ground, 0, GROUND_Y);

        this.paintLanterns(leader, time);
        this.paintTrail(leader);
        this.paintPack(leader, view.walking || view.beyond > 0, time);
        this.paintSnow(time);
        this.paintLogo(progress);
        this.paintTexts(view);
        this.paintIris(view.iris);
        this.show();
    }

    /** Brings the finished picture to the screen. Same rule as keepPixelsEven() in src/view/density.js. */
    show ()
    {
        const { canvas } = this.screen;
        const width = Math.min(window.innerWidth, window.innerHeight * WIDTH / HEIGHT);
        const stretch = width * window.devicePixelRatio / canvas.width;
        const even = stretch > 0.99 && Math.abs(stretch - Math.round(stretch)) < 0.01;

        canvas.style.imageRendering = even ? 'pixelated' : 'auto';
        this.screen.drawImage(this.pen.canvas, 0, 0, canvas.width, canvas.height);
    }

    /** How large a picture is on the screen. */
    sizeOf (name)
    {
        const height = FILES[name][1];
        const picture = this.pictures[name];

        return { width: Math.round(picture.width * height / picture.height), height };
    }

    draw (name, x, y)
    {
        if (this.pictures[name])
        {
            const { width, height } = this.sizeOf(name);

            this.pen.drawImage(this.pictures[name], Math.round(x), Math.round(y), width, height);
        }
    }

    /** A picture of any width, repeated sideways until the screen is full. */
    drawLooped (name, x, y)
    {
        if (!this.pictures[name])
        {
            return;
        }

        const { width } = this.sizeOf(name);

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
            const top = WAY.ground - 57;
            const lit = leader >= x;

            if (lit)
            {
                pen.globalAlpha = 0.75 + Math.sin(time * 6 + i * 2) * 0.15;
                pen.drawImage(this.glow, x - 24, top - 15);
                pen.globalAlpha = 1;
            }

            //  Post, lamp with a flame behind two panes, and snow on top and at the foot
            rect('#4a2820', x - 2, top + 14, 4, 40);
            rect('#74432a', x - 2, top + 14, 1, 40);
            rect('#4a2820', x - 4, top + 14, 8, 2);
            rect('#4a2820', x - 7, top, 14, 14);
            rect('#74432a', x - 7, top, 1, 14);
            rect(lit ? '#ffd03a' : NIGHT[1], x - 5, top + 2, 10, 10);

            const flicker = lit && Math.sin(time * 9 + i) > 0 ? 1 : 0;

            rect(lit ? '#ecf8ff' : NIGHT[2], x - 2, top + 5 + flicker, 4, 6 - flicker);
            rect(lit ? '#ecf8ff' : NIGHT[2], x - 1, top + 4 + flicker, 2, 1);
            rect('#4a2820', x - 5, top + 7, 1, 1);
            rect('#4a2820', x + 4, top + 7, 1, 1);
            rect(ICE[1], x - 8, top - 1, 16, 1);
            rect(ICE[2], x - 7, top - 3, 14, 2);
            rect(ICE[2], x - 4, top - 4, 7, 1);
            rect(ICE[1], x - 7, WAY.ground - 4, 14, 2);
            rect(ICE[2], x - 5, WAY.ground - 6, 9, 2);
        }
    }

    /** Small paw prints with the toes towards the den. */
    paintTrail (leader)
    {
        this.pen.fillStyle = NIGHT[2];

        for (let i = 0, x = 9; x < Math.min(leader, WAY.to) - 12; i++, x += 20)
        {
            const y = WAY.ground - 1 + (i % 2) * 9;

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

            const width = sheet.width / FRAME.columns;
            const height = sheet.height / FRAME.rows;

            pen.drawImage(
                sheet, column * width, row * height, width, height,
                Math.round(entering ? WAY.to : x) - FRAME.width / 2,
                Math.round(WAY.ground - FRAME.feet - (entering ? inside : 0)), FRAME.width, FRAME.height
            );
            pen.globalAlpha = 1;
        }
    }

    /** The place of each flake depends only on the time, so there is nothing to keep. */
    paintSnow (time)
    {
        for (let i = 1; i <= 130; i++)
        {
            const layer = i % 3;
            const size = [ 1, 2, i % 2 ? 3 : 2 ][layer];
            const x = i * 0.61803 % 1 * WIDTH - time * (8 + layer * 8) + Math.sin(time * 1.3 + i) * (6 + layer * 4);
            const y = i * 0.75488 % 1 * HEIGHT + time * (21 + layer * 20);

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
        const { x, y } = LOGO;
        const { width, height } = this.sizeOf('logo');
        const warm = Math.round(width * clamp(progress));

        this.copies.logo ??= tinted(logo, NIGHT[2], 0.82);
        pen.drawImage(this.copies.logo, x, y, width, height);

        if (warm > 0)
        {
            pen.drawImage(logo, 0, 0, warm * logo.width / width, logo.height, x, y, warm, height);
        }
    }

    paintTexts ({ progress, status, tip, failed, time })
    {
        if (failed)
        {
            this.write(failed[0], WIDTH / 2, TEXT_Y.status + 18, '#ff8a2a');

            if (time % 1 < 0.7)
            {
                this.write(failed[1], WIDTH / 2, TEXT_Y.status + 48, ICE[2]);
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
        const left = Math.round(x - text.length * LETTER.size * align);

        if (!this.pictures.font)
        {
            return;
        }

        const { size, columns } = LETTER;
        const cell = this.pictures.font.width / columns;

        [ [ NIGHT[0], 1 ], [ color, 0 ] ].forEach(([ tint, offset ]) =>
        {
            const font = (this.copies[`font${tint}`] ??= tinted(this.pictures.font, tint));

            [ ...text ].forEach((letter, i) =>
            {
                const code = letter.charCodeAt(0) - 32;

                pen.drawImage(
                    font, code % columns * cell, Math.floor(code / columns) * cell, cell, cell,
                    left + i * size + offset, y + offset, size, size
                );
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

        const radius = open * 900;

        this.pen.fillStyle = '#000000';

        for (let y = 0; y < HEIGHT; y++)
        {
            const half = Math.round(Math.sqrt(Math.max(0, radius ** 2 - (y - DOOR.y) ** 2)));

            this.pen.fillRect(0, y, Math.max(0, DOOR.x - half), 1);
            this.pen.fillRect(DOOR.x + half, y, WIDTH, 1);
        }
    }
}
