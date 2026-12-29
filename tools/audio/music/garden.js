import { bell, chip, hat, kick, sleigh, snare } from '../lib/instruments.js';
import { chordal, hits, melody, rep } from '../lib/sequencer.js';

/** Bouncy: short notes, an oom-pah bass and a little swing. */

const VERSE = [
    'F5:2 .:1 F5:1 A5:2 C6:2 .:2 A5:2 F5:2 C5:2',
    'D5:2 .:1 D5:1 F5:2 A5:2 .:2 F5:2 D5:4',
    'Bb5:2 A5:2 G5:2 F5:2 D5:2 F5:2 Bb4:4',
    'C5:2 E5:2 G5:2 Bb5:2 A5:2 G5:2 E5:4',
    'F5:2 .:1 F5:1 A5:2 C6:2 .:2 A5:2 F5:2 C5:2',
    'D5:2 .:1 D5:1 F5:2 A5:2 .:2 F5:2 D5:4',
    'G5:2 Bb5:2 D6:2 Bb5:2 C6:2 Bb5:2 G5:2 E5:2',
    'F5:4 C5:2 C5:2 F5:4 .:4'
];

const BRIDGE = [
    'D5:3 F5:3 Bb5:2 .:2 A5:2 Bb5:2 F5:2',
    'E5:3 G5:3 C6:2 .:2 Bb5:2 A5:2 G5:2',
    'A5:3 E5:3 C5:2 .:2 E5:2 A5:2 C6:2',
    'A5:4 F5:4 D5:6 .:2',
    'Bb5:2 .:2 Bb5:2 A5:2 G5:2 F5:2 G5:4',
    'C6:2 .:2 C6:2 Bb5:2 A5:2 G5:2 A5:2 Bb5:2',
    'C6:6 A5:2 F5:4 A5:4',
    'G5:2 E5:2 C5:2 E5:2 G5:2 .:2 C5:2 E5:2'
];

const VERSE_CHORDS = [ 'F', 'Dm', 'Bb', 'C', 'F', 'Dm', 'Gm C', 'F' ];

export default {
    bpm: 138,
    swing: 0.22,
    loop: true,
    chords: [ ...VERSE_CHORDS, 'Bb', 'C', 'Am', 'Dm', 'Bb', 'C', 'F', 'C', ...VERSE_CHORDS ],
    tracks: [
        { name: 'lead', play: chip, part: melody([ ...VERSE, ...BRIDGE, ...VERSE ]), gain: 0.30, pan: -0.05, echo: 0.22, gate: 0.75, options: { wave: 0.5, sustain: 0.5, slide: -1, vibrato: 14 } },
        { name: 'music box', play: bell, part: melody([ ...rep(null, 16), ...VERSE ], 12), gain: 0.13, pan: 0.4, echo: 0.3, options: { ratio: 4, bite: 1.2, ring: 0.5 } },
        { name: 'off beat chords', play: chip, part: chordal(60, [ ...rep('..0...0...0...0.', 24) ]), gain: 0.21, pan: 0.4, gate: 0.6, options: { wave: 0.25, sustain: 0.3 } },
        { name: 'off beat chords, high', play: chip, part: chordal(60, [ ...rep('..2...2...2...2.', 24) ]), gain: 0.21, pan: 0.3, gate: 0.6, options: { wave: 0.25, sustain: 0.3 } },
        { name: 'counter line', play: chip, part: chordal(60, [ ...rep(null, 8), ...rep('0-1-2-3-2-1-2-1-', 8) ]), gain: 0.22, pan: -0.45, echo: 0.3, options: { wave: 0.125 } },
        { name: 'bass', play: chip, part: chordal(36, [ ...rep('r---f---r---f-o-', 7), 'r---f---r-f-o---', ...rep('r-r-o---r-r-f---', 8), ...rep('r---f---r---f-o-', 7), 'r---f---r-f-o---' ]), gain: 0.36, gate: 0.6, options: { wave: 'triangle', sustain: 0.8, release: 0.05 } },
        { name: 'kick', play: kick, part: hits([ ...rep('X.......X.......', 8), ...rep('X.....x.X.......', 8), ...rep('X.......X.....x.', 8) ]), gain: 0.52 },
        { name: 'snare', play: snare, part: hits([ ...rep('....x.......x...', 7), '....x.......x.xx', ...rep('....x.......x...', 7), '....x...x.x.XxXx', ...rep('....x.......x..o', 8) ]), gain: 0.38 },
        { name: 'hat', play: hat, part: hits(rep('x.oox.o.x.oox.oo', 24)), gain: 0.22, pan: -0.3 },
        { name: 'sleigh bells', play: sleigh, part: hits(rep('x...x...x...x...', 24)), gain: 0.36, pan: 0.45 }
    ]
};
