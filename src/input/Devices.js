/**
 * Every keyboard half and gamepad, as one global plugin: `this.devices` in each scene.
 *
 * A device is 'kb0' to 'kb3' (four players on one keyboard) or 'pad0' to 'pad3'.
 * Actions are up, down, left, right, action, special, back and start.
 */
import Phaser from 'phaser';
import { settings } from '../settings.js';

const DIRECTIONS = [ 'up', 'right', 'down', 'left' ];
const STICK = 0.45;
const REPEAT_DELAY = 380;
const REPEAT_RATE = 110;

/** Keys which always work in menus, unless a player has claimed them. */
const MENU_KEYS = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'action', Escape: 'back'
};

const KEY_NAMES = {
    Space: 'SPACE', Enter: 'ENTER', ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT',
    NumpadDecimal: 'NUM .', NumpadEnter: 'NUM ENTER', NumpadAdd: 'NUM +', NumpadSubtract: 'NUM -',
    ShiftLeft: 'L SHIFT', ShiftRight: 'R SHIFT', ControlLeft: 'L CTRL', ControlRight: 'R CTRL', Backspace: 'BACKSP', Tab: 'TAB'
};

const PAD_NAMES = [ 'A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'SELECT', 'START', 'L3', 'R3', 'D-UP', 'D-DOWN', 'D-LEFT', 'D-RIGHT' ];

export class Devices extends Phaser.Plugins.BasePlugin
{
    start ()
    {
        this.codes = new Set();         //  keys which are down right now
        this.queue = [];                //  presses since the last frame
        this.pressed = [];              //  presses of this frame: { device, action, repeat }
        this.typed = [];                //  raw keyboard events of this frame, for typing names
        this.typedQueue = [];
        this.order = new Map();         //  'device:action' -> when it went down, so the latest direction wins
        this.pads = [];                 //  what each seat's gamepad does right now, or null
        this.slots = [ -1, -1, -1, -1 ];    //  the browser's number of the pad on each seat
        this.lastPads = [];             //  which kind of pad sat there last
        this.listener = null;
        this.clock = 0;

        this.onDown = (event) => this.keyDown(event);
        this.onUp = (event) => this.keyUp(event);
        this.onBlur = () => this.releaseKeys();

        window.addEventListener('keydown', this.onDown);
        window.addEventListener('keyup', this.onUp);
        window.addEventListener('blur', this.onBlur);
        this.game.events.on(Phaser.Core.Events.PRE_STEP, this.poll, this);

        //  Chromium can tell which letter is printed on a key
        navigator.keyboard?.getLayoutMap?.().then((map) => { this.layout = map; }).catch(() => {});
    }

    destroy ()
    {
        window.removeEventListener('keydown', this.onDown);
        window.removeEventListener('keyup', this.onUp);
        window.removeEventListener('blur', this.onBlur);
        this.game.events.off(Phaser.Core.Events.PRE_STEP, this.poll, this);
        super.destroy();
    }

    //  ---- Asking ----

    held (device, action)
    {
        return this.order.has(`${device}:${action}`);
    }

    /** The direction pressed last on a device: 0 up, 1 right, 2 down, 3 left, or -1. */
    direction (device)
    {
        let best = -1;
        let latest = -1;

        DIRECTIONS.forEach((name, dir) =>
        {
            const since = this.order.get(`${device}:${name}`) ?? -1;

            if (since > latest)
            {
                latest = since;
                best = dir;
            }
        });

        return best;
    }

    /** Presses of this frame. Held directions repeat, which menus want and the game doesn't. */
    presses (withRepeats = true)
    {
        return withRepeats ? this.pressed : this.pressed.filter((press) => !press.repeat);
    }

    wasPressed (device, action)
    {
        return this.pressed.some((press) => press.device === device && press.action === action && !press.repeat);
    }

    isConnected (device)
    {
        return device.startsWith('kb') || Boolean(this.pads[Number(device.slice(3))]);
    }

    name (device)
    {
        return device.startsWith('kb') ? `KEYS ${Number(device.slice(2)) + 1}` : `PAD ${Number(device.slice(3)) + 1}`;
    }

    /** What is written on the button for an action, such as "SPACE" or "A". */
    buttonName (device, action)
    {
        return device.startsWith('kb')
            ? this.keyName(settings.keyboards[Number(device.slice(2))][action])
            : this.padButtonName(settings.pad[action]);
    }

    keyName (code = '')
    {
        const printed = this.layout?.get(code);

        return KEY_NAMES[code] ?? (printed && printed.charCodeAt(0) < 127 ? printed.toUpperCase() : null) ??
            code.replace('Key', '').replace('Digit', '').replace('Numpad', 'NUM ').toUpperCase();
    }

    padButtonName (button)
    {
        return PAD_NAMES[button] ?? `BUTTON ${button}`;
    }

    /** Hands the next raw key or pad button to a callback instead of the game. */
    listen (callback)
    {
        this.listener = callback;
    }

    rumble (device, strength, duration)
    {
        if (settings.rumble && device?.startsWith('pad'))
        {
            const pad = navigator.getGamepads()[this.slots[Number(device.slice(3))]];

            pad?.vibrationActuator?.playEffect?.('dual-rumble', {
                duration, strongMagnitude: strength, weakMagnitude: strength
            }).catch(() => {});
        }
    }

    //  ---- Keyboard ----

    actionsFor (code)
    {
        const found = [];

        settings.keyboards.forEach((keys, i) => Object.entries(keys).forEach(([ action, bound ]) =>
        {
            if (bound === code)
            {
                found.push([ `kb${i}`, action ]);
            }
        }));

        if (code === 'Escape' || (found.length === 0 && MENU_KEYS[code]))
        {
            found.push([ 'menu', MENU_KEYS[code] ]);
        }

        return found;
    }

    keyDown (event)
    {
        if (event.ctrlKey || event.altKey || event.metaKey)
        {
            return;
        }

        const actions = this.actionsFor(event.code);

        if (actions.length || event.code === 'Backspace' || event.code === 'Tab')
        {
            event.preventDefault();
        }

        this.typedQueue.push(event);

        if (event.repeat)
        {
            return;
        }

        if (this.listener)
        {
            const callback = this.listener;

            this.listener = null;
            callback({ type: 'key', code: event.code });

            return;
        }

        this.codes.add(event.code);
        actions.forEach(([ device, action ]) => this.press(device, action));
    }

    keyUp (event)
    {
        this.codes.delete(event.code);
        this.actionsFor(event.code).forEach(([ device, action ]) => this.release(device, action));
    }

    releaseKeys ()
    {
        this.codes.clear();
        this.order.clear();
        this.pads.forEach((pad) => pad?.actions.clear());    //  what is still held counts as pressed again
    }

    //  ---- Both ----

    press (device, action)
    {
        this.order.set(`${device}:${action}`, ++this.clock);
        this.queue.push({ device, action, repeat: false, since: performance.now() });
    }

    release (device, action)
    {
        this.order.delete(`${device}:${action}`);
    }

    /** Runs before every frame. */
    poll ()
    {
        this.pollPads();
        this.pressed = this.queue;
        this.queue = [];
        this.typed = this.typedQueue;
        this.typedQueue = [];
        this.addRepeats();
    }

    addRepeats ()
    {
        const now = performance.now();

        this.repeats ??= new Map();
        this.pressed.forEach(({ device, action }) => this.repeats.set(`${device}:${action}`, now + REPEAT_DELAY));

        for (const [ key, due ] of this.repeats)
        {
            const [ device, action ] = key.split(':');

            if (!this.order.has(key) || !DIRECTIONS.includes(action))
            {
                this.repeats.delete(key);
            }
            else if (now >= due)
            {
                this.repeats.set(key, now + REPEAT_RATE);
                this.pressed.push({ device, action, repeat: true });
            }
        }
    }

    //  ---- Gamepads ----

    /**
     * Browsers number their pads as they like, and Chrome has eight slots for them. So a pad
     * takes the next free seat, pad0 to pad3, with its first button press or push of the stick.
     */
    pollPads ()
    {
        const raw = [ ...navigator.getGamepads?.() ?? [] ].filter((pad) => pad && pad.connected !== false);

        for (const pad of raw)
        {
            if (!this.slots.includes(pad.index) && this.isActive(pad)) { this.seatPad(pad); }
        }

        for (let i = 0; i < 4; i++)
        {
            const pad = raw.find(({ index }) => index === this.slots[i]);
            const before = this.pads[i];

            if (!pad)
            {
                this.slots[i] = -1;

                if (before)
                {
                    this.pads[i] = null;
                    before.actions.forEach((action) => this.release(`pad${i}`, action));
                }

                continue;
            }

            const buttons = pad.buttons.map((button) => button.pressed || button.value > 0.5);

            this.pads[i] = { id: pad.id, standard: pad.mapping === 'standard', axes: [ ...pad.axes ], buttons, actions: this.padActions(pad, buttons) };
            this.comparePad(i, before ?? { buttons: [], actions: new Set() }, this.pads[i]);
        }
    }

    isActive (pad)
    {
        return pad.buttons.some((button) => button.pressed) || pad.axes.slice(0, 2).some((axis) => Math.abs(axis) > STICK && Math.abs(axis) <= 1);
    }

    /** A pad which was gone for a moment gets its old seat back, if that is still free. */
    seatPad ({ index, id })
    {
        const free = [ 0, 1, 2, 3 ].filter((i) => this.slots[i] < 0);
        const seat = free.find((i) => this.lastPads[i] === id) ?? free[0];

        if (seat === undefined) { return; }

        this.slots[seat] = index;
        this.lastPads[seat] = id;
    }

    padActions (pad, buttons)
    {
        const actions = new Set();

        for (const [ action, button ] of Object.entries(settings.pad))
        {
            if (buttons[button])
            {
                actions.add(action);
            }
        }

        const [ x = 0, y = 0 ] = pad.axes;

        if (Math.max(Math.abs(x), Math.abs(y)) > STICK)
        {
            actions.add(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up'));
        }

        //  Pads the browser doesn't know often report their D-pad as one axis: up is -1, then clockwise
        const hat = pad.mapping === 'standard' ? undefined : pad.axes[9];

        if (hat !== undefined && hat >= -1 && hat <= 1.01)
        {
            const turn = Math.round((hat + 1) * 3.5);

            if (turn === 7 || turn <= 1) { actions.add('up'); }
            if (turn >= 1 && turn <= 3) { actions.add('right'); }
            if (turn >= 3 && turn <= 5) { actions.add('down'); }
            if (turn >= 5 && turn <= 7) { actions.add('left'); }
        }

        return actions;
    }

    comparePad (i, before, now)
    {
        const fresh = now.buttons.findIndex((down, button) => down && !before.buttons[button]);

        if (this.listener && fresh >= 0)
        {
            const callback = this.listener;

            this.listener = null;
            callback({ type: 'pad', button: fresh });

            return;
        }

        now.actions.forEach((action) => { if (!before.actions.has(action)) { this.press(`pad${i}`, action); } });
        before.actions.forEach((action) => { if (!now.actions.has(action)) { this.release(`pad${i}`, action); } });
    }
}
