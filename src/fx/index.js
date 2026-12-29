/**
 * Shader effects. They hook in from outside and only look at the game, so the
 * simulation and online matches never notice them. Without WebGL nothing happens.
 */
import Phaser from 'phaser';
import { settings } from '../settings.js';
import { ceremonyFx } from './ceremony.js';
import { matchFx } from './match.js';
import { menuFx } from './menu.js';
import { registerNodes } from './Screen.js';

/** Each function runs when its scene has been created, and may return an update(time, delta). */
const SCENES = { Menu: menuFx, Match: matchFx, Ceremony: ceremonyFx };

function hook (game, key, start)
{
    const scene = game.scene.getScene(key);

    scene?.events.on(Phaser.Scenes.Events.CREATE, () =>
    {
        if (settings.effects === false)
        {
            return;
        }

        const update = start(scene);

        scene.events.on(Phaser.Scenes.Events.POST_UPDATE, update);
        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, update));
    });
}

export function installFx (game)
{
    const start = () =>
    {
        if (game.renderer.type === Phaser.WEBGL)
        {
            registerNodes(game);
            Object.entries(SCENES).forEach(([ key, begin ]) => hook(game, key, begin));
        }
    };

    if (game.isRunning)
    {
        start();
    }
    else
    {
        game.events.once(Phaser.Core.Events.READY, start);
    }
}
