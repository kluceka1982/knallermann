/** An online room, with the same methods as LocalLobby. The host's room decides, this only asks. */
import { seriesConfig } from '../game/session.js';
import { saveSettings, settings } from '../settings.js';
import { CHARACTER_NAMES, goTo } from '../view/screen.js';
import { OnlineDriver } from './OnlineDriver.js';

export const GRAND_PRIX_ROUNDS = 5;

export class OnlineLobby
{
    constructor (connection, you, room)
    {
        this.connection = connection;
        this.you = you;
        this.fixed = false;
        this.canRename = true;
        this.waitsForServer = true;     //  the match begins when the room says so
        this.lost = false;
        this.takeRoom(room);
        connection.on('room', (message) => this.takeRoom(message));
        connection.on('closed', () => { this.lost = true; });
    }

    takeRoom ({ code, rules, slots, starting })
    {
        this.code = code;
        this.rules = rules;
        this.complete = starting;
        this.slots = slots.map((slot) => ({
            kind: slot.client ? 'human' : 'open',
            name: slot.client ? slot.name || CHARACTER_NAMES[slot.character] : '',
            character: slot.character,
            ready: slot.ready,
            device: slot.client === this.you ? slot.device : null
        }));
    }

    get title ()
    {
        return this.code ? `ROOM CODE ${this.code}` : 'DIRECT ROOM';
    }

    /** Opens the game with the code already filled in. Null without the PeerJS server. */
    get inviteLink ()
    {
        return this.code ? `${location.origin}${location.pathname}?room=${this.code}` : null;
    }

    /** Only the host can let somebody in directly. */
    get canInvite ()
    {
        return Boolean(this.connection.invite) && !this.lost;
    }

    /** A link for one friend, which works without the PeerJS server. */
    async directLink ()
    {
        return `${location.origin}${location.pathname}#invite=${await this.connection.invite()}`;
    }

    accept (code)
    {
        return this.connection.accept(code);
    }

    get message ()
    {
        return this.lost ? 'CONNECTION LOST' : null;
    }

    slotOf (device)
    {
        return this.slots.find((slot) => slot.device === device);
    }

    join (device)
    {
        this.connection.send({ t: 'seat', device, name: settings.names[device] ?? '' });

        return this.slots.some((slot) => slot.kind === 'open');
    }

    leave (device) { this.connection.send({ t: 'leave', device }); }
    changeCharacter (device, by) { this.connection.send({ t: 'change', device, character: by }); }
    setReady (device, ready) { this.connection.send({ t: 'change', device, ready }); }

    rename (device, name)
    {
        settings.names[device] = name;
        saveSettings();
        this.connection.send({ t: 'change', device, name });
    }

    /** While a lobby scene shows this room, it moves on to the match when the host's room starts it. */
    attach (scene)
    {
        this.connection.on('start', (message) => this.startMatch(scene, message));
        this.connection.on('room', (message) => this.takeRoom(message));
        this.connection.on('closed', () => { this.lost = true; });
    }

    startMatch (scene, { seed, rules, seats: owners })
    {
        const seats = owners.map((owner) => ({
            name: owner.name || CHARACTER_NAMES[owner.character],
            character: owner.character,
            bot: owner.client === 0,
            device: owner.client === 0 ? null : owner.client === this.you ? owner.device : 'remote'
        }));
        const goal = rules.grandPrix ? { rounds: GRAND_PRIX_ROUNDS } : { target: rules.target };
        const driver = new OnlineDriver(this.connection, seriesConfig(seats, goal, { rules, seed }), seats, scene.devices);

        goTo(scene, 'Match', {
            seats, goal, driver,
            next: { scene: 'Ceremony', data: { cup: rules.grandPrix, again: 'Lobby', againData: { mode: 'online', lobby: this } } }
        });
    }

    detach ()
    {
        this.connection.on('start', () => {});
    }

    close ()
    {
        this.connection.close();
    }
}
