/**
 * The files of the intro. Boot loads them together with the rest of the game.
 *
 * bread, controller, glowish, name, tagline and ping are Phil's own logo, taken
 * over from Biostorm. tools/intro makes the others.
 */
export const INTRO_ASSETS = {
    images: {
        'intro-bread': 'images/intro/bread.png',
        'intro-controller': 'images/intro/controller.png',
        'intro-glowish': 'images/intro/glowish.png',
        'intro-name': 'images/intro/name.png',
        'intro-tagline': 'images/intro/tagline.png',
        'intro-bomb': 'images/intro/bomb.png',
        'intro-halo': 'images/intro/halo.png',
        'intro-night': 'images/intro/night.png',
        'intro-aurora': 'images/intro/aurora.png',
        'intro-den': 'images/intro/den.png',
        'intro-paw': 'images/intro/paw.png'
    },
    sheets: {
        'intro-spark': { file: 'images/intro/spark.png', w: 16, h: 16 }
    },
    audio: {
        'intro-ping': 'audio/intro/ping.wav',
        'intro-ignite': 'audio/intro/ignite.wav',
        'intro-fuse': 'audio/intro/fuse.wav',
        'intro-bang': 'audio/intro/bang.wav',
        'intro-howl': 'audio/intro/howl.wav'
    }
};
