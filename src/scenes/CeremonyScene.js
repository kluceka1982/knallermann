/** The award ceremony: podium, cup, special awards and the high score table. */
import Phaser from 'phaser';
import { playJingle, playMusic, playSfx, stopMusic } from '../audio/sound.js';
import { PARTICLE } from '../config/assets.js';
import { addCup, addScore } from '../game/records.js';
import { MenuList } from '../ui/MenuList.js';
import { COLOR, PLAYER_COLORS, WIDTH, addPanel, addText, goTo, setupScreen } from '../view/screen.js';

const FLOOR = 292;

/** Where second, first and third stand on the podium: x and height above the floor. */
const STEPS = [ { x: 320, up: 88 }, { x: 240, up: 64 }, { x: 400, up: 48 } ];
const PLACE_NAMES = [ 'WINNER', 'SECOND', 'THIRD' ];

/** Special awards in the order of the awards sheet: title, stat, text. */
const AWARDS = [
    { title: 'KNOCKOUT KING', stat: 'kills', text: (n) => `${n} KNOCKOUTS` },
    { title: 'CHAIN MASTER', stat: 'longestChain', text: (n) => `CHAIN OF ${n}` },
    { title: 'GHOST AVENGER', stat: 'revives', text: (n) => `${n}X REVIVED` },
    { title: 'OWN GOAL', stat: 'selfKills', text: (n) => `${n}X KABOOM` },
    { title: 'COLLECTOR', stat: 'items', text: (n) => `${n} POWER-UPS` },
    { title: 'SURVIVOR', stat: 'survival', text: (n) => `${n} S ALIVE` }
];

export class CeremonyScene extends Phaser.Scene
{
    constructor ()
    {
        super('Ceremony');
    }

    /**
     * @param {object} data { result } straight from a match, or { ranking } from a tournament,
     *                      plus { cup, again }: whether there is a cup, and a scene to play again
     */
    init ({ result, ranking, cup = false, again = null, againData = {} })
    {
        this.ranking = ranking ?? result.standings.map((id) => ({ ...result.seats[id], stats: result.stats[id] }));
        this.cup = cup;
        this.again = again;
        this.againData = againData;
        this.menu = null;
    }

    create ()
    {
        setupScreen(this).fadeIn(400);
        this.add.image(0, 0, 'bg-ceremony').setOrigin(0);
        this.add.image(320, FLOOR, 'podium').setOrigin(0.5, 1).setDepth(2);
        this.title = addText(this, 320, 21, this.cup ? 'AWARD CEREMONY' : 'MATCH RESULT', { size: 3, origin: 0.5, color: COLOR.gold }).setDepth(20);

        this.confetti = this.add.particles(0, -8, 'particles', {
            frame: PARTICLE.CONFETTI, emitting: false, tint: [ ...PLAYER_COLORS, 0xff70c0 ],
            x: { min: 0, max: WIDTH }, speedY: { min: 40, max: 90 }, speedX: { min: -20, max: 20 },
            rotate: { start: 0, end: 720 }, lifespan: 5000, frequency: 60
        }).setDepth(30);

        this.saveRecords();
        this.play();
    }

    /** Only people get into the tables, not bots. Online, that is everybody on this computer. */
    saveRecords ()
    {
        const mine = this.ranking.filter((entry) => !entry.bot && entry.device !== 'remote');

        this.newScores = mine
            .map((entry) => ({ ...entry, place: addScore({ name: entry.name, character: entry.character, score: entry.stats.score, mode: this.cup ? 'CUP' : 'MATCH' }) }))
            .filter((entry) => entry.place >= 0);

        if (this.cup && mine.includes(this.ranking[0]))
        {
            addCup(this.ranking[0]);
        }
    }

    /** Third, second, then the winner, each after a drum roll. */
    play ()
    {
        stopMusic();

        const steps = STEPS.slice(0, Math.min(3, this.ranking.length));
        const wait = this.cup ? 2100 : 900;

        [ ...steps.keys() ].reverse().forEach((place, i) =>
        {
            if (this.cup)
            {
                this.time.delayedCall(400 + i * wait, () => playSfx(this, 'drumroll'));
            }

            this.time.delayedCall(i * wait + (this.cup ? 1900 : 400), () => this.present(place));
        });

        const end = steps.length * wait + 1500;

        this.time.delayedCall(end, () => this.showAwards());
        this.time.delayedCall(end + 1400, () => this.showMenu());
    }

    present (place)
    {
        const entry = this.ranking[place];
        const { x, up } = STEPS[place];
        const top = FLOOR - up;
        const hero = this.add.sprite(x, -20, 'characters', entry.character).setOrigin(0.5, 76 / 80).setDepth(3);

        this.tweens.add({
            targets: hero, y: top, duration: 450, ease: 'Bounce.easeOut',
            onComplete: () => this.tweens.add({ targets: hero, y: top - (place === 0 ? 10 : 3), duration: 260 + place * 90, ease: 'Quad.easeOut', yoyo: true, repeat: -1 })
        });
        this.time.addEvent({ delay: 300 + place * 60, loop: true, callback: () => hero.setFrame(hero.frame.name < 4 ? entry.character + 4 : entry.character) });

        addText(this, x, FLOOR + 14, entry.name, { origin: 0.5, color: PLAYER_COLORS[entry.character] }).setDepth(20);
        this.add.image(x, FLOOR - up + 24, 'medals', place).setDepth(4);
        playSfx(this, 'points');

        if (place === 0)
        {
            this.crown(entry);
        }
        else
        {
            this.title.setText(`${PLACE_NAMES[place]}: ${entry.name}`);
        }
    }

    crown (entry)
    {
        this.title.setText(`${entry.name} WINS${this.cup ? ' THE CUP' : ''}!`).setTint(PLAYER_COLORS[entry.character]);
        this.confetti.start();
        playSfx(this, 'applause');
        playJingle(this, 'victory');
        this.time.delayedCall(4500, () => playMusic(this, 'ceremony'));

        if (this.cup)
        {
            const cup = this.add.sprite(320, 112, 'cup').setDepth(6).setScale(0).play('cup');

            playSfx(this, 'cup');
            this.tweens.add({ targets: cup, scale: 1, duration: 500, ease: 'Back.easeOut' });
        }
    }

    /** Each award goes to whoever has the most of something, if anybody has any. */
    showAwards ()
    {
        const given = AWARDS
            .map((award, frame) =>
            {
                const best = [ ...this.ranking ].sort((a, b) => b.stats[award.stat] - a.stats[award.stat])[0];

                return { ...award, frame, best, amount: best.stats[award.stat] };
            })
            .filter(({ amount, stat }) => amount > (stat === 'longestChain' ? 1 : 0));

        given.forEach((award, i) =>
        {
            const left = i % 2 === 0;
            const x = left ? 8 : WIDTH - 164;
            const y = 100 + Math.floor(i / 2) * 56;
            const card = this.add.container(left ? -170 : 170, 0, [
                addPanel(this, x, y, 156, 52),
                this.add.image(x + 20, y + 26, 'awards', award.frame),
                addText(this, x + 38, y + 9, award.title, { color: COLOR.gold }),
                addText(this, x + 38, y + 22, award.best.name, { color: PLAYER_COLORS[award.best.character] }),
                addText(this, x + 38, y + 35, award.text(award.amount), { color: COLOR.dim })
            ]).setDepth(15);

            this.tweens.add({ targets: card, x: 0, delay: i * 130, duration: 350, ease: 'Back.easeOut', onStart: () => playSfx(this, 'move') });
        });
    }

    showMenu ()
    {
        if (this.newScores.length)
        {
            const best = this.newScores.reduce((a, b) => (a.place < b.place ? a : b));
            const text = addText(this, 320, 326, `NEW HIGH SCORE! ${best.name}: ${best.stats.score}`, { origin: 0.5, color: COLOR.white }).setDepth(20);

            playSfx(this, 'highscore');
            this.tweens.add({ targets: text, alpha: 0.4, duration: 350, yoyo: true, repeat: -1 });
        }

        const rows = [
            { label: 'MAIN MENU', select: () => goTo(this, 'Menu') },
            { label: 'HIGH SCORES', select: () => goTo(this, 'Scores') }
        ];

        if (this.again)
        {
            rows.unshift({ label: 'PLAY AGAIN', select: () => goTo(this, this.again, this.againData) });
        }

        this.menu = new MenuList(this, rows, { x: WIDTH - 90, y: 356 - rows.length * 20, width: 130, rowHeight: 20 });
    }

    update ()
    {
        if (!this.leaving) { this.menu?.update(); }
    }
}
