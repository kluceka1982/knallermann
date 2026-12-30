/** Music and effects. Missing files are skipped, so the game also runs without any audio. */
import Phaser from 'phaser';
import loops from '../../assets/audio/music/loops.json';
import { JINGLES, MUSIC } from '../config/assets.js';
import { settings } from '../settings.js';

const FADE = 500;

/** Evens out how loud the effects feel. Steady tones seem louder than bangs. */
const LOUDNESS = {
    detonate: 0.5, countdown: 0.55, alarm: 0.6, join: 0.65, mine: 0.65, warn: 0.65, go: 0.7, ghost: 0.7, explode: 0.9
};

let current = null;     //  { key, sound }
let wanted = null;      //  the track asked for last, which may still be loading

/** Music files are big, so each one is fetched when it is first needed. */
export function loadMusic (scene, name, done = () => {})
{
    const key = `music-${name}`;
    const file = MUSIC[name] ?? JINGLES[name];

    if (!file || scene.cache.audio.exists(key))
    {
        done();

        return;
    }

    scene.load.setPath('assets/');
    scene.load.audio(key, file);
    scene.load.once(`${Phaser.Loader.Events.FILE_KEY_COMPLETE}audio-${key}`, done);
    scene.load.start();
}

/**
 * Starts a looping track. The MP3 has a margin on both sides, and only the part between
 * them repeats, see tools/audio/compress.mjs. A file whose length doesn't match
 * loops.json was replaced by hand, and repeats as a whole.
 */
function startLoop (sound, name, config)
{
    const { margin, seconds: { [name]: seconds } } = loops;

    //  Browsers which keep the silence of the MP3 format come out up to 0.06 s longer
    if (seconds && Math.abs(sound.totalDuration - seconds - margin * 2) < 0.08)
    {
        sound.addMarker({ name: 'loop', start: margin, duration: seconds });
        sound.play('loop', config);
    }
    else
    {
        sound.play(config);
    }
}

const musicVolume = () => (settings.music / 10) ** 1.5 * 0.7;
const sfxVolume = () => (settings.sfx / 10) ** 1.5;

/** `key` is a cache key such as 'intro-sting', or a name from SFX such as 'explode'. */
export function playSfx (scene, key, config = {})
{
    const cached = scene.cache.audio.exists(`sfx-${key}`) ? `sfx-${key}` : key;

    //  Effects from before the browser unlocks audio would all play at once later
    if (scene.cache.audio.exists(cached) && !scene.sound.locked && settings.sfx > 0)
    {
        scene.sound.play(cached, { ...config, volume: (config.volume ?? 1) * (LOUDNESS[key] ?? 1) * sfxVolume() });
    }
}

/** Changes the looping music. Asking for the track which is already playing does nothing. */
export function playMusic (scene, key, config = {})
{
    const cached = MUSIC[key] ? `music-${key}` : key;

    wanted = cached;

    if (current?.key === cached)
    {
        return;
    }

    fadeOut();
    loadMusic(scene, key, () =>
    {
        //  Something else may have been asked for in the meantime
        if (wanted !== cached || current || !scene.cache.audio.exists(cached))
        {
            return;
        }

        const sound = scene.sound.add(cached);

        startLoop(sound, key, { loop: true, ...config, volume: musicVolume() });
        current = { key: cached, sound };
    });
}

export function stopMusic ()
{
    wanted = null;
    fadeOut();
}

function fadeOut ()
{
    if (!current)
    {
        return;
    }

    const { sound } = current;

    current = null;

    //  The scene's tweens may end with the scene, so the fade can't depend on them
    const steps = 10;
    const from = sound.volume;

    for (let i = 1; i <= steps; i++)
    {
        setTimeout(() =>
        {
            if (i < steps) { sound.setVolume(from * (1 - i / steps)); }
            else { sound.destroy(); }
        }, (FADE / steps) * i);
    }
}

/** Plays a short tune once, with the music out of the way. */
export function playJingle (scene, key)
{
    stopMusic();
    loadMusic(scene, key, () =>
    {
        if (settings.music > 0 && scene.cache.audio.exists(`music-${key}`))
        {
            scene.sound.play(`music-${key}`, { volume: musicVolume() });
        }
    });
}

/** Call after the volume settings change. */
export function applyVolume ()
{
    current?.sound.setVolume(musicVolume());
}
