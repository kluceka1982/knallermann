/** The four player panels beside the arena, and the clock above it. */
import { ICON, powerupFrame } from '../config/assets.js';
import { POWERUPS, TICKS } from '../sim/constants.js';
import { LEVELS } from '../sim/levels.js';
import { canRevive, hauntSeconds } from '../sim/players.js';
import { ARENA_W, ARENA_X, DEPTH } from './layout.js';
import { COLOR, PLAYER_COLORS, WIDTH, addPanel, addText } from './screen.js';

const PANEL_W = 108;
const PANEL_H = 154;

/** Each panel sits in the corner where its player starts. */
const CORNERS = [ [ 4, 40 ], [ WIDTH - PANEL_W - 4, 198 ], [ WIDTH - PANEL_W - 4, 40 ], [ 4, 198 ] ];

/** Abilities shown as pictures once collected: name of the player property and power-up kind. */
const ABILITIES = [ 'kick', 'glove', 'remote', 'pierce', 'shield', 'magnet', 'mine', 'phase' ];

const EVENT_LABELS = { ice: 'ICE AGE', belt: 'CONVEYORS', blackout: 'BLACKOUT', gravity: 'BOMB GRAVITY' };

export class Hud
{
    constructor (scene, series, players)
    {
        this.scene = scene;
        this.series = series;

        this.clock = addText(scene, ARENA_X + ARENA_W / 2, 20, '', { size: 3, origin: 0.5 }).setDepth(DEPTH.HUD);
        this.level = addText(scene, ARENA_X, 12, '', { color: COLOR.dim }).setDepth(DEPTH.HUD);
        this.round = addText(scene, ARENA_X, 24, '', { color: COLOR.dim }).setDepth(DEPTH.HUD);
        this.event = addText(scene, ARENA_X + ARENA_W, 18, '', { color: COLOR.gold, origin: [ 1, 0 ] }).setDepth(DEPTH.HUD);
        this.panels = players.map((player, id) => this.createPanel(player, id));
    }

    createPanel (player, id)
    {
        const { scene } = this;
        const [ x, y ] = CORNERS[id];
        const color = PLAYER_COLORS[player.character];
        const at = (object) => object.setDepth(DEPTH.HUD);
        const icon = (dx, frame) => at(scene.add.image(x + dx, y + 58, 'icons', frame));

        at(addPanel(scene, x, y, PANEL_W, PANEL_H));
        at(scene.add.rectangle(x + 6, y + 45, PANEL_W - 12, 1, color).setOrigin(0));
        at(addText(scene, x + 42, y + 10, player.name, { color }));
        at(scene.add.image(x + 50, y + 30, 'icons', ICON.TROPHY));

        icon(14, ICON.BOMB);
        icon(48, ICON.FIRE);
        icon(80, ICON.SPEED);

        return {
            portrait: at(scene.add.image(x + 23, y + 25, 'portraits', player.character)),
            character: player.character,
            wins: at(addText(scene, x + 62, y + 26, '0')),
            bombs: at(addText(scene, x + 24, y + 55, '1')),
            fire: at(addText(scene, x + 58, y + 55, '2')),
            speed: at(addText(scene, x + 90, y + 55, '0')),
            status: at(addText(scene, x + PANEL_W / 2, y + PANEL_H - 14, '', { origin: 0.5, color: COLOR.dim })),
            abilities: ABILITIES.map((name, i) => at(scene.add.image(
                x + 18 + (i % 4) * 24, y + 82 + Math.floor(i / 4) * 26, 'powerups', powerupFrame(POWERUPS.indexOf(name)))))
        };
    }

    update ()
    {
        const { match, stats, config, round } = this.series;
        const left = Math.max(0, Math.ceil((match.options.roundTicks - Math.max(0, match.tick)) / TICKS));

        this.set(this.clock, `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
        this.clock.setTint(match.suddenDeath || left <= 10 ? COLOR.red : COLOR.white);
        this.set(this.level, LEVELS[match.options.level].name.toUpperCase());
        this.set(this.round, config.rounds ? `ROUND ${round + 1} OF ${config.rounds}` : `ROUND ${round + 1} (TO ${config.target})`);

        const event = match.arenaEvent;

        this.set(this.event, event ? `${EVENT_LABELS[event.kind]} ${event.on ? '' : 'IN '}${Math.ceil(event.t / TICKS)}` : '');

        match.players.forEach((player, id) =>
        {
            const panel = this.panels[id];
            const mood = match.over && match.winner === id ? 1 : player.state === 'alive' ? 0 : 2;

            panel.portrait.setFrame(mood * 4 + panel.character);
            this.set(panel.wins, config.rounds ? `${stats[id].points} PTS` : String(stats[id].wins));
            this.set(panel.bombs, String(player.bombs));
            this.set(panel.fire, String(player.range));
            this.set(panel.speed, String(player.speed));
            this.set(panel.status, this.statusOf(player));

            ABILITIES.forEach((name, i) =>
            {
                const owned = name === 'mine' ? player.mines > 0 : Boolean(player[name]);

                panel.abilities[i].setAlpha(owned && player.state === 'alive' ? 1 : 0.12);
            });
        });
    }

    statusOf (player)
    {
        switch (player.state)
        {
            case 'dead':
            case 'gone': return 'OUT';
            case 'ghost': return `${canRevive(this.series.match, player) ? 'GET KILLER' : 'HAUNTING'} ${hauntSeconds(player)}`;
            default: return player.star ? 'STAR POWER' : player.curse ? 'CURSED' : '';
        }
    }

    /** Text is only laid out again when it changes. */
    set (text, value)
    {
        if (text.text !== value)
        {
            text.setText(value);
        }
    }
}
