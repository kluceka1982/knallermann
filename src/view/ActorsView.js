/** Draws everything that moves or burns: players, ghosts, bombs, flames and power-ups. */
import Phaser from 'phaser';
import { PLAYER_KEYS } from '../config/assets.js';
import { DIR, FUSE, GHOST } from '../sim/constants.js';
import { canRevive } from '../sim/players.js';
import { angleOf } from './ArenaView.js';
import { DEPTH, px, py } from './layout.js';
import { PLAYER_COLORS } from './screen.js';

const FACING = [ 'up', 'side', 'down', 'side' ];
const FLAME_PART = [ 'centre', 'arm', 'tip' ];

export class ActorsView
{
    constructor (scene)
    {
        this.scene = scene;
        this.players = [];
        this.bombs = new Map();
        this.flames = new Map();
        this.items = new Map();
        this.before = new Map();
        this.bubbles = scene.add.graphics().setDepth(DEPTH.GHOST - 1);
        this.time = 0;
    }

    build (match)
    {
        this.clear();

        this.players = match.players.map((player) =>
        {
            const sheet = PLAYER_KEYS[player.character];
            const shadow = this.scene.add.ellipse(0, 0, 16, 6, 0x000000, 0.25);
            const sprite = this.scene.add.sprite(0, 0, sheet).setOrigin(0.5, 34 / 40);

            return { sheet, shadow, sprite, state: '' };
        });
    }

    clear ()
    {
        this.players.forEach(({ shadow, sprite }) => { shadow.destroy(); sprite.destroy(); });
        this.players = [];

        for (const pool of [ this.bombs, this.flames, this.items ])
        {
            pool.forEach((sprite) => sprite.destroy());
            pool.clear();
        }

        this.before.clear();
        this.bubbles.clear();
    }

    /** Remembers where everything was before a tick, for smooth motion on fast screens. */
    remember (match)
    {
        this.before.clear();
        match.players.forEach((p) => this.before.set(p, { x: p.x, y: p.y }));
        match.bombs.forEach((b) => this.before.set(b, { x: b.x, y: b.y }));
    }

    /** A position between the last two ticks. Jumps, such as teleporters, aren't smoothed. */
    between (thing, alpha)
    {
        const old = this.before.get(thing);

        if (!old || Math.abs(old.x - thing.x) + Math.abs(old.y - thing.y) > 1)
        {
            return thing;
        }

        return { x: old.x + (thing.x - old.x) * alpha, y: old.y + (thing.y - old.y) * alpha };
    }

    update (match, alpha, delta)
    {
        this.time += delta;
        this.bubbles.clear();
        match.players.forEach((player, id) => this.drawPlayer(match, player, this.players[id], alpha));

        this.sync(this.bombs, match.bombs, (bomb) => bomb.id, (bomb) => this.createBomb(bomb), (sprite, bomb) => this.drawBomb(match, sprite, bomb, alpha));
        this.sync(this.items, match.powerups, (item) => item.id, (item) => this.createItem(item), () => {});
        this.sync(this.flames, match.flames, (flame) => `${flame.x},${flame.y}`, (flame) => this.createFlame(flame), (sprite, flame) =>
        {
            //  A new blast in the same cell replaces the old one
            if (sprite.flame !== flame)
            {
                this.playFlame(sprite, flame);
            }
        });
    }

    /** Keeps one sprite per thing in a list: makes new ones, updates all, removes old ones. */
    sync (pool, things, keyOf, create, update)
    {
        const seen = new Set();

        for (const thing of things)
        {
            const key = keyOf(thing);

            seen.add(key);

            if (!pool.has(key))
            {
                pool.set(key, create(thing));
            }

            update(pool.get(key), thing);
        }

        for (const [ key, sprite ] of pool)
        {
            if (!seen.has(key))
            {
                sprite.destroy();
                pool.delete(key);
            }
        }
    }

    //  ---- Players ----

    drawPlayer (match, player, view, alpha)
    {
        const { sprite, shadow, sheet } = view;
        const { x, y } = this.between(player, alpha);
        const changed = view.state !== player.state;

        view.state = player.state;
        sprite.setPosition(px(x), py(y) + 9).setVisible(player.state !== 'gone');
        shadow.setPosition(px(x), py(y) + 9).setVisible(player.state === 'alive' || player.state === 'ghost').setDepth(DEPTH.ACTORS + y - 0.45);

        if (player.state === 'dead')
        {
            if (changed)
            {
                sprite.setAlpha(1).clearTint().setFlipX(false).play(`${sheet}-death`);
                sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sprite.setAlpha(0));
            }

            return;
        }

        if (player.dir === DIR.LEFT || player.dir === DIR.RIGHT || player.state === 'alive')
        {
            sprite.setFlipX(player.dir === DIR.LEFT);
        }

        if (player.state === 'ghost')
        {
            this.drawGhost(match, player, sprite, changed);

            return;
        }

        const winner = match.over && match.winner === player.id;
        const pose = winner ? 'win' : `${player.moving && !player.stun ? 'walk' : 'idle'}-${FACING[player.dir]}`;

        sprite.setDepth(DEPTH.ACTORS + y).play(`${sheet}-${pose}`, true);
        this.tintPlayer(player, sprite, x, y);
    }

    /** Shows what is happening to a player through colour, blinking and bubbles. */
    tintPlayer (player, sprite, x, y)
    {
        const beat = Math.floor(this.time / 70);

        sprite.setAlpha(player.invulnerable && !player.star && beat % 2 ? 0.35 : 1);

        if (player.star)
        {
            sprite.setTint(Phaser.Display.Color.HSVToRGB((beat % 12) / 12, 0.55, 1).color);
        }
        else if (player.stun)
        {
            sprite.setTint(0x8fd0ff);
        }
        else if (player.curse && beat % 4 < 2)
        {
            sprite.setTint(0xb060e0);
        }
        else if (player.scared && beat % 4 < 2)
        {
            sprite.setTint(0xa0a0c8);
        }
        else
        {
            sprite.clearTint();
        }

        if (player.phase)
        {
            sprite.setAlpha(player.phase < 120 && beat % 4 < 2 ? 1 : 0.6);
        }

        if (player.shield)
        {
            this.bubbles.lineStyle(1, 0x9fe8ff, 0.9).strokeCircle(px(x), py(y) - 3, 15 + (beat % 6 < 3 ? 0 : 1));
        }
    }

    drawGhost (match, ghost, sprite, changed)
    {
        const key = `ghost${ghost.character}`;

        if (changed)
        {
            sprite.clearTint();
        }

        if (!sprite.anims.isPlaying || changed)
        {
            sprite.play(key);
        }

        //  Fades while its time runs out, and flickers in the last two seconds
        const left = 1 - ghost.stateTicks / GHOST.time;
        const flicker = GHOST.time - ghost.stateTicks < 120 && Math.floor(this.time / 90) % 2 ? 0.4 : 1;

        sprite.setDepth(DEPTH.GHOST).setAlpha(match.ending ? 0.35 : (0.35 + 0.65 * left) * flicker);

        //  A line of dots leads the ghost to its killer
        if (canRevive(match, ghost))
        {
            const killer = match.players[ghost.killer];
            const color = PLAYER_COLORS[ghost.character];

            for (let i = 1; i < 6; i++)
            {
                const t = (i + (this.time / 500) % 1) / 6;

                this.bubbles.fillStyle(color, 0.7).fillRect(
                    Math.round(px(ghost.x + (killer.x - ghost.x) * t)), Math.round(py(ghost.y + (killer.y - ghost.y) * t)), 2, 2);
            }
        }
    }

    shout (id)
    {
        const { sprite } = this.players[id];

        sprite.play(sprite.anims.currentAnim.key.replace('-boo', '') + '-boo');
    }

    //  ---- Bombs, flames, power-ups ----

    createBomb (bomb)
    {
        if (bomb.mine)
        {
            return this.scene.add.sprite(0, 0, 'mine').setDepth(DEPTH.ITEM).play('mine');
        }

        const look = bomb.kind < 0 ? bomb.owner : bomb.kind;

        return this.scene.add.sprite(0, 0, 'bombs', look * 4).play(`bomb${look}`);
    }

    drawBomb (match, sprite, bomb, alpha)
    {
        const { x, y } = this.between(bomb, alpha);

        if (bomb.mine)
        {
            sprite.setPosition(px(x), py(y)).setAlpha(bomb.armed < 60 || bomb.timer < FUSE ? 1 : 0.55);

            return;
        }

        const lift = bomb.hop ? Math.sin((bomb.hop.t / 22) * Math.PI) * 22 : bomb.carrier >= 0 ? 20 : 0;

        //  The last half second before the bang swells and flashes
        const urgent = bomb.timer < 30 && bomb.timer % 8 < 4;

        sprite.setPosition(px(x), py(y) - lift).setDepth(DEPTH.ACTORS + y + (lift ? 1 : -0.2)).setScale(urgent ? 1.15 : 1);

        if (urgent)
        {
            sprite.setTint(0xffb0a0);
        }
        else
        {
            sprite.clearTint();
        }

        //  A rolling bomb spins
        sprite.setAngle(bomb.kind === 3 && bomb.dir >= 0 ? (x + y) * 130 : 0);
    }

    createFlame (flame)
    {
        return this.playFlame(this.scene.add.sprite(px(flame.x), py(flame.y), 'flame1').setDepth(DEPTH.FLAME), flame);
    }

    playFlame (sprite, flame)
    {
        sprite.flame = flame;

        return sprite.setAngle(flame.dir < 0 ? 0 : angleOf(flame.dir)).play(`flame${flame.tier}-${FLAME_PART[flame.kind]}`);
    }

    createItem (item)
    {
        const sprite = this.scene.add.sprite(px(item.x), py(item.y), 'powerups').setDepth(DEPTH.ITEM).setScale(0.2);

        sprite.play(`powerup${item.kind}`);
        this.scene.tweens.add({ targets: sprite, scale: 1, duration: 220, ease: 'Back.easeOut' });

        return sprite;
    }
}
