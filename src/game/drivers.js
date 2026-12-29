/**
 * A driver moves a series forward. The match scene doesn't care whether the inputs
 * come from this computer or, as in src/net/OnlineDriver.js, from all over the world.
 */
import { TICKS, encodeInput } from '../sim/constants.js';
import { createSeries, stepSeries } from '../sim/series.js';

export const TICK_MS = 1000 / TICKS;

/** Collects what one device does between two ticks, so that no quick tap gets lost. */
export class DeviceInput
{
    constructor (devices, device)
    {
        this.devices = devices;
        this.device = device;
        this.action = false;
        this.special = false;
    }

    /** Call once per frame. */
    sample ()
    {
        this.action ||= this.devices.wasPressed(this.device, 'action');
        this.special ||= this.devices.wasPressed(this.device, 'special');
    }

    /** Call once per tick. */
    take ()
    {
        const { devices, device } = this;
        const input = encodeInput(devices.direction(device),
            this.action || devices.held(device, 'action'), this.special || devices.held(device, 'special'));

        this.action = false;
        this.special = false;

        return input;
    }
}

export class LocalDriver
{
    /** @param {Array} seats one device id per player, or null for a bot */
    constructor (config, devices, seats)
    {
        this.series = createSeries(config);
        this.inputs = seats.map((device) => (device ? new DeviceInput(devices, device) : null));
        this.spare = 0;
        this.paused = false;
        this.online = false;
    }

    /** Runs as many ticks as fit into the frame. Returns how far the next one is, from 0 to 1. */
    advance (delta, beforeTick, afterTick)
    {
        this.inputs.forEach((input) => input?.sample());

        if (this.paused)
        {
            return 1;
        }

        this.spare = Math.min(this.spare + delta, TICK_MS * 6);

        while (this.spare >= TICK_MS)
        {
            this.spare -= TICK_MS;
            beforeTick();
            stepSeries(this.series, this.inputs.map((input) => input?.take() ?? 0));
            afterTick();
        }

        return this.spare / TICK_MS;
    }

    close () {}
}
