/**
 * Life at the bottom of the main menu: the people of the village, smoke, snow under running
 * feet, and whatever chases the four across the screen. It only watches the scene, and it
 * runs without shaders too. A picture which is missing is simply left out.
 */
import Phaser from 'phaser';
import { PARTICLE } from '../config/assets.js';
import { DENSITY } from '../view/density.js';
import { HEIGHT, WIDTH } from '../view/screen.js';

const GROUND = 344;

/** Speed of the parade in MenuScene, in pixels per millisecond. */
const PACE = 0.062;

/** Who stands where in bg-menu-near: row in the sheet, left edge, feet, time per frame. */
const FOLK = [
    { row: 0, x: 48, y: 342, steps: [ 0, 1, 2, 3 ], time: 260 },
    { row: 1, x: 613, y: 343, steps: [ 0, 1, 2, 1, 0, 1, 2, 1, 0, 3, 3 ], time: 380 },
    { row: 2, x: 482, y: 344, steps: [ 0, 1, 2, 3 ], time: 170 },
    { row: 3, x: 1098, y: 343, steps: [ 0, 0, 1, 2, 3, 0 ], time: 190 },
    { row: 4, x: 1013, y: 343, steps: [ 0, 1, 2, 3 ], time: 420 },
    //  Only what shows above the railing of the tower
    { row: 5, x: 780, y: 280, steps: [ 0, 0, 1, 2, 2, 3, 3 ], time: 700, crop: 27 }
];

const CHIMNEYS = [ [ 495, 266 ], [ 962, 280 ], [ 1191, 268 ] ];

/** Puffs of smoke, the last row of the sheet. */
const PUFFS = [ 28, 29, 30, 31 ];

/** The wolf's mouth in bg-title. */
const HOWL = [ 517, 58 ];

export function menuLife (scene)
{
    const { near, runners } = scene;
    const has = (key) => scene.textures.exists(key);
    const updates = [];
    const width = near.frame.width;
    const onScreen = (x) => Phaser.Math.Wrap(x - near.tilePositionX, -60, width - 60);

    if (has('bg-menu-front'))
    {
        const front = scene.add.tileSprite(0, 0, WIDTH, HEIGHT, 'bg-menu-front').setOrigin(0).setDepth(8);

        updates.push((time, delta) => { front.tilePositionX += delta * 0.045; });
    }

    if (has('menu-folk'))
    {
        const folk = FOLK.map((who) =>
        {
            const image = scene.add.image(0, who.y, 'menu-folk', who.row * 4).setOrigin(0, 1).setDepth(3);

            return { ...who, image: who.crop ? image.setCrop(0, 0, 40 * DENSITY, who.crop * DENSITY) : image };
        });

        updates.push((time) => folk.forEach(({ image, x, row, steps, time: step }) =>
            image.setX(onScreen(x)).setFrame(row * 4 + steps[Math.floor(time / step) % steps.length])));
    }

    //  ---- Smoke and breath. Everything drifts along with the ground ----

    if (has('menu-folk'))
    {
        const smoke = scene.add.particles(0, 0, 'menu-folk', {
            frame: PUFFS, emitting: false, speedY: { min: -20, max: -11 }, speedX: { min: -27, max: -17 },
            lifespan: { min: 1800, max: 3200 }, scale: { start: 0.2, end: 0.85 }, alpha: { start: 0.75, end: 0 }
        }).setDepth(1);
        const breath = scene.add.particles(0, 0, 'menu-folk', {
            frame: PUFFS, emitting: false, speedY: { min: -16, max: -8 }, speedX: { min: -12, max: -3 },
            lifespan: { min: 900, max: 1700 }, scale: { start: 0.08, end: 0.42 }, alpha: { start: 0.8, end: 0 }
        });
        let nextSmoke = 0;

        updates.push((time) =>
        {
            if (time < nextSmoke)
            {
                return;
            }

            nextSmoke = time + 210;
            CHIMNEYS.forEach(([ x, y ]) => smoke.emitParticleAt(onScreen(x), y));

            //  A long howl, then the wolf has to breathe in
            if (time % 5200 < 2400)
            {
                breath.emitParticleAt(...HOWL);
            }
        });
    }

    //  ---- The parade kicks up snow ----

    const snow = scene.add.particles(0, 0, 'particles', {
        frame: PARTICLE.DUST, tint: 0xf4fbff, emitting: false, speedY: { min: -34, max: -10 }, speedX: { min: -30, max: 14 }, gravityY: 90,
        lifespan: { min: 260, max: 520 }, scale: { start: 0.6, end: 0.15 }, alpha: { start: 0.9, end: 0.2 }
    }).setDepth(6);
    let nextStep = 0;

    updates.push((time) =>
    {
        if (time > nextStep)
        {
            nextStep = time + 150;
            runners.forEach((runner) => runner.x > -20 && runner.x < WIDTH + 20 && snow.emitParticleAt(runner.x - runner.direction * 6, GROUND));
        }
    });

    //  ---- And something is after them: a snowball to the right, penguins to the left ----

    if (has('menu-avalanche') && has('menu-folk'))
    {
        const ball = scene.add.image(0, GROUND + 3, 'menu-avalanche', 0).setOrigin(0.5, 68 / 72).setDepth(5);
        const sliders = [ 0, 1, 2 ].map(() => scene.add.image(0, 0, 'menu-folk', 24).setOrigin(0.5, 1).setDepth(5).setFlipX(true));
        const last = runners.at(-1);
        const at = { 1: null, '-1': null };
        let running = 0;

        updates.push((time, delta) =>
        {
            //  Each hunt starts when the last of the four turns round
            if (last.direction && last.direction !== running)
            {
                running = last.direction;
                at[running] = last.x - running * 66;
            }

            for (const direction of [ 1, -1 ])
            {
                if (at[direction] !== null)
                {
                    at[direction] += direction * PACE * delta;
                }
            }

            if (at[1] > WIDTH + 80)
            {
                at[1] = null;
            }

            if (at[-1] !== null && at[-1] < -200)
            {
                at[-1] = null;
            }

            ball.setVisible(at[1] !== null);
            sliders.forEach((slider) => slider.setVisible(at[-1] !== null));

            if (ball.visible)
            {
                const x = Math.round(at[1]);

                //  One turn for each length of its edge
                ball.setX(x).setFrame(Math.floor(Phaser.Math.Wrap(x, 0, 178) / 178 * 8)).setY(GROUND + 3 - Math.round(Math.abs(Math.sin(time * 0.011)) * 2));

                if (x > -30 && x < WIDTH + 30 && Math.random() < 0.5)
                {
                    snow.emitParticleAt(x + Phaser.Math.Between(-22, 6), GROUND + 1);
                }
            }

            sliders.forEach((slider, i) =>
            {
                const x = Math.round((at[-1] ?? 0) + i * 48 + Math.sin(time * 0.0017 + i * 2) * 6);

                slider.setPosition(x, GROUND + 4 + (i % 2) * 5).setFrame(24 + Math.floor(time / 130 + i) % 4);

                if (slider.visible && x < WIDTH && Math.random() < 0.18)
                {
                    snow.emitParticleAt(x + 14, slider.y - 2);
                }
            });
        });
    }

    return (time, delta) => updates.forEach((update) => update(time, delta));
}
