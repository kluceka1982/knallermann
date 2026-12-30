/** Every image file and the function which paints it. Sizes and frame orders follow ASSETS.md. */
import { appIcons } from './app-icons.js';
import { match, title } from './backgrounds.js';
import { avalanche, folk, menuFar, menuFront, menuNear } from './menu-scene.js';
import { curtain, eye, flyers, guests, hall, herald, podium, treasure, tub } from './ceremony.js';
import { ghosts, player, portraits } from './characters.js';
import { bombs, flame, knallermann, light, particles } from './effects.js';
import { awards, cup, medals, mine, powerups } from './items.js';
import { logo } from './logo.js';
import { decor, events, THEMES, tiles } from './tiles.js';
import { button, characters, cursor, emblem, fonts, icons, panel } from './ui.js';

const FOUR = [ 0, 1, 2, 3 ];

export const sheets = {
    ...Object.fromEntries(Object.keys(THEMES).map((name) => [ `images/tiles/${name}.png`, tiles(name) ])),
    'images/tiles/events.png': events,
    'images/tiles/decor.png': decor,

    ...Object.fromEntries(FOUR.map((id) => [ `images/players/player${id + 1}.png`, player(id) ])),
    'images/players/ghosts.png': ghosts,

    'images/items/bombs.png': bombs,
    ...Object.fromEntries(FOUR.map((level) => [ `images/items/flame${level + 1}.png`, flame(level) ])),
    'images/items/powerups.png': powerups,
    'images/items/mine.png': mine,

    'images/fx/knallermann.png': knallermann,
    'images/fx/light.png': light,
    'images/fx/particles.png': particles,

    'images/ui/portraits.png': portraits,
    'images/ui/icons.png': icons,
    'images/ui/panel.png': panel,
    ...Object.fromEntries(fonts.map((draw, i) => [ `images/ui/font${i ? `-${i + 1}` : ''}.png`, draw ])),
    'images/ui/logo.png': logo,
    'images/ui/emblem.png': emblem,
    'images/ui/button.png': button,
    'images/ui/cursor.png': cursor,
    'images/ui/characters.png': characters,
    'images/ui/podium.png': podium,
    'images/ui/cup.png': cup,
    'images/ui/medals.png': medals,
    'images/ui/awards.png': awards,

    'images/ceremony/curtain.png': curtain,
    'images/ceremony/eye.png': eye,
    'images/ceremony/guests.png': guests,
    'images/ceremony/flyers.png': flyers,
    'images/ceremony/tub.png': tub,
    'images/ceremony/herald.png': herald,
    'images/ceremony/treasure.png': treasure,

    ...appIcons,

    'images/bg/title.png': title,
    'images/bg/menu-far.png': menuFar,
    'images/bg/menu-near.png': menuNear,
    'images/bg/menu-front.png': menuFront,
    'images/menu/folk.png': folk,
    'images/menu/avalanche.png': avalanche,
    'images/bg/ceremony.png': hall,
    'images/bg/match.png': match
};
