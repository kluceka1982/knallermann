/** Between the matches of a tournament: the table, and who is up next. */
import Phaser from 'phaser';
import { playMusic } from '../audio/sound.js';
import { MenuList } from '../ui/MenuList.js';
import { openPage } from '../ui/backdrop.js';
import { COLOR, PLAYER_COLORS, WIDTH, addPanel, addText, goTo } from '../view/screen.js';

export class TournamentScene extends Phaser.Scene
{
    constructor ()
    {
        super('Tournament');
    }

    init ({ tournament, result })
    {
        this.tournament = tournament;

        if (result)
        {
            tournament.record(result);
        }
    }

    create ()
    {
        const { tournament } = this;

        if (tournament.finished)
        {
            this.scene.start('Ceremony', { cup: true, ranking: tournament.ranking() });

            return;
        }

        openPage(this, tournament.title);
        playMusic(this, 'title');

        const { players, rounds } = tournament.next();

        this.drawTable(players);
        this.drawNext(players, rounds);
        this.menu = new MenuList(this, [
            { label: 'TAKE YOUR SEATS', select: () => goTo(this, 'Lobby', { mode: 'tournament', tournament }) },
            { label: 'QUIT TOURNAMENT', select: () => goTo(this, 'Menu') }
        ], { x: 470, y: 284, width: 220 });
    }

    drawTable (next)
    {
        const { tournament } = this;

        addPanel(this, 16, 56, 290, 290);
        addText(this, 30, 70, 'PLAYER', { color: COLOR.dim });
        addText(this, 236, 70, 'WINS', { color: COLOR.dim, origin: [ 1, 0 ] });
        addText(this, 292, 70, 'POINTS', { color: COLOR.dim, origin: [ 1, 0 ] });

        tournament.table().forEach((entrant, place) =>
        {
            const y = 90 + place * 20;
            const color = next.includes(entrant) ? COLOR.gold : COLOR.white;

            //  The line above which people reach the final
            if (!tournament.grandPrix && place === 4)
            {
                this.add.rectangle(28, y - 6, 266, 1, COLOR.dim).setOrigin(0);
            }

            addText(this, 30, y, `${String(place + 1).padStart(2)} ${entrant.name}`, { color });
            addText(this, 236, y, String(entrant.stats.wins), { color, origin: [ 1, 0 ] });
            addText(this, 292, y, String(entrant.stats.points), { color, origin: [ 1, 0 ] });
        });
    }

    drawNext (players, rounds)
    {
        addPanel(this, 318, 56, 306, 214);
        addText(this, 470, 80, 'UP NEXT', { size: 2, origin: 0.5, color: COLOR.gold });

        players.forEach((player, i) =>
        {
            const x = 470 + (i % 2 ? 74 : -74);
            const y = 120 + Math.floor(i / 2) * 60;

            this.add.image(x, y, 'portraits', i);
            addText(this, x, y + 26, player.name, { origin: 0.5, color: PLAYER_COLORS[i] });
        });

        addText(this, WIDTH - 170, 252, `${rounds} ROUNDS`, { origin: 0.5, color: COLOR.dim });
    }

    update ()
    {
        if (!this.leaving) { this.menu?.update(); }
    }
}
