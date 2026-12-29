/** Everything the player can change, kept in the browser between visits. */
import { cleanName } from './config/names.js';

const KEY = 'knallermann.settings';

/**
 * Keys are physical positions (KeyboardEvent.code), so they stay in the same place on
 * every keyboard layout, and the number pad is never confused with the arrows.
 */
export const DEFAULT_KEYBOARDS = [
    { up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD', action: 'Space', special: 'KeyE' },
    { up: 'ArrowUp', left: 'ArrowLeft', down: 'ArrowDown', right: 'ArrowRight', action: 'Enter', special: 'Slash' },
    { up: 'KeyI', left: 'KeyJ', down: 'KeyK', right: 'KeyL', action: 'KeyN', special: 'KeyO' },
    { up: 'Numpad8', left: 'Numpad4', down: 'Numpad5', right: 'Numpad6', action: 'Numpad0', special: 'NumpadDecimal' }
];

/** Button numbers of the browser's standard gamepad. The left stick always steers too. */
export const DEFAULT_PAD = { up: 12, left: 14, down: 13, right: 15, action: 0, special: 2, back: 1, start: 9 };

export const DEFAULT_RULES = {
    target: 3, time: 120, fill: true, level: -1,
    ghosts: true, chains: true, events: true, characterBombs: true
};

const defaults = () => ({
    music: 6, sfx: 8, shake: true, rumble: true, effects: true,
    keyboards: structuredClone(DEFAULT_KEYBOARDS),
    pad: { ...DEFAULT_PAD },
    rules: { ...DEFAULT_RULES },
    names: {}
});

function load ()
{
    const base = defaults();

    try
    {
        const saved = JSON.parse(localStorage.getItem(KEY)) ?? {};

        return {
            ...base, ...saved,
            keyboards: base.keyboards.map((keys, i) => ({ ...keys, ...saved.keyboards?.[i] })),
            pad: { ...base.pad, ...saved.pad },
            rules: { ...base.rules, ...saved.rules },
            names: Object.fromEntries(Object.entries(saved.names ?? {}).map(([ device, name ]) => [ device, cleanName(name) ]))
        };
    }
    catch
    {
        return base;
    }
}

export const settings = load();

export function saveSettings ()
{
    try
    {
        localStorage.setItem(KEY, JSON.stringify(settings));
    }
    catch
    {
        //  Private windows may refuse storage. The settings then last until the page closes
    }
}

export function resetControls ()
{
    settings.keyboards = structuredClone(DEFAULT_KEYBOARDS);
    settings.pad = { ...DEFAULT_PAD };
    saveSettings();
}
