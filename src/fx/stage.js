/**
 * The show around the award ceremony: a curtain, a trumpeter, guests, things with wings,
 * and something huge which looks in through the window. It only watches the scene, and it
 * runs without shaders too. A picture which is missing is simply left out.
 */
import Phaser from 'phaser';
import { playSfx } from '../audio/sound.js';
import { PARTICLE } from '../config/assets.js';
import { DENSITY } from '../view/density.js';
import { HEIGHT, PLAYER_COLORS, WIDTH, addText } from '../view/screen.js';

const FLOOR = 292;

/** The eyes in the podium's blocks: x and y on the screen. */
const PODIUM_EYES = [ [ 296, 228 ], [ 344, 228 ], [ 216, 252 ], [ 264, 252 ], [ 376, 268 ], [ 424, 268 ] ];

/** Paths of the flying guests around the window: size of the loop, speed and start. */
const FLIGHTS = [ { rx: 118, ry: 34, speed: 0.0011, phase: 0 }, { rx: 96, ry: 48, speed: -0.0014, phase: 2 }, { rx: 132, ry: 22, speed: 0.0009, phase: 4 } ];

export function ceremonyStage (scene)
{
    const has = (key) => scene.textures.exists(key);
    const state = { heroes: 0, crowned: false, time: 0, cheer: 0 };
    const updates = [];

    //  ---- Curtain ----

    if (has('show-curtain'))
    {
        const halves = [ -1, 1 ].map((side) => scene.add.image(side < 0 ? 0 : WIDTH, 0, 'show-curtain').setOrigin(side < 0 ? 0 : 1, 0).setFlipX(side > 0).setDepth(14));

        scene.time.delayedCall(120, () => playSfx(scene, 'curtain'));

        //  A strip stays visible on both sides
        halves.forEach((half, i) => scene.tweens.add({
            targets: half, x: i ? WIDTH + 316 : -316, delay: 120, duration: scene.cup ? 1500 : 800, ease: 'Cubic.easeInOut'
        }));
    }

    //  ---- The podium watches everybody ----

    const pupils = PODIUM_EYES.map(([ x, y ]) => ({ x, y, dot: scene.add.rectangle(x, y, 5, 5, 0x1c0a1c).setDepth(3) }));

    updates.push(() =>
    {
        const hero = heroes().at(-1);

        pupils.forEach(({ x, y, dot }, i) =>
        {
            //  The block under the newest hero looks up in pain, the others stare at it
            const a = hero ? Math.atan2(hero.y - 20 - y, hero.x - x) : state.time * 0.0016 + i;
            const shiver = hero && Math.abs(hero.x - x) < 40 ? Math.sin(state.time * 0.05 + i) * 0.7 : 0;

            dot.setPosition(Math.round(x + Math.cos(a) * 3 + shiver), Math.round(y + Math.sin(a) * 2.6));
        });
    });

    const heroes = () => scene.children.list.filter((child) => child.texture?.key === 'characters');

    //  ---- The giant eye ----

    let eye = null;

    if (has('show-eye'))
    {
        eye = scene.add.image(320, 124, 'show-eye', 0).setDepth(0.5).setVisible(false);
    }

    /** Plays through frames, with a time for each. */
    const show = (frames, step, done) => frames.forEach((frame, i) => scene.time.delayedCall(i * step, () =>
    {
        eye.setVisible(true).setFrame(frame);

        if (i === frames.length - 1)
        {
            done?.();
        }
    }));

    const peek = () => eye && show([ 0, 1, 2, 1, 0 ], 110, () => eye.setVisible(state.crowned));
    const stare = () =>
    {
        const next = Phaser.Utils.Array.GetRandom([ [ 3, 4, 4, 3 ], [ 3, 5, 5, 3 ], [ 2, 1, 0, 1, 2, 3 ], [ 4, 3, 5, 3 ] ]);

        show(next, next.length > 4 ? 60 : 420);
        scene.time.delayedCall(2600, stare);
    };

    //  ---- The master of ceremonies ----

    let herald = null;

    if (has('show-herald'))
    {
        herald = scene.add.image(-40, FLOOR + 14, 'show-herald', 0).setOrigin(0.5, 1).setDepth(5);
        scene.tweens.add({ targets: herald, x: 184, duration: 900, delay: 300 });
        updates.push(() => herald.setY(FLOOR + 14 - (herald.x < 183 ? Math.abs(Math.sin(state.time * 0.014)) * 5 : 0)));
    }

    const notes = scene.add.particles(0, 0, 'particles', {
        emitting: false, frame: PARTICLE.STAR, speed: { min: 30, max: 90 }, angle: { min: -70, max: -10 }, lifespan: 700, scale: { start: 1, end: 0.2 }
    }).setDepth(6);

    const toot = () =>
    {
        if (!herald)
        {
            return;
        }

        playSfx(scene, 'toot');
        herald.setFrame(1);
        notes.explode(7, herald.x + 21, herald.y - 32);
        scene.tweens.add({ targets: herald, scaleY: 1.08, duration: 70, yoyo: true, repeat: 2 });
        scene.time.delayedCall(650, () => herald.setFrame(0));
    };

    //  ---- Guests ----

    if (has('show-guests'))
    {
        const crowd = Array.from({ length: 17 }, (_, i) => ({
            seat: i * 27 + 24, kind: (i * 5 + Math.floor(i / 8)) % 8, beat: Phaser.Math.FloatBetween(0, 6),
            image: scene.add.image(i * 27 + 24, HEIGHT + 34, 'show-guests').setOrigin(0.5, 1).setDepth(12)
        }));

        updates.push(() => crowd.forEach(({ kind, beat, image }) =>
        {
            const wild = state.time < state.cheer;
            const hop = Math.abs(Math.sin(state.time * (wild ? 0.012 : 0.003) + beat)) * (wild ? 8 : 2);
            const arrive = Math.max(0, 1 - state.time / 1400) * 30;

            image.setY(Math.round(HEIGHT + 9 + arrive - hop)).setFrame(kind + (wild && Math.sin(state.time * 0.012 + beat) > 0 ? 8 : 0));
        }));
    }

    //  ---- Whoever came last gets a bath ----

    const bathe = (entry) =>
    {
        if (!entry || !has('show-tub'))
        {
            return;
        }

        const bather = scene.add.sprite(0, -7, `player${entry.character + 1}`, 25).setOrigin(0.5, 1);
        const tub = scene.add.image(0, 0, 'show-tub').setOrigin(0.5, 1);
        const group = scene.add.container(WIDTH + 40, FLOOR + 2, [ bather, tub ]).setDepth(5);

        playSfx(scene, 'bath');

        //  Only the part above the rim may be seen
        bather.setCrop(0, 0, 32 * DENSITY, 27 * DENSITY);
        scene.tweens.add({
            targets: group, x: 466, duration: 1100, ease: 'Cubic.easeOut',
            //  One line below the others, and ending before the menu's cursor
            onComplete: () => addText(scene, 460, FLOOR + 25, entry.name, { origin: [ 1, 0.5 ], color: PLAYER_COLORS[entry.character] }).setDepth(20)
        });

        const foam = scene.add.particles(0, 0, 'particles', {
            frame: PARTICLE.DUST, tint: 0xe4f4ff, emitting: false, speedY: { min: -30, max: -12 }, speedX: { min: -8, max: 8 },
            lifespan: 1400, scale: { start: 0.9, end: 0.2 }, alpha: { start: 0.9, end: 0 }
        }).setDepth(6);
        let next = 0;

        updates.push(() =>
        {
            tub.setFrame(Math.floor(state.time / 420) % 2);
            bather.setY(-7 + Math.round(Math.sin(state.time * 0.004) * 1.4));

            if (state.time > next)
            {
                next = state.time + 240;
                foam.emitParticleAt(group.x + Phaser.Math.Between(-18, 18), group.y - 28);
            }
        });
    };

    //  ---- The winner ----

    const flyIn = () =>
    {
        if (!has('show-flyers'))
        {
            return;
        }

        FLIGHTS.forEach(({ rx, ry, speed, phase }, kind) =>
        {
            const image = scene.add.image(0, 0, 'show-flyers', kind * 4);
            const born = state.time;

            updates.push(() =>
            {
                const a = state.time * speed + phase;
                const near = Math.sin(a);
                const far = 1 + Math.max(0, 1 - (state.time - born) / 1600) * 3;

                //  In front of the window on the way there, behind the winner on the way back
                image.setPosition(Math.round(320 + Math.cos(a) * rx * far), Math.round(112 + near * ry + Math.sin(state.time * 0.006 + phase) * 4))
                    .setDepth(near > 0 ? 7 : 0.8)
                    .setFlipX((Math.sin(a) > 0) === (speed > 0))
                    .setFrame(kind * 4 + Math.floor(state.time / 80 + kind) % 4);
            });
        });
    };

    const rain = () =>
    {
        if (has('show-treasure'))
        {
            scene.add.particles(0, -10, 'show-treasure', {
                frame: [ 0, 0, 0, 1, 2, 3 ], x: { min: 0, max: WIDTH }, speedY: { min: 50, max: 90 }, gravityY: 60,
                rotate: { start: 0, end: 360 }, lifespan: 4000, frequency: 70
            }).setDepth(13);
        }
    };

    const crown = () =>
    {
        state.crowned = true;
        state.cheer = Infinity;
        toot();
        flyIn();
        rain();
        scene.time.delayedCall(250, () => playSfx(scene, 'cheer'));
        scene.cameras.main.flash(250, 255, 230, 150);

        if (eye)
        {
            //  A moment later, so that it isn't lost in the fanfare
            scene.time.delayedCall(700, () =>
            {
                playSfx(scene, 'eye');
                show([ 0, 1, 2, 3 ], 130, () => scene.time.delayedCall(900, stare));
            });
        }

        scene.time.delayedCall(1900, () => bathe(scene.ranking[3]));
    };

    return (time, delta) =>
    {
        state.time += delta;

        const count = heroes().length;

        if (count > state.heroes)
        {
            state.heroes = count;

            if (scene.confetti.emitting)
            {
                crown();
            }
            else
            {
                state.cheer = state.time + 900;
                toot();
                peek();
            }
        }

        updates.forEach((update) => update());
    };
}
