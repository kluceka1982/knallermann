/** The quiet background and headline shared by all menu pages except the main menu. */
import { COLOR, HEIGHT, WIDTH, addSnow, addText, setupScreen } from '../view/screen.js';

export function openPage (scene, title, hint = '')
{
    setupScreen(scene).fadeIn(180);
    scene.leaving = false;
    scene.add.image(0, 0, 'bg-title').setOrigin(0);
    scene.add.rectangle(0, 0, WIDTH, HEIGHT, 0x0b0a14, 0.45).setOrigin(0);
    addSnow(scene, 0);

    const headline = addText(scene, WIDTH / 2, 28, title, { size: 3, origin: 0.5, color: COLOR.gold });
    const footer = addText(scene, WIDTH / 2, HEIGHT - 14, hint, { origin: 0.5, color: COLOR.dim });

    return { headline, footer };
}
