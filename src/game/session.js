/** Builds what a match needs from the rules and the seats chosen in the menus. */
import { settings } from '../settings.js';
import { TICKS } from '../sim/constants.js';
import { LEVELS } from '../sim/levels.js';

export const newSeed = () => Math.floor(Math.random() * 0x7fffffff);

/** The round options for the simulation. */
export function roundOptions (rules = settings.rules)
{
    return {
        roundTicks: rules.time * TICKS,
        ghosts: rules.ghosts, chains: rules.chains, events: rules.events, characterBombs: rules.characterBombs
    };
}

/** The levels of a series, one after the other: always the same, or a shuffled list. */
export function levelOrder (rules, seed)
{
    if (rules.level >= 0)
    {
        return [ rules.level ];
    }

    const order = LEVELS.map((_, i) => i);
    let state = seed;

    for (let i = order.length - 1; i > 0; i--)
    {
        state = (Math.imul(state, 48271) >>> 0) % 0x7fffffff;

        const j = state % (i + 1);

        [ order[i], order[j] ] = [ order[j], order[i] ];
    }

    return order;
}

/** @param {Array} seats { name, character, device, bot } */
export function seriesConfig (seats, goal, { rules = settings.rules, seed = newSeed() } = {})
{
    return {
        seed,
        players: seats.map(({ character, bot, name }) => ({ character, bot: Boolean(bot), name })),
        options: roundOptions(rules),
        levels: levelOrder(rules, seed),
        ...goal
    };
}
