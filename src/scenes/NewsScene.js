/** The changelog, told in the den. */
import Phaser from 'phaser';
import { CHANGELOG } from '../config/changelog.js';
import { MenuList } from '../ui/MenuList.js';
import { openPage } from '../ui/backdrop.js';
import { COLOR, WIDTH, addPanel, addText, goTo } from '../view/screen.js';

export class NewsScene extends Phaser.Scene
{
    constructor ()
    {
        super('News');
    }

    init ()
    {
        this.page = 0;
        this.parts = [];
    }

    create ()
    {
        openPage(this, 'DEN NEWS');
        addPanel(this, 30, 54, 580, 244);

        const back = () => goTo(this, 'Menu');
        const rows = [ { label: 'BACK TO THE DEN', select: back } ];

        //  Older versions only become a choice once there are any
        if (CHANGELOG.length > 1)
        {
            rows.unshift({
                label: 'VERSION', value: () => CHANGELOG[this.page].version,
                change: (by) => { this.page = Phaser.Math.Wrap(this.page + by, 0, CHANGELOG.length); this.show(); }
            });
        }

        this.menu = new MenuList(this, rows, { x: WIDTH / 2, y: 302, width: 220, rowHeight: 24, back });
        this.show();
    }

    show ()
    {
        const { version, date, title, lines } = CHANGELOG[this.page];

        this.parts.forEach((part) => part.destroy());
        this.parts = [
            addText(this, 54, 72, title, { size: 2, color: COLOR.gold }),
            addText(this, 586, 76, `V${version}  ${date}`, { origin: [ 1, 0 ], color: COLOR.dim })
        ];

        lines.forEach((line, i) =>
        {
            const y = 104 + i * 23;

            this.parts.push(this.add.image(60, y + 4, 'cursor', 0).setScale(0.75), addText(this, 74, y, line));
        });

        this.parts.forEach((part, i) =>
        {
            part.setAlpha(0);
            this.tweens.add({ targets: part, alpha: 1, delay: i * 35, duration: 200 });
        });
    }

    update ()
    {
        if (!this.leaving) { this.menu.update(); }
    }
}
