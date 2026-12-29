/**
 * Runs a series from the inputs the host sends. See Room.js for the idea.
 * Offers the same methods as LocalDriver in src/game/drivers.js.
 */
import { DeviceInput, TICK_MS } from '../game/drivers.js';
import { hashMatch } from '../sim/match.js';
import { createSeries, stepSeries } from '../sim/series.js';
import { HASH_EVERY } from './protocol.js';

/** Ticks kept in reserve, so that a late message doesn't stop the picture. */
const RESERVE = 3;

/** Further behind than this, for example after the tab was hidden, it catches up in a rush. */
const RUSH = 45;
const RUSH_STEPS = 400;

export class OnlineDriver
{
    constructor (connection, config, seats, devices)
    {
        this.connection = connection;
        this.series = createSeries(config);
        this.online = true;
        this.paused = false;            //  only hides the player's hands, the match goes on
        this.queue = [];
        this.spare = 0;
        this.ticks = 0;
        this.lost = false;
        this.desync = false;
        this.reported = false;
        this.hands = seats
            .map((seat, i) => ({ seat: i, device: seat.device }))
            .filter(({ device }) => device && device !== 'remote')
            .map(({ seat, device }) => ({ seat, sent: 0, input: new DeviceInput(devices, device) }));
        this.connection.on('ticks', ({ f }) => this.queue.push(...f));
        this.connection.on('closed', () => { this.lost = true; });
        this.connection.on('desync', () => { this.desync = true; });
    }

    /** Sends the buttons whenever they change. */
    sendInputs ()
    {
        for (const hand of this.hands)
        {
            hand.input.sample();

            const value = hand.input.take();
            const now = this.paused ? 0 : value;

            if (now !== hand.sent)
            {
                hand.sent = now;
                this.connection.send({ t: 'input', seat: hand.seat, value: now });
            }
        }
    }

    advance (delta, beforeTick, afterTick)
    {
        this.sendInputs();

        //  A little faster when the reserve grows, a little slower when it shrinks
        const pace = 1 + Math.max(-0.1, Math.min(0.25, (this.queue.length - RESERVE) * 0.02));

        this.spare = Math.min(this.spare + delta * pace, TICK_MS * 8);

        for (let i = 0; this.queue.length > RUSH && i < RUSH_STEPS; i++)
        {
            this.step(() => {}, () => {});
        }

        while (this.spare >= TICK_MS && this.queue.length)
        {
            this.spare -= TICK_MS;
            this.step(beforeTick, afterTick);
        }

        if (this.queue.length === 0)
        {
            this.spare = Math.min(this.spare, TICK_MS);
        }

        return Math.min(1, this.spare / TICK_MS);
    }

    step (beforeTick, afterTick)
    {
        beforeTick();
        stepSeries(this.series, this.queue.shift());
        this.ticks++;
        afterTick();

        if (this.ticks % HASH_EVERY === 0)
        {
            this.connection.send({ t: 'hash', n: this.ticks, value: hashMatch(this.series.match) });
        }

        if (this.series.finished && !this.reported)
        {
            this.reported = true;
            this.connection.send({ t: 'over' });
        }
    }

    close ()
    {
        [ 'ticks', 'closed', 'desync' ].forEach((type) => this.connection.on(type, () => {}));
    }
}
