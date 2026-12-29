/** The game itself: moves the series forward and draws it. */
import Phaser from 'phaser';
import { loadMusic, playMusic, playSfx } from '../audio/sound.js';
import { LocalDriver } from '../game/drivers.js';
import { seriesConfig } from '../game/session.js';
import { LEVELS } from '../sim/levels.js';
import { standings } from '../sim/series.js';
import { MenuList } from '../ui/MenuList.js';
import { ActorsView } from '../view/ActorsView.js';
import { ArenaView } from '../view/ArenaView.js';
import { Effects } from '../view/Effects.js';
import { Hud } from '../view/Hud.js';
import { DEPTH } from '../view/layout.js';
import { COLOR, HEIGHT, PLAYER_COLORS, WIDTH, addPanel, addText, goTo, setupScreen } from '../view/screen.js';

/** What the scene plays when started without data, for a quick look while developing. */
const demoSeats = () => [ 'BOING', 'FANG', 'GLOOP', 'ROLLO' ].map((name, character) =>
    ({ name, character, device: character === 0 ? 'kb0' : null, bot: character > 0 }));

export class MatchScene extends Phaser.Scene
{
    constructor ()
    {
        super('Match');
    }

    /**
     * @param {object} data
     * @param {Array}  data.seats    { name, character, device, bot } for each player
     * @param {object} data.goal     { target } or { rounds }
     * @param {object} [data.driver] an online driver, which already has its series
     * @param {object} data.next     { scene, data } to go to afterwards. It also gets `result`
     */
    init ({ seats = demoSeats(), goal = { target: 3 }, driver = null, next = { scene: 'Ceremony' }, quitTo = 'Menu' })
    {
        this.seats = seats;
        this.next = next;
        this.quitTo = quitTo;
        this.driver = driver ?? new LocalDriver(seriesConfig(seats, goal), this.devices, seats.map((seat) => seat.device));
        this.shownRound = -1;
        this.pauseMenu = null;
        this.table = null;
        this.done = false;
    }

    create ()
    {
        setupScreen(this).fadeIn(200);
        this.add.image(0, 0, 'bg-match').setOrigin(0).setDepth(DEPTH.BACKDROP);

        this.arena = new ArenaView(this);
        this.actors = new ActorsView(this);
        this.effects = new Effects(this, this.arena, this.actors, this.seats);
        this.hud = new Hud(this, this.driver.series, this.seats);

        //  Fetched now, so that they are there on time
        [ 'hurry', 'draw', 'victory' ].forEach((name) => loadMusic(this, name));
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.driver.close());
    }

    update (time, delta)
    {
        const { series } = this.driver;

        if (series.round !== this.shownRound)
        {
            this.showRound(series);
        }

        const alpha = this.driver.advance(delta,
            () => this.actors.remember(series.match),
            () => this.afterTick(series));

        this.arena.update(series.match, delta);
        this.actors.update(series.match, alpha, delta);
        this.hud.update();
        this.watchConnection();
        this.updateMenu();
    }

    afterTick (series)
    {
        if (series.round !== this.shownRound)
        {
            this.showRound(series);
        }

        this.effects.play(series.match, series.events);

        //  A moment after the round has ended, show how things stand
        if (series.break === 150)
        {
            this.showTable(series);
        }

        if (series.finished && !this.done)
        {
            this.done = true;
            this.time.delayedCall(2200, () => this.finish(series));
        }
    }

    showRound (series)
    {
        this.shownRound = series.round;
        this.hideTable();
        this.arena.build(series.match);
        this.actors.build(series.match);
        playMusic(this, LEVELS[series.match.options.level].arena);
    }

    finish (series)
    {
        const result = {
            standings: standings(series),
            stats: series.stats,
            seats: this.seats,
            rounds: series.config.rounds ?? 0
        };

        goTo(this, this.next.scene, { ...this.next.data, result });
    }

    //  ---- Between rounds ----

    showTable (series)
    {
        const byPoints = Boolean(series.config.rounds);
        const order = standings(series);
        const height = 56 + order.length * 30;
        const x = WIDTH / 2 - 120;
        const y = (HEIGHT - height) / 2;
        const parts = [
            addPanel(this, x, y, 240, height),
            addText(this, WIDTH / 2, y + 20, byPoints ? 'STANDINGS' : `FIRST TO ${series.config.target}`, { size: 2, origin: 0.5, color: COLOR.gold })
        ];

        order.forEach((id, place) =>
        {
            const seat = this.seats[id];
            const cy = y + 54 + place * 30;

            parts.push(
                this.add.image(x + 30, cy, 'portraits', (place === 0 ? 4 : 0) + seat.character).setScale(0.75),
                addText(this, x + 56, cy, seat.name, { origin: [ 0, 0.5 ], color: PLAYER_COLORS[seat.character] }));

            if (byPoints)
            {
                parts.push(addText(this, x + 220, cy, `${series.stats[id].points}`, { size: 2, origin: [ 1, 0.5 ] }));
            }
            else
            {
                for (let i = 0; i < series.config.target; i++)
                {
                    parts.push(this.add.image(x + 222 - (series.config.target - 1 - i) * 17, cy, 'icons', 7).setAlpha(i < series.stats[id].wins ? 1 : 0.15));
                }
            }
        });

        this.table = this.add.container(0, 0, parts).setDepth(DEPTH.BANNER + 1);
        this.table.setY(-HEIGHT);
        this.tweens.add({ targets: this.table, y: 0, duration: 350, ease: 'Back.easeOut' });
    }

    hideTable ()
    {
        this.table?.destroy();
        this.table = null;
    }

    /** Says so when an online match can't go on. */
    watchConnection ()
    {
        const { online, lost, desync } = this.driver;

        if (online && (lost || desync) && !this.done)
        {
            this.done = true;
            this.effects.announce(lost ? 'CONNECTION LOST' : 'OUT OF SYNC', { size: 2, hold: 2500, color: COLOR.red });
            this.time.delayedCall(3000, () => goTo(this, 'Online'));
        }
    }

    //  ---- Pause ----

    updateMenu ()
    {
        if (this.pauseMenu)
        {
            this.pauseMenu.update();

            return;
        }

        const asked = this.devices.presses(false).some(({ device, action }) => action === 'start' || (action === 'back' && device === 'menu'));

        if (asked && !this.done && !this.leaving)
        {
            this.openPause();
        }
    }

    openPause ()
    {
        const { online } = this.driver;

        playSfx(this, 'select');
        this.driver.paused = true;

        this.pauseParts = [
            this.add.rectangle(0, 0, WIDTH, HEIGHT, 0x0b0a14, 0.7).setOrigin(0).setDepth(DEPTH.MENU),
            addText(this, WIDTH / 2, 110, online ? 'MENU' : 'PAUSED', { size: 4, origin: 0.5, color: COLOR.gold }).setDepth(DEPTH.MENU + 1)
        ];

        this.pauseMenu = new MenuList(this, [
            { label: online ? 'BACK TO THE GAME' : 'CONTINUE', select: () => this.closePause() },
            { label: 'LEAVE MATCH', select: () => goTo(this, this.quitTo) }
        ], { x: WIDTH / 2, y: 160, width: 200, back: () => this.closePause() });
    }

    closePause ()
    {
        this.pauseMenu.destroy();
        this.pauseMenu = null;
        this.pauseParts.forEach((part) => part.destroy());
        this.driver.paused = false;
    }
}
