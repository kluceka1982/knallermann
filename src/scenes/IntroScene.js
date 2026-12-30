import Phaser from 'phaser';
import { playSfx } from '../audio/sound.js';
import { PARTICLE } from '../config/assets.js';
import { PIXEL } from '../intro/assets.js';
import { drawBlastWipe } from '../intro/blastWipe.js';
import { drawSnow } from '../intro/snow.js';
import { bombFuse, drawAfterglow, drawFuse, logoFuse } from '../intro/fuse.js';
import { addText, setupScreen } from '../view/screen.js';

const WIDTH = 640;
const HEIGHT = 360;
const CENTER = WIDTH / 2;

/** The start screen, in virtual pixels and seconds. */
const BOMB = { x: CENTER, y: 212, burnTime: 0.8 };

/** The wolf's trail to the bomb: one more print after each step, then a rest. */
const TRAIL = { steps: 12, stepTime: 0.28, rest: 2.5 };

/** Where the parts of the logo sit. Sizes and distances are those of the Biostorm intro. */
const LOGO = {
    bread: { x: 224, y: 60 },
    controller: { x: 256, y: 136 },
    ring: { x: 320, y: 110, a: 104, b: 56 },
    cable: { x: 60, y: 172 },
    taglineY: 230,
    nameX: 255,
    nameY: 275,
    iconX: 177,
    iconY: 264
};

/** The course of the logo part, in seconds. The rhythm is the one of Biostorm. */
const TIME = {
    fadeIn: 0.5,
    fuseStart: 0.5,
    tagline: 1.3,
    bang: 2.6,
    letters: 2.7,
    howl: 3.4,
    end: 5.2
};

const WIPE_TIME = 0.6;

/** Presses this soon after a stage began don't count, so one press never skips two stages. */
const GRACE = 0.4;

/** A sound which the browser held back for longer than this would come too late. */
const LATEST_SOUND = 0.5;

const { Clamp } = Phaser.Math;
const backOut = Phaser.Math.Easing.Back.Out;

/**
 * Phil's GlowishCoding intro from Biostorm, told with a bomb, on a winter night in
 * the Winterwolf Den:
 *
 * 1. "Light the fuse": waits for a key, because browsers allow no sound before one.
 * 2. The cable of the controller is a fuse. It burns round the loaf, where a light
 *    circled in Biostorm, and the ping at the end comes with a bang.
 *    Far away a wolf answers.
 * 3. A blast wipes the screen, and the main menu starts.
 */
export class IntroScene extends Phaser.Scene
{
    constructor ()
    {
        super('Intro');
    }

    init ()
    {
        this.stage = 'start';       //  'start', 'burning', 'logo' or 'leaving'
        this.stageTime = 0;            //  seconds in this stage
        this.nightTime = 0;         //  seconds since the intro began
        this.wipe = null;           //  { x, y, t, seconds, done } while a blast runs
        this.waitingSounds = [];
        this.played = new Set();
        this.padWasDown = true;     //  a button held since before the intro doesn't count
    }

    create ()
    {
        setupScreen(this);
        this.cameras.main.setBackgroundColor(0x000000);

        this.night = this.addFine(0, 0, 'intro-night').setOrigin(0).setDepth(-2);
        this.aurora = this.add.tileSprite(0, 0, WIDTH, 120, 'intro-aurora').setTileScale(PIXEL).setOrigin(0).setDepth(-2);

        this.createStart();
        this.createLogo();
        this.snow = this.add.graphics();

        this.sparkImage = this.add.sprite(0, 0, 'intro-spark', 0).setScale(PIXEL).setDepth(6).setVisible(false);
        this.createParticles();
        //  Larger than the screen, so that no edge shows while the camera shakes
        this.flash = this.add.rectangle(-48, -48, WIDTH + 96, HEIGHT + 96, 0xffe9b0).setOrigin(0).setDepth(9).setAlpha(0);
        this.wipeGraphics = this.add.graphics().setDepth(10);

        this.input.on(Phaser.Input.Events.POINTER_DOWN, this.press, this);
        this.input.keyboard?.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, (event) =>
        {
            if (!event.repeat)
            {
                this.press();
            }
        });
    }

    /** A picture with fine pixels. Phil's own logo has none, so it stays as it is. */
    addFine (x, y, key)
    {
        return this.add.image(x, y, key).setScale(PIXEL);
    }

    createStart ()
    {
        const heading = 'LIGHT THE FUSE';
        const headingY = 40;
        const text = (y, value, size, color) => addText(this, CENTER, y, value, { size, color, origin: [ 0.5, 0 ], shadow: false });

        this.startHalo = this.addFine(BOMB.x, BOMB.y, 'intro-halo').setTint(0xff8a2a);
        this.startGraphics = this.add.graphics();
        this.bomb = this.addFine(BOMB.x, BOMB.y, 'intro-bomb');

        //  The heading flickers in two colours, like the one in Biostorm
        this.ghostLeft = text(headingY, heading, 2, 0xd8431c);
        this.ghostRight = text(headingY, heading, 2, 0x5a9ad8);
        this.heading = text(headingY, heading, 2, 0xffffff);
        this.prompt = text(290, 'PRESS ANY KEY OR BUTTON', 1, 0xffd03a).setDropShadow(1, 1, 0x0a1230, 1);
        this.hint = text(308, 'SOUND ON!', 1, 0xa8dcf8).setDropShadow(1, 1, 0x0a1230, 1);

        this.startFuse = bombFuse(BOMB.x, BOMB.y - 33);

        this.paws = Array.from({ length: TRAIL.steps }, (_, i) => this.addFine(
            BOMB.x - 40 - (TRAIL.steps - i) * 15, BOMB.y + 62 - i * 2 + (i % 2) * 8, 'intro-paw'
        ).setTint(0x14244c).setAngle(90));

        this.startParts = this.add.container(0, 0, [
            this.addFine(0, 0, 'intro-den').setOrigin(0), ...this.paws, this.startHalo, this.startGraphics, this.bomb,
            this.ghostLeft, this.ghostRight, this.heading, this.prompt, this.hint
        ]);
    }

    createLogo ()
    {
        const { bread, controller, ring } = LOGO;

        this.logoHalo = this.addFine(CENTER, ring.y + 6, 'intro-halo').setTint(0xc2602a);
        this.logoGraphics = this.add.graphics();
        this.bread = this.add.image(bread.x, bread.y, 'intro-bread').setOrigin(0);
        this.breadFlash = this.add.image(bread.x, bread.y, 'intro-bread').setOrigin(0)
            .setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        this.controller = this.add.image(controller.x, controller.y, 'intro-controller').setOrigin(0);
        this.tagline = this.add.image(CENTER, LOGO.taglineY, 'intro-tagline').setOrigin(0.5, 0);
        this.icon = this.add.image(LOGO.iconX, LOGO.iconY, 'intro-glowish').setOrigin(0);

        //  One picture per letter, so that they can jump up one after the other
        const name = this.textures.get('intro-name').getSourceImage();

        this.letters = Array.from({ length: Math.floor(name.width / 16) }, (_, i) =>
            this.add.image(LOGO.nameX, LOGO.nameY, 'intro-name').setOrigin(0).setCrop(i * 16, 0, 16, name.height));

        this.logoFuse = logoFuse(ring, LOGO.cable);

        //  The spark passes behind the controller, as the light did
        this.logoParts = this.add.container(0, 0, [
            this.logoHalo, this.logoGraphics, this.bread, this.breadFlash, this.tagline, this.icon, ...this.letters
        ]).setVisible(false);
        this.controller.setDepth(7).setVisible(false);
    }

    createParticles ()
    {
        //  8 units each, however fine the sheet is
        const idle = { emitting: false, scale: 8 / this.textures.getFrame('particles', PARTICLE.SPARK).width };

        this.embers = this.add.particles(0, 0, 'particles', {
            ...idle,
            frame: [ PARTICLE.SPARK, PARTICLE.EMBER ],
            speed: { min: 15, max: 80 },
            gravityY: 140,
            lifespan: { min: 200, max: 600 }
        }).setDepth(5);

        this.smoke = this.add.particles(0, 0, 'particles', {
            ...idle,
            frame: PARTICLE.SMOKE,
            speedX: { min: -8, max: 8 },
            speedY: { min: -30, max: -12 },
            alpha: { start: 0.5, end: 0 },
            lifespan: { min: 500, max: 1100 }
        }).setDepth(4);

        this.crumbs = this.add.particles(0, 0, 'particles', {
            ...idle,
            frame: [ PARTICLE.DEBRIS_A, PARTICLE.DEBRIS_B ],
            tint: [ 0xf0b060, 0xc2702a, 0x8a4a1c, 0xffe0a0 ],
            speed: { min: 80, max: 290 },
            angle: { min: 200, max: 340 },
            gravityY: 420,
            lifespan: 1800
        }).setDepth(8);
    }

    update (time, delta)
    {
        //  After a hitch (or in a tab which was hidden) go on, don't jump
        const seconds = Math.min(delta, 50) / 1000;

        this.stageTime += seconds;
        this.updateNight(seconds);
        this.readGamepads();
        this.playWaitingSounds(seconds);

        if (this.stage === 'start' || this.stage === 'burning')
        {
            this.updateStart();
        }
        else if (this.stage === 'logo')
        {
            this.updateLogo();
        }

        this.flash.setAlpha(Math.max(0, this.flash.alpha - seconds * 2.5));
        this.updateWipe(seconds);
    }

    /** Snow and northern lights run through all stages. Behind the logo they are dimmer. */
    updateNight (seconds)
    {
        const logo = this.stage === 'logo';
        const visible = logo ? Clamp(this.stageTime / TIME.fadeIn, 0, 1) : 1;

        this.nightTime += seconds;
        this.aurora.tilePositionX = Math.floor(this.nightTime * 5 / PIXEL);
        this.aurora.setAlpha(visible * (logo ? 0.3 : 0.65 + Math.sin(this.nightTime * 0.9) * 0.2));
        this.night.setAlpha(visible * (logo ? 0.6 : 1));

        //  Never in front of the logo
        this.snow.setDepth(logo ? -1 : 3);
        drawSnow(this.snow.clear().setAlpha(visible * (logo ? 0.6 : 1)), WIDTH, HEIGHT, this.nightTime);
    }

    // ----------------------------------------------------------------- input

    /** Any key, click, tap or button. */
    press ()
    {
        if (this.wipe || this.stageTime < GRACE)
        {
            return;
        }

        if (this.stage === 'start')
        {
            this.enter('burning');
            this.playSound('intro-ignite');
        }
        else if (this.stage === 'logo')
        {
            this.leave();
        }
    }

    readGamepads ()
    {
        const pads = navigator.getGamepads?.() ?? [];
        const down = [ ...pads ].some((pad) => pad?.buttons.some((button) => button.pressed));

        if (down && !this.padWasDown)
        {
            this.press();
        }

        this.padWasDown = down;
    }

    enter (stage)
    {
        this.stage = stage;
        this.stageTime = 0;
    }

    // ---------------------------------------------------------------- stages

    updateStart ()
    {
        const t = this.stageTime;
        const burning = this.stage === 'burning';
        const progress = burning ? Clamp(t / BOMB.burnTime, 0, 1) : 0;
        const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
        const graphics = this.startGraphics.clear();

        this.startHalo.setAlpha(burning ? 0.25 + progress * 0.55 : 0.12 + pulse * 0.12);
        this.showTrail(t);

        const jitter = Math.sin(t * 7) > 0.96 ? 3 : 1;

        this.ghostLeft.x = CENTER - jitter;
        this.ghostRight.x = CENTER + jitter;
        this.prompt.setVisible(!burning && t % 1 < 0.7);
        this.hint.setVisible(!burning);

        //  The bomb trembles more and more
        const tremble = burning ? Math.round(Math.sin(t * 70) * progress * 2) : 0;

        this.bomb.setPosition(BOMB.x + tremble, BOMB.y);

        const burnt = Math.floor(progress * this.startFuse.length);

        drawFuse(graphics, this.startFuse, burnt, 38);

        if (burning && !this.wipe)
        {
            this.moveSpark(this.startFuse[Math.min(burnt, this.startFuse.length - 1)]);

            if (progress === 1)
            {
                this.bang(24, BOMB.x, BOMB.y, this.embers);
                this.startWipe(BOMB.x, BOMB.y, () =>
                {
                    this.startParts.setVisible(false);
                    this.logoParts.setVisible(true);
                    this.controller.setVisible(true);
                    this.enter('logo');
                    this.updateLogo();
                });
            }
        }
    }

    /** Paw prints lead to the bomb, step by step. */
    showTrail (t)
    {
        const round = TRAIL.steps * TRAIL.stepTime + TRAIL.rest;
        const steps = Math.floor(t % round / TRAIL.stepTime);

        this.paws.forEach((paw, i) => paw.setVisible(this.stage === 'burning' || i <= steps));
    }

    updateLogo ()
    {
        const t = this.stageTime;
        const visible = Clamp(t / TIME.fadeIn, 0, 1);
        const sinceBang = t - TIME.bang;
        const heat = sinceBang > 0 ? Math.max(0, 1 - sinceBang / 0.9) : 0;
        const graphics = this.logoGraphics.clear().setAlpha(visible);

        this.logoHalo.setAlpha(visible * (0.3 + heat * 0.5));
        this.controller.setAlpha(visible);

        //  The fuse burns round the loaf
        if (sinceBang < 0)
        {
            const progress = Clamp((t - TIME.fuseStart) / (TIME.bang - TIME.fuseStart), 0, 1);
            const burnt = Math.floor(progress * this.logoFuse.length);

            drawFuse(graphics, this.logoFuse, burnt);

            if (progress > 0)
            {
                this.once('intro-fuse');
                this.moveSpark(this.logoFuse[Math.min(burnt, this.logoFuse.length - 1)]);
            }
        }
        else if (this.once('intro-ping'))
        {
            this.sparkImage.setVisible(false);
            this.playSound('intro-bang', { volume: 0.7 });
            this.bang(46, CENTER, LOGO.ring.y, this.crumbs);
        }

        if (heat > 0)
        {
            drawAfterglow(graphics, this.logoFuse, heat);
        }

        //  The loaf hops, and the controller rumbles
        const hop = sinceBang > 0 && sinceBang < 0.45 ? Math.round(Math.sin(sinceBang / 0.45 * Math.PI) * 16) : 0;
        const rumble = heat > 0.4 ? Math.round(Math.sin(t * 90)) : 0;

        this.bread.setAlpha(visible).y = LOGO.bread.y - hop;
        this.breadFlash.setAlpha(heat * 0.6).y = LOGO.bread.y - hop;
        this.controller.x = LOGO.controller.x + rumble;

        //  The lettering
        this.tagline.setAlpha(Clamp((t - TIME.tagline) / 0.6, 0, 1));
        this.jumpIn(this.icon, LOGO.iconY, t - TIME.letters);
        this.letters.forEach((letter, i) => this.jumpIn(letter, LOGO.nameY, t - TIME.letters - 0.12 - i * 0.045));

        if (t >= TIME.howl)
        {
            this.once('intro-howl');
        }

        if (t >= TIME.end)
        {
            this.leave();
        }
    }

    /** Lets a part of the logo jump up from below to its place. */
    jumpIn (image, y, t)
    {
        image.setVisible(t > 0);
        image.y = Math.round(y + (1 - backOut(Clamp(t / 0.35, 0, 1), 2.2)) * 60);
    }

    leave ()
    {
        if (this.wipe)
        {
            return;
        }

        this.sound.stopByKey('intro-fuse');
        this.sparkImage.setVisible(false);
        this.playSound('intro-bang');
        this.startWipe(CENTER, LOGO.ring.y, () =>
        {
            this.enter('leaving');
            this.scene.start('Menu');
        });
    }

    // --------------------------------------------------------------- effects

    moveSpark ({ x, y })
    {
        this.sparkImage.setVisible(true).setPosition(x, y).setFrame(Math.floor(this.stageTime * 20) % 4);
        this.embers.emitParticleAt(x, y, 1);

        if (Math.random() < 0.25)
        {
            this.smoke.emitParticleAt(x, y - 2, 1);
        }
    }

    bang (count, x, y, emitter)
    {
        this.cameras.main.shake(260, 0.003);
        emitter.explode(count, x, y);
        this.flash.setAlpha(0.45);
    }

    startWipe (x, y, done)
    {
        if (this.stage === 'burning')
        {
            this.sparkImage.setVisible(false);
            this.playSound('intro-bang');
        }

        this.wipe = { x, y, t: 0, done };
    }

    updateWipe (seconds)
    {
        if (!this.wipe)
        {
            return;
        }

        const { x, y, done } = this.wipe;

        this.wipe.t += seconds / WIPE_TIME;
        this.wipeGraphics.clear();
        drawBlastWipe(this.wipeGraphics, WIDTH, HEIGHT, x, y, this.wipe.t);

        if (this.wipe.t >= 1)
        {
            if (this.stage !== 'logo')
            {
                this.wipeGraphics.clear();
            }

            this.wipe = null;
            done();
        }
    }

    // ----------------------------------------------------------------- sound

    /** Plays a sound the first time only. Returns true that time. */
    once (key)
    {
        if (this.played.has(key))
        {
            return false;
        }

        this.played.add(key);
        this.playSound(key);

        return true;
    }

    /** The key which starts the intro also unlocks the sound, but a moment later. */
    playSound (key, config)
    {
        this.waitingSounds.push({ key, config, age: 0 });
        this.playWaitingSounds(0);
    }

    playWaitingSounds (seconds)
    {
        this.waitingSounds = this.waitingSounds.filter((sound) =>
        {
            if (!this.sound.locked)
            {
                playSfx(this, sound.key, sound.config);

                return false;
            }

            sound.age += seconds;

            return sound.age < LATEST_SOUND;
        });
    }
}
