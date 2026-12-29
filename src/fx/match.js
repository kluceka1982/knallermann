/** The match: every flame lights the arena, blasts bend the air, and the floor comes alive. */
import Phaser from 'phaser';
import { ARENAS } from '../config/assets.js';
import { CELL, COLS, ROWS } from '../sim/constants.js';
import { FEATURE, LEVELS } from '../sim/levels.js';
import { ARENA_H, ARENA_W, ARENA_X, ARENA_Y, DEPTH, TILE_SIZE, px, py } from '../view/layout.js';
import { PLAYER_COLORS } from '../view/screen.js';
import { FLOOR } from './shaders.js';
import { Screen, addShader, flicker } from './Screen.js';

/** For each arena the light which is always there, and the colour of the lamps in the corners. */
const MOODS = {
    garden: { ambient: [ 0.80, 0.86, 0.96 ], lamp: [ 1, 0.66, 0.28 ] },
    ice: { ambient: [ 0.82, 0.88, 0.98 ], lamp: [ 0.5, 0.75, 1 ] },
    factory: { ambient: [ 0.82, 0.80, 0.90 ], lamp: [ 1, 0.4, 0.25 ] },
    desert: { ambient: [ 0.90, 0.84, 0.80 ], lamp: [ 0.4, 0.9, 0.85 ] },
    candy: { ambient: [ 0.90, 0.84, 0.92 ], lamp: [ 1, 0.55, 0.8 ] },
    space: { ambient: [ 0.80, 0.84, 1 ], lamp: [ 0.35, 0.95, 0.7 ] }
};

const FIRE = [ [ 1, 0.58, 0.22 ], [ 1, 0.62, 0.3 ], [ 0.95, 0.5, 0.7 ], [ 0.75, 0.55, 1 ] ];
const WHITE = [ 1, 1, 1 ];
const GLOW = PLAYER_COLORS.map((color) => Phaser.Display.Color.IntegerToColor(color)).map((c) => [ c.redGL, c.greenGL, c.blueGL ]);

export function matchFx (scene)
{
    const screen = new Screen(scene, { area: [ ARENA_X, ARENA_Y, ARENA_X + ARENA_W, ARENA_Y + ARENA_H ], bloom: 0.08, vignette: 0.45 });
    let mood = MOODS.garden;
    let arena = 0;
    let round = -1;
    let decor = [];
    let flash = 0;

    addShader(scene, 'KnallFloor', FLOOR, {
        x: ARENA_X + TILE_SIZE, y: ARENA_Y + TILE_SIZE, width: ARENA_W - TILE_SIZE * 2, height: ARENA_H - TILE_SIZE * 2, depth: DEPTH.FEATURE + 0.5
    }, () => ({ uMood: arena })).setBlendMode(Phaser.BlendModes.ADD);

    /** Scatters things over the floor. The same level always looks the same. */
    const build = (match) =>
    {
        const { level } = match.options;
        const name = LEVELS[level].arena;

        arena = Math.max(0, ARENAS.indexOf(name));
        mood = MOODS[name] ?? MOODS.garden;
        decor.forEach((image) => image.destroy());
        decor = [];

        if (!scene.textures.exists('tiles-decor'))
        {
            return;
        }

        for (let i = 0; i < COLS * ROWS; i++)
        {
            const x = i % COLS;
            const y = Math.floor(i / COLS);
            const roll = Math.abs(Math.sin(i * 12.9898 + level * 78.233) * 43758.5453) % 1;

            if (match.cells[i] !== CELL.HARD && match.features[i] === FEATURE.NONE && roll < 0.2)
            {
                decor.push(scene.add.image(px(x), py(y), 'tiles-decor', arena * 4 + Math.floor(roll * 20)).setDepth(DEPTH.FLOOR + 0.5).setFlipX(roll * 100 % 1 > 0.5));
            }
        }
    };

    //  Listens to the same events as the sounds and particles
    const { effects } = scene;
    const play = effects.play;

    effects.play = (match, events) =>
    {
        play.call(effects, match, events);

        for (const { type, x, y, tier = 0, side } of events)
        {
            if (type === 'explode')
            {
                screen.wave(px(x), py(y), 40 + tier * 22, 2 + tier * 1.4, 300 + tier * 50);
            }
            else if (type === 'knallermann')
            {
                screen.wave(px(side === 0 ? 4 : 12), py(6), 460, 11, 900);
                flash = 1;
            }
            else if (type === 'boo' || type === 'revive')
            {
                screen.wave(px(x), py(y), 50, 2.5, 400);
            }
        }
    };

    return (time, delta) =>
    {
        const { series } = scene.driver;
        const { match } = series;

        if (series.round !== round)
        {
            round = series.round;
            build(match);
        }

        //  Tables and menus stay bright
        const calm = scene.pauseMenu || scene.table;
        const lit = 1 - scene.arena.darkness;

        flash = Math.max(0, flash - delta / 900);
        screen.bloom = calm ? 0 : 0.08;
        screen.ambient = calm ? WHITE : mood.ambient;
        screen.begin(scene.driver.paused ? 0 : delta);

        if (calm)
        {
            return;
        }

        if (flash > 0)
        {
            screen.light(px(8), py(6), 420, [ 1, 0.7, 0.4 ], flash);
        }

        [ [ 0, 0 ], [ COLS - 1, 0 ], [ 0, ROWS - 1 ], [ COLS - 1, ROWS - 1 ] ].forEach(([ x, y ], i) =>
            screen.light(px(x), py(y), 74 * flicker(time, i), mood.lamp, 0.5 * lit));

        match.players.forEach((player) =>
        {
            if (player.state === 'alive')
            {
                screen.light(px(player.x), py(player.y), player.star ? 70 : 42, GLOW[player.character], player.star ? 0.6 : 0.2);
            }
        });

        //  Mines stay secret, so they get no light
        match.bombs.forEach((bomb) =>
        {
            if (!bomb.mine)
            {
                screen.light(px(bomb.x), py(bomb.y), 34, [ 1, 0.55, 0.2 ], 0.3 + 0.15 * Math.sin(time * 0.02 + bomb.id));
            }
        });

        //  Every other tile is enough, because the lights overlap
        match.flames.forEach((flame) =>
        {
            if ((flame.x + flame.y) % 2 === 0)
            {
                screen.light(px(flame.x), py(flame.y), 62, FIRE[Math.max(0, Math.min(3, flame.tier - 1))], 0.6 * Math.min(1, flame.t / 14));
            }
        });
    };
}
