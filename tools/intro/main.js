/**
 * The intro studio: draws the pictures with PixiJS and renders the sounds with
 * WebAudio, then saves both into assets/.
 *
 * It does NOT make bread.png, controller.png, glowish.png, name.png, tagline.png
 * and ping.wav. Those are Phil's own logo files, taken over from Biostorm.
 */
import { render, save, startStudio } from './studio.js';
import { pictures } from './pictures.js';
import { renderSounds } from './sounds.js';

const status = document.getElementById('status');
const results = document.getElementById('results');

function show (path, element)
{
    const figure = document.createElement('figure');
    const caption = document.createElement('figcaption');

    caption.textContent = path;
    figure.append(element, caption);
    results.append(figure);
}

async function generateAll ()
{
    results.replaceChildren();

    for (const [ path, picture ] of Object.entries(pictures))
    {
        const canvas = render(picture);

        await save(path, await new Promise((resolve) => canvas.toBlob(resolve, 'image/png')));

        canvas.style.width = `${canvas.width * 3}px`;
        show(path, canvas);
    }

    for (const [ path, blob ] of Object.entries(await renderSounds()))
    {
        await save(path, blob);

        const player = document.createElement('audio');

        player.controls = true;
        player.src = URL.createObjectURL(blob);
        show(path, player);
    }

    status.textContent = 'Saved everything';
}

await startStudio();

document.getElementById('generate').addEventListener('click', generateAll);

if (new URLSearchParams(location.search).has('auto'))
{
    await generateAll();
}
