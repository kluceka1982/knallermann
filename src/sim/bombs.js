/** Bombs: placing, the four character tricks, sliding, exploding and chain reactions. */
import {
    BOMB_KIND, BOMB_SPEED, BREAK_TICKS, CELL, CHAIN_DELAY, COLS, DIR, DIRS, FLAME_TICKS, FUSE,
    HOP_TICKS, KNALLERMANN_CHAIN, KNALLERMANN_WARNING, MINE_ARM_TICKS, REMOTE_FUSE, ROWS
} from './constants.js';
import {
    beltAt, bombAt, cellAt, cellOf, flood, hasFeature, inCell, index, inside, isResting, powerupAt, warpExit
} from './grid.js';
import { FEATURE } from './levels.js';

const EPS = 1e-6;

const emit = (state, type, data) => state.events.push({ type, ...data });

/** A cell a sliding or hopping bomb may enter. */
function bombCanEnter (state, x, y)
{
    return cellAt(state, x, y) === CELL.FLOOR && !bombAt(state, x, y) && !powerupAt(state, x, y) &&
        !state.players.some((p) => p.state === 'alive' && inCell(p, x, y));
}

/** Where a bouncing bomb would land, or null if it stays put. */
export function hopTarget (state, x, y, dir)
{
    const [ dx, dy ] = DIRS[dir];

    //  It only leaps when something is right in front of it
    if (bombCanEnter(state, x + dx, y + dy))
    {
        return null;
    }

    for (let n = 2; n <= 4; n++)
    {
        const [ tx, ty ] = [ x + dx * n, y + dy * n ];

        if (inside(tx, ty) && bombCanEnter(state, tx, ty))
        {
            return [ tx, ty ];
        }
    }

    return null;
}

export const activeBombs = (state, player) => state.bombs.filter((bomb) => bomb.owner === player.id && !bomb.mine).length;

export function canPlace (state, player)
{
    const [ x, y ] = cellOf(player);

    return player.state === 'alive' && player.curse?.kind !== 'nobomb' && !player.stun &&
        activeBombs(state, player) < player.bombs && cellAt(state, x, y) === CELL.FLOOR && !bombAt(state, x, y);
}

function createBomb (state, player, x, y)
{
    return {
        id: state.nextId++, owner: player.id, x, y,
        kind: state.options.characterBombs ? player.character : -1,
        timer: player.remote ? REMOTE_FUSE : FUSE,
        remote: player.remote, mine: false, armed: 0,
        range: player.range, pierce: player.pierce,
        dir: DIR.NONE, speed: 0, heading: DIR.NONE, turned: -1,
        hop: null, carrier: -1, passed: 0,
        link: 0, chain: -1
    };
}

/** The second button: throw the bomb underfoot, else set off remote bombs, else lay a mine. */
export function useSpecial (state, player)
{
    const [ x, y ] = cellOf(player);
    const underfoot = bombAt(state, x, y);

    if (player.glove && underfoot && throwBomb(state, underfoot, player.dir))
    {
        return;
    }

    const remote = state.bombs.filter((bomb) => bomb.remote && bomb.owner === player.id && !bomb.hop);

    if (remote.length)
    {
        remote.forEach((bomb) => { bomb.timer = Math.min(bomb.timer, 2); });
        emit(state, 'detonate', { x, y });
    }
    else if (player.mines > 0 && !underfoot && cellAt(state, x, y) === CELL.FLOOR && !state.bombs.some((b) => inCell(b, x, y)))
    {
        player.mines--;
        state.bombs.push({ ...createBomb(state, player, x, y), mine: true, remote: false, range: 2 });
        emit(state, 'mine', { x, y });
    }
}

function throwBomb (state, bomb, dir)
{
    const [ x, y ] = cellOf(bomb);
    const [ dx, dy ] = DIRS[dir];

    for (const n of [ 4, 3, 5, 2 ])
    {
        const [ tx, ty ] = [ x + dx * n, y + dy * n ];

        if (inside(tx, ty) && bombCanEnter(state, tx, ty))
        {
            bomb.hop = { x: bomb.x, y: bomb.y, tx, ty, t: 0 };
            bomb.dir = DIR.NONE;
            emit(state, 'throw', { x, y });

            return true;
        }
    }

    return false;
}

/** A mine waits until it is armed, then for the first foot. */
function stepMine (state, mine)
{
    if (mine.armed < MINE_ARM_TICKS)
    {
        mine.armed++;
        mine.timer = FUSE + 1;

        return;
    }

    if (mine.timer < FUSE)
    {
        return;
    }

    const [ x, y ] = cellOf(mine);

    if (state.players.some((p) => p.state === 'alive' && inCell(p, x, y)))
    {
        mine.timer = 14;
        emit(state, 'mine', { x, y });
    }
    else
    {
        //  Undoes this tick's burning of the fuse
        mine.timer = FUSE + 1;
    }
}

export function placeBomb (state, player)
{
    if (!canPlace(state, player))
    {
        return;
    }

    const [ x, y ] = cellOf(player);
    const bomb = createBomb(state, player, x, y);
    const kind = bomb.kind;

    if (kind === BOMB_KIND.BOUNCE)
    {
        const target = hopTarget(state, x, y, player.dir);

        if (target)
        {
            bomb.hop = { x, y, tx: target[0], ty: target[1], t: 0 };
            emit(state, 'bounce', { x, y });
        }
    }
    else if (kind === BOMB_KIND.ROLL)
    {
        const [ dx, dy ] = DIRS[player.dir];

        if (bombCanEnter(state, x + dx, y + dy))
        {
            bomb.dir = player.dir;
            bomb.speed = BOMB_SPEED.roll;
            emit(state, 'roll', { x, y });
        }
    }

    state.bombs.push(bomb);
    emit(state, 'place', { x, y, player: player.id });
}

/** Sends a resting bomb sliding. Returns false if it can't go that way. */
export function kickBomb (state, bomb, dir)
{
    const [ x, y ] = cellOf(bomb);
    const [ dx, dy ] = DIRS[dir];

    if (bomb.kind === BOMB_KIND.STICKY || !isResting(bomb) || !bombCanEnter(state, x + dx, y + dy))
    {
        return false;
    }

    bomb.dir = dir;
    bomb.speed = BOMB_SPEED.kick;

    return true;
}

/** Glues a sticky bomb to a player, with enough time left to pass it on. */
export function stickBomb (state, bomb, player)
{
    bomb.carrier = player.id;
    bomb.dir = DIR.NONE;
    bomb.passed = 30;
    bomb.timer = Math.max(bomb.timer, 90);
    emit(state, 'stick', { x: player.x, y: player.y, player: player.id });
}

/** Slides a bomb along its lane. Returns false once it lies still at the end of its way. */
function slide (state, bomb, dir, distance)
{
    const [ dx, dy ] = DIRS[dir];
    const [ main, cross ] = dx !== 0 ? [ 'x', 'y' ] : [ 'y', 'x' ];
    const sign = dx + dy;
    const [ x, y ] = cellOf(bomb);
    const here = main === 'x' ? x : y;
    const lane = main === 'x' ? y : x;
    const offset = bomb[cross] - lane;

    if (Math.abs(offset) > EPS)
    {
        bomb[cross] = Math.abs(offset) > distance ? bomb[cross] - Math.sign(offset) * distance : lane;

        return true;
    }

    const beyond = (bomb[main] - here) * sign;

    if (beyond >= -EPS && !bombCanEnter(state, x + dx, y + dy))
    {
        //  Something is in the way: settle in the middle of the cell
        bomb[main] = beyond > distance ? bomb[main] - sign * distance : here;

        return beyond > distance;
    }

    bomb[main] = beyond < -EPS && -beyond < distance ? here : bomb[main] + sign * distance;

    return true;
}

/** The direction in which the arena itself moves this bomb, if any. */
function drift (state, bomb)
{
    const event = state.arenaEvent;

    if (event?.on && event.kind === 'gravity')
    {
        return [ event.dir, BOMB_SPEED.gravity ];
    }

    const belt = beltAt(state, ...cellOf(bomb));

    return belt >= 0 ? [ belt, BOMB_SPEED.belt ] : null;
}

/** A hunting bomb picks its next step towards the nearest rival. */
function huntDir (state, bomb)
{
    const [ x, y ] = cellOf(bomb);
    let found = DIR.NONE;

    flood(x, y, (cx, cy) => cellAt(state, cx, cy) === CELL.FLOOR && !bombAt(state, cx, cy) && !powerupAt(state, cx, cy),
        (cx, cy, steps, first) =>
        {
            const rival = steps > 0 && state.players.some((p) =>
                p.id !== bomb.owner && p.state === 'alive' && inCell(p, cx, cy));

            if (rival)
            {
                found = first;
            }

            return rival;
        });

    return found;
}

/** Floor plates act on a sliding bomb as it crosses their middle. */
function crossPlate (state, bomb)
{
    const [ x, y ] = cellOf(bomb);
    const cell = index(x, y);

    if (bomb.turned === cell || Math.abs(bomb.x - x) + Math.abs(bomb.y - y) > bomb.speed * 0.75)
    {
        return;
    }

    bomb.turned = cell;

    if (hasFeature(state, x, y, FEATURE.TURNER))
    {
        Object.assign(bomb, { x, y, dir: state.featureDirs[cell] });
    }
    else if (hasFeature(state, x, y, FEATURE.WARP))
    {
        const [ wx, wy ] = warpExit(x, y);

        if (bombCanEnter(state, wx, wy))
        {
            Object.assign(bomb, { x: wx, y: wy, turned: index(wx, wy) });
            emit(state, 'teleport', { x: wx, y: wy, fromX: x, fromY: y });
        }
    }
}

function moveBomb (state, bomb)
{
    if (bomb.mine)
    {
        stepMine(state, bomb);

        return;
    }

    if (bomb.hop)
    {
        const hop = bomb.hop;
        const t = ++hop.t / HOP_TICKS;

        bomb.x = hop.x + (hop.tx - hop.x) * t;
        bomb.y = hop.y + (hop.ty - hop.y) * t;

        if (hop.t >= HOP_TICKS)
        {
            bomb.x = hop.tx;
            bomb.y = hop.ty;
            bomb.hop = null;
            emit(state, 'land', { x: bomb.x, y: bomb.y });
        }

        return;
    }

    if (bomb.carrier >= 0)
    {
        const carrier = state.players[bomb.carrier];

        if (carrier.state === 'alive')
        {
            bomb.x = carrier.x;
            bomb.y = carrier.y;
            passStickyBomb(state, bomb, carrier);

            return;
        }

        [ bomb.x, bomb.y ] = cellOf(bomb);
        bomb.carrier = -1;
    }

    if (bomb.dir >= 0)
    {
        if (!slide(state, bomb, bomb.dir, bomb.speed))
        {
            bomb.dir = DIR.NONE;
            bomb.turned = -1;
        }
        else
        {
            crossPlate(state, bomb);
        }

        return;
    }

    const push = drift(state, bomb);

    if (push)
    {
        slide(state, bomb, push[0], push[1]);
    }
    else
    {
        settle(bomb);

        if (bomb.kind === BOMB_KIND.HUNT && bomb.timer < FUSE - 24)
        {
            hunt(state, bomb);
        }
    }
}

/** Pulls a bomb which was let go between two cells back to the nearest middle. */
function settle (bomb)
{
    if (bomb.kind === BOMB_KIND.HUNT)
    {
        return;
    }

    for (const axis of [ 'x', 'y' ])
    {
        const offset = bomb[axis] - Math.round(bomb[axis]);

        bomb[axis] = Math.abs(offset) > 0.08 ? bomb[axis] - Math.sign(offset) * 0.08 : Math.round(bomb[axis]);
    }
}

function hunt (state, bomb)
{
    const [ x, y ] = cellOf(bomb);
    const centred = Math.abs(bomb.x - x) < EPS && Math.abs(bomb.y - y) < EPS;

    if (centred)
    {
        bomb.heading = huntDir(state, bomb);

        if (bomb.heading >= 0)
        {
            emit(state, 'hunt', { x, y });
        }
    }

    if (bomb.heading >= 0)
    {
        slide(state, bomb, bomb.heading, BOMB_SPEED.hunt);
    }
}

/** The hot potato rule: whoever carries a sticky bomb can hand it on by touch. */
function passStickyBomb (state, bomb, carrier)
{
    if (bomb.passed > 0)
    {
        bomb.passed--;

        return;
    }

    const next = state.players.find((p) => p !== carrier && p.state === 'alive' && !p.invulnerable &&
        Math.abs(p.x - carrier.x) + Math.abs(p.y - carrier.y) < 0.75);

    if (next)
    {
        const timer = bomb.timer;

        stickBomb(state, bomb, next);
        bomb.timer = timer;     //  passing it on doesn't buy more time
    }
}

export function moveBombs (state)
{
    state.bombs.forEach((bomb) => moveBomb(state, bomb));
}

export function burnFuses (state)
{
    //  Bombs lit by a flame get a short fuse, so a chain ripples across the arena
    for (const bomb of state.bombs)
    {
        if (!bomb.hop)
        {
            bomb.timer--;
        }
    }

    for (const bomb of state.bombs.filter((b) => b.timer <= 0))
    {
        explode(state, bomb);
    }
}

function addFlame (state, x, y, kind, dir, tier, owner)
{
    const flame = { x, y, kind, dir, tier, owner, t: FLAME_TICKS };
    const old = state.flames.findIndex((f) => f.x === x && f.y === y);

    if (old >= 0)
    {
        state.flames[old] = flame;
    }
    else
    {
        state.flames.push(flame);
    }
}

export function breakBlock (state, x, y, owner)
{
    state.cells[index(x, y)] = CELL.BREAKING;
    state.breaking.push({ x, y, t: BREAK_TICKS });
    emit(state, 'break', { x, y, owner });

    //  Nobody hides inside a breaking block
    state.players.filter((p) => p.state === 'alive' && inCell(p, x, y)).forEach((p) => state.burnt.push([ p.id, owner ]));
}

/** Visits each cell a blast reaches. Bots use it too, to see what is about to burn. */
export function blastCells (state, x, y, range, pierce, visit)
{
    DIRS.forEach(([ dx, dy ], dir) =>
    {
        for (let n = 1; n <= range; n++)
        {
            const cx = x + dx * n;
            const cy = y + dy * n;
            const cell = cellAt(state, cx, cy);

            if (cell === CELL.HARD)
            {
                break;
            }

            const solid = cell !== CELL.FLOOR || powerupAt(state, cx, cy) !== undefined;
            const last = n === range || (solid && !pierce) || cellAt(state, cx + dx, cy + dy) === CELL.HARD;

            visit(cx, cy, dir, last, cell);

            if (solid && !pierce)
            {
                break;
            }
        }
    });
}

function explode (state, bomb)
{
    const [ x, y ] = cellOf(bomb);
    const chain = joinChain(state, bomb);
    const tier = Math.min(4, bomb.link + 1);
    const owner = bomb.owner;

    //  It leaves the list first, so the blast doesn't find it again
    state.bombs.splice(state.bombs.indexOf(bomb), 1);
    emit(state, 'explode', { x, y, tier, link: bomb.link });
    addFlame(state, x, y, 0, DIR.NONE, tier, owner);

    //  Each link in a chain makes the next blast one tile longer
    blastCells(state, x, y, Math.min(bomb.range + bomb.link, COLS), bomb.pierce, (cx, cy, dir, last, cell) =>
    {
        const item = powerupAt(state, cx, cy);

        if (cell === CELL.SOFT)
        {
            breakBlock(state, cx, cy, owner);
        }
        else if (cell === CELL.FLOOR)
        {
            if (item)
            {
                state.powerups.splice(state.powerups.indexOf(item), 1);
            }

            addFlame(state, cx, cy, last ? 2 : 1, dir, tier, owner);
        }

        lightBomb(state, cx, cy, bomb, chain);
    });

    //  Bombs in the very same cell, such as one stuck to a player
    lightBomb(state, x, y, bomb, chain);
}

function joinChain (state, bomb)
{
    //  A lit bomb thrown through the air can outlive its chain, and then starts a new one
    if (!state.chains.some((c) => c.id === bomb.chain))
    {
        bomb.chain = state.nextId++;
        state.chains.push({ id: bomb.chain, count: 0, starter: bomb.owner, age: 0 });
    }

    const chain = state.chains.find((c) => c.id === bomb.chain);

    chain.count++;
    chain.age = 0;

    if (chain.count > 1)
    {
        emit(state, 'chain', { count: chain.count, x: bomb.x, y: bomb.y, owner: chain.starter });
    }

    if (chain.count === KNALLERMANN_CHAIN && state.options.chains && !state.blast)
    {
        state.blast = { side: bomb.x < (COLS - 1) / 2 ? 0 : 1, t: KNALLERMANN_WARNING, owner: chain.starter };
        emit(state, 'charge', { side: state.blast.side });
    }

    return chain;
}

function lightBomb (state, x, y, source, chain)
{
    for (const other of state.bombs)
    {
        if (!other.hop && inCell(other, x, y) && other.chain < 0)
        {
            other.timer = Math.min(other.timer, CHAIN_DELAY);

            if (state.options.chains)
            {
                other.link = source.link + 1;
                other.chain = chain.id;
            }
        }
    }
}

/** True if a cell lies in the half of the arena the giant blast will hit. */
export const inBlast = (blast, x) => (blast.side === 0 ? x <= (COLS - 1) / 2 : x >= (COLS - 1) / 2);

/** Counts down the KNALLERMANN blast, then blows up half the arena. */
export function stepGiantBlast (state)
{
    state.chains.forEach((chain) => chain.age++);
    state.chains = state.chains.filter((chain) => chain.age < 60);

    const blast = state.blast;

    if (!blast || --blast.t > 0)
    {
        return;
    }

    for (let y = 1; y < ROWS - 1; y++)
    {
        for (let x = 1; x < COLS - 1; x++)
        {
            if (!inBlast(blast, x))
            {
                continue;
            }

            const cell = cellAt(state, x, y);

            if (cell === CELL.SOFT)
            {
                breakBlock(state, x, y, blast.owner);
            }
            else if (cell === CELL.FLOOR)
            {
                addFlame(state, x, y, 0, DIR.NONE, 4, blast.owner);
            }
        }
    }

    state.powerups = state.powerups.filter((item) => !inBlast(blast, item.x));

    //  Its bombs simply vanish in the fire. Setting them off could start the next giant blast
    state.bombs = state.bombs.filter((bomb) => bomb.hop || !inBlast(blast, Math.round(bomb.x)));
    state.blast = null;
    emit(state, 'knallermann', { side: blast.side });
}
