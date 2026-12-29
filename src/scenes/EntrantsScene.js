/** Who takes part in the tournament. */
import Phaser from 'phaser';
import { MAX_ENTRANTS, MIN_ENTRANTS, Tournament } from '../game/Tournament.js';
import { saveSettings, settings } from '../settings.js';
import { MenuList } from '../ui/MenuList.js';
import { NameEntry } from '../ui/NameEntry.js';
import { openPage } from '../ui/backdrop.js';
import { COLOR, addPanel, addText, goTo } from '../view/screen.js';
import { ruleRows } from './SetupScene.js';

/** Nobody has typed a name here yet. */
const isUnnamed = ({ name }) => /^PLAYER \d+$/.test(name);

export class EntrantsScene extends Phaser.Scene
{
    constructor ()
    {
        super('Entrants');
    }

    init ()
    {
        settings.entrants ??= [ 1, 2, 3, 4 ].map((n) => ({ name: `PLAYER ${n}`, bot: n > 2 }));
        this.entry = null;
        this.showRules = false;
        this.unnamed = [];              //  still to be asked before the start
        this.starting = false;
        this.lastDevice = null;
    }

    create ()
    {
        openPage(this, 'TOURNAMENT', 'SELECT A NAME TO CHANGE IT, LEFT/RIGHT: PLAYER OR BOT');
        addPanel(this, 16, 56, 206, 276);
        this.info = addText(this, 30, 74, '', { color: COLOR.dim });
        this.menu = new MenuList(this, this.rows(), { x: 440, y: 52, width: 300, rowHeight: 19, back: () => this.goBack() });
        this.refresh();
    }

    rows ()
    {
        const list = settings.entrants;

        if (this.showRules)
        {
            return [ { label: 'DONE', select: () => this.toggleRules() }, ...ruleRows(settings.rules, { tournament: true }) ];
        }

        return [
            { label: 'START THE TOURNAMENT', select: () => { this.unnamed = list.filter((entrant) => !entrant.bot && isUnnamed(entrant)); this.start(); } },
            { label: 'RULES', select: () => this.toggleRules() },
            { label: 'NUMBER OF PLAYERS', value: () => String(list.length), change: (by) => this.resize(by) },
            ...list.map((entrant) => ({
                label: entrant.name,
                value: () => (entrant.bot ? 'BOT' : 'PLAYER'),
                change: () => { entrant.bot = !entrant.bot; },
                select: () => this.editName(entrant)
            }))
        ];
    }

    toggleRules ()
    {
        this.showRules = !this.showRules;
        this.menu.setRows(this.rows(), 0);
    }

    resize (by)
    {
        const list = settings.entrants;

        if (by > 0 && list.length < MAX_ENTRANTS) { list.push({ name: `PLAYER ${list.length + 1}`, bot: false }); }
        if (by < 0 && list.length > MIN_ENTRANTS) { list.pop(); }

        this.menu.setRows(this.rows());
        this.refresh();
    }

    editName (entrant)
    {
        //  Asked one after the other, the names all come from the device which pressed start
        const device = this.devices.presses().find((press) => press.action === 'action')?.device ?? this.lastDevice ?? 'menu';

        this.lastDevice = device;

        this.menu.enabled = false;
        this.entry = new NameEntry(this, device, isUnnamed(entrant) ? '' : entrant.name, (name) => { entrant.name = name || entrant.name; },
            { title: `PLAYER ${settings.entrants.indexOf(entrant) + 1}, WHAT IS YOUR NAME?` });
    }

    refresh ()
    {
        const count = settings.entrants.length;

        this.info.setText(count <= 4
            ? [ 'GRAND PRIX', '', 'EVERYBODY PLAYS', 'FIVE ROUNDS.', '', 'POINTS PER ROUND:', '1ST 4   2ND 2', '3RD 1   4TH 0', '', 'MOST POINTS WIN', 'THE CUP!' ]
            : [ 'HEATS AND FINAL', '', `${count} PLAYERS,`, 'TWO HEATS EACH.', '', 'POINTS PER ROUND:', '1ST 4   2ND 2', '3RD 1   4TH 0', '', 'THE BEST FOUR MEET', 'IN THE FINAL.', '', 'PASS THE CONTROLLERS', 'ROUND BETWEEN HEATS!' ]);
        this.info.setLineSpacing(4);
    }

    /** Asks everybody without a name first, then begins. */
    start ()
    {
        if (this.unnamed.length)
        {
            this.editName(this.unnamed.shift());
            this.starting = true;

            return;
        }

        saveSettings();
        goTo(this, 'Tournament', { tournament: new Tournament(settings.entrants) });
    }

    goBack ()
    {
        if (this.showRules) { this.toggleRules(); return; }

        saveSettings();
        goTo(this, 'Menu');
    }

    update ()
    {
        if (this.leaving) { return; }

        if (this.entry)
        {
            this.entry.update();

            if (this.entry.closed)
            {
                this.entry = null;
                this.menu.enabled = true;
                this.menu.setRows(this.rows());

                if (this.starting) { this.starting = false; this.start(); }
            }

            return;
        }

        this.menu.update();
    }
}
