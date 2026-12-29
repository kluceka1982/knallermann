/**
 * Several rounds in a row, with points, awards and the breaks between rounds.
 * Like the round itself this runs in ticks, so online everybody stays in step.
 */
import { DROPPED, TICKS } from './constants.js';
import { createMatch, stepMatch } from './match.js';

/** Points for first to fourth place in a round. */
export const PLACE_POINTS = [ 4, 2, 1, 0 ];

/** Points for the high score table. */
export const SCORE = { win: 500, kill: 200, block: 10, item: 25, chain: 100, revive: 300, survive: 2 };

export const COUNTDOWN_TICKS = 3 * TICKS;
export const BREAK_TICKS = 4 * TICKS;

const newStats = () => ({
    wins: 0, points: 0, score: 0,
    kills: 0, longestChain: 0, revives: 0, selfKills: 0, blocks: 0, items: 0, survival: 0
});

/**
 * @param {object} config
 * @param {number} config.seed
 * @param {Array}  config.players   up to four of { character, bot }
 * @param {Array}  [config.levels] level numbers, one per round, starting over at the end
 * @param {object} [config.options] rules of the round, see DEFAULT_OPTIONS
 * @param {number} [config.target]  round wins needed to win the series
 * @param {number} [config.rounds]  or: play exactly this many rounds and count points
 */
export function createSeries (config)
{
    const series = {
        config,
        round: 0,
        match: null,
        stats: config.players.map(newStats),
        lastRanking: null,
        break: 0,
        finished: false,
        events: []
    };

    startRound(series);

    return series;
}

function startRound (series)
{
    const { seed, players, options, levels = [ options?.level ?? 0 ] } = series.config;

    series.match = createMatch({
        seed: (Math.imul(seed ^ (series.round + 1), 2654435761) >>> 0) | 0,
        players,
        options: { ...options, level: levels[series.round % levels.length], countdown: COUNTDOWN_TICKS }
    });
}

export function stepSeries (series, inputs)
{
    series.events = [];

    if (series.finished)
    {
        return series;
    }

    if (series.break > 0)
    {
        if (--series.break === 0)
        {
            series.round++;
            startRound(series);
            series.events.push({ type: 'round', round: series.round });
        }

        return series;
    }

    inputs.forEach((input, id) =>
    {
        if (input === DROPPED)
        {
            series.match.players[id].bot = true;
            series.config.players[id].bot = true;
        }
    });

    stepMatch(series.match, inputs);
    series.events = series.match.events;
    count(series);

    if (series.match.over)
    {
        endRound(series);
    }

    return series;
}

/** Collects the numbers for the high scores and the special awards. */
function count (series)
{
    const { stats, match } = series;

    const add = (id, name, amount, score) =>
    {
        if (id >= 0)
        {
            stats[id][name] += amount;
            stats[id].score += score;
        }
    };

    for (const event of match.events)
    {
        switch (event.type)
        {
            case 'break': add(event.owner ?? -1, 'blocks', 1, SCORE.block); break;
            case 'pickup': add(event.player, 'items', 1, SCORE.item); break;
            case 'revive': add(event.player, 'revives', 1, SCORE.revive); break;
            case 'death':
                if (event.killer >= 0) { add(event.killer, 'kills', 1, SCORE.kill); }
                else if (event.self) { add(event.player, 'selfKills', 1, 0); }
                break;
            case 'chain':
                stats[event.owner].longestChain = Math.max(stats[event.owner].longestChain, event.count);
                stats[event.owner].score += SCORE.chain;
                break;
            default:
        }
    }

    if (match.tick > 0 && match.tick % TICKS === 0)
    {
        match.players.filter((p) => p.state === 'alive').forEach((p) => add(p.id, 'survival', 1, SCORE.survive));
    }
}

/** Places in a round: the later somebody fell, the better. Equal ticks share the worse place. */
export function rankRound (match)
{
    const fell = match.players.map((p) => (p.state === 'alive' ? Infinity : p.diedAt));

    return fell.map((tick, id) => fell.filter((other, i) => i !== id && other >= tick).length);
}

function endRound (series)
{
    const { config, match, stats } = series;

    series.lastRanking = rankRound(match);
    series.lastRanking.forEach((place, id) => { stats[id].points += PLACE_POINTS[place]; });

    if (match.winner >= 0)
    {
        stats[match.winner].wins++;
        stats[match.winner].score += SCORE.win;
    }

    const done = config.rounds
        ? series.round + 1 >= config.rounds
        : stats.some((s) => s.wins >= config.target);

    if (done)
    {
        series.finished = true;
        series.events.push({ type: 'finished' });
    }
    else
    {
        series.break = BREAK_TICKS;
    }
}

/** Player ids from best to worst. */
export function standings (series)
{
    const { stats, config } = series;
    const main = config.rounds ? 'points' : 'wins';

    return stats
        .map((s, id) => ({ id, ...s }))
        .sort((a, b) => b[main] - a[main] || b.wins - a.wins || b.kills - a.kills || b.score - a.score || a.id - b.id)
        .map((s) => s.id);
}
