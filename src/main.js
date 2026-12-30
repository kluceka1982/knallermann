import Phaser from 'phaser';
import { Devices } from './input/Devices.js';
import { installFx } from './fx/index.js';
import { keepPixelsEven } from './view/density.js';
import { BootScene } from './scenes/BootScene.js';
import { IntroScene } from './scenes/IntroScene.js';
import { MatchScene } from './scenes/MatchScene.js';
import { CeremonyScene } from './scenes/CeremonyScene.js';
import { EntrantsScene } from './scenes/EntrantsScene.js';
import { LobbyScene } from './scenes/LobbyScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { NewsScene } from './scenes/NewsScene.js';
import { OnlineScene } from './scenes/OnlineScene.js';
import { PadTestScene } from './scenes/PadTestScene.js';
import { ScoresScene } from './scenes/ScoresScene.js';
import { SettingsScene } from './scenes/SettingsScene.js';
import { SetupScene } from './scenes/SetupScene.js';
import { TournamentScene } from './scenes/TournamentScene.js';

const game = new Phaser.Game({
    type: Phaser.AUTO,
    backgroundColor: '#0b0a14',
    pixelArt: true,
    disableContextMenu: true,
    scale: {
        parent: 'game',
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: 1920,
        height: 1080
    },
    //  Gamepads and keys are read by the Devices plugin
    input: { keyboard: true, gamepad: false },
    plugins: {
        global: [ { key: 'Devices', plugin: Devices, start: true, mapping: 'devices' } ]
    },
    scene: [
        BootScene, IntroScene, MenuScene, SetupScene, LobbyScene, MatchScene,
        EntrantsScene, TournamentScene, CeremonyScene, ScoresScene, SettingsScene, OnlineScene, NewsScene, PadTestScene
    ]
});

installFx(game);
keepPixelsEven(game);

if (import.meta.env.DEV)
{
    //  For looking around in the console
    window.game = game;
}

if (import.meta.hot)
{
    import.meta.hot.dispose(() => game.destroy(true));
}
