/** Players: walking, power-ups, curses, getting hit, and coming back as ghosts. */
import {
    ACTION, BOMB_KIND, BOMB_SPEED, CELL, COLS, CURSES, CURSE_TICKS, DIR, DIRS, FREEZE_TICKS, GHOST, MAGNET_REACH, MAX,
    PHASE_TICKS, POWERUPS, ROWS, SPECIAL, SPEED_BASE, SPEED_STEP, STAR_TICKS, TICKS, inputAction, inputDir, inputSpecial
} from './constants.js';
import { kickBomb, placeBomb, stickBomb, useSpecial } from './bombs.js';
import { beltAt, bombAt, cellAt, cellOf, flood, hasFeature, isResting, powerupAt, warpExit } from './grid.js';
import { FEATURE } from './levels.js';
import { walk } from './movement.js';
import { randomInt, shuffle } from './rng.js';

const emit = (state, type, data) => state.events.push({ type, ...data });

export function createPlayer (config, id, [ x, y ])
{
    return {
        id,
        character: config.character ?? id,
        bot: Boolean(config.bot),
        x, y,
        dir: y === 1 ? DIR.DOWN : DIR.UP,
        moving: false,
        state: 'alive',             //  alive, dead, ghost, gone
        stateTicks: 0,
        bombs: 1, range: 2, speed: 0,
        kick: false, pierce: false, shield: false, glove: false, remote: false, magnet: false,
        mines: 0, phase: 0, star: 0,
        warped: false,              //  just used a teleporter and hasn't left the pad yet
        curse: null,                //  { kind, t }
        invulnerable: 0, stun: 0, scared: 0,
        glide: 0, glideDir: DIR.NONE,
        killer: -1, revived: false, cooldown: 0,
        collected: [],
        lastInput: 0,
        diedAt: 0
    };
}

const REVERSED = { [DIR.UP]: DIR.DOWN, [DIR.DOWN]: DIR.UP, [DIR.LEFT]: DIR.RIGHT, [DIR.RIGHT]: DIR.LEFT };

export function stepPlayer (state, player, input)
{
    const pressed = inputAction(input) && !inputAction(player.lastInput);
    const special = inputSpecial(input) && !inputSpecial(player.lastInput);
    let dir = inputDir(input);

    player.lastInput = input;
    player.stateTicks++;
    player.moving = false;

    for (const timer of [ 'invulnerable', 'stun', 'scared', 'cooldown', 'star' ])
    {
        if (player[timer] > 0)
        {
            player[timer]--;
        }
    }

    if (player.state === 'dead')
    {
        becomeGhost(state, player);
    }
    else if (player.state === 'ghost')
    {
        stepGhost(state, player, dir, pressed);
    }

    if (player.state !== 'alive')
    {
        return;
    }

    //  Never lets go of somebody who is still inside a block
    if (player.phase > 1 || (player.phase === 1 && cellAt(state, ...cellOf(player)) === CELL.FLOOR))
    {
        player.phase--;
    }

    if (player.curse && --player.curse.t <= 0)
    {
        player.curse = null;
    }

    if (dir >= 0 && (player.curse?.kind === 'reverse') !== (player.scared > 0))
    {
        dir = REVERSED[dir];
    }

    if (!player.stun)
    {
        move(state, player, dir);

        if (pressed || player.curse?.kind === 'autobomb')
        {
            placeBomb(state, player);
        }

        if (special)
        {
            useSpecial(state, player);
        }
    }

    ride(state, player);
    warp(state, player);
    pickUp(state, player);
}

export function walkSpeed (player)
{
    return player.curse?.kind === 'slow' ? SPEED_BASE * 0.5 : SPEED_BASE + (player.speed + (player.star ? 1 : 0)) * SPEED_STEP;
}

function move (state, player, dir)
{
    const speed = walkSpeed(player);
    const icy = (state.arenaEvent?.on && state.arenaEvent.kind === 'ice') || hasFeature(state, ...cellOf(player), FEATURE.ICE);

    if (dir >= 0)
    {
        player.dir = dir;
        player.moving = true;
    }

    if (icy && player.glide > 0 && dir !== player.glideDir)
    {
        //  On ice a player keeps sliding for a while, whatever the controls say
        player.glide -= dir >= 0 ? 3 : 1;
        walk(state, player, player.glideDir, speed * Math.min(1, player.glide / 20));

        return;
    }

    if (dir < 0)
    {
        return;
    }

    player.glide = icy ? 30 : 0;
    player.glideDir = dir;

    const bomb = walk(state, player, dir, speed);

    if (!bomb)
    {
        return;
    }

    if (bomb.kind === BOMB_KIND.STICKY && bomb.owner !== player.id && !player.invulnerable)
    {
        stickBomb(state, bomb, player);
    }
    else if (player.kick && bomb.dir < 0 && kickBomb(state, bomb, dir))
    {
        emit(state, 'kick', { x: bomb.x, y: bomb.y });
    }
}

/** Conveyor belts carry whoever stands on them. */
function ride (state, player)
{
    const [ x, y ] = cellOf(player);
    const dir = beltAt(state, x, y);

    //  Only when they are in line with the belt, or it would fight against their steps
    if (dir >= 0 && Math.abs(DIRS[dir][0] ? player.y - y : player.x - x) < 0.01)
    {
        walk(state, player, dir, BOMB_SPEED.belt);
    }
}

function warp (state, player)
{
    const [ x, y ] = cellOf(player);

    if (!hasFeature(state, x, y, FEATURE.WARP) || cellAt(state, x, y) !== CELL.FLOOR)
    {
        player.warped = false;

        return;
    }

    const [ wx, wy ] = warpExit(x, y);
    const centred = Math.abs(player.x - x) + Math.abs(player.y - y) < 0.12;

    if (!player.warped && centred && cellAt(state, wx, wy) === CELL.FLOOR && !bombAt(state, wx, wy))
    {
        Object.assign(player, { x: wx, y: wy, warped: true });
        emit(state, 'teleport', { x: wx, y: wy, fromX: x, fromY: y });
    }
}

function pickUp (state, player)
{
    const [ x, y ] = cellOf(player);
    const reaches = (item) => POWERUPS[item.kind] !== 'skull' &&
        Math.abs(item.x - player.x) + Math.abs(item.y - player.y) < MAGNET_REACH;
    const item = powerupAt(state, x, y) ?? (player.magnet ? state.powerups.find(reaches) : undefined);

    if (!item)
    {
        return;
    }

    const name = POWERUPS[item.kind];

    state.powerups.splice(state.powerups.indexOf(item), 1);
    emit(state, name === 'skull' ? 'curse' : 'pickup', { x: item.x, y: item.y, player: player.id, kind: item.kind });

    switch (name)
    {
        case 'bomb': player.bombs = Math.min(MAX.bombs, player.bombs + 1); break;
        case 'fire': player.range = Math.min(MAX.range, player.range + 1); break;
        case 'fullfire': player.range = MAX.range; break;
        case 'speed': player.speed = Math.min(MAX.speed, player.speed + 1); break;
        case 'skull': player.curse = { kind: CURSES[randomInt(state, CURSES.length)], t: CURSE_TICKS }; return;
        case 'mine': player.mines += 2; return;
        case 'phase': player.phase = PHASE_TICKS; return;
        case 'star': player.star = player.invulnerable = STAR_TICKS; emit(state, 'star', { player: player.id }); return;
        case 'swap': swapPlaces(state, player); return;
        case 'freeze':
            state.players.filter((p) => p !== player && p.state === 'alive').forEach((p) => { p.stun = FREEZE_TICKS; });
            emit(state, 'freeze', { player: player.id });
            return;
        default: player[name] = true;
    }

    player.collected.push(item.kind);
}

function swapPlaces (state, player)
{
    const rivals = state.players.filter((p) => p !== player && p.state === 'alive');

    if (rivals.length === 0)
    {
        return;
    }

    const other = rivals[randomInt(state, rivals.length)];

    [ player.x, other.x ] = [ other.x, player.x ];
    [ player.y, other.y ] = [ other.y, player.y ];
    player.warped = other.warped = true;
    emit(state, 'swap', { player: player.id, other: other.id });
}

/** Hurts a player. `killer` is a player id, or -1 for the arena. `force` ignores shields. */
export function hit (state, player, killer, force = false)
{
    if (player.state !== 'alive' || (player.invulnerable && !force))
    {
        return;
    }

    if (player.shield && !force)
    {
        player.shield = false;
        player.invulnerable = 90;
        player.collected = player.collected.filter((kind) => POWERUPS[kind] !== 'shield');
        emit(state, 'shield', { x: player.x, y: player.y, player: player.id });

        return;
    }

    player.state = 'dead';
    player.stateTicks = 0;
    player.curse = null;
    player.star = player.phase = 0;
    player.killer = killer === player.id ? -1 : killer;
    player.diedAt = state.tick;

    emit(state, 'death', { x: player.x, y: player.y, player: player.id, killer: player.killer, self: killer === player.id });
    scatter(state, player);
}

/** Up to three of a fallen player's power-ups land somewhere on the free floor. */
function scatter (state, player)
{
    const free = [];

    for (let y = 1; y < ROWS - 1; y++)
    {
        for (let x = 1; x < COLS - 1; x++)
        {
            if (cellAt(state, x, y) === CELL.FLOOR && !powerupAt(state, x, y) && !state.flames.some((f) => f.x === x && f.y === y))
            {
                free.push([ x, y ]);
            }
        }
    }

    shuffle(state, free);

    for (const kind of shuffle(state, player.collected).slice(0, Math.min(3, free.length)))
    {
        const [ x, y ] = free.pop();

        state.powerups.push({ id: state.nextId++, x, y, kind });
    }

    player.collected = [];
}

function becomeGhost (state, player)
{
    if (player.stateTicks < GHOST.delay)
    {
        return;
    }

    player.stateTicks = 0;
    player.state = state.options.ghosts && !player.revived ? 'ghost' : 'gone';
    player.cooldown = 30;

    if (player.state === 'ghost')
    {
        emit(state, 'ghost', { x: player.x, y: player.y, player: player.id });
    }
}

/** The whole seconds a ghost has left. */
export const hauntSeconds = (ghost) => Math.ceil((GHOST.time - ghost.stateTicks) / TICKS);

/** True while this ghost can still win its life back. */
export const canRevive = (state, ghost) =>
    ghost.state === 'ghost' && ghost.killer >= 0 && !state.suddenDeath && !state.ending &&
    state.players[ghost.killer].state === 'alive';

function stepGhost (state, ghost, dir, pressed)
{
    if (dir >= 0)
    {
        ghost.dir = dir;
        ghost.moving = true;
        ghost.x = Math.min(COLS - 2, Math.max(1, ghost.x + DIRS[dir][0] * GHOST.speed));
        ghost.y = Math.min(ROWS - 2, Math.max(1, ghost.y + DIRS[dir][1] * GHOST.speed));
    }

    if (pressed && !ghost.cooldown && !state.ending)
    {
        haunt(state, ghost);
    }

    if (canRevive(state, ghost) && ghost.stateTicks > GHOST.grace)
    {
        const killer = state.players[ghost.killer];

        if (!killer.invulnerable && Math.abs(killer.x - ghost.x) < GHOST.reach && Math.abs(killer.y - ghost.y) < GHOST.reach)
        {
            revive(state, ghost, killer);

            return;
        }
    }

    if (ghost.stateTicks >= GHOST.time)
    {
        ghost.state = 'gone';
        ghost.stateTicks = 0;
        emit(state, 'vanish', { x: ghost.x, y: ghost.y, player: ghost.id });
    }
}

/** A ghost's action: shove a bomb it hovers over, or scare everybody close by. */
function haunt (state, ghost)
{
    const bomb = state.bombs.find((b) => isResting(b) && Math.abs(b.x - ghost.x) < 0.7 && Math.abs(b.y - ghost.y) < 0.7);

    if (bomb && kickBomb(state, bomb, ghost.dir))
    {
        ghost.cooldown = GHOST.pushCooldown;
        emit(state, 'push', { x: bomb.x, y: bomb.y });

        return;
    }

    ghost.cooldown = GHOST.booCooldown;
    emit(state, 'boo', { x: ghost.x, y: ghost.y, player: ghost.id });

    for (const player of state.players)
    {
        const [ dx, dy ] = [ player.x - ghost.x, player.y - ghost.y ];
        const near = dx * dx + dy * dy < GHOST.booRadius * GHOST.booRadius;

        if (player.state === 'alive' && near)
        {
            player.scared = GHOST.scareTicks;
        }
    }
}

function revive (state, ghost, killer)
{
    //  Back to life in the killer's cell, or the closest open floor
    const [ x, y ] = cellOf(killer);

    flood(x, y, () => true, (cx, cy) =>
    {
        if (cellAt(state, cx, cy) !== CELL.FLOOR)
        {
            return false;
        }

        ghost.x = cx;
        ghost.y = cy;

        return true;
    });

    Object.assign(ghost, {
        state: 'alive', stateTicks: 0, revived: true, invulnerable: 120, glide: 0, scared: 0,
        bombs: Math.max(2, Math.ceil(ghost.bombs / 2)), range: Math.max(3, Math.ceil(ghost.range / 2)), speed: Math.max(1, Math.ceil(ghost.speed / 2)),
        kick: false, pierce: false, shield: false, glove: false, remote: false, magnet: false, mines: 0,
        lastInput: ACTION | SPECIAL     //  a button still held from the haunting doesn't drop a bomb
    });

    killer.stun = GHOST.stunTicks;
    emit(state, 'revive', { x: ghost.x, y: ghost.y, player: ghost.id, killer: killer.id });
}
