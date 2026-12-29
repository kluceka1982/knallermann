/** Main menu: moving northern lights, firelight, moonlight, and a logo which glows. */
import Phaser from 'phaser';
import { PARTICLE } from '../config/assets.js';
import { HEIGHT, WIDTH } from '../view/screen.js';
import { AURORA } from './shaders.js';
import { Screen, addShader, flicker } from './Screen.js';

/** Fires in bg-menu-near, in pixels of that picture: x, y, radius, colour, strength. */
const FIRES = [
    { x: 156, y: 326, radius: 84, color: [ 1, 0.52, 0.2 ], strength: 0.75 },
    { x: 300, y: 326, radius: 96, color: [ 1, 0.5, 0.18 ], strength: 0.75 },
    { x: 266, y: 315, radius: 30, color: [ 1, 0.7, 0.3 ], strength: 0.4 },
    { x: 334, y: 315, radius: 30, color: [ 1, 0.7, 0.3 ], strength: 0.4 }
];

export function menuFx (scene)
{
    const { children, near } = scene;
    const screen = new Screen(scene, { ambient: [ 0.86, 0.9, 1 ], glowArea: [ 0, 296, WIDTH, HEIGHT ], bloom: 0.1, vignette: 0.55 });
    const aurora = addShader(scene, 'KnallAurora', AURORA, { height: 200 }).setBlendMode(Phaser.BlendModes.ADD);
    const logo = children.list.find((child) => child.texture?.key === 'logo');

    //  Right above the sky, but behind mountains and cliff
    children.moveTo(aurora, children.list.findIndex((child) => child.texture?.key === 'bg-title') + 1);

    if (logo)
    {
        const shine = new Phaser.Filters.Controller(logo.enableFilters().filterCamera, 'KnallLogo');

        shine.game = scene.game;
        logo.filters.internal.add(shine);
    }

    const embers = scene.add.particles(0, 0, 'particles', {
        frame: [ PARTICLE.SPARK, PARTICLE.EMBER ], emitting: false, speedY: { min: -34, max: -14 }, speedX: { min: -8, max: 8 },
        lifespan: { min: 700, max: 1500 }, scale: { start: 0.5, end: 0.12 }
    }).setDepth(3);
    let next = 0;

    return (time, delta) =>
    {
        screen.begin(delta);
        screen.light(552, 80, 120, [ 0.6, 0.75, 1 ], 0.3);

        FIRES.forEach(({ x, y, radius, color, strength }, i) =>
        {
            //  The ground scrolls by and starts again after one screen
            const at = Phaser.Math.Wrap(x - near.tilePositionX, -120, WIDTH - 120);

            screen.light(at, y, radius * flicker(time, i), color, strength * flicker(time, i + 7));

            if (i === 0 && time > next)
            {
                next = time + 130;
                embers.emitParticleAt(at + Phaser.Math.Between(-4, 4), y - 6);
            }
        });

        scene.children.list.forEach((child) =>
        {
            if (child.texture?.key === 'bombs')
            {
                screen.light(child.x, child.y, 34, [ 1, 0.6, 0.25 ], 0.35);
            }
            else if (child.texture?.key === 'flame1')
            {
                screen.light(child.x, child.y, 100, [ 1, 0.6, 0.25 ], 1);

                if (!child.waved)
                {
                    child.waved = true;
                    screen.wave(child.x, child.y, 90, 6, 420);
                }
            }
        });
    };
}
