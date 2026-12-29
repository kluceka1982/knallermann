/** Asks for a name or a room code. Keyboards just type, gamepads pick letters from a grid. */
import { playSfx } from '../audio/sound.js';
import { NAME_LENGTH } from '../config/names.js';
import { COLOR, HEIGHT, WIDTH, addPanel, addText } from '../view/screen.js';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGITS = '0123456789';
const COLUMNS = 10;

export class NameEntry
{
    /**
     * @param {string} device whose turn it is, such as 'kb0' or 'pad1'
     * @param {function} done gets the new text, or the old one if nothing was entered
     * @param {object} [options] { title, digits, length }
     */
    constructor (scene, device, name, done, { title = 'YOUR NAME', digits = false, length = NAME_LENGTH } = {})
    {
        this.length = length;
        this.letters = [ ...LETTERS, ...(digits ? DIGITS : ''), '<', 'OK' ];
        this.allowed = digits ? /^[a-z0-9]$/i : /^[a-z]$/i;
        this.scene = scene;
        this.device = device;
        this.name = name;
        this.before = name;
        this.done = done;
        this.index = 0;
        this.typing = !device.startsWith('pad');
        this.fresh = true;          //  the first letter replaces the old name

        const x = WIDTH / 2 - 130;
        const y = HEIGHT / 2 - 80;

        this.parts = [
            scene.add.rectangle(0, 0, WIDTH, HEIGHT, 0x0b0a14, 0.75).setOrigin(0),
            addPanel(scene, x, y, 260, 160),
            addText(scene, WIDTH / 2, y + 18, title, { origin: 0.5, color: COLOR.dim })
        ];
        this.text = addText(scene, WIDTH / 2, y + 44, '', { size: 3, origin: 0.5, color: COLOR.gold });
        this.parts.push(this.text);

        if (this.typing)
        {
            this.parts.push(addText(scene, WIDTH / 2, y + 100, digits ? `TYPE THE ${length} CHARACTERS` : `TYPE UP TO ${length} LETTERS`, { origin: 0.5 }));
            this.parts.push(addText(scene, WIDTH / 2, y + 118, `ENTER: DONE   ESC: ${digits ? 'CANCEL' : 'SKIP'}`, { origin: 0.5, color: COLOR.dim }));
        }
        else
        {
            this.keys = this.letters.map((letter, i) => addText(scene, x + 34 + (i % COLUMNS) * 21 + (letter === 'OK' ? 10 : 0), y + 80 + Math.floor(i / COLUMNS) * 18, letter, { origin: 0.5 }));
            this.parts.push(...this.keys);
        }

        this.parts.forEach((part, i) => part.setDepth(600 + i));
        this.refresh();
    }

    update ()
    {
        if (this.typing)
        {
            //  A key still held from before must not answer the question
            this.scene.devices.typed.filter((event) => !event.repeat).forEach((event) => this.type(event.key));
        }
        else
        {
            this.scene.devices.presses().filter((press) => press.device === this.device).forEach(({ action }) => this.steer(action));
        }
    }

    type (key)
    {
        if (this.closed) { return; }

        if (key === 'Enter') { this.close(this.name); }
        else if (key === 'Escape') { this.close(this.before); }
        else if (key === 'Backspace') { this.erase(); }
        else if (this.allowed.test(key)) { this.add(key.toUpperCase()); }
    }

    steer (action)
    {
        if (this.closed) { return; }

        const move = { left: -1, right: 1, up: -COLUMNS, down: COLUMNS }[action];

        if (move)
        {
            this.index = (this.index + move + this.letters.length) % this.letters.length;
            playSfx(this.scene, 'move');
        }
        else if (action === 'start') { this.close(this.name); }
        else if (action === 'back') { this.erase(); }
        else if (action === 'action')
        {
            const letter = this.letters[this.index];

            if (letter === 'OK') { this.close(this.name); }
            else if (letter === '<') { this.erase(); }
            else { this.add(letter); }
        }

        this.refresh();
    }

    add (letter)
    {
        this.name = this.fresh ? letter : (this.name + letter).slice(0, this.length);
        this.fresh = false;

        //  Full: the next press is most likely OK
        if (this.name.length === this.length) { this.index = this.letters.length - 1; }

        playSfx(this.scene, 'move');
        this.refresh();
    }

    erase ()
    {
        this.name = this.name.slice(0, -1);
        this.fresh = false;
        this.refresh();
    }

    refresh ()
    {
        if (this.closed) { return; }

        this.text.setText(this.name.padEnd(this.length, '_').split('').join(' '));
        this.keys?.forEach((key, i) => key.setTint(i === this.index ? COLOR.gold : COLOR.dim).setScale(i === this.index ? 2 : 1));
    }

    close (name)
    {
        this.closed = true;
        this.parts.forEach((part) => part.destroy());
        playSfx(this.scene, 'select');
        this.done(name.trim() || this.before);
    }
}
