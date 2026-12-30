import { cp, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.join(ROOT, 'assets');

/** Only these kinds of file may be written by the generator pages. */
const WRITABLE = new Set([ '.png', '.wav', '.json' ]);

/**
 * Lets the generator pages in tools/ write their results into assets/.
 *
 *   POST /__assets/save?path=images/items/bomb.png     (body: the raw file)
 *
 * It exists only on the dev server. The custom header stops other web pages
 * from posting here, because a browser won't send it across origins unasked.
 */
function assetWriter ()
{
    return {
        name: 'asset-writer',
        apply: 'serve',
        configureServer (server)
        {
            server.middlewares.use('/__assets/save', async (req, res) =>
            {
                const reply = (status, text) =>
                {
                    res.statusCode = status;
                    res.end(text);
                };

                if (req.method !== 'POST' || req.headers['x-asset-studio'] !== '1')
                {
                    return reply(403, 'Forbidden');
                }

                const wanted = new URL(req.url, 'http://localhost').searchParams.get('path') ?? '';
                const target = path.resolve(ASSETS, wanted);

                if (!target.startsWith(ASSETS + path.sep) || !WRITABLE.has(path.extname(target)))
                {
                    return reply(400, 'Path must be a png, wav or json file inside assets/');
                }

                try
                {
                    const chunks = [];

                    for await (const chunk of req)
                    {
                        chunks.push(chunk);
                    }

                    await mkdir(path.dirname(target), { recursive: true });
                    await writeFile(target, Buffer.concat(chunks));

                    reply(200, 'Saved');
                }
                catch (error)
                {
                    reply(500, String(error));
                }
            });
        }
    };
}

/** The game loads the small MP3s, so the big originals of the music stay at home. */
const isOriginal = (file) => /[\\/]audio[\\/]music[\\/][^\\/]+\.wav$/.test(file);

/** assets/ sits next to index.html, so a production build has to copy it. */
function copyAssets ()
{
    let target = '';

    return {
        name: 'copy-assets',
        apply: 'build',
        configResolved (config)
        {
            target = path.resolve(config.root, config.build.outDir, 'assets');
        },
        async closeBundle ()
        {
            await cp(ASSETS, target, { recursive: true, filter: (file) => !isOriginal(file) });
        }
    };
}

export default defineConfig({
    //  HMR=off serves a page which doesn't reload while others edit files
    server: process.env.HMR === 'off' ? { hmr: false, watch: null } : {},
    cacheDir: process.env.HMR === 'off' ? 'node_modules/.vite-test' : 'node_modules/.vite',
    //  Relative, so that the game runs from any folder, such as /knallermann/ on GitHub Pages
    base: './',
    plugins: [ assetWriter(), copyAssets() ],
    build: {
        //  Keeps the bundled code apart from the game's own assets folder
        assetsDir: 'js',
        chunkSizeWarningLimit: 2000
    }
});
