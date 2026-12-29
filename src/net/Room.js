/**
 * An online room. It lives in the browser of whoever opened it, the host.
 *
 * The room doesn't run the game. It hands out seats, then collects everybody's buttons
 * and sends the same list of inputs to all, tick by tick. Each browser runs the same
 * simulation with the same inputs, so all of them see the same match.
 */
import { HASH_EVERY, SILENCE_MS, TICKS_PER_MESSAGE } from './protocol.js';
import { DROPPED } from '../sim/constants.js';
import { plainTimer } from './steadyTimer.js';

const SEATS = 4;
const START_DELAY = 1300;
const MESSAGE_MS = (1000 / 60) * TICKS_PER_MESSAGE;
const LONGEST_MATCH = 60 * 60 * 60;

const clampInt = (value, min, max, fallback) => (Number.isInteger(value) ? Math.min(max, Math.max(min, value)) : fallback);
const cleanName = (name) => String(name ?? '').toUpperCase().replace(/[^A-Z0-9 -]/g, '').trim().slice(0, 8);
const cleanDevice = (device) => (/^(kb|pad)[0-3]$/.test(device) ? device : null);

/** Takes only known rules, each within its limits. */
function cleanRules (rules = {})
{
    const flag = (name) => rules?.[name] !== false;

    return {
        target: clampInt(rules?.target, 1, 7, 3),
        time: clampInt(rules?.time, 60, 300, 120),
        level: clampInt(rules?.level, -1, 11, -1),
        fill: flag('fill'), ghosts: flag('ghosts'), chains: flag('chains'), events: flag('events'),
        characterBombs: flag('characterBombs'),
        grandPrix: rules?.grandPrix === true
    };
}

export class Room
{
    constructor (code, rules, startTimer = plainTimer)
    {
        this.code = code;
        this.every = startTimer;
        this.rules = cleanRules(rules);
        this.clients = new Map();       //  id -> { send(message), heard }
        this.nextId = 1;
        this.slots = Array.from({ length: SEATS }, (_, i) => this.emptySlot(i));
        this.match = null;
        this.startTimer = null;
    }

    emptySlot (character)
    {
        return { client: 0, device: null, name: '', character, ready: false };
    }

    broadcast (message)
    {
        this.clients.forEach((client) => client.send(message));
    }

    sendRoom ()
    {
        this.broadcast({ t: 'room', code: this.code, rules: this.rules, slots: this.slots, starting: this.startTimer !== null });
    }

    /** Lets somebody in. Returns their number, or 0 after telling them why not. */
    add (send)
    {
        const reason = this.match ? 'MATCH IS RUNNING, TRY AGAIN SOON' : this.clients.size >= SEATS ? 'ROOM IS FULL' : null;

        if (reason)
        {
            send({ t: 'refused', reason });

            return 0;
        }

        const id = this.nextId++;

        this.clients.set(id, { send, heard: performance.now() });
        send({ t: 'welcome', you: id });
        this.sendRoom();

        return id;
    }

    /** Drops everybody who has been silent for too long. The host calls this now and then. */
    dropSilent (hostId)
    {
        for (const [ id, client ] of this.clients)
        {
            if (id !== hostId && performance.now() - client.heard > SILENCE_MS) { this.remove(id); }
        }
    }

    remove (id)
    {
        if (!this.clients.delete(id)) { return; }

        this.slots.forEach((slot, i) => { if (slot.client === id) { this.slots[i] = this.emptySlot(slot.character); } });

        //  Bots take over in a running match
        this.match?.owners.forEach((owner, seat) =>
        {
            if (owner.client === id) { this.match.dropped.add(seat); }
        });
        this.match?.over.delete(id);

        if (this.clients.size === 0)
        {
            this.stopMatch();
            clearTimeout(this.startTimer);
        }
        else
        {
            this.checkOver();
            this.changed();
        }
    }

    //  ---- Lobby ----

    slotOf (id, device)
    {
        return this.slots.find((slot) => slot.client === id && slot.device === device);
    }

    handle (id, message)
    {
        const client = this.clients.get(id);

        if (!client || message === null || typeof message !== 'object') { return; }

        client.heard = performance.now();

        const device = cleanDevice(message.device);

        switch (message.t)
        {
            case 'bye': this.remove(id); break;
            case 'seat': this.takeSeat(id, device, cleanName(message.name)); break;
            case 'leave': this.leaveSeat(id, device); break;
            case 'change': this.changeSlot(id, device, message); break;
            case 'input': this.takeInput(id, message); break;
            case 'over': this.match?.over.add(id); this.checkOver(); break;
            case 'hash': this.compareHash(message); break;
            default:
        }
    }

    takeSeat (id, device, name)
    {
        const slot = this.slots.find((s) => s.client === 0);

        if (this.match || !device || !slot || this.slotOf(id, device)) { return; }

        Object.assign(slot, { client: id, device, name, ready: false });
        this.changed();
    }

    leaveSeat (id, device)
    {
        const slot = this.slotOf(id, device);

        if (this.match || !slot) { return; }

        this.slots[this.slots.indexOf(slot)] = this.emptySlot(slot.character);
        this.changed();
    }

    changeSlot (id, device, { name, ready, character })
    {
        const slot = this.slotOf(id, device);

        if (this.match || !slot) { return; }

        if (name !== undefined) { slot.name = cleanName(name); }
        if (ready !== undefined) { slot.ready = ready === true; }

        if (character === 1 || character === -1)
        {
            this.changeCharacter(slot, character);
        }

        this.changed();
    }

    /** Every character is used once. A free seat swaps, a taken one is skipped. */
    changeCharacter (slot, by)
    {
        for (let i = 1; i < SEATS; i++)
        {
            const character = (slot.character + by * i + SEATS * SEATS) % SEATS;
            const owner = this.slots.find((s) => s.character === character);

            if (owner.client === 0)
            {
                owner.character = slot.character;
                slot.character = character;

                return;
            }
        }
    }

    /** Tells everybody, and starts or stops the countdown to the match. */
    changed ()
    {
        const taken = this.slots.filter((slot) => slot.client !== 0);
        const complete = !this.match && taken.length > 0 && taken.every((slot) => slot.ready) && (this.rules.fill || taken.length > 1);

        if (complete && !this.startTimer)
        {
            this.startTimer = setTimeout(() => this.start(), START_DELAY);
        }
        else if (!complete && this.startTimer)
        {
            clearTimeout(this.startTimer);
            this.startTimer = null;
        }

        this.sendRoom();
    }

    //  ---- Match ----

    start ()
    {
        this.startTimer = null;

        const owners = this.slots.filter((slot) => slot.client !== 0 || this.rules.fill).map((slot) => ({ ...slot }));

        this.match = {
            owners,
            held: owners.map(() => 0), tapped: owners.map(() => 0),
            dropped: new Set(), over: new Set(), hashes: new Map(),
            tick: 0, started: performance.now(), stop: null
        };
        this.broadcast({ t: 'start', seed: Math.floor(Math.random() * 0x7fffffff), rules: this.rules, seats: owners });
        this.match.stop = this.every(() => this.sendTicks(), MESSAGE_MS / 2);
    }

    takeInput (id, { seat, value })
    {
        const { match } = this;

        if (match?.owners[seat]?.client === id && Number.isInteger(value) && value >= 0 && value < 32)
        {
            match.held[seat] = value;

            //  A button tapped between two ticks still counts
            match.tapped[seat] |= value & 24;
        }
    }

    /** Sends as many ticks as the clock says, so that a late timer is made up for. */
    sendTicks ()
    {
        const { match } = this;

        if (!match) { return; }

        const due = Math.floor((performance.now() - match.started) / MESSAGE_MS) * TICKS_PER_MESSAGE;

        while (match.tick < due)
        {
            const ticks = [];

            for (let i = 0; i < TICKS_PER_MESSAGE; i++)
            {
                ticks.push(match.owners.map((owner, seat) =>
                    (match.dropped.has(seat) ? DROPPED : match.held[seat] | (i === 0 ? match.tapped[seat] : 0))));
            }

            match.tapped.fill(0);
            this.broadcast({ t: 'ticks', n: match.tick, f: ticks });
            match.tick += TICKS_PER_MESSAGE;
        }

        if (match.tick > LONGEST_MATCH)
        {
            this.stopMatch();
        }
    }

    compareHash ({ n, value })
    {
        const hashes = this.match?.hashes;

        if (!hashes || !Number.isInteger(n) || n % HASH_EVERY !== 0) { return; }

        if (!hashes.has(n))
        {
            hashes.clear();
            hashes.set(n, value);
        }
        else if (hashes.get(n) !== value)
        {
            console.warn(`Room ${this.code}: browsers disagree at tick ${n}`);
            this.broadcast({ t: 'desync' });
        }
    }

    checkOver ()
    {
        if (this.match && this.match.over.size >= this.clients.size)
        {
            this.stopMatch();
        }
    }

    stopMatch ()
    {
        this.match?.stop();
        this.match = null;
        this.slots.forEach((slot) => { slot.ready = false; });
        this.sendRoom();
    }

    close ()
    {
        clearTimeout(this.startTimer);
        this.match?.stop();
        this.match = null;
        this.broadcast({ t: 'bye' });
        this.clients.clear();
    }
}
