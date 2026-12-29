/** High scores on the left, tournament cups on the right. */
import Phaser from 'phaser';
import { playMusic } from '../audio/sound.js';
import { hallOfFame, highScores } from '../game/records.js';
import { MenuList } from '../ui/MenuList.js';
import { openPage } from '../ui/backdrop.js';
import { COLOR, PLAYER_COLORS, WIDTH, addPanel, addText, goTo } from '../view/screen.js';

export class ScoresScene extends Phaser.Scene
{
    constructor ()
    {
        super('Scores');
    }

    create ()
    {
        openPage(this, 'HIGH SCORES');
        playMusic(this, 'ceremony');

        addPanel(this, 16, 54, 380, 252);
        addPanel(this, 408, 54, 216, 252);
        addText(this, 206, 72, 'BEST SCORES', { size: 2, origin: 0.5 });
        addText(this, 516, 72, 'CUPS', { size: 2, origin: 0.5 });

        const scores = highScores();
        const cups = hallOfFame();

        scores.forEach((entry, i) =>
        {
            const y = 94 + i * 20;
            const color = i === 0 ? COLOR.gold : COLOR.white;

            addText(this, 32, y, `${String(i + 1).padStart(2)}.`, { color });
            addText(this, 64, y, entry.name, { color: PLAYER_COLORS[entry.character] });
            addText(this, 220, y, String(entry.score), { color, origin: [ 1, 0 ] });
            addText(this, 236, y, entry.mode, { color: COLOR.dim });
            addText(this, 382, y, entry.date, { color: COLOR.dim, origin: [ 1, 0 ] });
        });

        cups.forEach((entry, i) =>
        {
            addText(this, 424, 94 + i * 20, entry.name, { color: PLAYER_COLORS[entry.character] });
            this.add.image(576, 98 + i * 20, 'icons', 7);
            addText(this, 608, 94 + i * 20, String(entry.cups), { origin: [ 1, 0 ] });
        });

        if (scores.length === 0) { addText(this, 206, 170, 'NOBODY YET. BE THE FIRST!', { origin: 0.5, color: COLOR.dim }); }
        if (cups.length === 0) { addText(this, 516, 170, 'WIN A TOURNAMENT!', { origin: 0.5, color: COLOR.dim }); }

        this.menu = new MenuList(this, [ { label: 'BACK', select: () => goTo(this, 'Menu') } ],
            { x: WIDTH / 2, y: 316, width: 120, back: () => goTo(this, 'Menu') });
    }

    update ()
    {
        if (!this.leaving) { this.menu.update(); }
    }
}
