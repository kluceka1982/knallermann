import { chip, crash, hat, howl, kick, snare } from '../lib/instruments.js';
import { chordal, hits, melody, rep } from '../lib/sequencer.js';

/** Sudden death: fast, minor, with a siren and hunting wolves in the background. */

const LEAD = [
    'A5:1 .:1 A5:1 .:1 C6:2 A5:2 E5:2 A5:2 C6:2 E6:2',
    'D6:2 C6:2 B5:2 C6:2 A5:4 E5:4',
    'F5:1 .:1 F5:1 .:1 A5:2 F5:2 C5:2 F5:2 A5:2 C6:2',
    'B5:2 A5:2 G5:2 A5:2 B5:4 D6:4',
    'A5:1 .:1 A5:1 .:1 C6:2 A5:2 E5:2 A5:2 C6:2 E6:2',
    'E6:2 D6:2 C6:2 D6:2 E6:4 A5:4',
    'F6:2 E6:2 D6:2 C6:2 A5:2 C6:2 D6:2 C6:2',
    'B5:2 G#5:2 E5:2 G#5:2 B5:2 D6:2 E6:4',
    'F6:4 D6:4 A5:2 D6:2 F6:4',
    'E6:4 C6:4 A5:2 C6:2 E6:4',
    'G#5:2 B5:2 D6:2 B5:2 G#5:2 B5:2 E6:4',
    'C6:4 A5:4 E5:4 A5:4',
    'F6:4 D6:4 A5:2 D6:2 F6:4',
    'E6:4 C6:4 A5:2 C6:2 E6:4',
    'A5:2 C6:2 F6:2 C6:2 A5:2 C6:2 F6:4',
    'E6:1 .:1 E6:1 .:1 E6:1 .:1 E6:1 .:1 G#6:1 .:1 G#6:1 .:1 B6:4'
];

export default {
    bpm: 176,
    loop: true,
    chords: [ 'Am', 'Am', 'F', 'G', 'Am', 'Am', 'F', 'E', 'Dm', 'Am', 'E', 'Am', 'Dm', 'Am', 'F', 'E' ],
    tracks: [
        { name: 'lead', play: chip, part: melody(LEAD), gain: 0.41, echo: 0.15, options: { wave: 0.25, spread: 8, vibrato: 20 } },
        { name: 'siren', play: chip, part: melody(rep('E5:4 F5:4 E5:4 F5:4', 8)), gain: 0.06, pan: 0.5, options: { wave: 0.5, sustain: 0.9 } },
        { name: 'wolf', play: howl, part: melody([ 'A4:16', ...rep(null, 7), 'D5:16', null, null, null, 'F4:16', null, null, null ]), gain: 0.15, pan: -0.4, echo: 0.4, gate: 1.8 },
        { name: 'arpeggio', play: chip, part: chordal(64, [ ...rep(null, 8), ...rep('0123012301230123', 8) ]), gain: 0.17, pan: -0.5, echo: 0.2, gate: 0.6, options: { wave: 0.125 } },
        { name: 'bass', play: chip, part: chordal(33, rep('r.o.r.o.r.o.f.o.', 16)), gain: 0.32, gate: 1.3, options: { wave: 'triangle', sustain: 0.85, release: 0.03 } },
        { name: 'bass edge', play: chip, part: chordal(33, rep('r.o.r.o.r.o.f.o.', 16)), gain: 0.18, gate: 1, options: { wave: 'sawtooth', cutoff: 1200 } },
        { name: 'kick', play: kick, part: hits(rep('X...X...X...X...', 16)), gain: 0.55 },
        { name: 'snare', play: snare, part: hits([ ...rep('....X.......X...', 7), '....X...x.x.XxXx', ...rep('....X.......X..x', 7), 'x.x.x.x.xxxxXXXX' ]), gain: 0.34 },
        { name: 'hat', play: hat, part: hits(rep('x.x.x.x.x.x.x.x.', 16)), gain: 0.21, pan: 0.25 },
        { name: 'crash', play: crash, part: hits([ 'X', ...rep(null, 7), 'X' ]), gain: 0.26, pan: -0.3 }
    ]
};
