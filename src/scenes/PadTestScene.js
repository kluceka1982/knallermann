/** Shows live what every gamepad sends, to find out why one doesn't work. */
import Phaser from 'phaser';
import { ICON } from '../config/assets.js';
import { GAME_VERSION } from '../config/changelog.js';
import { openPage } from '../ui/backdrop.js';
import { COLOR, WIDTH, addPanel, addText, goTo } from '../view/screen.js';

const CARD_W = 146;
const CARD_H = 176;
const LEAVE_MS = 1000;

const HELP = [
    'NO CONTROLLER YET? CLICK INTO THE GAME, THEN PRESS A ON THE CONTROLLER.',
    'STILL NOTHING? CLOSE ALL WINDOWS OF THE BROWSER, OR STEAM, AND TRY AGAIN.'
];

export class PadTestScene extends Phaser.Scene
{
    constructor ()
    {
        super('PadTest');
    }

    create ()
    {
        openPage(this, 'CONTROLLER TEST', 'ESC OR HOLD B: BACK');
        this.held = 0;
        this.help = HELP.map((line, i) => addText(this, WIDTH / 2, 258 + i * 18, line, { origin: 0.5, color: i ? COLOR.dim : COLOR.white }));
        this.browser = addText(this, WIDTH / 2, 304, '', { origin: 0.5, color: COLOR.dim });
        this.details = addText(this, WIDTH / 2, 322, '', { origin: 0.5, color: COLOR.dim });
        this.cards = [ 0, 1, 2, 3 ].map((i) => this.createCard(i));
        this.graphics = this.add.graphics().setDepth(5);
    }

    createCard (i)
    {
        const x = WIDTH / 2 + (i - 2) * (CARD_W + 8) + 4;
        const y = 64;

        addPanel(this, x, y, CARD_W, CARD_H);

        return {
            x, y,
            icon: this.add.image(x + 18, y + 18, 'icons', ICON.EMPTY).setDepth(4),
            title: addText(this, x + 34, y + 18, `PAD ${i + 1}`, { origin: [ 0, 0.5 ] }).setDepth(4),
            name: addText(this, x + 12, y + 38, '', { origin: [ 0, 0.5 ], color: COLOR.dim }).setDepth(4),
            pressed: addText(this, x + CARD_W / 2, y + 158, '', { origin: 0.5, color: COLOR.gold }).setDepth(4)
        };
    }

    update (time, delta)
    {
        const { devices } = this;

        this.graphics.clear();
        this.cards.forEach((card, i) => this.drawPad(card, devices.pads[i]));

        const pads = [ ...navigator.getGamepads?.() ?? [] ].filter(Boolean);
        const known = pads.length;
        const place = matchMedia('(display-mode: browser)').matches ? 'BROWSER TAB' : 'APP WINDOW';

        this.details.setText(`V${GAME_VERSION}, ${place}${pads.map(({ index, id }) => `, ${index}: ${id.toUpperCase().replace(/ ?\(.*/, '')}`).join('').slice(0, 50)}`);

        this.browser.setText(navigator.getGamepads
            ? `THE BROWSER REPORTS ${known} CONTROLLER${known === 1 ? '' : 'S'}${document.hasFocus() ? '' : '. THIS WINDOW IS NOT ACTIVE!'}`
            : 'THIS BROWSER KNOWS NO CONTROLLERS');

        if (this.leaving) { return; }

        this.held = devices.pads.some((pad) => pad?.actions.has('back')) ? this.held + delta : 0;

        if (this.held > LEAVE_MS || devices.presses(false).some(({ device, action }) => device === 'menu' && action === 'back'))
        {
            goTo(this, 'Settings');
        }
    }

    drawPad (card, pad)
    {
        const { x, y } = card;

        card.icon.setFrame(pad ? ICON.GAMEPAD : ICON.EMPTY);
        card.title.setTint(pad ? COLOR.green : COLOR.dim);
        card.name.setText(!pad ? 'PRESS A BUTTON' : pad.standard ? 'READY' : 'UNUSUAL LAYOUT');

        if (!pad) { card.pressed.setText(''); return; }

        //  The left stick, and one lamp for each button
        const [ sx = 0, sy = 0 ] = pad.axes;

        this.graphics.lineStyle(1, COLOR.dim).strokeCircle(x + 34, y + 78, 18);
        this.graphics.fillStyle(COLOR.gold).fillCircle(x + 34 + Phaser.Math.Clamp(sx, -1, 1) * 14, y + 78 + Phaser.Math.Clamp(sy, -1, 1) * 14, 4);
        pad.buttons.slice(0, 20).forEach((down, button) =>
        {
            this.graphics.fillStyle(down ? COLOR.gold : COLOR.dark).fillRect(x + 64 + (button % 5) * 14, y + 60 + Math.floor(button / 5) * 14, 10, 10);
        });

        const names = pad.buttons.flatMap((down, button) => (down ? [ this.devices.padButtonName(button) ] : []));

        card.pressed.setText(names.slice(0, 2).join(' + ') || [ ...pad.actions ].join(' ').toUpperCase());
    }
}
