/**
 * Shader effects. They hook in from outside and only look at the game, so the
 * simulation and online matches never notice them. Without WebGL only the show of the
 * award ceremony (stage.js) and the life in the menu (menu-life.js) run.
 */
import Phaser from 'phaser';
import { settings } from '../settings.js';
import { ceremonyFx } from './ceremony.js';
import { matchFx } from './match.js';
import { menuFx } from './menu.js';
import { menuLife } from './menu-life.js';
import { registerNodes } from './Screen.js';
import { ceremonyStage } from './stage.js';

/** Each function runs when its scene has been created, and may return an update(time, delta). */
const SCENES = { Menu: menuFx, Match: matchFx, Ceremony: ceremonyFx };

/** Runs start(scene) each time the scene has been created. Shaders can be switched off, the show can't. */
function hook (game, key, start, shader = true)
{
    const scene = game.scene.getScene(key);

    scene?.events.on(Phaser.Scenes.Events.CREATE, () =>
    {
        if (shader && settings.effects === false)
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
        hook(game, 'Ceremony', ceremonyStage, false);
        hook(game, 'Menu', menuLife, false);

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
