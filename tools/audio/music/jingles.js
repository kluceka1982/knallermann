import { chip, crash, howl, kick, snare, tom } from '../lib/instruments.js';
import { chordal, hits, melody } from '../lib/sequencer.js';

/** Match winner. Opens with the three notes of the title theme, in major, and the pack joins the last chord. */
const FANFARE = [
    'C5:3 E5:3 G5:4 E5:2 G5:2 G5:2',
    'C6:3 Ab5:3 C6:2 D6:3 Bb5:3 D6:2',
    'E6:14 .:2'
];

const HARMONY = [
    'G4:3 C5:3 E5:4 C5:2 E5:2 E5:2',
    'Ab5:3 Eb5:3 Ab5:2 Bb5:3 F5:3 Bb5:2',
    'G5:14 .:2'
];

export const victory = {
    bpm: 144,
    loop: false,
    tail: 0.7,
    chords: [ 'C', 'Ab Bb', 'C' ],
    tracks: [
        { name: 'trumpet', play: chip, part: melody(FANFARE), gain: 0.38, echo: 0.3, options: { wave: 0.25, spread: 7, vibrato: 22, sustain: 0.8 } },
        { name: 'harmony', play: chip, part: melody(HARMONY), gain: 0.17, pan: -0.3, echo: 0.3, options: { wave: 0.5, spread: 5, vibrato: 18, sustain: 0.8 } },
        { name: 'wolf', play: howl, part: melody([ null, null, 'G4:16' ]), gain: 0.22, pan: -0.35, echo: 0.4, gate: 1.1 },
        { name: 'second wolf', play: howl, part: melody([ null, null, '.:4 C5:12' ]), gain: 0.17, pan: 0.4, echo: 0.4, gate: 1.1 },
        { name: 'sparkle', play: chip, part: chordal(72, [ null, null, '0123450123450123' ]), gain: 0.20, pan: 0.4, echo: 0.4, gate: 0.6, options: { wave: 0.125 } },
        { name: 'bass', play: chip, part: chordal(36, [ 'r--r--r---r-r-r-', 'r--r--r-r--r--r-', 'r-------------..' ]), gain: 0.40, options: { wave: 'triangle', sustain: 0.85 } },
        { name: 'kick', play: kick, part: hits([ 'X..x..X...X.....', 'X..x..x.X..x..x.', 'X...............' ]), gain: 0.55 },
        { name: 'snare roll', play: snare, part: hits([ '......X...x.x.xx', '......x.......xx', 'X...............' ]), gain: 0.38 },
        { name: 'crash', play: crash, part: hits([ null, null, 'X' ]), gain: 0.35 }
    ]
};

/** Nobody won: a sad trombone and a shrug. */
export const draw = {
    bpm: 150,
    loop: false,
    tail: 0.5,
    chords: [ 'C' ],
    tracks: [
        { name: 'trombone', play: chip, part: melody([ 'Eb4:3 D4:3 Db4:3 C4:7' ]), gain: 0.34, echo: 0.2, options: { wave: 0.5, cutoff: 1800, slide: -1, vibrato: 60, sustain: 0.9 } },
        { name: 'tuba', play: chip, part: melody([ 'C3:3 B2:3 Bb2:3 A2:5 C2:2' ]), gain: 0.34, options: { wave: 'triangle', sustain: 0.9 } },
        { name: 'ba-dum', play: tom, part: hits([ '............x.X.' ], 40), gain: 0.64 },
        { name: 'tss', play: crash, part: hits([ '..............x.' ]), gain: 0.32 }
    ]
};
