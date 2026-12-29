/** Helpers for playing the game from the browser console: await import('/tools/testkit.js'). */
import { stepSeries } from '/src/sim/series.js';

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const key = (type, code, char = code) => window.dispatchEvent(new KeyboardEvent(type, { code, key: char }));

export async function tap (code, char = code)
{
    key('keydown', code, char);
    await sleep(60);
    key('keyup', code, char);
    await sleep(120);
}

export async function hold (code, ms)
{
    key('keydown', code);
    await sleep(ms);
    key('keyup', code);
}

export const active = () => window.game.scene.getScenes(true).map((scene) => scene.scene.key).join();
export const scene = (name) => window.game.scene.getScene(name);

/** Lets bots play the running match to its end in a moment. */
export function finishMatch ()
{
    const match = scene('Match');
    const { series } = match.driver;

    series.match.players.forEach((player) => { player.bot = true; });
    series.config.players.forEach((player) => { player.bot = true; });

    while (!series.finished)
    {
        series.break = Math.min(series.break, 2);
        stepSeries(series, []);
    }

    match.done = true;
    match.finish(series);
}
