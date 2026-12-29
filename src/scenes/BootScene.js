/** Loads everything, prepares the font and the animations, then hands over to the intro. */
import Phaser from 'phaser';
import { EVENT_TILE, IMAGES, MUSIC, PLAYER_KEYS, SFX, SHEETS, powerupFrame } from '../config/assets.js';
import { INTRO_ASSETS } from '../intro/assets.js';
import { setupScreen } from '../view/screen.js';

export class BootScene extends Phaser.Scene
{
    constructor ()
    {
        super('Boot');
    }

    preload ()
    {
        setupScreen(this);
        this.showProgress();
        this.load.setPath('assets/');

        const images = { ...IMAGES, ...INTRO_ASSETS.images };
        const sheets = { ...SHEETS, ...INTRO_ASSETS.sheets };
        const prefixed = (files, prefix) => Object.fromEntries(Object.entries(files).map(([ key, file ]) => [ `${prefix}-${key}`, file ]));
        const audio = { ...prefixed({ title: MUSIC.title }, 'music'), ...prefixed(SFX, 'sfx'), ...INTRO_ASSETS.audio };

        Object.entries(images).forEach(([ key, file ]) => this.load.image(key, file));
        Object.entries(sheets).forEach(([ key, { file, w, h } ]) => this.load.spritesheet(key, file, { frameWidth: w, frameHeight: h }));
        Object.entries(audio).forEach(([ key, file ]) => this.load.audio(key, file));

        this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file) => console.warn(`Missing asset: ${file.src}`));
    }

    showProgress ()
    {
        const bar = this.add.graphics();

        this.load.on(Phaser.Loader.Events.PROGRESS, (value) =>
        {
            bar.clear().fillStyle(0x2a2548).fillRect(220, 174, 200, 12).fillStyle(0xffd23f).fillRect(222, 176, 196 * value, 8);
        });
    }

    create ()
    {
        this.cache.bitmapFont.add('font', Phaser.GameObjects.RetroFont.Parse(this, {
            image: 'font', width: 8, height: 8, charsPerRow: 16, chars: Phaser.GameObjects.RetroFont.TEXT_SET1
        }));

        this.createAnimations();

        //  ?room=ABCD and #invite=... are invite links. ?scene=Menu skips the intro while developing
        const query = new URLSearchParams(location.search);
        const wanted = query.has('room') || location.hash.includes('invite=') ? 'Online' : query.get('scene');

        this.scene.start(this.scene.manager.keys[wanted] ? wanted : 'Intro');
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
