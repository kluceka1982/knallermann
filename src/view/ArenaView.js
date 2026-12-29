/** Draws the level: floor, walls, blocks and whatever the arena event does to them. */
import { EVENT_TILE, TILE } from '../config/assets.js';
import { BELT_ROWS, CELL, COLS, FALL_WARNING, ROWS } from '../sim/constants.js';
import { beltDir, index } from '../sim/grid.js';
import { inBlast } from '../sim/bombs.js';
import { FEATURE, LEVELS } from '../sim/levels.js';
import { ARENA_H, ARENA_W, ARENA_X, ARENA_Y, DEPTH, px, py } from './layout.js';

/** Turns a direction (0 up, 1 right, 2 down, 3 left) into the angle of a picture which points right. */
export const angleOf = (dir) => (dir - 1) * 90;

export class ArenaView
{
    constructor (scene)
    {
        this.scene = scene;
        this.objects = [];
        this.temporary = [];
        this.markers = new Map();

        //  Darkness with holes around everything that glows
        this.dark = scene.add.renderTexture(ARENA_X, ARENA_Y, ARENA_W, ARENA_H).setOrigin(0).setDepth(DEPTH.DARK).setVisible(false);
        this.darkness = 0;
    }

    /** Draws a new round. */
    build (match)
    {
        this.clear();

        const level = LEVELS[match.options.level];

        this.sheet = this.scene.textures.exists(`tiles-${level.arena}`) ? `tiles-${level.arena}` : 'tiles-garden';
        this.cells = match.cells.slice();
        this.floors = [];
        this.blocks = [];

        for (let y = 0; y < ROWS; y++)
        {
            for (let x = 0; x < COLS; x++)
            {
                const i = index(x, y);

                this.floors[i] = this.keep(this.scene.add.image(px(x), py(y), this.sheet, this.floorFrame(x, y)).setDepth(DEPTH.FLOOR));
                this.addFeature(match, x, y);

                if (this.cells[i] !== CELL.FLOOR)
                {
                    this.blocks[i] = this.keep(this.scene.add.sprite(px(x), py(y), this.sheet, this.blockFrame(x, y)).setDepth(DEPTH.ACTORS + y - 0.4));
                }
            }
        }
    }

    keep (object)
    {
        this.objects.push(object);

        return object;
    }

    clear ()
    {
        this.objects.forEach((object) => object.destroy());
        this.objects = [];
        this.endEvent();
        this.markers.forEach((marker) => marker.destroy());
        this.markers.clear();
    }

    floorFrame (x, y)
    {
        const shaded = y > 0 && this.cells[index(x, y - 1)] !== CELL.FLOOR;

        return ((x + y) % 2 ? TILE.FLOOR_B : TILE.FLOOR_A) + (shaded ? 2 : 0);
    }

    blockFrame (x, y)
    {
        if (this.cells[index(x, y)] !== CELL.HARD)
        {
            return TILE.SOFT;
        }

        const sideways = x === 0 || x === COLS - 1;
        const updown = y === 0 || y === ROWS - 1;

        return sideways && updown ? TILE.WALL_CORNER : updown ? TILE.WALL_H : sideways ? TILE.WALL_V : TILE.PILLAR;
    }

    addFeature (match, x, y)
    {
        const i = index(x, y);
        const dir = match.featureDirs[i];

        switch (match.features[i])
        {
            case FEATURE.ICE: this.keep(this.overlay(x, y, (x * 3 + y) % 4 ? EVENT_TILE.ICE_A : EVENT_TILE.ICE_B)); break;
            case FEATURE.WARP: this.keep(this.overlay(x, y, EVENT_TILE.WARP_A, 'warp')); break;
            case FEATURE.BELT: this.keep(this.overlay(x, y, EVENT_TILE.BELT_FIRST, 'belt').setAngle(angleOf(dir))); break;
            case FEATURE.TURNER: this.keep(this.overlay(x, y, EVENT_TILE.TURNER_A, 'turner').setAngle(angleOf(dir))); break;
            default:
        }
    }

    overlay (x, y, frame, animation)
    {
        const sprite = this.scene.add.sprite(px(x), py(y), 'tiles-events', frame).setDepth(DEPTH.FEATURE);

        return animation ? sprite.play(animation) : sprite;
    }

    //  ---- Arena events ----

    startEvent (match)
    {
        this.endEvent();

        const { kind } = match.arenaEvent;

        if (kind === 'ice')
        {
            this.eachInside((x, y) => this.temporary.push(
                this.overlay(x, y, (x + y * 5) % 3 ? EVENT_TILE.ICE_A : EVENT_TILE.ICE_B).setDepth(DEPTH.EVENT).setAlpha(0.85)));
        }
        else if (kind === 'belt')
        {
            this.eachInside((x, y) =>
            {
                if (BELT_ROWS.includes(y))
                {
                    this.temporary.push(this.overlay(x, y, EVENT_TILE.BELT_FIRST, 'belt').setAngle(angleOf(beltDir(match.arenaEvent, y))).setDepth(DEPTH.EVENT));
                }
            });
        }
        else if (kind === 'gravity')
        {
            this.arrows = [];
            this.eachInside((x, y) =>
            {
                if (x % 2 && y % 2 && (x + y) % 4 === 0)
                {
                    this.arrows.push(this.overlay(x, y, EVENT_TILE.ARROW_A, 'arrow').setDepth(DEPTH.EVENT).setAlpha(0.6));
                }
            });
            this.temporary.push(...this.arrows);
            this.turnArrows(match);
        }

        this.temporary.forEach((sprite) =>
        {
            const alpha = sprite.alpha;

            this.scene.tweens.add({ targets: sprite.setAlpha(0), alpha, duration: 300 });
        });
    }

    turnArrows (match)
    {
        this.arrows?.forEach((arrow) => arrow.setAngle(angleOf(match.arenaEvent.dir)));
    }

    endEvent ()
    {
        this.temporary.forEach((object) => object.destroy());
        this.temporary = [];
        this.arrows = null;
    }

    eachInside (visit)
    {
        for (let y = 1; y < ROWS - 1; y++)
        {
            for (let x = 1; x < COLS - 1; x++)
            {
                visit(x, y);
            }
        }
    }

    //  ---- Every frame ----

    update (match, delta)
    {
        match.cells.forEach((cell, i) =>
        {
            if (cell !== this.cells[i])
            {
                this.cells[i] = cell;
                this.changeCell(i, cell);
            }
        });

        match.breaking.forEach(({ x, y, t }) =>
        {
            const step = Math.floor((1 - t / 32) * 6);

            this.blocks[index(x, y)]?.setFrame(Math.min(TILE.SOFT_BREAK_FIRST + step, TILE.SOFT_BREAK_LAST));
        });

        this.updateMarkers(match);
        this.updateDarkness(match, delta);
    }

    changeCell (i, cell)
    {
        const x = i % COLS;
        const y = (i - x) / COLS;

        if (cell === CELL.FLOOR)
        {
            this.blocks[i]?.destroy();
            this.blocks[i] = null;
        }
        else if (cell === CELL.HARD)
        {
            //  A sudden death block has landed
            this.blocks[i]?.destroy();
            this.blocks[i] = this.keep(this.scene.add.sprite(px(x), py(y), this.sheet, TILE.FALLING).setDepth(DEPTH.ACTORS + y - 0.4));
        }

        if (y + 1 < ROWS)
        {
            this.floors[i + COLS].setFrame(this.floorFrame(x, y + 1));
        }
    }

    /** Warnings on the floor, and the blocks on their way down. */
    updateMarkers (match)
    {
        const wanted = new Map();

        match.falling.forEach((block) => wanted.set(index(block.x, block.y), block));

        if (match.blast)
        {
            this.eachInside((x, y) =>
            {
                if (inBlast(match.blast, x) && this.cells[index(x, y)] === CELL.FLOOR)
                {
                    wanted.set(index(x, y), { x, y, t: 0 });
                }
            });
        }

        for (const [ i, marker ] of this.markers)
        {
            if (!wanted.has(i))
            {
                marker.destroy();
                marker.block?.destroy();
                this.markers.delete(i);
            }
        }

        for (const [ i, { x, y, t } ] of wanted)
        {
            if (!this.markers.has(i))
            {
                const marker = this.overlay(x, y, EVENT_TILE.DANGER_A, 'danger').setDepth(DEPTH.MARKER);

                if (t)
                {
                    marker.block = this.scene.add.image(px(x), py(y), this.sheet, TILE.FALLING).setDepth(DEPTH.FALLING);
                }

                this.markers.set(i, marker);
            }

            const { block } = this.markers.get(i);

            //  Falls faster and faster from above the screen
            block?.setY(py(y) - 200 * (1 - (1 - t / FALL_WARNING) ** 2) * (t / FALL_WARNING));
            block?.setAlpha(t > FALL_WARNING * 0.6 ? 0 : 1);
        }
    }

    updateDarkness (match, delta)
    {
        const on = match.arenaEvent?.on && match.arenaEvent.kind === 'blackout';

        this.darkness = Math.max(0, Math.min(1, this.darkness + (on ? delta : -delta) / 400));
        this.dark.setVisible(this.darkness > 0);

        if (this.darkness === 0 || !this.scene.textures.exists('light'))
        {
            return;
        }

        this.dark.clear().fill(0x05040c, 0.96 * this.darkness);

        const light = (x, y, scale) => this.dark.erase(this.lamp(scale), px(x) - ARENA_X, py(y) - ARENA_Y);

        match.players.forEach((p) => { if (p.state === 'alive') { light(p.x, p.y, 1); } });
        match.bombs.forEach((bomb) => { if (!bomb.mine) { light(bomb.x, bomb.y, 0.5); } });
        match.flames.forEach((flame) => light(flame.x, flame.y, 0.6));
        this.dark.render();
    }

    /** One hidden picture per light size: erase() only takes a scale from a Game Object. */
    lamp (scale)
    {
        this.lamps ??= {};
        this.lamps[scale] ??= this.scene.make.image({ x: 0, y: 0, key: 'light', add: false }).setScale(scale);

        return this.lamps[scale];
    }
}

