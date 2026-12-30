/**
 * Loads everything, prepares the font and the animations, then hands over to the intro.
 *
 * 1. preload(): pictures and effects. The game waits for them.
 * 2. create(): all the music, more than half of the download. The game waits for it only for a while.
 *    Whatever is late goes on loading while the intro and the menu already run.
 *
 * The loading screen (src/loading) shows how far it is.
 */
import Phaser from 'phaser';
import { EVENT_TILE, FONTS, IMAGES, JINGLES, MUSIC, PLAYER_KEYS, SFX, SHEETS, powerupFrame } from '../config/assets.js';
import { INTRO_ASSETS } from '../intro/assets.js';
import { loading } from '../loading/LoadingScreen.js';
import { DENSITY, applyDensity } from '../view/density.js';
import { setupScreen } from '../view/screen.js';

/** The longest wait for music, in milliseconds. */
const MUSIC_WAIT = 12000;

export class BootScene extends Phaser.Scene
{
    constructor ()
    {
        //  A connection which hangs counts as failed after a minute
        super({ key: 'Boot', loader: { timeout: 60000, maxRetries: 2 } });
    }

    preload ()
    {
        setupScreen(this);
        this.load.setPath('assets/');

        const images = { ...IMAGES, ...FONTS, ...INTRO_ASSETS.images };
        const sheets = Object.entries(SHEETS).map(([ key, { file, w, h } ]) => [ key, { file, w: w * DENSITY, h: h * DENSITY } ]);
        const prefixed = (files, prefix) => Object.fromEntries(Object.entries(files).map(([ key, file ]) => [ `${prefix}-${key}`, file ]));
        const audio = { ...prefixed(SFX, 'sfx'), ...INTRO_ASSETS.audio };

        Object.entries(images).forEach(([ key, file ]) => this.load.image(key, file));
        [ ...sheets, ...Object.entries(INTRO_ASSETS.sheets) ].forEach(([ key, { file, w, h } ]) => this.load.spritesheet(key, file, { frameWidth: w, frameHeight: h }));
        Object.entries(audio).forEach(([ key, file ]) => this.load.audio(key, file));

        this.load.on(Phaser.Loader.Events.PROGRESS, this.reportImages, this);
        this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file) => console.warn(`Missing asset: ${file.src}`));
    }

    reportImages (value)
    {
        loading.report('images', value);
    }

    create ()
    {
        //  Nothing can be read without the font, so then the connection must be gone
        if (!this.textures.exists('font'))
        {
            loading.fail();

            return;
        }

        [ ...Object.keys(IMAGES), ...Object.keys(SHEETS) ].filter((key) => this.textures.exists(key)).forEach((key) => applyDensity(this.textures.get(key)));

        Object.keys(FONTS).forEach((key, i) =>
        {
            if (!this.textures.exists(key))
            {
                return;
            }

            const cell = 8 * DENSITY * (i + 1);

            this.cache.bitmapFont.add(key, Phaser.GameObjects.RetroFont.Parse(this, {
                image: key, width: cell, height: cell, charsPerRow: 16, chars: Phaser.GameObjects.RetroFont.TEXT_SET1
            }));
        });

        this.createAnimations();
        this.openGame();
    }

    async openGame ()
    {
        //  ?room=ABCD and #invite=... are invite links. ?scene=Menu skips the intro while developing
        const query = new URLSearchParams(location.search);
        const invited = query.has('room') || location.hash.includes('invite=');
        const wanted = invited ? 'Online' : query.get('scene');
        const direct = Boolean(this.scene.manager.keys[wanted]);

        if (direct && !invited)
        {
            await loading.finish({ instant: true });
            this.scene.start(wanted);
            loading.remove();

            return;
        }

        const music = this.loadAllMusic();

        //  With an invitation friends are waiting, so the music has to catch up later
        if (!direct)
        {
            await Promise.race([ music, new Promise((resolve) => setTimeout(resolve, MUSIC_WAIT)) ]);
        }

        await loading.finish({ instant: direct });

        //  This scene stays, unseen, until its loader is done
        this.scene.setVisible(false);
        this.scene.launch(direct ? wanted : 'Intro');
        loading.remove();

        await music;
        this.scene.stop();
    }

    /** Loads the music and the jingles under the keys which src/audio/sound.js looks for. */
    loadAllMusic ()
    {
        const { FILE_COMPLETE, FILE_PROGRESS, COMPLETE, PROGRESS } = Phaser.Loader.Events;
        const tracks = Object.entries({ ...MUSIC, ...JINGLES });
        const loaded = new Map();
        const report = (key, value) =>
        {
            loaded.set(key, value);
            loading.report('music', [ ...loaded.values() ].reduce((sum, part) => sum + part, 0) / tracks.length);
        };

        //  A track may take longer than a minute, because all of them share the connection
        this.load.xhr.timeout = 0;
        this.load.off(PROGRESS, this.reportImages, this);
        this.load.on(FILE_PROGRESS, (file, value) => report(file.key, value * 0.9));
        this.load.on(FILE_COMPLETE, (key) => report(key, 1));

        tracks.forEach(([ name, file ]) => this.load.audio(`music-${name}`, file));

        return new Promise((resolve) =>
        {
            this.load.once(COMPLETE, resolve);
            this.load.start();
        });
    }

    createAnimations ()
    {
        const add = (key, sheet, frames, frameRate, repeat = -1) =>
        {
            if (this.textures.exists(sheet))
            {
                this.anims.create({ key, frames: this.anims.generateFrameNumbers(sheet, { frames }), frameRate, repeat });
            }
        };
        const range = (first, count) => Array.from({ length: count }, (_, i) => first + i);

        PLAYER_KEYS.forEach((sheet, character) =>
        {
            [ 'down', 'up', 'side' ].forEach((facing, row) =>
            {
                add(`${sheet}-walk-${facing}`, sheet, range(row * 8, 6), 12);

                //  Mostly eyes open, with a quick blink
                add(`${sheet}-idle-${facing}`, sheet, [ ...Array(14).fill(row * 8 + 6), row * 8 + 7 ], 8);
            });

            add(`${sheet}-death`, sheet, range(24, 8), 10, 0);
            add(`${sheet}-win`, sheet, range(32, 4), 8);
            add(`ghost${character}`, 'ghosts', range(character * 6, 4), 6);
            add(`ghost${character}-boo`, 'ghosts', [ 4, 5, 4, 5, 4, 5 ].map((f) => character * 6 + f), 10, 0);
            add(`bomb${character}`, 'bombs', range(character * 4, 4), 8);
        });

        for (let tier = 1; tier <= 4; tier++)
        {
            [ 'centre', 'arm', 'tip' ].forEach((part, row) => add(`flame${tier}-${part}`, `flame${tier}`, range(row * 5, 5), 10, 0));
        }

        for (let kind = 0; kind < 16; kind++)
        {
            add(`powerup${kind}`, 'powerups', [ powerupFrame(kind), powerupFrame(kind) + 8 ], 4);
        }

        add('belt', 'tiles-events', range(EVENT_TILE.BELT_FIRST, 4), 8);
        add('danger', 'tiles-events', [ EVENT_TILE.DANGER_A, EVENT_TILE.DANGER_B ], 8);
        add('arrow', 'tiles-events', [ EVENT_TILE.ARROW_A, EVENT_TILE.ARROW_B ], 4);
        add('warp', 'tiles-events', [ EVENT_TILE.WARP_A, EVENT_TILE.WARP_B ], 4);
        add('turner', 'tiles-events', [ EVENT_TILE.TURNER_A, EVENT_TILE.TURNER_B ], 4);
        add('mine', 'mine', [ 0, 0, 0, 1 ], 4);
        add('knallermann', 'knallermann', range(0, 8), 12, 0);
        add('cursor', 'cursor', range(0, 4), 8);
        add('cup', 'cup', [ 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3 ], 10);
    }
}
