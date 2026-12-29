/**
 * A vertical menu for keyboard, gamepad and mouse.
 *
 * Rows are { label, select, change, value, enabled }. `select()` runs on the action button,
 * `change(step)` on left and right, and `value()` returns the text shown on the right.
 */
import Phaser from 'phaser';
import { playSfx } from '../audio/sound.js';
import { COLOR, addText } from '../view/screen.js';

export class MenuList
{
    /** @param {object} options { x, y, width, rowHeight, size, back, index, visible } */
    constructor (scene, rows, options)
    {
        this.scene = scene;
        this.options = { width: 200, rowHeight: 26, size: 1, index: 0, ...options };
        this.enabled = true;
        this.first = 0;
        this.items = [];
        this.setRows(rows, this.options.index);
        this.cursor = scene.add.sprite(0, 0, 'cursor').setDepth(501);

        if (scene.anims.exists('cursor'))
        {
            this.cursor.play('cursor');
        }

        this.refresh();
    }

    setRows (rows, index = this.index)
    {
        this.items.forEach((item) => item.parts.forEach((part) => part.destroy()));
        this.rows = rows;
        this.index = Phaser.Math.Clamp(index ?? 0, 0, rows.length - 1);

        const { x, y, width, rowHeight, size } = this.options;
        const { scene } = this;

        this.items = rows.map((row, i) =>
        {
            const cy = y + i * rowHeight + rowHeight / 2;
            const button = scene.add.nineslice(x, cy, 'button', 0, width, rowHeight - 3, 8, 8, 8, 8).setDepth(500);
            const centred = !row.value && !row.change;
            const label = addText(scene, centred ? x : x - width / 2 + 24, cy, row.label, { size, origin: centred ? 0.5 : [ 0, 0.5 ] }).setDepth(500);
            const value = addText(scene, x + width / 2 - 14, cy, '', { size, origin: [ 1, 0.5 ], color: COLOR.gold }).setDepth(500);

            button.setInteractive({ useHandCursor: true });
            button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => this.moveTo(i));
            button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, (pointer) => this.click(i, pointer));

            return { button, label, value, parts: [ button, label, value ] };
        });

        if (this.cursor)
        {
            this.refresh();
        }
    }

    moveTo (index)
    {
        if (this.enabled && index !== this.index)
        {
            this.index = index;
            playSfx(this.scene, 'move');
            this.refresh();
        }
    }

    click (index, pointer)
    {
        if (!this.enabled)
        {
            return;
        }

        this.index = index;

        const row = this.rows[index];

        if (row.select)
        {
            this.choose();
        }
        else if (row.change)
        {
            this.change(pointer.x / this.scene.cameras.main.zoom < this.options.x ? -1 : 1);
        }
    }

    step (by)
    {
        this.moveTo(Phaser.Math.Wrap(this.index + by, 0, this.rows.length));
    }

    change (by)
    {
        if (this.rows[this.index].change)
        {
            this.rows[this.index].change(by);
            playSfx(this.scene, 'move');
            this.refresh();
        }
    }

    choose ()
    {
        const row = this.rows[this.index];

        if (row.select)
        {
            playSfx(this.scene, 'select');
            row.select();
            this.refresh();
        }
        else
        {
            this.change(1);
        }
    }

    /** Call every frame. */
    update ()
    {
        if (!this.enabled)
        {
            return;
        }

        for (const { action, repeat } of this.scene.devices.presses())
        {
            switch (action)
            {
                case 'up': this.step(-1); break;
                case 'down': this.step(1); break;
                case 'left': this.change(-1); break;
                case 'right': this.change(1); break;
                case 'action':
                case 'start': if (!repeat) { this.choose(); } break;
                case 'back': if (!repeat && this.options.back) { playSfx(this.scene, 'back'); this.options.back(); } break;
                default:
            }

            //  A row may have closed this menu
            if (!this.enabled || !this.cursor.active)
            {
                return;
            }
        }
    }

    refresh ()
    {
        if (!this.cursor?.active)
        {
            return;
        }

        this.items.forEach(({ button, label, value }, i) =>
        {
            const row = this.rows[i];
            const selected = i === this.index;

            button.setFrame(selected ? 1 : 0, false, false);
            label.setTint(selected ? COLOR.white : COLOR.dim);
            label.setText(row.label);
            value.setText(row.value ? (row.change && selected ? `< ${row.value()} >` : row.value()) : '');
        });

        const { button } = this.items[this.index];

        this.cursor.setPosition(button.x - button.width / 2 - 12, button.y);
    }

    setVisible (visible)
    {
        this.enabled = visible;
        this.cursor.setVisible(visible);
        this.items.forEach((item) => item.parts.forEach((part) => part.setVisible(visible)));
    }

    destroy ()
    {
        this.enabled = false;
        this.cursor.destroy();
        this.items.forEach((item) => item.parts.forEach((part) => part.destroy()));
    }
}
