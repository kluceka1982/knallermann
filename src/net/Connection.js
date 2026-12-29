/**
 * The line to an online room. There is no game server: the browsers talk to each other
 * directly over WebRTC, and the one which opened the room keeps it, see Room.js.
 *
 * Only for finding each other do they need help, from the free public PeerJS server.
 */
import { CODE_LENGTH, CODE_LETTERS, ALIVE_MS, SILENCE_MS, VERSION } from './protocol.js';
import { Room } from './Room.js';
import { steadyTimer } from './steadyTimer.js';

const CONNECT_MS = 20000;
const RECONNECT_MS = 2000;
const peerId = (code) => `knallermann-v${VERSION}-${code}`;
const newCode = () => Array.from({ length: CODE_LENGTH }, () => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)]).join('');

const TROUBLE = {
    'browser-incompatible': 'THIS BROWSER CAN NOT PLAY ONLINE',
    'peer-unavailable': 'NO SUCH ROOM'
};

let open = null;

/** What both kinds of connection share: listeners, and the timer which keeps the line alive. */
class Connection
{
    constructor ()
    {
        closeConnection();
        open = this;
        this.listeners = new Map();
        this.peer = null;
        this.alive = setInterval(() => this.beat(), ALIVE_MS);
        this.onLeave = () => this.close();
        window.addEventListener('pagehide', this.onLeave);
    }

    /** One listener for each kind of message. */
    on (type, listener)
    {
        this.listeners.set(type, listener);
    }

    tell (message)
    {
        this.listeners.get(message?.t)?.(message);
    }

    /** PeerJS is only fetched by those who play online. */
    async createPeer (id)
    {
        const { Peer } = await import('peerjs');

        if (open !== this) { return null; }

        this.peer = id ? new Peer(id) : new Peer();

        //  An open room must stay findable when the line to the PeerJS server drops
        const { peer } = this;

        peer.on('disconnected', () => setTimeout(() =>
        {
            if (!peer.destroyed && peer.disconnected) { peer.reconnect(); }
        }, RECONNECT_MS));

        return this.peer;
    }

    fail (reason)
    {
        this.tell({ t: 'refused', reason });
    }

    close ()
    {
        clearInterval(this.alive);
        window.removeEventListener('pagehide', this.onLeave);
        this.listeners.clear();
        this.peer?.destroy();
        open = open === this ? null : open;
    }
}

/** Opens a room in this browser. */
export class HostConnection extends Connection
{
    constructor (rules)
    {
        super();
        this.room = null;
        this.you = 0;
        this.timer = setTimeout(() => { if (!this.room) { this.fail('THE MEETING POINT DOES NOT ANSWER'); } }, CONNECT_MS);
        this.start(rules).catch(() => this.fail('ONLINE PLAY COULD NOT START'));
    }

    async start (rules)
    {
        const code = newCode();
        const peer = await this.createPeer(peerId(code));

        peer?.on('open', () =>
        {
            //  Also comes after a reconnect, when the room is already there
            if (!this.room)
            {
                this.room = new Room(code, rules, steadyTimer);

                //  The host is a guest in the own room. Its messages take a tiny detour, like all others
                this.you = this.room.add((message) => queueMicrotask(() => this.tell(message)));
            }
        });
        peer?.on('connection', (line) => this.welcome(line));
        peer?.on('error', ({ type }) =>
        {
            if (type === 'unavailable-id') { peer.destroy(); this.start(rules); }
            else if (!this.room) { this.fail(TROUBLE[type] ?? 'NO CONNECTION TO THE INTERNET?'); }
        });
    }

    welcome (line)
    {
        line.on('open', () =>
        {
            const id = this.room.add((message) => { if (line.open) { line.send(message); } });

            if (!id)
            {
                //  Gives the reason time to arrive
                setTimeout(() => line.close(), 1000);

                return;
            }

            line.on('data', (message) => this.room.handle(id, message));
            line.on('close', () => this.room.remove(id));
            line.on('error', () => this.room.remove(id));
        });
    }

    send (message)
    {
        this.room?.handle(this.you, message);
    }

    beat ()
    {
        this.room?.broadcast({ t: 'alive' });
        this.room?.dropSilent(this.you);
    }

    close ()
    {
        clearTimeout(this.timer);
        this.room?.close();
        super.close();
    }
}

/** Enters the room of somebody else. */
export class GuestConnection extends Connection
{
    constructor (code)
    {
        super();
        this.line = null;
        this.heard = performance.now();
        this.entered = false;
        this.timer = setTimeout(() => { if (!this.entered) { this.fail('NO WAY THROUGH. TRY ANOTHER NETWORK'); } }, CONNECT_MS);
        this.start(code.toUpperCase()).catch(() => this.fail('ONLINE PLAY COULD NOT START'));
    }

    async start (code)
    {
        const peer = await this.createPeer();

        peer?.on('open', () =>
        {
            if (this.line) { return; }

            this.line = peer.connect(peerId(code), { reliable: true, serialization: 'json' });
            this.line.on('data', (message) => this.receive(message));
            this.line.on('close', () => this.tell({ t: 'closed' }));
        });
        peer?.on('error', ({ type }) =>
        {
            //  Once inside, trouble with the PeerJS server no longer matters
            if (!this.entered) { this.fail(TROUBLE[type] ?? 'NO CONNECTION TO THE INTERNET?'); }
        });
    }

    receive (message)
    {
        this.heard = performance.now();

        if (message?.t === 'bye') { this.tell({ t: 'closed' }); return; }

        this.entered ||= message?.t === 'welcome';
        this.tell(message);
    }

    send (message)
    {
        if (this.line?.open) { this.line.send(message); }
    }

    beat ()
    {
        this.send({ t: 'alive' });

        if (this.entered && performance.now() - this.heard > SILENCE_MS) { this.tell({ t: 'closed' }); }
    }

    close ()
    {
        clearTimeout(this.timer);
        this.send({ t: 'bye' });
        super.close();
    }
}

/** Leaves the room, if there is one. */
export function closeConnection ()
{
    open?.close();
}
