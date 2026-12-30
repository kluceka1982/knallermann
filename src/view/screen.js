/** The virtual screen: 640 x 360 units, each shown as 3 x 3 real pixels. Pictures are finer, see density.js. */
import Phaser from 'phaser';
import { PARTICLE } from '../config/assets.js';

export const ZOOM = 3;
export const WIDTH = 640;
export const HEIGHT = 360;

export const COLOR = {
    white: 0xffffff, dim: 0x8fb4dc, dark: 0x0a1230, gold: 0xffd23f, red: 0xf0524f, green: 0x5fd068, blue: 0x5fa8ff
};

/** One colour per character, for names, panels and markers. */
export const PLAYER_COLORS = [ 0x6fb1ff, 0xff6a5f, 0x6fe07a, 0xffd23f ];
export const CHARACTER_NAMES = [ 'BOING', 'FANG', 'GLOOP', 'ROLLO' ];
export const CHARACTER_BOMBS = [ 'BOUNCING BOMB', 'HUNTING BOMB', 'STICKY BOMB', 'ROLLING BOMB' ];

/** Call first in a scene's create(), then work in virtual pixels. */
export function setupScreen (scene)
{
    return scene.cameras.main.setOrigin(0, 0).setZoom(ZOOM).setScroll(0, 0);
}

/**
 * Pixel font text.
 * @param {object} [style] { size: 1 to 4, color, origin: [x, y] or number, shadow: colour or false }
 */
export function addText (scene, x, y, string, { size = 1, color = COLOR.white, origin = 0, shadow = COLOR.dark } = {})
{
    //  Every size has a font of its own, so that big letters have no big pixels
    const font = scene.cache.bitmapFont.exists(`font-${size}`) ? `font-${size}` : 'font';
    const text = scene.add.bitmapText(x, y, font, string, 8 * size).setTint(color);

    text.setOrigin(...(Array.isArray(origin) ? origin : [ origin, origin ]));

    if (shadow !== false)
    {
        text.setDropShadow(1, 1, shadow, 1);
    }

    return text;
}

export function addPanel (scene, x, y, width, height)
{
    return scene.add.nineslice(x, y, 'panel', null, width, height, 8, 8, 8, 8).setOrigin(0);
}

/** A picture which may not have been drawn yet: null instead of the "missing" texture. */
export function addImage (scene, x, y, key, frame)
{
    return scene.textures.exists(key) ? scene.add.image(x, y, key, frame) : null;
}

/** Softly falling snow across the whole screen, for the menus. */
export function addSnow (scene, depth = 1, frequency = 90)
{
    return scene.add.particles(0, -6, 'particles', {
        frame: PARTICLE.CONFETTI, tint: [ 0xffffff, 0xd8ecff, 0xa8cef4 ],
        x: { min: -40, max: WIDTH + 40 }, speedY: { min: 14, max: 44 }, speedX: { min: -14, max: 10 },
        scale: { min: 0.25, max: 0.5 }, lifespan: 26000, frequency, advance: 14000
    }).setDepth(depth);
}

/** Puts a text on the clipboard. If the browser forbids that, it shows the text for copying by hand. */
export async function copyText (text)
{
    try
    {
        await navigator.clipboard.writeText(text);
    }
    catch
    {
        window.prompt('Copy this:', text);
    }
}

/** Calls back with every text pasted (Ctrl+V) while the scene runs. */
export function onPaste (scene, callback)
{
    const listener = (event) => callback(event.clipboardData?.getData('text') ?? '');

    window.addEventListener('paste', listener);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('paste', listener));
}

/** Leaves a scene with a short fade. */
export function goTo (scene, key, data = {})
{
    if (scene.leaving)
    {
        return;
    }

    scene.leaving = true;
    scene.cameras.main.fadeOut(180, 11, 10, 20);
    scene.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () =>
    {
        scene.leaving = false;
        scene.scene.start(key, data);
    });
}
