/** Light for the ceremony: fireplaces, chandeliers, beams from the roof, and rays behind the winner. */
import Phaser from 'phaser';
import { PARTICLE } from '../config/assets.js';
import { BEAMS, RAYS } from './shaders.js';
import { Screen, addShader, flicker } from './Screen.js';

const HEARTHS = [ 76, 564 ];
const CHANDELIERS = [ 92, 548 ];

export function ceremonyFx (scene)
{
    const screen = new Screen(scene, { ambient: [ 0.80, 0.78, 0.88 ], glowArea: [ 0, 0, 0, 0 ], vignette: 0.6 });
    let power = 0;
    let next = 0;

    //  Behind the podium. They swing around until the winner stands on it
    addShader(scene, 'KnallBeams', BEAMS, { depth: 1 }, () => ({ uPower: power })).setBlendMode(Phaser.BlendModes.ADD);

    addShader(scene, 'KnallRays', RAYS, { x: 320 - 230, y: 124 - 190, width: 460, height: 380, depth: 0.6 }, () => ({ uPower: power })).setBlendMode(Phaser.BlendModes.ADD);

    const embers = scene.add.particles(0, 0, 'particles', {
        frame: [ PARTICLE.SPARK, PARTICLE.EMBER ], emitting: false, speedY: { min: -40, max: -16 }, speedX: { min: -7, max: 7 },
        lifespan: { min: 500, max: 1100 }, scale: { start: 0.5, end: 0.12 }
    }).setDepth(1);

    return (time, delta) =>
    {
        power = Phaser.Math.Clamp(power + (scene.confetti.emitting ? delta / 700 : 0), 0, 1);
        screen.begin(delta);

        HEARTHS.forEach((x, i) =>
        {
            screen.light(x, 246, 150 * flicker(time, i * 3), [ 1, 0.52, 0.2 ], 0.7 * flicker(time, i + 5));
        });

        //  Chandeliers, then the window: cool by night, amber while the eye looks in
        CHANDELIERS.forEach((x, i) => screen.light(x, 70, 90 * flicker(time, i + 2), [ 1, 0.75, 0.4 ], 0.4));
        screen.light(320, 120, 100, power > 0.5 ? [ 1, 0.6, 0.2 ] : [ 0.3, 0.7, 0.8 ], 0.3);
        screen.light(320, 190, 150, [ 1, 0.85, 0.6 ], 0.2 + power * 0.35);

        if (time > next)
        {
            next = time + 90;
            embers.emitParticleAt(Phaser.Utils.Array.GetRandom(HEARTHS) + Phaser.Math.Between(-10, 10), 244);
        }
    };
}
