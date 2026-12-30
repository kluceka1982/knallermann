# KNALLERMANN asset contract

The game loads finished files from `assets/`. The generator scripts in `tools/` draw or
render those files. The game never imports anything from `tools/`, so any file can also be
replaced by hand: overwrite it, keep its size and frame order, reload the page.

The key-to-file list the game uses is `src/config/assets.js`.

## Who owns what

| Area | Owner |
| --- | --- |
| `assets/images/**` except `intro/`, `tools/art/**` | Art thread |
| `assets/audio/**` except `intro/`, `tools/audio/**` | Audio thread |
| `src/scenes/IntroScene.js`, `src/intro/**`, `src/start.js`, `src/loading/**`, `assets/images/intro/**`, `assets/audio/intro/**`, `tools/intro/**` | Intro thread |
| `src/**`, `tests/**`, `index.html`, `vite.config.js`, `package.json`, this file | Game thread |

All text in the game is English.

Need a different size, an extra frame or a new sound? Ask the game thread, so the code and
this file change together. The placeholder art in `assets/images` and `tools/art` is there to
be overwritten. Don't run `npm install`: Pixi, Phaser and Vite are already there.

The files bread, controller, glowish, name, tagline and ping in the intro folders are Phil's own logo,
taken over from Biostorm. Never redraw or regenerate them.

## Libraries

- **Phaser 4.3** runs the game: scenes, sprites, input, sound playback, particles.
- **PixiJS 8** is the art studio, not part of the running game. `tools/art/index.html` draws every
  sheet with Pixi `Graphics` and saves it as PNG. Two WebGL renderers on one page would cost
  memory and frame time for nothing, and this way the art ends up as replaceable files.
- **WebAudio** renders music and sound in `tools/audio/index.html`, through an
  `OfflineAudioContext`, and saves WAV. `npm run music` then makes the MP3s for the game.

## Running the generators

Start `npx vite`, then open `/tools/art/index.html` or `/tools/audio/index.html`. Each page has a
"Generate all" button, and does the same by itself when opened with `?auto`. Files are saved by
the dev server:

```js
await fetch('/__assets/save?path=' + encodeURIComponent('images/items/bomb.png'), {
    method: 'POST',
    headers: { 'x-asset-studio': '1' },
    body: blob          // raw PNG or WAV bytes
});
```

Only `.png`, `.wav` and `.json` inside `assets/` are accepted. Generators must be deterministic
(seeded random numbers), so running them again gives the same files.

## Theme: Winterwolf Den

The game belongs to Phil's Discord server, Winterwolf Den. The name KNALLERMANN stays.
Cold outside, warm inside: a wolf pack lives in a snowy den and settles everything with bombs.

- **Tone:** cosy, cheeky, never grim. Wolves howl, tumble and grin. Nobody gets hurt, only sooty.
- **Contrast:** night, ice and snow are cool and calm. Fire, bombs and everything you can
  choose or pick up are warm, so the eye always finds them.
- **Motifs:** paw prints, a howling wolf before the moon, northern lights, snowy firs, timber,
  lanterns, a hearth. Snow lies on top of things.
- **The pack:** Boing is a snow wolf with a bobble hat on a spring, Fang a red wolf, Gloop a wolf
  made of slime, Rollo a chubby pup with flying goggles and bent ears. Names, colours and bombs stay.
- **Arenas:** still six different looks, each with a touch of the den. Suggested names: Wolf Woods
  (garden), Frozen Lake (ice), Sled Works (factory), Wolf Temple (desert), Gingerbread House
  (candy), Northern Lights (space).
- **Sound, if it suits:** wind, sleigh bells, a crackling fire, a howl for the big moments.
- The server has no logo, so `ui/emblem.png` is an emblem made for this game.

| Use | Colours |
| --- | --- |
| Night, from deep to light | `#0a1230` `#14244c` `#2a4a80` |
| Ice and frost | `#5a9ad8` `#a8dcf8` `#ecf8ff` |
| Northern lights | `#2fd8a8` `#7cf0c0` `#8a5ce0` |
| Fire, selected, important | `#d8431c` `#ff8a2a` `#ffd03a` |
| Timber | `#4a2820` `#74432a` `#a56a3a` |

## Pixel rules

- The code counts in **units**. The virtual screen has 640 x 360 of them, and each is 3 x 3 screen
  pixels at 1920 x 1080. Positions, tile sizes and hitboxes are all in units.
- The pictures are finer: **1.5 PNG pixels per unit**, so one PNG pixel is 2 x 2 screen pixels and
  a full screen is 960 x 540. `src/view/density.js` tells Phaser about it. Never enlarge old art to
  get there, draw it at this size.
- Only Phil's own logo files in `intro/` (bread, controller, glowish, name, tagline) stay at one
  PNG pixel per unit.
- `src/config/assets.js` lists frame sizes in units. The tables below give PNG pixels. Places
  written as x and y are units.
- `setCrop()` is the one Phaser call which counts PNG pixels, so multiply by `DENSITY` there.
- Whole pixels only: no antialiasing, no gradients with partial alpha. Alpha is 0 or 255,
  except in `particles.png`, where smoke may be translucent.
- Transparent PNG, no margin or spacing between frames. Frames run left to right, top to bottom.
- Light comes from the top left. Outlines are dark and coloured, not pure black.
- The arena is 17 x 13 tiles of 24 units (408 x 312). Its top left is at (116, 40) on the virtual screen.

## Images (`assets/images/`)

| File | Size | Frame | Contents |
| --- | --- | --- | --- |
| `tiles/garden.png`, `ice.png`, `factory.png`, `desert.png`, `candy.png`, `space.png` in `tiles/` | 288 x 72 | 36 x 36 | See "Tiles" |
| `players/player1.png` to `player4.png` | 384 x 300 | 48 x 60 | See "Players" |
| `players/ghosts.png` | 288 x 240 | 48 x 60 | One row per character. 0 to 3 floating (6 fps), 4 and 5 shouting "Boo". Faces right, flipped by code. Recognisable as its owner, may be translucent |
| `tiles/decor.png` | 144 x 216 | 36 x 36 | Things lying on the floor: 4 per arena, one row per arena (garden, ice, factory, desert, candy, space). Loaded by `src/fx` |
| `tiles/events.png` | 288 x 72 | 36 x 36 | Overlays for the changing arena, see "Arena events" |
| `items/bombs.png` | 144 x 144 | 36 x 36 | One row per character, see "Characters". 4 frames, pulsing with a burning fuse, 8 fps |
| `items/flame1.png` to `flame4.png` | 180 x 108 | 36 x 36 | See "Flame". One file per chain level, hotter and more colourful each time |
| `items/powerups.png` | 288 x 144 | 36 x 36 | 16 power-ups. Rows 1 and 2: kinds 0 to 7, normal and shimmer frame. Rows 3 and 4: kinds 8 to 15, the same way. 4 fps |
| `items/mine.png` | 72 x 36 | 36 x 36 | A flat mine on the floor, 2 frames, blinks slowly. Easy to overlook, but fair |
| `fx/knallermann.png` | 2304 x 288 | 288 x 288 | The giant blast, 8 frames at 12 fps. Centred |
| `fx/light.png` | 192 x 192 | | White disc on transparent with a dithered edge. Cuts light into the blackout |
| `fx/particles.png` | 96 x 12 | 12 x 12 | spark, ember, smoke, debris A, debris B, star, confetti (white, tinted by code), dust |
| `ui/portraits.png` | 192 x 144 | 48 x 48 | Columns: players 1 to 4. Rows: neutral, happy, knocked out |
| `ui/icons.png` | 192 x 48 | 24 x 24 | bomb, fire, speed, keyboard, gamepad, bot, empty slot, trophy / ghost, ice, conveyor, blackout, gravity, chain, online, sound |
| `ui/panel.png` | 36 x 36 | nine-slice | 12 px corners. Stretched middle, so keep edges plain |
| `ui/font.png`, `font-2.png`, `font-3.png`, `font-4.png` | 192 x 72 times 1 to 4 | 12 x 12 times 1 to 4 | ASCII 32 to 126, 16 per row. White with light shading, tinted by code. One file for each text size, so that big letters are drawn finely too |
| `ui/logo.png` | 480 x 144 | | The word KNALLERMANN, transparent around it |
| `ui/emblem.png` | 192 x 60 | | Emblem of the Winterwolf Den: wolf badge with the name beside it, transparent around it |
| `ceremony/curtain.png` | 504 x 540 | | Left half of the curtain. The right half is mirrored |
| `ceremony/eye.png` | 1008 x 168 | 168 x 168 | The giant eye in the window: closed, two steps, open, looking left, looking right |
| `ceremony/guests.png` | 288 x 96 | 36 x 48 | 8 guests from behind. Second row: paws up |
| `ceremony/flyers.png` | 240 x 144 | 60 x 48 | Winged fish, sausage and bomb, one per row, 4 beats of the wings |
| `ceremony/tub.png` | 144 x 48 | 72 x 48 | The bath for whoever comes fourth, 2 frames |
| `ceremony/herald.png` | 144 x 72 | 72 x 72 | The trumpeter: waiting, blowing |
| `ceremony/treasure.png` | 48 x 12 | 12 x 12 | Falls on the winner: coin, jewel, bone, fish |
| `app/icon-16.png` to `app/icon-512.png` | 16, 32, 48, 96, 192, 256, 512 | | Browser tab and installed web app: a bomb with wolf ears. 16 to 48 show only the head |
| `app/maskable-192.png`, `app/maskable-512.png` | 192, 512 | | The same for systems which cut icons into a shape. Everything important stays inside the middle 80 % |
| `app/apple-touch-180.png` | 180 x 180 | | Home screen of iPhone and iPad, without transparency |
| `app/knallermann.ico` | 16, 32, 48, 256 | | Windows icon for a hand-made shortcut. Made from the PNG files by `node tools/art/make-ico.js` |
| `ui/button.png` | 72 x 36 | 36 x 36 | Menu button, nine-slice with 12 px corners: normal, selected |
| `ui/cursor.png` | 96 x 24 | 24 x 24 | Menu cursor: a small bomb with a burning fuse, 4 frames |
| `ui/characters.png` | 384 x 240 | 96 x 120 | The four characters large and full of personality, for the lobby and the award ceremony. Columns: characters. Rows: two idle frames. Feet at (32, 76) |
| `ui/podium.png` | 360 x 144 | | Winners' podium: three blocks of 80 units, second, first, third. Tops at y 32, 8 and 48 |
| `ui/cup.png` | 288 x 72 | 72 x 72 | The tournament cup, 4 frames with a glint |
| `ui/medals.png` | 108 x 36 | 36 x 36 | Gold, silver, bronze |
| `ui/awards.png` | 216 x 36 | 36 x 36 | Special awards: most knockouts, longest chain, ghost revenge, blew themselves up, collector, survivor |
| `bg/title.png` | 960 x 540 | | Main menu, back layer: sky, moon, and the wolf on its cliff. Also behind the lobby, tables and settings |
| `bg/menu-far.png` | 960 x 540 | | Main menu, middle layer, scrolls slowly. Tiles seamlessly left to right, transparent sky |
| `bg/menu-near.png` | 1920 x 540 | | Main menu, the village, scrolls faster. Tiles left to right, everything stands on y 340. Lights and people sit at fixed places in it, see `src/fx/menu.js` and `src/fx/menu-life.js` |
| `bg/menu-front.png` | 960 x 540 | | Main menu, twigs and fence in front of everybody, scrolls fastest. Keep it below y 335 |
| `menu/folk.png` | 240 x 480 | 60 x 60 | People of the village, one per row, 4 frames: cook, angler, smith, pup with snowball, bather, lookout, sliding penguin. Last row: puffs of smoke |
| `menu/avalanche.png` | 864 x 108 | 108 x 108 | The giant snowball, one turn in 8 frames |
| `bg/ceremony.png` | 960 x 540 | | Award ceremony stage, floor from y 270 down. The podium stands in the middle |
| `bg/match.png` | 960 x 540 | | Behind the arena and the side panels |

**Tiles.** Row 1: 0 floor A, 1 floor B (checkerboard), 2 floor A with a shadow along its top edge,
3 floor B with the same, 4 pillar, 5 border wall top and bottom, 6 border wall left and right,
7 border corner. Row 2: 8 breakable block, 9 to 14 the block breaking apart (0.5 s in total, the
floor is drawn beneath, so use transparency), 15 the block which falls in sudden death.
Pillars, blocks and borders must read as solid at a glance, and the floor as open.

**Players.** 8 columns, 5 rows. The feet stand at (16, 34) in each frame, and the body should stay
within x 5 to 27. Row 1: walk down in 0 to 5, idle in 6 and 7 (blink). Row 2: walk up, same
layout. Row 3: walk right, same layout, flipped by code for left. Row 4: knocked out, 8 frames,
plays once, ends empty or as a puff. Row 5: 0 to 3 victory loop, 4 to 7 unused.
Walking plays at 12 fps, knocked out at 10 fps, victory at 8 fps.
The four must differ in silhouette too, not only in colour, see "Characters".

**Characters.** Each has a bomb of their own, and the bomb should show what it does.

| No. | Name | Colours | Bomb |
| --- | --- | --- | --- |
| 1 | Boing | White and blue | Bouncer: leaps over what is in front of it. Spring or rubber ball look |
| 2 | Fang | Red | Hunter: creeps after the nearest rival. One eye, looks angry |
| 3 | Gloop | Green | Sticky: clings to the first rival who touches it. Slimy |
| 4 | Rollo | Yellow | Roller: rolls off in the direction its owner faces. Looks fine spinning |

**Arena events.** Row 1: 0 and 1 ice laid over the floor (two variants), 2 to 5 conveyor belt
moving right (4 frames, 8 fps, tiles seamlessly, rotated by code), 6 and 7 danger marker (blinks,
shows where a block will fall or the giant blast will hit). Row 2: 8 and 9 gravity arrow pointing
right (2 frames), 10 and 11 teleporter pad (2 frames, fills the floor tile), 12 and 13 bomb
turner: a floor plate with an arrow pointing right (2 frames, rotated by code), 14 and 15 unused. The markers and arrows are transparent around their shape.

**Flame.** 5 columns are the animation (grow, full, full, shrink, fade, 0.5 s in total).
Row 1: centre. Row 2: horizontal arm, joins seamlessly left and right. Row 3: tip pointing
right. Code rotates arms and tips by quarter turns.

**Power-ups**, in column order: extra bomb, longer flame, speed, kick, piercing flame,
full flame, shield, skull (a curse, so it should look bad to pick up) / throwing glove, remote
control, mine, walk through blocks (a blocky ghost or a mole), magnet, star (invincible for a
while), swap places (two arrows), freeze clock.

**Arenas.** Six looks, two layouts each. garden: sunny meadow. ice: frozen lake. factory: steel
and hazard stripes. desert: sandstone temple with teleporters. candy: sweets and biscuits.
space: station deck with stars below.

## Audio (`assets/audio/`)

WAV, 16 bit PCM, 44.1 kHz. Music in stereo, effects in mono. Peak at -1 dBFS for effects.
Music should sit around -16 dBFS RMS so that the effects cut through.

Music loops must be seamless: the file is cut exactly at a bar line, and tails of the last
notes are wrapped round to the start. Aim for 30 to 60 seconds each.

Every track in `music/` exists twice. The WAV is the original. The game loads the MP3 made from
it, a tenth of the size, and the published site ships only the MP3s.

**Replacing a track:** overwrite the WAV, for example `music/title.wav`, then run
`npm run music -- title`. Without a name it converts every track. It needs ffmpeg
(`winget install Gyan.FFmpeg.Essentials`). Commit the WAV, the MP3 and `music/loops.json` together.

The script puts a short margin on both sides of a looping MP3 and writes the exact loop length
into `loops.json`, so the loop has no gap in any browser. An MP3 dropped in by hand also plays,
but then the whole file repeats, usually with a tiny gap.

| File in `music/` | Loops | Feel |
| --- | --- | --- |
| `title` | yes | Catchy theme, medium tempo. Also plays in the lobby |
| `garden` | yes | Bouncy and cheerful |
| `ice` | yes | Cool, glassy, a little tense |
| `factory` | yes | Driving, mechanical |
| `desert` | yes | Mysterious, oriental-sounding scale, steady groove |
| `candy` | yes | Silly, sugar-rush, toy instruments |
| `space` | yes | Floating pads over a pulsing bass |
| `hurry` | yes | Fast and urgent, for sudden death. 15 to 30 s is enough |
| `ceremony` | yes | Proud and festive, for the award ceremony and high scores. 20 to 40 s |
| `victory` | no | Fanfare for the match winner, 3 to 6 s |
| `draw` | no | Short comic shrug, 1 to 3 s |

| File in `sfx/` | When | Length |
| --- | --- | --- |
| `place.wav` | A bomb is put down | 0.15 s |
| `explode.wav` | A bomb goes off. Often overlaps itself | 0.7 s |
| `break.wav` | A block breaks | 0.3 s |
| `pickup.wav` | A good power-up | 0.3 s |
| `curse.wav` | The skull | 0.6 s |
| `shield.wav` | A shield absorbs a hit | 0.4 s |
| `kick.wav` | A bomb is kicked | 0.2 s |
| `death.wav` | A player is knocked out | 0.8 s |
| `countdown.wav` | 3, 2, 1 | 0.2 s |
| `go.wav` | The round starts | 0.5 s |
| `alarm.wav` | Sudden death begins | 1.2 s |
| `drop.wav` | A sudden death block lands. Repeats three times a second, so keep it soft | 0.2 s |
| `bounce.wav`, `stick.wav`, `roll.wav`, `hunt.wav` | A character's bomb does its trick. `hunt` repeats, so keep it a soft blip | 0.1 to 0.3 s |
| `chain.wav` | A bomb sets off another. Code raises the pitch with each link | 0.3 s |
| `charge.wav` | Warning before the KNALLERMANN blast, rising | 1.2 s |
| `knallermann.wav` | The giant blast. The biggest sound in the game | 2.5 s |
| `ghost.wav` | A knocked out player comes back as a ghost | 0.8 s |
| `boo.wav` | A ghost scares somebody | 0.5 s |
| `push.wav` | A ghost shoves a bomb | 0.3 s |
| `revive.wav` | A ghost catches its killer and lives again | 1 s |
| `warn.wav` | An arena event is about to start | 0.8 s |
| `ice.wav`, `belt.wav`, `blackout.wav`, `gravity.wav` | That arena event starts | 0.5 to 1 s |
| `teleport.wav` | Somebody or something takes a teleporter | 0.4 s |
| `throw.wav` | A bomb is thrown with the glove | 0.2 s |
| `detonate.wav` | The remote control is pressed | 0.15 s |
| `mine.wav` | A mine is armed or triggered, a click and a beep | 0.3 s |
| `star.wav` | Invincible star picked up | 0.8 s |
| `swap.wav` | Two players swap places | 0.5 s |
| `freeze.wav` | The clock freezes everybody else | 0.8 s |
| `drumroll.wav` | Before each place is announced at the ceremony | 1.5 s |
| `cup.wav` | The cup is awarded, bright sting | 1.5 s |
| `applause.wav` | Crowd cheering at the ceremony | 3 s |
| `points.wav` | Points counting up. Repeats quickly, so a soft tick | 0.05 s |
| `highscore.wav` | Somebody enters the high score table | 1 s |
| `curtain.wav` | The heavy velvet curtain at the ceremony opens | 1.5 s |
| `toot.wav` | The penguin's wrong trumpet fanfare, for each place | 0.7 s |
| `eye.wav` | The giant eye behind the window opens, creak and wet blink | 1 s |
| `bath.wav` | The golden bathtub slides in, splashes, and the duck squeaks | 1.2 s |
| `cheer.wav` | A small, very mixed crowd of odd creatures cheers | 2 s |
| `move.wav`, `select.wav`, `join.wav`, `back.wav` | Menus | 0.05 to 0.3 s |

The game runs without any audio file: a missing one is skipped with a console warning.
