/**
 * The art studio page. "Generate all" draws every sheet and saves it into assets/.
 *
 *   ?auto            generate and save straight away, ?auto=font only matching files
 *   ?show=players    only show sheets whose path contains this text, without saving
 *   ?zoom=4          size of the preview
 */
import { render, save, startStudio } from './studio.js';
import { sheets } from './sheets.js';

const status = document.getElementById('status');
const list = document.getElementById('sheets');
const query = new URLSearchParams(location.search);
const zoom = Number(query.get('zoom')) || 2;

async function generate (filter, saving)
{
    const chosen = Object.entries(sheets).filter(([ path ]) => path.includes(filter));

    list.replaceChildren();

    for (const [ path, draw ] of chosen)
    {
        status.textContent = `Drawing ${path}`;

        const canvas = render(draw());

        if (saving)
        {
            await save(path, canvas);
        }

        const figure = document.createElement('figure');
        const caption = document.createElement('figcaption');

        caption.textContent = `${path} (${canvas.width} x ${canvas.height})`;
        canvas.style.width = `${canvas.width * zoom}px`;
        figure.append(canvas, caption);
        list.append(figure);
    }

    status.textContent = `${saving ? 'Saved' : 'Showing'} ${chosen.length} files`;
}

await startStudio();

document.getElementById('generate').addEventListener('click', () => generate('', true));

if (query.has('auto'))
{
    await generate(query.get('auto'), true);
}
else if (query.has('show'))
{
    await generate(query.get('show'), false);
}
