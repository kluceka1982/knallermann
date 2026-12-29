/** The studio page: lists every file, plays it, checks it and saves it into assets/audio. */

import { SAMPLE_RATE, encodeWav, inspect, rmsOf, toDb } from './lib/dsp.js';
import { renderSong } from './lib/sequencer.js';
import title from './music/title.js';
import garden from './music/garden.js';
import ice from './music/ice.js';
import factory from './music/factory.js';
import desert from './music/desert.js';
import candy from './music/candy.js';
import space from './music/space.js';
import hurry from './music/hurry.js';
import ceremony from './music/ceremony.js';
import { draw, victory } from './music/jingles.js';
import { EFFECT_NAMES, renderEffect } from './sfx.js';

export const SONGS = { title, garden, ice, factory, desert, candy, space, hurry, ceremony, victory, draw };

const files = [
    ...Object.entries(SONGS).map(([ name, song ]) => ({ path: `audio/music/${name}.wav`, loop: song.loop, music: true, render: () => renderSong(song) })),
    ...EFFECT_NAMES.map((name) => ({ path: `audio/sfx/${name}.wav`, loop: false, music: false, render: () => renderEffect(name) }))
];

const status = document.getElementById('status');
let speaker = null;
let playing = null;

/** Rendered channels are kept, so listening again doesn't render again. */
async function channelsOf (file)
{
    file.channels ??= await file.render();

    return file.channels;
}

function stop ()
{
    playing?.stop();
    playing = null;
}

async function listen (file, seamOnly)
{
    speaker ??= new AudioContext();
    stop();

    const channels = await channelsOf(file);
    const buffer = speaker.createBuffer(channels.length, channels[0].length, SAMPLE_RATE);

    channels.forEach((data, i) => buffer.copyToChannel(data, i));
    playing = speaker.createBufferSource();
    playing.buffer = buffer;
    playing.loop = file.loop;
    playing.connect(speaker.destination);
    playing.start(0, seamOnly ? buffer.duration - 4 : 0);

    if (seamOnly)
    {
        playing.stop(speaker.currentTime + 8);
    }
}

/** Loudness of each track on its own, in dB. For mixing: await balance('title') in the console. */
window.balance = async (name) =>
{
    const levels = {};

    for (let i = 0; i < SONGS[name].tracks.length; i++)
    {
        const track = SONGS[name].tracks[i];

        levels[track.name] = +toDb(rmsOf(await renderSong(SONGS[name], i))).toFixed(1);
    }

    return levels;
};

async function save (file)
{
    const channels = await channelsOf(file);
    const report = inspect(channels, file);
    const response = await fetch('/__assets/save?path=' + encodeURIComponent(file.path), {
        method: 'POST',
        headers: { 'x-asset-studio': '1' },
        body: encodeWav(channels)
    });

    if (!response.ok)
    {
        report.problems.push(await response.text());
    }

    const [ seconds, peak, rms, check ] = file.cells;

    seconds.textContent = report.seconds;
    peak.textContent = report.peakDb;
    rms.textContent = report.rmsDb;
    check.textContent = report.problems.join(', ') || 'OK';
    check.className = report.problems.length ? 'bad' : 'good';

    return { path: file.path, ...report };
}

/** Renders and saves everything, or only the files whose names are given. */
async function generateAll (names = [])
{
    const chosen = names.length ? files.filter((file) => names.some((name) => file.path.endsWith(`/${name}.wav`))) : files;
    const button = document.getElementById('all');
    const reports = [];

    button.disabled = true;

    try
    {
        for (const file of chosen)
        {
            status.textContent = `Rendering ${file.path} ...`;
            reports.push(await save(file));
        }

        const bad = reports.filter((report) => report.problems.length).length;

        status.textContent = `Done. ${reports.length} files saved, ${bad} with problems.`;
    }
    catch (error)
    {
        status.textContent = `Stopped: ${error.message}`;
        throw error;
    }
    finally
    {
        button.disabled = false;
        window.audioReport = reports;
    }
}

for (const file of files)
{
    const row = document.getElementById('files').insertRow();
    const button = (label, action) =>
    {
        const element = document.createElement('button');

        element.textContent = label;
        element.addEventListener('click', action);

        return element;
    };

    row.insertCell().textContent = file.path.replace('audio/', '');
    row.insertCell().append(button('Play', () => listen(file, false)), ...(file.loop ? [ ' ', button('Loop point', () => listen(file, true)) ] : []));
    file.cells = [ row.insertCell(), row.insertCell(), row.insertCell(), row.insertCell() ];
}

document.getElementById('all').addEventListener('click', () => generateAll());
document.getElementById('stop').addEventListener('click', stop);

//  Vite reloads every open page when somebody edits the game. That would cut off a
//  running "Generate all", so the reload is refused here.
import.meta.hot?.on('vite:beforeFullReload', () =>
{
    if (document.getElementById('all').disabled)
    {
        throw new Error('Reload skipped while files are being generated');
    }
});

//  ?auto makes everything, ?auto=toot,bath only those. Use the second for single changes:
//  the browser rounds a little differently each time, and git would see every file as new.
const auto = new URLSearchParams(location.search).get('auto');

if (auto !== null)
{
    generateAll(auto.split(',').filter(Boolean));
}
