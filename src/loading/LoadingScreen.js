/**
 * The loading screen. It covers the page from the first moment until the first
 * scene starts, and knows nothing about Phaser. Others tell it how far they are:
 *
 *   loading.report('images', 0.5)   half of the pictures and effects are here
 *   await loading.finish()          the pack goes into the den, then the screen is black
 *   loading.remove()                uncovers the game
 *
 * An error in here never stops the game from starting.
 */
import { PACK_LENGTH, Painter } from './painter.js';
import { FAILED, STATUS, TIPS } from './texts.js';

/** How much of the way each part is worth. Together 1. */
const SHARE = { code: 0.1, images: 0.35, music: 0.55 };

const TIME = {
    shortest: 1.8,      //  seconds for the whole way, so that a quick start doesn't only flicker
    code: 2.5,          //  nobody reports how much of the code is here, so its part is a guess
    tip: 6,
    iris: 0.5,
    fade: 250           //  milliseconds
};

/** How fast the pack goes in at the end, in pixels per second. */
const HURRY = 255;

class LoadingScreen
{
    constructor ()
    {
        this.parts = { code: 0, images: 0, music: 0 };
        this.time = 0;
        this.shown = 0;         //  the progress on screen, which follows the real one
        this.beyond = 0;
        this.iris = 1;
        this.failed = false;
        this.finished = null;   //  resolves the promise of finish()
        this.firstTip = Math.floor(Math.random() * TIPS.length);
    }

    show ()
    {
        this.cover = document.createElement('div');
        this.cover.id = 'loading';
        this.cover.setAttribute('role', 'progressbar');
        this.cover.setAttribute('aria-label', 'Loading KNALLERMANN');

        const canvas = document.createElement('canvas');

        this.cover.append(canvas);
        document.body.append(this.cover);

        this.painter = new Painter(canvas);
        this.last = performance.now();
        requestAnimationFrame(this.frame);
    }

    /** @param {'code'|'images'|'music'} part  @param {number} value 0 to 1 */
    report (part, value)
    {
        this.parts[part] = Math.max(this.parts[part], Math.min(1, value));
    }

    /** Brings the pack home. The promise resolves when the screen is black, or at once with `instant`. */
    finish ({ instant = false } = {})
    {
        Object.keys(this.parts).forEach((part) => this.report(part, 1));

        if (instant || !this.cover || this.broken)
        {
            return Promise.resolve();
        }

        return new Promise((resolve) => (this.finished = resolve));
    }

    remove ()
    {
        const { cover } = this;

        this.cover = null;

        if (cover)
        {
            cover.style.transition = `opacity ${TIME.fade}ms`;
            cover.style.opacity = 0;
            setTimeout(() => cover.remove(), TIME.fade);
        }
    }

    /** Something the game can't do without is missing. Any key or button loads the page again. */
    fail ()
    {
        if (this.failed)
        {
            return;
        }

        this.failed = true;
        [ 'keydown', 'pointerdown' ].forEach((type) => window.addEventListener(type, () => location.reload(), { once: true }));

        //  Without the pixel font the message comes in a plain one
        if (this.cover && !this.painter?.pictures.font)
        {
            const message = document.createElement('p');

            message.textContent = FAILED.join('. ');
            this.cover.append(message);
        }
    }

    frame = (now) =>
    {
        if (!this.cover)
        {
            return;
        }

        //  The first time stamp can lie before show()
        const seconds = Math.max(0, Math.min(0.1, (now - this.last) / 1000));

        this.last = now;
        this.time += seconds;

        try
        {
            this.advance(seconds);
            this.paint();
        }
        catch (error)
        {
            console.warn('Loading screen:', error);
            this.broken = true;
            this.finished?.();

            return;
        }

        requestAnimationFrame(this.frame);
    };

    advance (seconds)
    {
        if (this.failed)
        {
            if ([ ...(navigator.getGamepads?.() ?? []) ].some((pad) => pad?.buttons.some((button) => button.pressed)))
            {
                location.reload();
            }

            return;
        }

        this.report('code', 0.9 * (1 - Math.exp(-this.time / TIME.code)));

        const real = Object.entries(SHARE).reduce((sum, [ part, share ]) => sum + share * this.parts[part], 0);
        const target = real > 0.999 ? 1 : real;
        const speed = Math.min(1 / TIME.shortest, Math.max(0.15, (target - this.shown) * 5));

        this.walking = target - this.shown > 0.002;
        this.shown = Math.min(target, this.shown + speed * seconds);

        if (!this.finished || this.shown < 1)
        {
            return;
        }

        if (this.beyond < PACK_LENGTH)
        {
            this.beyond += HURRY * seconds;
        }
        else if (this.iris > 0)
        {
            this.iris = Math.max(0, this.iris - seconds / TIME.iris);
        }
        else
        {
            this.finished();
        }
    }

    paint ()
    {
        const tip = this.firstTip + Math.floor(this.time / TIME.tip);

        this.cover.setAttribute('aria-valuenow', Math.floor(this.shown * 100));
        this.painter.paint({
            time: this.time,
            progress: this.shown,
            walking: this.walking,
            beyond: this.beyond,
            iris: this.iris,
            status: STATUS[Math.min(STATUS.length - 1, Math.floor(this.shown * STATUS.length))],
            tip: TIPS[tip % TIPS.length],
            failed: this.failed ? FAILED : null
        });
    }
}

export const loading = new LoadingScreen();
