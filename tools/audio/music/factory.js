import { chip, clang, hat, kick, sleigh, snare } from '../lib/instruments.js';
import { chordal, hits, melody, rep } from '../lib/sequencer.js';

/** A machine that never stops: sixteenth bass, hammers on pipes, a stubborn lead. */

const LEAD = [
    'E5:2 .:1 E5:1 G5:2 E5:2 B5:4 A5:2 G5:2',
    'E5:2 .:1 E5:1 G5:2 E5:2 D5:4 B4:4',
    'C5:2 .:1 C5:1 E5:2 G5:2 C6:4 B5:2 G5:2',
    'A5:4 F#5:4 D5:4 F#5:4',
    'E5:2 .:1 E5:1 G5:2 E5:2 B5:4 A5:2 G5:2',
    'E5:2 .:1 E5:1 G5:2 B5:2 E6:4 D6:2 B5:2',
    'C6:3 B5:3 G5:2 E5:3 G5:3 B5:2',
    'B5:4 D#5:4 F#5:4 B5:4',
    //  Second half
    'A5:6 C6:2 B5:2 A5:2 E5:4',
    'G5:6 B5:2 A5:2 G5:2 E5:4',
    'E5:6 G5:2 C6:4 G5:4',
    'B5:6 A5:2 G5:4 D5:4',
    'A5:3 B5:3 C6:2 E6:4 C6:4',
    'G5:3 C6:3 E6:2 G6:4 E6:4',
    'D#6:6 B5:2 F#5:4 B5:4',
    'D#6:2 .:2 D#6:2 .:2 F#6:2 .:2 B5:4',
    //  Break: the bass has the floor, the lead only calls
    ...rep(null, 2),
    'F5:1 .:2 F5:1 .:2 A5:2 .:8',
    'F5:1 .:2 F5:1 .:2 C6:2 .:8',
    ...rep(null, 2),
    'D5:1 .:2 D5:1 .:2 F#5:2 A5:8',
    'B5:1 .:1 B5:1 .:1 B5:1 .:1 B5:1 .:1 D#6:4 F#6:4'
];

export default {
    bpm: 144,
    loop: true,
    chords: [
        'Em', 'Em', 'C', 'D', 'Em', 'Em', 'C', 'B',
        'Am', 'Em', 'C', 'G', 'Am', 'C', 'B', 'B',
        'Em', 'Em', 'F', 'F', 'Em', 'Em', 'D', 'B'
    ],
    tracks: [
        { name: 'lead', play: chip, part: melody(LEAD), gain: 0.38, pan: 0.05, echo: 0.22, options: { wave: 0.25, spread: 11, vibrato: 16, cutoff: 5500 } },
        { name: 'saw bass', play: chip, part: chordal(28, [ ...rep('r.rrr.rrr.rro.f.', 16), ...rep('rrorrrorrorrorfo', 8) ]), gain: 0.31, gate: 0.7, options: { wave: 'sawtooth', cutoff: 1000, sustain: 0.6, decay: 0.08, release: 0.03 } },
        { name: 'sub bass', play: chip, part: chordal(28, [ ...rep('r---r---r---f---', 24) ]), gain: 0.24, gate: 0.8, options: { wave: 'triangle', sustain: 0.9 } },
        { name: 'conveyor', play: chip, part: chordal(64, [ ...rep('0.1.2.1.0.1.2.1.', 8), ...rep('0123210301232103', 8), ...rep('0.0.0.0.2.2.1.1.', 8) ]), gain: 0.18, pan: -0.5, echo: 0.25, gate: 0.5, options: { wave: 0.125 } },
        { name: 'pipes', play: clang, part: hits([ ...rep('..x..x....x..x..', 8), ...rep('..x.......x..x..', 8), ...rep('x..x..x...x.x.o.', 8) ]), gain: 0.22, pan: 0.45, echo: 0.15, options: { base: 410 } },
        { name: 'anvil', play: clang, part: hits(rep('....X.......X...', 24)), gain: 0.17, pan: -0.35, options: { base: 270, fall: 0.3 } },
        { name: 'kick', play: kick, part: hits([ ...rep('X...X...X...X...', 23), 'X...X...X.X.X.X.' ]), gain: 0.58 },
        { name: 'snare', play: snare, part: hits([ ...rep('....X.......X...', 15), '....X...x.x.XxXx', ...rep('....X.......X..o', 7), 'x.x.x.x.xxxxXXXX' ]), gain: 0.32 },
        { name: 'steam', play: hat, part: hits(rep('..x...x...x...x.', 24)), gain: 0.20, pan: 0.2, options: { fall: 0.11 } },
        { name: 'sleigh bells', play: sleigh, part: hits([ ...rep(null, 8), ...rep('x.x.x.x.x.x.x.x.', 8), ...rep(null, 8) ]), gain: 0.36, pan: 0.45 }
    ]
};
