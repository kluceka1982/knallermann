# KNALLERMANN

![KNALLERMANN](assets/images/ui/logo.png)

A four player bomb game in retro pixel art, set in the snowy **Winterwolf Den**.
Blow up the blocks, grab the power-ups and be the last wolf standing.

**[Play it in your browser](https://kluceka1982.github.io/knallermann/)**

## Ways to play

- **Quick match:** up to four players on one screen. Bots can fill the empty seats.
- **Online:** open a room and give your friends the code. Several players can share one computer here too.
- **Tournament:** 2 to 12 people, with heats, a final, an award ceremony and high scores.

### Playing online

The browsers connect directly over WebRTC, there is no game server. The browser that opened the room runs the match, so the match ends when the host leaves. There are two ways in:

- **Room code:** share the code, or press C for an invite link. The free public [PeerJS](https://peerjs.com) server helps the browsers find each other, and its relay helps when no direct line works.
- **Direct link, without PeerJS:** press X in the room to copy a link for one friend. The friend opens it, presses C and sends the copied answer back. Paste it in the lobby with Ctrl+V. The friend's page has to stay open meanwhile, and every friend needs their own link.

Both use public STUN servers, so that a browser learns its own address. A direct link and its answer contain the sender's internet address, so send them only to friends. Very strict networks may block online play.

## What makes it different

- **Chain blasts:** a bomb that sets off another makes the blast bigger. Four in one chain trigger the giant KNALLERMANN.
- **Ghost revenge:** knocked out players come back as ghosts, scare the others and shove bombs. Catch whoever got you within 8 seconds and you live again.
- **Changing arena:** ice, conveyor belts, blackouts and shifting gravity.
- **A bomb for each wolf:** Boing's bounces, Fang's hunts, Gloop's sticks and Rollo's rolls.

There are 12 levels in six worlds and 16 kinds of power-up.

## Controls

| | Move | Bomb | Special |
| --- | --- | --- | --- |
| Keyboard 1 | W A S D | Space | E |
| Keyboard 2 | Arrow keys | Enter | / (the key left of right Shift) |
| Keyboard 3 | I J K L | N | O |
| Keyboard 4 | Numpad 8 4 5 6 | Numpad 0 | Numpad . |
| Gamepad | Stick or D-pad | A | X |

Everything can be remapped under Settings.

## Run it yourself

```sh
npm install
npx vite
```

Built with [Phaser 4](https://phaser.io), [PixiJS](https://pixijs.com) for drawing the art and WebAudio for the music.
All pictures and sounds are files in `assets/` and can be replaced, see [ASSETS.md](ASSETS.md).

What's new: [CHANGELOG.md](CHANGELOG.md)
