/**
 * Who sits where on this computer. The lobby scene draws a model like this one,
 * and src/net/OnlineLobby.js offers the same methods for online rooms.
 *
 * A slot is { kind, name, character, device, ready, entrant }. Kinds are
 * 'open' (anybody may join), 'reserved' (a tournament player still to sit down), 'human' and 'bot'.
 */
import { saveSettings, settings } from '../settings.js';
import { CHARACTER_NAMES } from '../view/screen.js';

export class LocalLobby
{
    /** @param {Array} [entrants] fixed players of a tournament match */
    constructor (entrants = null)
    {
        this.fixed = entrants !== null;
        this.slots = entrants
            ? entrants.map((entrant, i) => ({
                kind: entrant.bot ? 'bot' : 'reserved', name: entrant.name, character: i,
                device: null, ready: Boolean(entrant.bot), entrant: entrant.id
            }))
            : Array.from({ length: 4 }, (_, i) => this.openSlot(i));
    }

    openSlot (character)
    {
        return { kind: 'open', name: '', character, device: null, ready: false };
    }

    slotOf (device)
    {
        return this.slots.find((slot) => slot.device === device);
    }

    join (device)
    {
        const slot = this.slots.find(({ kind }) => kind === 'open' || kind === 'reserved');

        if (!slot || this.slotOf(device))
        {
            return false;
        }

        if (slot.kind === 'open')
        {
            slot.name = settings.names[device] ?? CHARACTER_NAMES[slot.character];
        }

        Object.assign(slot, { kind: 'human', device, ready: false });

        return true;
    }

    leave (device)
    {
        const slot = this.slotOf(device);

        if (this.fixed)
        {
            Object.assign(slot, { kind: 'reserved', device: null, ready: false });
        }
        else
        {
            Object.assign(slot, this.openSlot(slot.character));
        }
    }

    /** Takes the next character. Whoever has it gets the old one, unless they are ready. */
    changeCharacter (device, by)
    {
        const slot = this.slotOf(device);

        for (let i = 1; i < 4; i++)
        {
            const character = (slot.character + by * i + 4 * 4) % 4;
            const owner = this.slots.find((other) => other.character === character);

            if (!owner || owner.kind !== 'human')
            {
                const hadDefaultName = !this.fixed && slot.name === CHARACTER_NAMES[slot.character];

                if (owner) { owner.character = slot.character; }

                slot.character = character;

                if (hadDefaultName) { slot.name = CHARACTER_NAMES[character]; }

                return;
            }
        }
    }

    rename (device, name)
    {
        this.slotOf(device).name = name;
        settings.names[device] = name;
        saveSettings();
    }

    setReady (device, ready)
    {
        this.slotOf(device).ready = ready;
    }

    get canRename ()
    {
        return !this.fixed;
    }

    /** True once everybody who joined is ready and there are enough players. */
    get complete ()
    {
        const humans = this.slots.filter((slot) => slot.kind === 'human');
        const waiting = this.slots.some((slot) => slot.kind === 'reserved');
        const players = this.fixed || settings.rules.fill ? this.slots.length : humans.length;

        return !waiting && (this.fixed || humans.length > 0) && humans.every((slot) => slot.ready) && players >= 2;
    }

    /** The seats for the match, with bots on the open chairs if the rules say so. */
    seats ()
    {
        return this.slots
            .filter((slot) => slot.kind !== 'open' || settings.rules.fill)
            .map(({ kind, name, character, device, entrant }) => ({
                name: name || CHARACTER_NAMES[character], character, device, entrant, bot: kind !== 'human'
            }));
    }
}
