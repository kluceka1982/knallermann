/** Open a room for friends, or enter one with its code. */
import Phaser from 'phaser';
import { GuestConnection, HostConnection, closeConnection } from '../net/Connection.js';
import { OnlineLobby } from '../net/OnlineLobby.js';
import { saveSettings, settings } from '../settings.js';
import { MenuList } from '../ui/MenuList.js';
import { NameEntry } from '../ui/NameEntry.js';
import { openPage } from '../ui/backdrop.js';
import { COLOR, WIDTH, addText, goTo } from '../view/screen.js';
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
        this.status = addText(this, WIDTH / 2, 326, '', { origin: 0.5, color: COLOR.gold });

        const { rules } = settings;

        this.menu = new MenuList(this, [
            { label: 'JOIN WITH A CODE', select: () => this.askCode() },
            { label: 'OPEN A ROOM WITH THESE RULES', select: () => this.connect(() => new HostConnection(rules)) },
            { label: 'MODE', value: () => (rules.grandPrix ? 'GRAND PRIX, 5 ROUNDS' : 'WINS NEEDED'), change: () => { rules.grandPrix = !rules.grandPrix; } },
            ...ruleRows(rules)
        ], { x: WIDTH / 2, y: 50, width: 330, rowHeight: 26, back: () => { saveSettings(); goTo(this, 'Menu'); } });

        //  An invite link carries the code. It counts once, so that leaving the room works
        const invited = new URLSearchParams(location.search).get('room');

        if (invited)
        {
            history.replaceState(null, '', location.pathname);
            this.connect(() => new GuestConnection(invited));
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
        let you = 0;

        saveSettings();
        this.say('CONNECTING...');
        connection.on('welcome', (message) => { you = message.you; });
        connection.on('room', (room) => goTo(this, 'Lobby', { mode: 'online', lobby: new OnlineLobby(connection, you, room) }));
        connection.on('refused', ({ reason }) => { this.say(reason); connection.close(); });
        connection.on('closed', () => this.say('THE HOST HAS CLOSED THE ROOM'));
    }

    say (text)
    {
        if (this.status.active) { this.status.setText(text); }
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
            }

            return;
        }

        this.menu.update();
    }
}
