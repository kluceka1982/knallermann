/** The main menu: a winter night in layers, falling snow, the bouncing logo and the characters on parade. */
import Phaser from 'phaser';
import { playMusic, playSfx } from '../audio/sound.js';
import { PARTICLE, PLAYER_KEYS } from '../config/assets.js';
import { GAME_VERSION } from '../config/changelog.js';
import { closeConnection } from '../net/Connection.js';
import { MenuList } from '../ui/MenuList.js';
import { COLOR, HEIGHT, WIDTH, addImage, addSnow, addText, goTo, setupScreen } from '../view/screen.js';

const GROUND = 344;

export class MenuScene extends Phaser.Scene
{
    constructor ()
    {
        super('Menu');
    }

    create ()
    {
        setupScreen(this).fadeIn(300);
        playMusic(this, 'title');
        closeConnection();

        this.add.image(0, 0, 'bg-title').setOrigin(0);
        this.far = this.add.tileSprite(0, 0, WIDTH, HEIGHT, 'bg-menu-far').setOrigin(0);
        this.near = this.add.tileSprite(0, 0, WIDTH, HEIGHT, 'bg-menu-near').setOrigin(0).setDepth(2);

        addSnow(this, 1, 140);
        addSnow(this, 7, 140);
        this.createLogo();
        this.createParade();

        this.menu = new MenuList(this, [
            { label: 'QUICK MATCH', select: () => goTo(this, 'Setup', { mode: 'versus' }) },
            { label: 'TOURNAMENT', select: () => goTo(this, 'Entrants') },
            { label: 'PLAY ONLINE', select: () => goTo(this, 'Online') },
            { label: 'HIGH SCORES', select: () => goTo(this, 'Scores') },
            { label: 'DEN NEWS', select: () => goTo(this, 'News') },
            { label: 'SETTINGS', select: () => goTo(this, 'Settings') }
        ], { x: WIDTH / 2, y: 134, width: 190, rowHeight: 27 });

        addText(this, WIDTH - 6, 6, `V${GAME_VERSION}`, { origin: [ 1, 0 ], color: COLOR.dim }).setDepth(20);
        addImage(this, 8, 8, 'emblem')?.setOrigin(0).setDepth(20);
    }

    createLogo ()
    {
        const logo = this.add.image(WIDTH / 2, -60, 'logo').setDepth(20);

        this.sparks = this.add.particles(0, 0, 'particles', {
            emitting: false, frame: [ PARTICLE.SPARK, PARTICLE.EMBER, PARTICLE.STAR ],
            speed: { min: 60, max: 220 }, lifespan: { min: 300, max: 800 }, gravityY: 120, scale: { start: 1, end: 0.2 }
        }).setDepth(19);

        //  It drops in, lands with a bang, then sways
        this.tweens.add({
            targets: logo, y: 78, duration: 700, ease: 'Bounce.easeOut', delay: 200,
            onComplete: () => this.tweens.add({ targets: logo, y: 72, angle: { from: -1, to: 1 }, duration: 1800, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 })
        });
        this.time.delayedCall(460, () =>
        {
            playSfx(this, 'explode', { volume: 0.7 });
            this.sparks.explode(60, WIDTH / 2, 90);
            this.cameras.main.shake(200, 0.004);
        });
    }

    /** The four run along the bottom. Now and then somebody loses a bomb. */
    createParade ()
    {
        this.runners = PLAYER_KEYS.map((key, i) => this.add.sprite(-40 - i * 46, GROUND, key)
            .setOrigin(0.5, 34 / 40).setDepth(5).play(`${key}-walk-side`));

        this.time.addEvent({ delay: 2600, loop: true, callback: () => this.dropBomb() });
    }

    dropBomb ()
    {
        const visible = this.runners.filter((runner) => runner.x > 60 && runner.x < WIDTH - 60);

        if (visible.length === 0)
        {
            return;
        }

        const runner = Phaser.Utils.Array.GetRandom(visible);
        const character = this.runners.indexOf(runner);
        const bomb = this.add.sprite(runner.x - runner.direction * 16, GROUND - 9, 'bombs').setDepth(4).play(`bomb${character}`);

        this.time.delayedCall(1100, () =>
        {
            const flame = this.add.sprite(bomb.x, bomb.y, 'flame1').setDepth(6).setScale(2).play(`flame${character + 1}-centre`);

            flame.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => flame.destroy());
            this.sparks.explode(16, bomb.x, bomb.y);
            bomb.destroy();
        });
    }

    update (time, delta)
    {
        this.far.tilePositionX += delta * 0.006;
        this.near.tilePositionX += delta * 0.02;

        for (const runner of this.runners)
        {
            runner.direction ??= 1;
            runner.x += runner.direction * delta * 0.062;

            if (runner.x > WIDTH + 200 || runner.x < -200)
            {
                runner.direction *= -1;
                runner.setFlipX(runner.direction < 0);
            }
        }

        if (!this.leaving)
        {
            this.menu.update();
        }
    }
}
