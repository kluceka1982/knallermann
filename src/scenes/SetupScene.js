/** The rules of a match, chosen before the lobby. */
import Phaser from 'phaser';
import { LEVELS } from '../sim/levels.js';
import { saveSettings, settings } from '../settings.js';
import { MenuList } from '../ui/MenuList.js';
import { openPage } from '../ui/backdrop.js';
import { WIDTH, goTo } from '../view/screen.js';

const TIMES = [ 60, 90, 120, 180, 300 ];
const onOff = (value) => (value ? 'ON' : 'OFF');

/** Menu rows which change a set of rules. Online hosting uses them too. */
export function ruleRows (rules, { tournament = false } = {})
{
    const toggle = (label, key) => ({ label, value: () => onOff(rules[key]), change: () => { rules[key] = !rules[key]; } });
    const wrap = Phaser.Math.Wrap;

    return [
        ...(tournament ? [] : [ { label: 'WINS NEEDED', value: () => String(rules.target), change: (by) => { rules.target = wrap(rules.target + by, 1, 8); } } ]),
        { label: 'ROUND TIME', value: () => `${rules.time} S`, change: (by) => { rules.time = TIMES[wrap(TIMES.indexOf(rules.time) + by, 0, TIMES.length)]; } },
        {
            label: 'LEVEL',
            value: () => (rules.level < 0 ? 'ALL, SHUFFLED' : LEVELS[rules.level].name.toUpperCase()),
            change: (by) => { rules.level = wrap(rules.level + by, -1, LEVELS.length); }
        },
        ...(tournament ? [] : [ toggle('FILL UP WITH BOTS', 'fill') ]),
        toggle('GHOST REVENGE', 'ghosts'),
        toggle('CHAIN BLASTS', 'chains'),
        toggle('CHANGING ARENA', 'events'),
        toggle('CHARACTER BOMBS', 'characterBombs')
    ];
}

export class SetupScene extends Phaser.Scene
{
    constructor ()
    {
        super('Setup');
    }

    create ()
    {
        openPage(this, 'QUICK MATCH', 'UP/DOWN: CHOOSE   LEFT/RIGHT: CHANGE');

        this.menu = new MenuList(this, [
            { label: 'TO THE LOBBY', select: () => { saveSettings(); goTo(this, 'Lobby', { mode: 'versus' }); } },
            ...ruleRows(settings.rules)
        ], { x: WIDTH / 2, y: 62, width: 300, rowHeight: 28, back: () => { saveSettings(); goTo(this, 'Menu'); } });
    }

    update ()
    {
        if (!this.leaving) { this.menu.update(); }
    }
}
