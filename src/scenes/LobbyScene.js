/** Players take a seat with whatever they hold in their hands and pick a character. */
import Phaser from 'phaser';
import { playMusic, playSfx } from '../audio/sound.js';
import { ICON } from '../config/assets.js';
import { LocalLobby } from '../game/LocalLobby.js';
import { settings } from '../settings.js';
import { Trouble, readCode } from '../net/direct.js';
import { NameEntry } from '../ui/NameEntry.js';
import { openPage } from '../ui/backdrop.js';
import { CHARACTER_BOMBS, CHARACTER_NAMES, COLOR, PLAYER_COLORS, WIDTH, addPanel, addText, copyText, goTo, onPaste } from '../view/screen.js';

const CARD_W = 146;
const CARD_H = 208;
const START_DELAY = 1300;

export class LobbyScene extends Phaser.Scene
{
    constructor ()
    {
        super('Lobby');
    }

    /**
     * @param {object} data { mode: 'versus' }, { mode: 'tournament', tournament } or { mode: 'online', lobby }
     */
    init (data)
    {
        this.mode = data.mode ?? 'versus';
        this.tournament = data.tournament;
        this.heat = this.tournament?.next();
        this.lobby = data.lobby ?? new LocalLobby(this.heat?.players);
        this.entry = null;
        this.asked = new Set();         //  devices which were already asked for a name
        this.note = null;               //  { text, color } about the last invite
        this.join = null;
        this.startIn = START_DELAY;
    }

    create ()
    {
        const title = this.lobby.title ?? this.tournament?.title ?? 'WHO IS IN?';
        const page = openPage(this, title);

        this.footer = page.footer;
        this.headline = page.headline;
        playMusic(this, 'title');
        this.status = addText(this, WIDTH / 2, 296, '', { size: 2, origin: 0.5 });
        this.cards = this.lobby.slots.map((slot, i) => this.createCard(i, this.lobby.slots.length));
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.lobby.detach?.());
        this.lobby.attach?.(this);

        if (this.lobby.canInvite) { onPaste(this, (text) => this.takeAnswer(text)); }

        this.refresh();
    }

    createCard (i, count)
    {
        const x = WIDTH / 2 + (i - count / 2) * (CARD_W + 8) + 4;
        const y = 58;
        const cx = x + CARD_W / 2;
        const picture = this.add.sprite(cx, y + 116, 'characters', 0).setOrigin(0.5, 76 / 80);

        return {
            panel: addPanel(this, x, y, CARD_W, CARD_H),
            name: addText(this, cx, y + 20, '', { size: 2, origin: 0.5 }),
            picture: picture.setDepth(1),
            character: addText(this, cx, y + 132, '', { origin: 0.5 }),
            bomb: this.add.sprite(cx, y + 152, 'bombs', 0),
            trick: addText(this, cx, y + 172, '', { origin: 0.5, color: COLOR.dim }),
            state: addText(this, cx, y + 192, '', { origin: 0.5 }),
            device: this.add.image(x + 14, y + 38, 'icons', 0)
        };
    }

    update (time, delta)
    {
        if (this.leaving)
        {
            return;
        }

        if (this.entry)
        {
            this.entry.update();

            if (this.entry.closed) { this.entry = null; }

            return;
        }

        if (this.mode === 'online')
        {
            const typed = (code) => this.devices.typed.some((event) => event.code === code && !event.repeat);

            if (this.lobby.inviteLink && typed('KeyC')) { this.copyLink(); }
            if (this.lobby.canInvite && typed('KeyX')) { this.copyDirectLink(); }
        }

        for (const press of this.devices.presses(false))
        {
            this.handle(press);

            if (this.leaving || this.entry) { return; }
        }

        this.lobby.update?.();
        this.animate(time);
        this.refresh();
        this.countDown(delta);
    }

    copyLink ()
    {
        copyText(this.lobby.inviteLink).then(() => this.tell('LINK COPIED, SEND IT TO YOUR FRIENDS!'));
    }

    tell (text, color = COLOR.white)
    {
        this.note = { text, color };

        if (this.sys.isActive()) { playSfx(this, color === COLOR.red ? 'back' : 'pickup'); }
    }

    /** The way in without the PeerJS server: one link per friend, who sends an answer back. */
    async copyDirectLink ()
    {
        this.note = { text: 'MAKING A DIRECT LINK...', color: COLOR.dim };

        try
        {
            await copyText(await this.lobby.directLink());
            this.tell('LINK FOR ONE FRIEND COPIED. PASTE THE ANSWER HERE WITH CTRL+V');
        }
        catch
        {
            this.tell('NO DIRECT LINK IN THIS BROWSER', COLOR.red);
        }
    }

    async takeAnswer (text)
    {
        const pasted = readCode(text);

        if (pasted?.kind !== 'answer') { this.tell('THAT IS NO ANSWER. ASK YOUR FRIEND TO COPY IT AGAIN', COLOR.red); return; }

        try
        {
            await this.lobby.accept(pasted.code);
            this.tell('ANSWER ACCEPTED, YOUR FRIEND IS ON THE WAY', COLOR.green);
        }
        catch (error)
        {
            this.tell(error instanceof Trouble ? error.message : 'THIS ANSWER DOES NOT WORK. MAKE A NEW LINK', COLOR.red);
        }
    }

    handle ({ device, action })
    {
        const slot = device === 'menu' ? null : this.lobby.slotOf(device);

        if (!slot)
        {
            if (action === 'back')
            {
                this.exit();
            }
            else if (action === 'action' && device !== 'menu' && this.lobby.join(device))
            {
                playSfx(this, 'join');

                if (this.lobby.canRename && !settings.names[device] && !this.asked.has(device)) { this.askName(device, ''); }
            }

            return;
        }

        switch (action)
        {
            case 'left': if (!slot.ready) { this.lobby.changeCharacter(device, -1); playSfx(this, 'move'); } break;
            case 'right': if (!slot.ready) { this.lobby.changeCharacter(device, 1); playSfx(this, 'move'); } break;
            case 'action':
                this.lobby.setReady(device, !slot.ready);
                playSfx(this, slot.ready ? 'select' : 'back');
                break;
            case 'special':
                if (this.lobby.canRename && !slot.ready)
                {
                    this.askName(device, settings.names[device] ?? '');
                }
                break;
            case 'back':
                playSfx(this, 'back');

                if (slot.ready) { this.lobby.setReady(device, false); }
                else { this.lobby.leave(device); }
                break;
            default:
        }
    }

    /** Whoever leaves it empty plays under the name of their wolf. */
    askName (device, name)
    {
        this.asked.add(device);
        this.entry = new NameEntry(this, device, name, (text) => { if (text) { this.lobby.rename(device, text); } },
            { title: `${this.devices.name(device)}, WHAT IS YOUR NAME?` });
    }

    exit ()
    {
        playSfx(this, 'back');
        this.lobby.close?.();
        goTo(this, { versus: 'Setup', tournament: 'Tournament', online: 'Online' }[this.mode], { tournament: this.tournament });
    }

    animate (time)
    {
        this.cards.forEach((card, i) =>
        {
            const { character, ready } = this.lobby.slots[i];

            card.picture.setFrame(character + (Math.floor(time / (ready ? 160 : 450) + i * 0.7) % 2) * 4);
        });
    }

    refresh ()
    {
        const { slots } = this.lobby;

        if (this.lobby.title) { this.headline.setText(this.lobby.title); }

        this.cards.forEach((card, i) =>
        {
            const slot = slots[i];
            const seated = slot.kind === 'human' || slot.kind === 'bot';
            const color = PLAYER_COLORS[slot.character];

            card.name.setText(slot.name || '???').setTint(seated ? color : COLOR.dim);
            card.picture.setAlpha(seated ? 1 : 0.25);
            card.character.setText(slot.kind === 'human' && !slot.ready ? `< ${CHARACTER_NAMES[slot.character]} >` : CHARACTER_NAMES[slot.character]).setTint(color);
            card.bomb.setFrame(slot.character * 4).setAlpha(seated ? 1 : 0.25);
            card.trick.setText(CHARACTER_BOMBS[slot.character]);
            card.device.setFrame(this.deviceIcon(slot));
            card.state.setText(this.stateText(slot)).setTint(slot.ready ? COLOR.green : seated ? COLOR.gold : COLOR.dim);
        });

        const pad = this.lobby.slots.find((slot) => slot.device?.startsWith('pad'))?.device;
        const example = pad ?? this.lobby.slots.find((slot) => slot.device)?.device ?? 'kb0';

        this.footer.setText(`${this.devices.buttonName(example, 'action')}: READY   ` +
            (this.lobby.canRename ? `${this.devices.buttonName(example, 'special')}: NAME   ` : '') + `LEFT/RIGHT: CHARACTER   ${pad ? this.devices.buttonName(pad, 'back') : 'ESC'}: BACK`);
    }

    deviceIcon (slot)
    {
        if (slot.kind === 'bot') { return ICON.BOT; }
        if (slot.kind !== 'human') { return ICON.EMPTY; }
        if (!slot.device) { return ICON.ONLINE; }

        return slot.device.startsWith('pad') ? ICON.GAMEPAD : ICON.KEYBOARD;
    }

    stateText (slot)
    {
        switch (slot.kind)
        {
            case 'bot': return 'BOT';
            case 'reserved': return 'TAKE A SEAT!';
            case 'open': return settings.rules.fill && this.mode === 'versus' ? 'BOT OR JOIN' : 'JOIN NOW!';
            default: return slot.ready ? 'READY!' : this.mode === 'online' && !slot.device ? 'NOT READY YET' : `${this.devices.buttonName(slot.device ?? 'kb0', 'action')} = READY`;
        }
    }

    countDown (delta)
    {
        if (this.lobby.complete)
        {
            this.startIn -= delta;
            this.status.setText('HERE WE GO!').setTint(COLOR.green);

            if (this.startIn <= 0 && !this.lobby.waitsForServer)
            {
                this.startMatch();
            }

            return;
        }

        this.startIn = START_DELAY;

        const keys = [ 0, 1, 2, 3 ].filter((i) => !this.lobby.slotOf(`kb${i}`)).map((i) => this.devices.buttonName(`kb${i}`, 'action'));

        const hint = [ this.lobby.inviteLink && 'C: COPY INVITE LINK', this.lobby.canInvite && 'X: DIRECT LINK FOR ONE FRIEND' ].filter(Boolean).join('   ');
        const { text, color } = this.lobby.message ? { text: this.lobby.message, color: COLOR.red } : this.note ?? { text: hint, color: COLOR.white };

        this.status.setText(text).setTint(color);
        this.status.setFontSize(this.mode === 'online' ? 8 : 16);

        if (!this.lobby.message)
        {
            const free = this.lobby.slots.some((slot) => slot.kind === 'open' || slot.kind === 'reserved');

            this.join ??= addText(this, WIDTH / 2, 318, '', { origin: 0.5 });
            this.join.setText(free ? `JOIN WITH ${keys.join(', ')} OR ${this.devices.buttonName('pad0', 'action')} ON A PAD` : '');
        }
    }

    startMatch ()
    {
        const seats = this.lobby.seats();

        playSfx(this, 'go');

        if (this.tournament)
        {
            goTo(this, 'Match', {
                seats, goal: { rounds: this.heat.rounds }, quitTo: 'Menu',
                next: { scene: 'Tournament', data: { tournament: this.tournament } }
            });
        }
        else
        {
            goTo(this, 'Match', { seats, goal: { target: settings.rules.target }, next: { scene: 'Ceremony', data: { again: 'Lobby' } } });
        }
    }
}
