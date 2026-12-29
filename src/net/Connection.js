/**
 * The line to an online room. There is no game server: the browsers talk to each other
 * directly over WebRTC, and the one which opened the room keeps it, see Room.js.
 *
 * For finding each other by room code they need the free public PeerJS server. Without it,
 * they can still meet through an invite and an answer which the players send themselves, see direct.js.
 */
import { CODE_LENGTH, CODE_LETTERS, ALIVE_MS, SILENCE_MS, VERSION } from './protocol.js';
import { Trouble, answerInvite, createInvite, unpack } from './direct.js';
import { Room } from './Room.js';
import { steadyTimer } from './steadyTimer.js';

const CONNECT_MS = 20000;
/** After this long without the PeerJS server, a room opens without a code. */
const CODELESS_MS = 6000;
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
        this.rules = rules;
        this.invites = new Map();       //  id -> direct invite nobody has answered yet
        this.lines = [];                //  direct lines, to be closed at the end
        this.timer = setTimeout(() => this.openRoom(''), CODELESS_MS);
        this.start().catch(() => this.openRoom(''));
    }

    /** @param {string} code empty while the PeerJS server can't be reached */
    openRoom (code)
    {
        if (open !== this) { return; }

        if (!this.room)
        {
            this.room = new Room(code, this.rules, steadyTimer);

            //  The host is a guest in the own room. Its messages take a tiny detour, like all others
            this.you = this.room.add((message) => queueMicrotask(() => this.tell(message)));
        }
        else if (code && !this.room.code)
        {
            this.room.code = code;
            this.room.sendRoom();
        }
    }

    async start ()
    {
        const code = newCode();
        const peer = await this.createPeer(peerId(code));

        //  Also comes after a reconnect, when the room is already there
        peer?.on('open', () => this.openRoom(code));
        peer?.on('connection', (line) => this.welcome(line));
        peer?.on('error', ({ type }) =>
        {
            if (type === 'unavailable-id') { peer.destroy(); this.start(); }
            else if (type === 'browser-incompatible') { this.fail(TROUBLE[type]); }
            else { this.openRoom(''); }
        });
    }

    /** Makes a direct invite for one browser. Returns its code. */
    async invite ()
    {
        const invite = await createInvite();

        this.invites.set(invite.id, invite);
        this.lines.push(invite.line);
        this.welcome(invite.line);

        return invite.code;
    }

    /** Takes the answer to a direct invite. The guest then comes in by itself. */
    async accept (text)
    {
        const { v, id, sdp } = await unpack(text);
        const invite = this.invites.get(id);

        if (v !== VERSION) { throw new Trouble('ONE OF YOU HAS AN OLD VERSION. RELOAD THE PAGE'); }
        if (!invite) { throw new Trouble('THIS ANSWER BELONGS TO ANOTHER INVITE'); }

        await invite.accept(sdp);
        this.invites.delete(id);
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

        //  Gives the goodbye time to arrive
        setTimeout(() => this.lines.forEach((line) => line.close()), 500);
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
        this.start(code).catch((error) => this.fail(error instanceof Trouble ? error.message : 'ONLINE PLAY COULD NOT START'));
    }

    async start (code)
    {
        const peer = await this.createPeer();

        peer?.on('open', () =>
        {
            if (this.line) { return; }

            this.take(peer.connect(peerId(code.toUpperCase()), { reliable: true, serialization: 'json' }));
        });
        peer?.on('error', ({ type }) =>
        {
            //  Once inside, trouble with the PeerJS server no longer matters
            if (!this.entered) { this.fail(TROUBLE[type] ?? 'NO CONNECTION TO THE INTERNET?'); }
        });
    }

    take (line)
    {
        this.line = line;
        line.on('data', (message) => this.receive(message));
        line.on('close', () => this.tell({ t: 'closed' }));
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

/** Enters a room through a direct invite. Its answer has to reach the host first, however long that takes. */
export class DirectGuestConnection extends GuestConnection
{
    async start (invite)
    {
        clearTimeout(this.timer);

        const { line, code } = await answerInvite(invite);

        if (open !== this) { line.close(); return; }

        this.take(line);
        this.tell({ t: 'answer', code });
    }

    close ()
    {
        const { line } = this;

        super.close();
        setTimeout(() => line?.close(), 500);
    }
}

/** Leaves the room, if there is one. */
export function closeConnection ()
{
    open?.close();
}
