import { chip, hat, howl, kick, snare, tom } from '../lib/instruments.js';
import { chordal, hits, melody, rep } from '../lib/sequencer.js';

/** Sandstone temple. The scale is E Phrygian dominant: E F G# A B C D. */

const LEAD = [
    'E5:3 F5:1 G#5:4 F5:2 E5:2 F5:2 D5:2',
    'E5:8 B4:2 C5:2 D5:4',
    'F5:3 E5:1 F5:4 A5:4 G#5:2 F5:2',
    'E5:10 .:6',
    'G#5:3 A5:1 B5:4 A5:2 G#5:2 A5:2 F5:2',
    'A5:4 F5:4 D5:4 F5:4',
    'C6:3 B5:1 A5:4 G#5:2 A5:2 F5:4',
    'E5:12 .:4',
    //  Second half
    'A5:6 B5:2 C6:4 B5:2 A5:2',
    'E6:6 D6:2 C6:4 B5:4',
    'D6:3 C6:1 D6:4 F6:4 D6:4',
    'A5:12 .:4',
    'C6:6 A5:2 F5:4 A5:4',
    'B5:3 C6:1 B5:4 G#5:4 E5:4',
    'A5:2 G#5:2 F5:2 A5:2 G#5:2 F5:2 E5:2 F5:2',
    'E5:12 .:4',
    //  Break
    ...rep(null, 4)
];

export default {
    bpm: 112,
    loop: true,
    chords: [ 'E', 'E', 'F', 'E', 'E', 'Dm', 'F', 'E', 'Am', 'Am', 'Dm', 'Dm', 'F', 'E', 'F', 'E', 'E', 'E', 'F', 'E' ],
    tracks: [
        { name: 'reed', play: chip, part: melody(LEAD), gain: 0.43, pan: 0.05, echo: 0.35, options: { wave: 0.125, spread: 5, vibrato: 38, slide: -1, cutoff: 4200, sustain: 0.8 } },
        { name: 'plucked strings', play: chip, part: chordal(52, [ ...rep('0.12.1.20.12.2.1', 16), ...rep('0.12.1.2323.2.1.', 4) ]), gain: 0.22, pan: -0.45, echo: 0.25, gate: 0.6, options: { wave: 'sawtooth', cutoff: 2600, sustain: 0.1, decay: 0.16 } },
        { name: 'low answer', play: chip, part: melody([ ...rep(null, 16), 'E4:2 F4:2 G#4:4 F4:4 E4:4', 'E4:2 F4:2 G#4:2 A4:2 B4:8', 'C5:4 A4:4 F4:4 A4:4', 'G#4:4 F4:4 E4:8' ]), gain: 0.26, pan: 0.3, echo: 0.35, options: { wave: 0.25, vibrato: 30, slide: -1 } },
        { name: 'bass', play: chip, part: chordal(28, rep('r---..r-f---r-o-', 20)), gain: 0.32, gate: 0.85, options: { wave: 'triangle', sustain: 0.85 } },
        { name: 'drone', play: chip, part: melody(rep('E3:16', 20)), gain: 0.07, gate: 1, options: { wave: 'sawtooth', cutoff: 600, spread: 6, sustain: 1, attack: 0.08, release: 0.2 } },
        { name: 'hand drum, deep', play: tom, part: hits(rep('X.....x.X.......', 20), 38), gain: 0.55 },
        { name: 'hand drum, high', play: tom, part: hits(rep('..x.x..x..x.x.oo', 20), 62), gain: 0.30, pan: 0.35 },
        { name: 'frame drum', play: snare, part: hits([ ...rep('....x.......x...', 15), '....x...x.x.xoxx', ...rep('....x..o....x.oo', 4) ]), gain: 0.36, pan: -0.15 },
        { name: 'kick', play: kick, part: hits(rep('x.......x.......', 20)), gain: 0.30 },
        { name: 'shaker', play: hat, part: hits(rep('x.oox.oox.oox.oo', 20)), gain: 0.22, pan: -0.35 },
        { name: 'temple wolf', play: howl, part: melody([ ...rep(null, 11), '.:4 A4:12', ...rep(null, 7), 'E4:16' ]), gain: 0.14, pan: -0.4, echo: 0.7, gate: 1.4 }
    ]
};
