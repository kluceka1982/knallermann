/** Turns what happened in the simulation into sound, particles, shaking and big words. */
import Phaser from 'phaser';
import { PARTICLE } from '../config/assets.js';
import { playJingle, playMusic, playSfx } from '../audio/sound.js';
import { settings } from '../settings.js';
import { COLS } from '../sim/constants.js';
import { ARENA_X, ARENA_W, DEPTH, px, py } from './layout.js';
import { COLOR, HEIGHT, PLAYER_COLORS, ZOOM, addText } from './screen.js';

const POWERUP_NAMES = [
    '+1 BOMB', '+1 FIRE', '+SPEED', 'KICK', 'PIERCE', 'FULL FIRE', 'SHIELD', '',
    'GLOVE', 'REMOTE', 'MINES', 'WALL WALK', 'MAGNET', 'STAR', 'SWAP!', 'FREEZE!'
];

const CURSE_NAMES = { slow: 'SLOW...', reverse: 'REVERSED!', nobomb: 'NO BOMBS!', autobomb: 'BOMB HICCUPS!' };

const EVENT_NAMES = { ice: 'ICE AGE', belt: 'CONVEYORS', blackout: 'BLACKOUT', gravity: 'BOMB GRAVITY' };

export class Effects
{
    /** @param {Array} players for each player { name, device } */
    constructor (scene, arena, actors, players)
    {
        this.scene = scene;
        this.arena = arena;
        this.actors = actors;
        this.players = players;

        const burst = (frame, config) => scene.add.particles(0, 0, 'particles', { emitting: false, frame, ...config }).setDepth(DEPTH.SPARKS);

        this.sparks = burst([ PARTICLE.SPARK, PARTICLE.EMBER ], { speed: { min: 30, max: 120 }, lifespan: { min: 200, max: 450 }, scale: { start: 1, end: 0.3 } });
        this.smoke = burst(PARTICLE.SMOKE, { speed: { min: 5, max: 25 }, gravityY: -30, lifespan: { min: 400, max: 800 }, alpha: { start: 0.7, end: 0 } });
        this.debris = burst([ PARTICLE.DEBRIS_A, PARTICLE.DEBRIS_B ], { speed: { min: 30, max: 90 }, angle: { min: 200, max: 340 }, gravityY: 260, lifespan: 500, rotate: { min: 0, max: 360 } });
        this.stars = burst(PARTICLE.STAR, { speed: { min: 20, max: 70 }, lifespan: 450, scale: { start: 1, end: 0 } });
        this.dust = burst(PARTICLE.DUST, { speed: { min: 10, max: 40 }, lifespan: 350, alpha: { start: 0.8, end: 0 } });
        this.confetti = burst(PARTICLE.CONFETTI, {
            tint: [ ...PLAYER_COLORS, 0xff70c0 ], speed: { min: 60, max: 200 }, angle: { min: 230, max: 310 },
            gravityY: 160, lifespan: 2600, rotate: { start: 0, end: 720 }
        });
    }

    /** Left to right in the arena becomes left to right in the ears. */
    sound (key, x = (COLS - 1) / 2, config = {})
    {
        playSfx(this.scene, key, { pan: ((x / (COLS - 1)) * 2 - 1) * 0.5, ...config });
    }

    shake (strength, duration)
    {
        if (settings.shake)
        {
            //  Phaser multiplies the strength by the zoom of the camera
            this.scene.cameras.main.shake(duration, strength * 1.5 / ZOOM, true);
        }
    }

    float (x, y, string, color = COLOR.white)
    {
        const text = addText(this.scene, px(x), py(y) - 18, string, { color, origin: 0.5 }).setDepth(DEPTH.MARKER + 1);

        this.scene.tweens.add({ targets: text, y: '-=16', alpha: { from: 1, to: 0 }, duration: 900, ease: 'Quad.easeIn', onComplete: () => text.destroy() });
    }

    /** Big words across the arena. */
    announce (string, { color = COLOR.gold, size = 4, hold = 600, y = HEIGHT / 2 - 20 } = {})
    {
        this.banner?.destroy();

        const text = addText(this.scene, ARENA_X + ARENA_W / 2, y, string, { size, color, origin: 0.5 }).setDepth(DEPTH.BANNER).setScale(2).setAlpha(0);

        this.banner = text;
        this.scene.tweens.chain({
            targets: text,
            tweens: [
                { scale: 1, alpha: 1, duration: 140, ease: 'Quad.easeIn' },
                { alpha: 0, scale: 0.8, duration: 200, delay: hold }
            ],
            onComplete: () => text.destroy()
        });
    }

    colorOf (match, id)
    {
        return PLAYER_COLORS[match.players[id].character];
    }

    /** Plays everything that happened in one tick. */
    play (match, events)
    {
        for (const event of events)
        {
            this[`on_${event.type}`]?.(event, match);
        }
    }

    on_count ({ left })
    {
        this.sound('countdown');
        this.announce(String(left), { hold: 450 });
    }

    on_go ()
    {
        this.sound('go');
        this.announce('KNALL!', { color: COLOR.red, hold: 500 });
    }

    on_place ({ x }) { this.sound('place', x); }
    on_bounce ({ x }) { this.sound('bounce', x); }
    on_roll ({ x }) { this.sound('roll', x); }
    on_kick ({ x }) { this.sound('kick', x); }
    on_throw ({ x }) { this.sound('throw', x); }
    on_push ({ x }) { this.sound('push', x); }
    on_hunt ({ x }) { this.sound('hunt', x, { volume: 0.5 }); }
    on_detonate ({ x }) { this.sound('detonate', x); }
    on_mine ({ x }) { this.sound('mine', x); }

    on_land ({ x, y }) { this.dust.explode(6, px(x), py(y) + 8); }

    on_explode ({ x, y, tier }, match)
    {
        this.sound('explode', x, { volume: 0.8, detune: Phaser.Math.Between(-150, 100) - tier * 60 });
        this.sparks.explode(10 + tier * 4, px(x), py(y));
        this.smoke.explode(4, px(x), py(y));
        this.shake(0.0015 + tier * 0.001, 140);
        this.rumbleNear(match, x, y, 0.4);
    }

    rumbleNear (match, x, y, strength)
    {
        match.players.forEach((p, id) =>
        {
            const distance = Math.abs(p.x - x) + Math.abs(p.y - y);

            if (p.state === 'alive' && distance < 5)
            {
                this.scene.devices.rumble(this.players[id].device, strength * (1 - distance / 6), 130);
            }
        });
    }

    on_break ({ x, y })
    {
        this.sound('break', x, { volume: 0.5 });
        this.debris.explode(6, px(x), py(y));
    }

    on_chain ({ count, x, y })
    {
        this.sound('chain', x, { detune: Math.min(count, 12) * 100 });
        this.float(x, y, `CHAIN x${count}`, [ COLOR.gold, 0xff70c0, 0x7af0ff, 0xd070ff ][Math.min(count - 2, 3)]);
    }

    on_charge ()
    {
        this.sound('charge');
        this.announce('KNALLERMANN!', { color: COLOR.red, hold: 1300 });
        this.shake(0.002, 1900);
    }

    on_knallermann ({ side }, match)
    {
        const x = side === 0 ? 4 : 12;

        this.sound('knallermann', x);

        const blast = this.scene.add.sprite(px(x), py(6), 'knallermann').setDepth(DEPTH.DARK + 5).setScale(1.6).play('knallermann');

        blast.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => blast.destroy());
        this.scene.cameras.main.flash(250, 255, 240, 200);
        this.shake(0.014, 700);
        this.sparks.explode(60, px(x), py(6));
        match.players.forEach((p, id) => this.scene.devices.rumble(this.players[id].device, 1, 500));
    }

    on_pickup ({ x, y, kind, player })
    {
        this.sound('pickup', x);
        this.stars.explode(6, px(x), py(y));
        this.float(x, y, POWERUP_NAMES[kind]);
        this.scene.devices.rumble(this.players[player].device, 0.2, 60);
    }

    on_curse ({ x, y, player }, match)
    {
        this.sound('curse', x);
        this.float(x, y, CURSE_NAMES[match.players[player].curse?.kind] ?? 'CURSED!', 0xd070ff);
    }

    on_star () { this.sound('star'); }

    on_swap ({ player, other }, match)
    {
        this.sound('swap');
        [ player, other ].forEach((id) => this.stars.explode(10, px(match.players[id].x), py(match.players[id].y)));
    }

    on_freeze ()
    {
        this.sound('freeze');
        this.scene.cameras.main.flash(200, 160, 220, 255);
    }

    on_shield ({ x, y }) { this.sound('shield', x); this.stars.explode(10, px(x), py(y)); }

    on_stick ({ x, y }) { this.sound('stick', x); this.float(x, y, 'STUCK! PASS IT ON!', COLOR.green); }

    on_teleport ({ x, y, fromX, fromY })
    {
        this.sound('teleport', x);
        this.stars.explode(8, px(x), py(y));
        this.stars.explode(8, px(fromX), py(fromY));
    }

    on_death ({ x, y, player }, match)
    {
        this.sound('death', x);
        this.smoke.explode(8, px(x), py(y));
        this.float(x, y, 'KO!', this.colorOf(match, player));
        this.shake(0.004, 200);
        this.scene.devices.rumble(this.players[player].device, 1, 350);
    }

    on_ghost ({ x }) { this.sound('ghost', x); }
    on_vanish ({ x, y }) { this.smoke.explode(6, px(x), py(y)); }

    on_boo ({ x, y, player })
    {
        this.sound('boo', x);
        this.float(x, y, 'BOO!');
        this.actors.shout(player);
    }

    on_revive ({ x, y, player }, match)
    {
        this.sound('revive', x);
        this.stars.explode(24, px(x), py(y));
        this.announce(`${this.players[player].name} IS BACK!`, { size: 2, color: this.colorOf(match, player), hold: 800 });
    }

    on_arenaWarning ({ kind })
    {
        this.sound('warn');
        this.announce(EVENT_NAMES[kind], { size: 3, hold: 1200 });
    }

    on_arena ({ kind }, match)
    {
        this.sound(kind);
        this.arena.startEvent(match);
    }

    on_gravityFlip (event, match)
    {
        this.sound('gravity');
        this.arena.turnArrows(match);
    }

    on_arenaEnd () { this.arena.endEvent(); }

    on_suddenDeath ()
    {
        this.arena.endEvent();
        this.sound('alarm');
        playMusic(this.scene, 'hurry');
        this.announce('SUDDEN DEATH', { size: 3, color: COLOR.red, hold: 1200 });
    }

    on_drop ({ x, y })
    {
        this.sound('drop', x, { volume: 0.7 });
        this.dust.explode(5, px(x), py(y) + 8);
        this.shake(0.001, 60);
    }

    on_over ({ winner }, match)
    {
        if (winner < 0)
        {
            playJingle(this.scene, 'draw');
            this.announce('DRAW!', { hold: 1500 });

            return;
        }

        this.announce(`${this.players[winner].name} WINS!`, { size: 3, color: this.colorOf(match, winner), hold: 1800 });
        this.confetti.explode(50, ARENA_X + ARENA_W / 2, HEIGHT);
    }
}

