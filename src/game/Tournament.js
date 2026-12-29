/**
 * A party tournament for 2 to 12 people.
 *
 * Up to four play one Grand Prix of five rounds. With more, everybody plays two heats
 * of two rounds, and the four with the most points meet in the final.
 */
import { newSeed } from './session.js';

export const MIN_ENTRANTS = 2;
export const MAX_ENTRANTS = 12;

const HEATS_EACH = 2;

const emptyStats = () => ({
    wins: 0, points: 0, score: 0, kills: 0, longestChain: 0, revives: 0, selfKills: 0, blocks: 0, items: 0, survival: 0
});

function shuffled (list)
{
    const copy = [ ...list ];

    for (let i = copy.length - 1; i > 0; i--)
    {
        const j = newSeed() % (i + 1);

        [ copy[i], copy[j] ] = [ copy[j], copy[i] ];
    }

    return copy;
}

/** Splits everybody into heats of two to four, with nobody twice in the same one. */
export function drawHeats (count)
{
    //  A draw can paint itself into a corner and overfill a heat. Then it is drawn again
    for (;;)
    {
        const heats = tryDraw(count);

        if (heats.every((heat) => heat.length >= 2 && heat.length <= 4))
        {
            return heats;
        }
    }
}

function tryDraw (count)
{
    const seats = count * HEATS_EACH;
    const heats = Array.from({ length: Math.ceil(seats / 4) }, () => []);

    for (let pass = 0; pass < HEATS_EACH; pass++)
    {
        for (const id of shuffled(Array.from({ length: count }, (_, i) => i)))
        {
            //  The emptiest heat which doesn't have this player yet
            heats.filter((heat) => !heat.includes(id)).sort((a, b) => a.length - b.length)[0].push(id);
        }
    }

    return heats;
}

export class Tournament
{
    /** @param {Array} entrants { name, bot } */
    constructor (entrants)
    {
        this.entrants = entrants.map((entrant, id) => ({ ...entrant, id, character: id % 4, stats: emptyStats() }));
        this.grandPrix = entrants.length <= 4;
        this.heats = this.grandPrix ? [] : drawHeats(entrants.length);
        this.played = 0;
        this.finalists = null;
        this.finalResult = null;
    }

    get isFinal ()
    {
        return this.played >= this.heats.length;
    }

    get finished ()
    {
        return this.finalResult !== null;
    }

    get title ()
    {
        return this.grandPrix ? 'GRAND PRIX' : this.isFinal ? 'THE FINAL' : `HEAT ${this.played + 1} OF ${this.heats.length}`;
    }

    /** Who plays next, and how many rounds. */
    next ()
    {
        if (!this.isFinal)
        {
            return { players: this.heats[this.played].map((id) => this.entrants[id]), rounds: 2 };
        }

        this.finalists ??= this.grandPrix ? this.entrants : this.table().slice(0, 4);

        return { players: this.finalists, rounds: this.grandPrix ? 5 : 3 };
    }

    table ()
    {
        return [ ...this.entrants ].sort((a, b) =>
            b.stats.points - a.stats.points || b.stats.wins - a.stats.wins || b.stats.score - a.stats.score || a.id - b.id);
    }

    /** Takes the result of a match. Its seats carry the entrant's number as `entrant`. */
    record ({ standings, stats, seats })
    {
        seats.forEach((seat, i) =>
        {
            const entrant = this.entrants[seat.entrant];

            entrant.character = seat.character;

            Object.entries(stats[i]).forEach(([ name, value ]) =>
            {
                entrant.stats[name] = name === 'longestChain' ? Math.max(entrant.stats[name], value) : entrant.stats[name] + value;
            });
        });

        if (this.isFinal)
        {
            this.finalResult = standings.map((i) => this.entrants[seats[i].entrant]);
        }
        else
        {
            this.played++;
        }
    }

    /** Everybody from first to last: the finalists as they finished, then the rest by points. */
    ranking ()
    {
        return [ ...this.finalResult, ...this.table().filter((entrant) => !this.finalResult.includes(entrant)) ];
    }
}
