import { bell, chip, hat, kick, sleigh, snare } from '../lib/instruments.js';
import { chordal, hits, melody, rep } from '../lib/sequencer.js';

/** Sugar rush on toy instruments. The last verse jumps up a whole tone. */

const VERSE = [
    'D5:2 G5:2 B5:2 G5:2 D6:2 .:2 B5:2 .:2',
    'E5:2 G5:2 B5:2 G5:2 E6:2 .:2 B5:2 .:2',
    'C6:1 D6:1 C6:2 A5:2 G5:2 E5:2 G5:2 C6:4',
    'A5:2 F#5:2 D5:2 F#5:2 A5:2 C6:2 B5:2 A5:2',
    'D5:2 G5:2 B5:2 G5:2 D6:2 .:2 B5:2 .:2',
    'E5:2 G5:2 B5:2 G5:2 E6:2 .:2 B5:2 .:2',
    'E6:2 D6:2 C6:2 G5:2 F#5:2 A5:2 D6:2 F#6:2',
    'G6:4 D6:2 B5:2 G5:4 .:4'
];

const BRIDGE = [
    'E5:2 .:2 E5:2 G5:2 C6:4 G5:4',
    'D5:2 .:2 D5:2 G5:2 B5:4 G5:4',
    'C6:2 .:2 C6:2 B5:2 A5:4 E5:4',
    'F#5:2 A5:2 D6:2 A5:2 F#5:2 A5:2 D6:4',
    'E6:2 .:2 E6:2 D6:2 C6:4 G5:4',
    'D6:2 .:2 D6:2 C6:2 B5:4 G5:4',
    'C#6:2 A5:2 G5:2 E5:2 G5:2 A5:2 C#6:2 E6:2',
    'D6:2 .:2 D6:2 .:2 F#6:2 .:2 A5:4'
];

const rest = rep(null, 8);

export default {
    bpm: 152,
    swing: 0.15,
    loop: true,
    chords: [
        'G', 'Em', 'C', 'D', 'G', 'Em', 'C D', 'G',
        'C', 'G', 'Am', 'D', 'C', 'G', 'A7', 'D',
        'A', 'F#m', 'D', 'E', 'A', 'F#m', 'D E', 'A'
    ],
    tracks: [
        { name: 'toy piano', play: bell, part: melody([ ...VERSE, ...BRIDGE ]), gain: 0.33, pan: -0.05, echo: 0.2, options: { ratio: 5, bite: 1.4, ring: 0.45 } },
        { name: 'toy piano, up a tone', play: bell, part: melody([ ...rest, ...rest, ...VERSE ], 2), gain: 0.42, pan: -0.05, echo: 0.2, options: { ratio: 5, bite: 1.4, ring: 0.45 } },
        { name: 'kazoo', play: chip, part: melody([ ...rest, ...BRIDGE ]), gain: 0.21, pan: 0.3, options: { wave: 0.125, vibrato: 45, slide: -2, sustain: 0.8 } },
        { name: 'kazoo, up a tone', play: chip, part: melody([ ...rest, ...rest, ...VERSE ], 2), gain: 0.21, pan: 0.3, options: { wave: 0.125, vibrato: 45, slide: -2, sustain: 0.8 } },
        { name: 'recorder', play: chip, part: melody(VERSE), gain: 0.17, pan: 0.3, gate: 0.7, options: { wave: 'triangle', slide: 1, vibrato: 25 } },
        { name: 'hiccup chords', play: chip, part: chordal(62, rep('..0.2.1...0.2.1.', 24)), gain: 0.14, pan: -0.45, gate: 0.5, options: { wave: 0.5, sustain: 0.3 } },
        { name: 'bass', play: chip, part: chordal(36, [ ...rep('r...f...r...f.o.', 8), ...rep('r.r.f.f.r.r.o.f.', 8), ...rep('r...f...r...f.o.', 8) ]), gain: 0.36, gate: 1.4, options: { wave: 'triangle', sustain: 0.7, release: 0.05 } },
        { name: 'kick', play: kick, part: hits(rep('X.......X.......', 24)), gain: 0.48 },
        { name: 'toy snare', play: snare, part: hits([ ...rep('....x.......x...', 7), '....x...x.x.x.xx', ...rep('....x.......x..o', 7), 'x.x.x.x.xoxoxXXX', ...rep('....x.......x...', 7), '....x.......x.xx' ]), gain: 0.36 },
        { name: 'hat', play: hat, part: hits(rep('x.x.x.x.x.x.x.oo', 24)), gain: 0.21, pan: 0.2 },
        { name: 'sleigh bells', play: sleigh, part: hits(rep('x...x...x...x.x.', 24)), gain: 0.39, pan: -0.4 }
    ]
};
