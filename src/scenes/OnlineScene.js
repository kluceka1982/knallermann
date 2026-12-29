/** Open a room for friends, or enter one with its code. */
import Phaser from 'phaser';
import { DirectGuestConnection, GuestConnection, HostConnection, closeConnection } from '../net/Connection.js';
import { readCode } from '../net/direct.js';
import { OnlineLobby } from '../net/OnlineLobby.js';
import { saveSettings, settings } from '../settings.js';
import { MenuList } from '../ui/MenuList.js';
import { NameEntry } from '../ui/NameEntry.js';
import { openPage } from '../ui/backdrop.js';
import { COLOR, HEIGHT, WIDTH, addPanel, addText, copyText, goTo, onPaste } from '../view/screen.js';
import { ruleRows } from './SetupScene.js';

export class OnlineScene extends Phaser.Scene
{
    constructor ()
    {
        super('Online');
    }

    create ()
    {
        closeConnection();
        openPage(this, 'PLAY ONLINE', 'SEVERAL PLAYERS CAN SHARE ONE COMPUTER ONLINE TOO');
        this.entry = null;
        this.answer = null;             //  { code, parts } while the host doesn't have it yet
        this.connection = null;
        this.status = addText(this, WIDTH / 2, 326, '', { origin: 0.5, color: COLOR.gold });

        const { rules } = settings;

        this.menu = new MenuList(this, [
            { label: 'JOIN WITH A CODE', select: () => this.askCode() },
            { label: 'OPEN A ROOM WITH THESE RULES', select: () => this.connect(() => new HostConnection(rules)) },
            { label: 'MODE', value: () => (rules.grandPrix ? 'GRAND PRIX, 5 ROUNDS' : 'WINS NEEDED'), change: () => { rules.grandPrix = !rules.grandPrix; } },
            ...ruleRows(rules)
        ], { x: WIDTH / 2, y: 50, width: 330, rowHeight: 26, back: () => { saveSettings(); goTo(this, 'Menu'); } });

        //  An invite link carries the code. It counts once, so that leaving the room works
        const invited = readCode(location.hash) ?? readCode(location.search);

        if (invited)
        {
            history.replaceState(null, '', location.pathname);
            this.enter(invited);
        }

        //  Invites can be pasted too, which helps when the game is installed as an app
        onPaste(this, (text) =>
        {
            const pasted = readCode(text);

            if (pasted && !this.answer && !this.entry && !this.leaving) { this.enter(pasted); }
        });
    }

    enter ({ kind, code })
    {
        if (kind === 'room') { this.connect(() => new GuestConnection(code)); }
        else if (kind === 'invite') { this.connect(() => new DirectGuestConnection(code)); }
        else { this.say('ANSWERS GO INTO THE LOBBY OF THE HOST'); }
    }

    /** A direct invite needs an answer, and the player has to carry it to the host. */
    showAnswer (code)
    {
        const y = HEIGHT / 2 - 70;
        const lines = [ 'SEND YOUR ANSWER TO THE HOST', 'C: COPY THE ANSWER', 'THEN WAIT HERE UNTIL THE HOST HAS PASTED IT', 'ESC: CANCEL' ];

        this.answer = {
            code,
            parts: [
                this.add.rectangle(0, 0, WIDTH, HEIGHT, 0x0b0a14, 0.75).setOrigin(0),
                addPanel(this, WIDTH / 2 - 200, y, 400, 140),
                ...lines.map((line, i) => addText(this, WIDTH / 2, y + 26 + i * 28, line, { origin: 0.5, color: [ COLOR.gold, COLOR.white, COLOR.white, COLOR.dim ][i] }))
            ]
        };
        this.answer.parts.forEach((part, i) => part.setDepth(600 + i));
    }

    hideAnswer ()
    {
        this.answer?.parts.forEach((part) => part.destroy());
        this.answer = null;
    }

    updateAnswer ()
    {
        const presses = this.devices.presses(false);

        if (this.devices.typed.some((event) => event.code === 'KeyC' && !event.repeat) || presses.some(({ device, action }) => device.startsWith('pad') && action === 'action'))
        {
            const [ , , , hint ] = this.answer.parts;

            copyText(`answer=${this.answer.code}`).then(() => { if (hint.active) { hint.setText('COPIED! PASTE IT INTO YOUR CHAT').setTint(COLOR.green); } });
        }
        else if (presses.some(({ action }) => action === 'back'))
        {
            this.connection.close();
            this.hideAnswer();
            this.say('');
        }
    }

    askCode ()
    {
        const device = this.devices.presses().find((press) => press.action === 'action')?.device ?? 'menu';

        this.menu.enabled = false;
        this.entry = new NameEntry(this, device, '', (code) => { if (code) { this.connect(() => new GuestConnection(code)); } }, { title: 'ROOM CODE', digits: true });
    }

    /** @param {Function} create makes the connection */
    connect (create)
    {
        const connection = create();

        this.connection = connection;

        let you = 0;

        saveSettings();
        this.say('CONNECTING...');
        connection.on('welcome', (message) => { you = message.you; });
        connection.on('room', (room) => goTo(this, 'Lobby', { mode: 'online', lobby: new OnlineLobby(connection, you, room) }));
        connection.on('answer', ({ code }) => { if (this.status.active) { this.showAnswer(code); } });
        connection.on('refused', ({ reason }) => { this.hideAnswer(); this.say(reason); connection.close(); });
        connection.on('closed', () => { this.hideAnswer(); this.say('THE HOST HAS CLOSED THE ROOM'); });
    }

    say (text)
    {
        if (this.status.active) { this.status.setText(text); }
    }

    update ()
    {
        if (this.leaving) { return; }

        if (this.answer) { this.updateAnswer(); return; }

        if (this.entry)
        {
            this.entry.update();

            if (this.entry.closed)
            {
                this.entry = null;
                this.menu.enabled = true;
            }

            return;
        }

        this.menu.update();
    }
}
