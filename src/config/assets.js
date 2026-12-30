/**
 * Every file the game loads. ASSETS.md describes what goes in each one.
 *
 * To replace art or audio, overwrite the file in assets/. Nothing here needs to
 * change as long as the frame size and frame order stay the same.
 */

export const ARENAS = [ 'garden', 'ice', 'factory', 'desert', 'candy', 'space' ];

export const PLAYER_KEYS = [ 'player1', 'player2', 'player3', 'player4' ];

/** Single pictures: key -> file. */
export const IMAGES = {
    'show-curtain': 'images/ceremony/curtain.png',
    'bg-title': 'images/bg/title.png',
    'bg-menu-far': 'images/bg/menu-far.png',
    'bg-menu-near': 'images/bg/menu-near.png',
    'bg-menu-front': 'images/bg/menu-front.png',
    'bg-ceremony': 'images/bg/ceremony.png',
    podium: 'images/ui/podium.png',
    'bg-match': 'images/bg/match.png',
    light: 'images/fx/light.png',
    emblem: 'images/ui/emblem.png',
    logo: 'images/ui/logo.png',
    panel: 'images/ui/panel.png'
};

/** The font for text of size 1 to 4: key -> file. Its cells are 8 x 8 units times the size. */
export const FONTS = {
    font: 'images/ui/font.png',
    'font-2': 'images/ui/font-2.png',
    'font-3': 'images/ui/font-3.png',
    'font-4': 'images/ui/font-4.png'
};

/** Sheets of same-sized frames: key -> file and frame size in units, see src/view/density.js. */
export const SHEETS = {
    'menu-folk': { file: 'images/menu/folk.png', w: 40, h: 40 },
    'menu-avalanche': { file: 'images/menu/avalanche.png', w: 72, h: 72 },
    ...Object.fromEntries(ARENAS.map((name) => [ `tiles-${name}`, { file: `images/tiles/${name}.png`, w: 24, h: 24 } ])),
    ...Object.fromEntries(PLAYER_KEYS.map((name) => [ name, { file: `images/players/${name}.png`, w: 32, h: 40 } ])),
    ghosts: { file: 'images/players/ghosts.png', w: 32, h: 40 },
    'tiles-events': { file: 'images/tiles/events.png', w: 24, h: 24 },
    'tiles-decor': { file: 'images/tiles/decor.png', w: 24, h: 24 },
    'show-eye': { file: 'images/ceremony/eye.png', w: 112, h: 112 },
    'show-guests': { file: 'images/ceremony/guests.png', w: 24, h: 32 },
    'show-flyers': { file: 'images/ceremony/flyers.png', w: 40, h: 32 },
    'show-tub': { file: 'images/ceremony/tub.png', w: 48, h: 32 },
    'show-herald': { file: 'images/ceremony/herald.png', w: 48, h: 48 },
    'show-treasure': { file: 'images/ceremony/treasure.png', w: 8, h: 8 },
    bombs: { file: 'images/items/bombs.png', w: 24, h: 24 },
    ...Object.fromEntries([ 1, 2, 3, 4 ].map((n) => [ `flame${n}`, { file: `images/items/flame${n}.png`, w: 24, h: 24 } ])),
    knallermann: { file: 'images/fx/knallermann.png', w: 192, h: 192 },
    powerups: { file: 'images/items/powerups.png', w: 24, h: 24 },
    mine: { file: 'images/items/mine.png', w: 24, h: 24 },
    particles: { file: 'images/fx/particles.png', w: 8, h: 8 },
    portraits: { file: 'images/ui/portraits.png', w: 32, h: 32 },
    button: { file: 'images/ui/button.png', w: 24, h: 24 },
    cursor: { file: 'images/ui/cursor.png', w: 16, h: 16 },
    characters: { file: 'images/ui/characters.png', w: 64, h: 80 },
    cup: { file: 'images/ui/cup.png', w: 48, h: 48 },
    medals: { file: 'images/ui/medals.png', w: 24, h: 24 },
    awards: { file: 'images/ui/awards.png', w: 24, h: 24 },
    icons: { file: 'images/ui/icons.png', w: 16, h: 16 }
};

/** Frame numbers in a tiles-* sheet. */
export const TILE = {
    FLOOR_A: 0,
    FLOOR_B: 1,
    FLOOR_A_SHADED: 2,
    FLOOR_B_SHADED: 3,
    PILLAR: 4,
    WALL_H: 5,
    WALL_V: 6,
    WALL_CORNER: 7,
    SOFT: 8,
    SOFT_BREAK_FIRST: 9,
    SOFT_BREAK_LAST: 14,
    FALLING: 15
};

/** Frame numbers in the tiles-events sheet. */
export const EVENT_TILE = { ICE_A: 0, ICE_B: 1, BELT_FIRST: 2, BELT_LAST: 5, DANGER_A: 6, DANGER_B: 7, ARROW_A: 8, ARROW_B: 9, WARP_A: 10, WARP_B: 11, TURNER_A: 12, TURNER_B: 13 };

/** First frame of a power-up kind in the powerups sheet. The shimmer frame is one row (8) further. */
export const powerupFrame = (kind) => (kind < 8 ? kind : kind + 8);

/** Frame numbers in the icons sheet. */
export const ICON = {
    BOMB: 0, FIRE: 1, SPEED: 2, KEYBOARD: 3, GAMEPAD: 4, BOT: 5, EMPTY: 6, TROPHY: 7,
    GHOST: 8, ICE: 9, BELT: 10, BLACKOUT: 11, GRAVITY: 12, CHAIN: 13, ONLINE: 14, SOUND: 15
};

/** Frame numbers in the particles sheet. */
export const PARTICLE = {
    SPARK: 0, EMBER: 1, SMOKE: 2, DEBRIS_A: 3, DEBRIS_B: 4, STAR: 5, CONFETTI: 6, DUST: 7
};

/** Looping tracks, and short jingles which play once. `npm run music` makes the MP3s from the WAVs beside them. */
export const MUSIC = {
    title: 'audio/music/title.mp3',
    garden: 'audio/music/garden.mp3',
    ice: 'audio/music/ice.mp3',
    factory: 'audio/music/factory.mp3',
    desert: 'audio/music/desert.mp3',
    candy: 'audio/music/candy.mp3',
    space: 'audio/music/space.mp3',
    hurry: 'audio/music/hurry.mp3',
    ceremony: 'audio/music/ceremony.mp3'
};

export const JINGLES = {
    victory: 'audio/music/victory.mp3',
    draw: 'audio/music/draw.mp3'
};

const SFX_NAMES = [
    'place', 'explode', 'break', 'pickup', 'curse', 'shield', 'kick', 'death',
    'countdown', 'go', 'alarm', 'drop', 'move', 'select', 'join', 'back',
    'bounce', 'stick', 'roll', 'hunt', 'chain', 'charge', 'knallermann',
    'ghost', 'boo', 'push', 'revive', 'warn', 'ice', 'belt', 'blackout', 'gravity',
    'teleport', 'throw', 'detonate', 'mine', 'star', 'swap', 'freeze',
    'drumroll', 'cup', 'applause', 'points', 'highscore',
    'curtain', 'toot', 'eye', 'bath', 'cheer'
];

export const SFX = Object.fromEntries(SFX_NAMES.map((name) => [ name, `audio/sfx/${name}.wav` ]));
