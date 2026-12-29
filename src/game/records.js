/** High scores and tournament cups, kept in the browser. They need no internet. */
const KEY = 'knallermann.records';
const LENGTH = 10;

function load ()
{
    try
    {
        const saved = JSON.parse(localStorage.getItem(KEY));

        return { scores: saved?.scores ?? [], cups: saved?.cups ?? {} };
    }
    catch
    {
        return { scores: [], cups: {} };
    }
}

const records = load();

function save ()
{
    try
    {
        localStorage.setItem(KEY, JSON.stringify(records));
    }
    catch
    {
        //  Without storage the table lasts until the page closes
    }
}

export const highScores = () => records.scores;

/** Names with their cups, the most successful first. */
export const hallOfFame = () => Object.entries(records.cups)
    .map(([ name, { cups, character } ]) => ({ name, cups, character }))
    .sort((a, b) => b.cups - a.cups || a.name.localeCompare(b.name))
    .slice(0, LENGTH);

/** Enters a score. Returns its place from 0, or -1 if it didn't make the table. */
export function addScore ({ name, character, score, mode })
{
    const entry = { name, character, score, mode, date: new Date().toISOString().slice(0, 10) };

    records.scores.push(entry);
    records.scores.sort((a, b) => b.score - a.score);
    records.scores.length = Math.min(records.scores.length, LENGTH);
    save();

    return records.scores.indexOf(entry);
}

export function addCup ({ name, character })
{
    records.cups[name] = { cups: (records.cups[name]?.cups ?? 0) + 1, character };
    save();
}
