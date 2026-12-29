/** Sound, comfort and the controls of every device. */
import Phaser from 'phaser';
import { applyVolume, playSfx } from '../audio/sound.js';
import { resetControls, saveSettings, settings } from '../settings.js';
import { MenuList } from '../ui/MenuList.js';
import { openPage } from '../ui/backdrop.js';
import { COLOR, HEIGHT, WIDTH, addText, goTo } from '../view/screen.js';

const ACTIONS = { up: 'UP', left: 'LEFT', down: 'DOWN', right: 'RIGHT', action: 'BOMB', special: 'SPECIAL', back: 'BACK', start: 'PAUSE' };

export class SettingsScene extends Phaser.Scene
{
    constructor ()
    {
        super('Settings');
    }

    create ()
    {
        const page = openPage(this, 'SETTINGS');

        this.headline = page.headline;
        this.footer = page.footer;
        this.device = null;
        this.asking = null;
        this.menu = new MenuList(this, [ { label: '' } ], { x: WIDTH / 2, y: 50, width: 300, rowHeight: 25, back: () => this.goBack() });
        this.showMain(0);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.devices.listen(null); saveSettings(); });
    }

    showMain (index)
    {
        const volume = (label, key) => ({
            label, value: () => String(settings[key]),
            change: (by) => { settings[key] = Phaser.Math.Clamp(settings[key] + by, 0, 10); applyVolume(); }
        });
        const toggle = (label, key) => ({ label, value: () => (settings[key] ? 'ON' : 'OFF'), change: () => { settings[key] = !settings[key]; } });

        this.device = null;
        this.headline.setText('SETTINGS');
        this.footer.setText('');
        this.menu.setRows([
            volume('MUSIC', 'music'),
            volume('SOUND EFFECTS', 'sfx'),
            toggle('SHADER EFFECTS', 'effects'),
            toggle('SCREEN SHAKE', 'shake'),
            toggle('RUMBLE', 'rumble'),
            ...[ 0, 1, 2, 3 ].map((i) => ({ label: `CONTROLS: KEYBOARD PLAYER ${i + 1}`, select: () => this.showDevice(i) })),
            { label: 'CONTROLS: GAMEPADS', select: () => this.showDevice('pad') },
            { label: 'BACK', select: () => goTo(this, 'Menu') }
        ], index);
    }

    /** @param {number|string} device number of a keyboard player, or 'pad' */
    showDevice (device, index = 0)
    {
        const bindings = device === 'pad' ? settings.pad : settings.keyboards[device];

        this.device = device;
        this.headline.setText(device === 'pad' ? 'GAMEPADS' : `KEYBOARD ${device + 1}`);
        this.footer.setText(device === 'pad' ? 'THE LEFT STICK ALWAYS STEERS TOO' : 'KEYS ALREADY IN USE ARE SWAPPED');
        this.menu.setRows([
            ...Object.keys(bindings).map((action) => ({
                label: ACTIONS[action],
                value: () => (device === 'pad' ? this.devices.padButtonName(bindings[action]) : this.devices.keyName(bindings[action])),
                select: () => this.ask(action)
            })),
            ...(device === 'pad' ? [ { label: 'TEST THE CONTROLLERS', select: () => goTo(this, 'PadTest') } ] : []),
            { label: 'RESET ALL CONTROLS', select: () => { resetControls(); this.showDevice(device); } },
            { label: 'DONE', select: () => this.goBack() }
        ], index);
    }

    /** Waits for the new key or button. */
    ask (action)
    {
        const { device } = this;
        const index = this.menu.index;

        this.menu.enabled = false;
        this.asking = [
            this.add.rectangle(0, 0, WIDTH, HEIGHT, 0x0b0a14, 0.8).setOrigin(0).setDepth(600),
            addText(this, WIDTH / 2, 160, device === 'pad' ? 'PRESS A BUTTON' : 'PRESS A KEY', { size: 3, origin: 0.5, color: COLOR.gold }).setDepth(601),
            addText(this, WIDTH / 2, 196, `FOR ${ACTIONS[action]}. ESC: CANCEL`, { origin: 0.5 }).setDepth(601)
        ];

        const heard = (input) =>
        {
            const wrongDevice = (input.type === 'pad') !== (device === 'pad') && input.code !== 'Escape';

            if (wrongDevice)
            {
                this.devices.listen(heard);

                return;
            }

            if (input.code !== 'Escape')
            {
                this.bind(action, input.type === 'pad' ? input.button : input.code);
                playSfx(this, 'join');
            }

            this.asking.forEach((part) => part.destroy());
            this.asking = null;
            this.menu.enabled = true;
            this.showDevice(device, index);
        };

        this.devices.listen(heard);
    }

    /** Sets a binding. Whoever used that key before gets the old one in return. */
    bind (action, value)
    {
        const own = this.device === 'pad' ? settings.pad : settings.keyboards[this.device];
        const all = this.device === 'pad' ? [ settings.pad ] : settings.keyboards;
        const old = own[action];

        for (const bindings of all)
        {
            for (const name of Object.keys(bindings))
            {
                if (bindings[name] === value) { bindings[name] = old; }
            }
        }

        own[action] = value;
        saveSettings();
    }

    goBack ()
    {
        if (this.device === null)
        {
            goTo(this, 'Menu');
        }
        else
        {
            this.showMain(this.device === 'pad' ? 9 : 5 + this.device);
        }
    }

    update ()
    {
        if (!this.leaving && !this.asking) { this.menu.update(); }
    }
}
