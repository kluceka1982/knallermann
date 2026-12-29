import { bell, chip, crackle, crash, howl, kick, sleigh, snare, tom, wind } from '../lib/instruments.js';
import { chordal, hits, melody, rep } from '../lib/sequencer.js';

/**
 * The main theme: the pack on its way home through the snow. War drums, frost
 * bells, a cold wind outside, a crackling hearth inside, and wolves who answer in the gaps of the melody.
 * The first three notes sing KNAL-LER-MANN. The victory fanfare turns them to major.
 */

const VERSE = [
    'A4:3 C5:3 E5:6 D5:2 C5:2',
    'F5:3 E5:3 C5:6 A4:2 C5:2',
    'G5:3 E5:3 C5:4 D5:2 E5:4'
];

const LEAD = [
    ...VERSE,
    'D5:10 .:2 B4:2 G4:2',
    'A4:3 C5:3 E5:6 G5:2 E5:2',
    'A5:3 G5:3 F5:6 E5:2 F5:2',
    'A5:4 F5:4 D5:4 F5:4',
    'E5:8 G#5:4 B5:4',
    ...VERSE,
    'D5:3 G5:3 B5:6 G5:2 A5:2',
    'A5:3 C6:3 F5:4 A5:2 C6:4',
    'B5:3 D6:3 B5:4 G5:2 B5:4',
    'A5:12 .:4',
    null,
    //  Bridge: out on the ice
    'F5:6 E5:2 D5:4 F5:4',
    'E5:6 D5:2 C5:4 E5:4',
    'A5:6 G5:2 F5:4 A5:4',
    'G5:12 .:4',
    'A5:6 G5:2 F5:4 D5:4',
    'C6:6 B5:2 A5:4 E5:4',
    'G#5:4 B5:4 E5:4 G#5:4',
    'B5:8 .:8'
];

/** The wolves, one bar entry each: the leader, and a second one a third above who joins in later. */
const pack = (calls) => Array.from({ length: 24 }, (_, bar) => calls[bar] ?? null);

export default {
    bpm: 118,
    loop: true,
    chords: [
        'Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'E',
        'Am', 'F', 'C', 'G', 'F', 'G', 'Am', 'Am',
        'Dm', 'Am', 'F', 'C', 'Dm', 'Am', 'E', 'E'
    ],
    tracks: [
        { name: 'lead', play: chip, part: melody(LEAD), gain: 0.36, pan: 0.05, echo: 0.35, options: { wave: 0.25, spread: 7, vibrato: 18, sustain: 0.72 } },
        { name: 'lead, octave below', play: chip, part: melody([ ...rep(null, 8), ...LEAD.slice(8, 16) ], -12), gain: 0.18, pan: -0.25, options: { wave: 0.5, sustain: 0.6 } },
        { name: 'frost bells', play: bell, part: chordal(72, [ ...rep('0...2...3...2...', 8), ...rep('0.2.3.2.0.2.3.2.', 8), ...rep('0.1.2.3.4.3.2.1.', 8) ]), gain: 0.13, pan: 0.5, echo: 0.45, options: { ratio: 3.5, bite: 1.1, ring: 0.6 } },
        { name: 'arpeggio', play: chip, part: chordal(57, [ ...rep('0.120.120.120.12', 16), ...rep(null, 8) ]), gain: 0.17, pan: -0.45, echo: 0.25, gate: 0.6, options: { wave: 0.125, sustain: 0.4 } },
        { name: 'choir low', play: chip, part: chordal(52, rep('0---------------', 24)), gain: 0.09, pan: -0.5, gate: 1, options: { wave: 'sawtooth', spread: 10, cutoff: 1000, attack: 0.2, sustain: 1, release: 0.5 } },
        { name: 'choir high', play: chip, part: chordal(52, rep('2---------------', 24)), gain: 0.09, pan: 0.5, gate: 1, options: { wave: 'sawtooth', spread: 10, cutoff: 1000, attack: 0.2, sustain: 1, release: 0.5 } },
        { name: 'wolf', play: howl, part: melody(pack({ 3: '.:4 A4:12', 14: '.:4 A4:12', 19: 'G4:16', 23: 'B4:16' })), gain: 0.21, pan: -0.35, echo: 0.6, gate: 1.7 },
        { name: 'second wolf', play: howl, part: melody(pack({ 15: 'C5:16', 23: '.:6 E5:10' })), gain: 0.17, pan: 0.45, echo: 0.6, gate: 1.4 },
        { name: 'wind', play: wind, part: melody(Array.from({ length: 24 }, (_, bar) => (bar % 2 ? null : 'A4:16'))), gain: 0.65, pan: 0.15, gate: 3.8 },
        { name: 'bass', play: chip, part: chordal(33, [ ...rep('r--rr-o-r--rf-o-', 16), ...rep('r-----r-f-----o-', 7), 'r-r-f-f-o-o-f-o-' ]), gain: 0.32, gate: 0.85, options: { wave: 'triangle', sustain: 0.85, release: 0.04 } },
        { name: 'bass edge', play: chip, part: chordal(33, [ ...rep('r--rr-o-r--rf-o-', 16), ...rep(null, 8) ]), gain: 0.10, gate: 0.6, options: { wave: 0.5, cutoff: 900 } },
        { name: 'war drum', play: tom, part: hits([ ...rep('X..x..x.X..x....', 16), ...rep('X.....x.x.......', 7), 'X.x.X.x.X.x.XxXx' ], 36), gain: 0.34, pan: -0.1 },
        { name: 'kick', play: kick, part: hits([ ...rep('X.....x.X.......', 14), 'X...............', null, ...rep('X.........x.....', 7), 'X...X...X...X...' ]), gain: 0.52 },
        { name: 'snare', play: snare, part: hits([ ...rep('....X.......X...', 7), '....X.......X.xx', ...rep('....X.......X...', 6), null, '........x.x.XxXx', ...rep('........X.......', 7), 'x.x.x.x.xxxxXXXX' ]), gain: 0.32, pan: -0.05 },
        { name: 'sleigh bells', play: sleigh, part: hits(rep('x.o.x.o.x.o.x.oo', 24)), gain: 0.39, pan: 0.3 },
        { name: 'hearth', play: crackle, part: melody([ 'C4:16', 'D4:16', 'E4:16', 'F4:16', 'G4:16', 'A4:16' ].flatMap((bar) => rep(bar, 4))), gain: 0.90, pan: -0.4, gate: 1 },
        { name: 'crash', play: crash, part: hits([ 'X', ...rep(null, 7), 'X', ...rep(null, 7), 'x' ]), gain: 0.26, pan: -0.3 }
    ]
};
