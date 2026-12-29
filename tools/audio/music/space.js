import { bell, chip, hat, howl, kick, snare } from '../lib/instruments.js';
import { chordal, hits, melody, rep } from '../lib/sequencer.js';

/** Station deck: wide pads float over a bass that pulses like a machine room. */

const LEAD = [
    '.:4 G5:4 C6:6 Bb5:2',
    'C6:10 .:2 Ab5:2 Bb5:2',
    'Bb5:6 G5:2 Eb5:8',
    'F5:8 D5:4 F5:4',
    '.:4 G5:4 C6:4 Eb6:4',
    'Eb6:6 D6:2 C6:8',
    'Bb5:4 C6:4 D6:4 Bb5:4',
    'D6:12 .:4',
    //  Second half
    'C6:6 Ab5:2 F5:8',
    'C6:6 Eb6:2 Ab5:8',
    'G5:4 Eb6:6 D6:2 C6:4',
    'C6:12 .:4',
    '.:4 F5:4 Ab5:4 C6:4',
    'Eb6:8 C6:4 Ab5:4',
    'D6:6 B5:2 G5:8',
    'D5:4 G5:4 B5:4 D6:4'
];

const PAD = { wave: 'sawtooth', spread: 12, cutoff: 1300, attack: 0.3, sustain: 1, release: 0.7 };

export default {
    bpm: 104,
    loop: true,
    chords: [ 'Cm', 'Ab', 'Eb', 'Bb', 'Cm', 'Ab', 'Eb', 'Bb', 'Fm', 'Ab', 'Cm', 'Cm', 'Fm', 'Ab', 'G', 'G' ],
    tracks: [
        { name: 'lead', play: chip, part: melody(LEAD), gain: 0.20, pan: 0.05, echo: 0.55, options: { wave: 0.5, spread: 9, vibrato: 22, cutoff: 3200, attack: 0.03, sustain: 0.8, release: 0.2 } },
        { name: 'pad low', play: chip, part: chordal(55, rep('0---------------', 16)), gain: 0.14, pan: -0.55, gate: 1, options: PAD },
        { name: 'pad middle', play: chip, part: chordal(55, rep('1---------------', 16)), gain: 0.14, pan: 0.55, gate: 1, options: PAD },
        { name: 'pad high', play: chip, part: chordal(55, rep('2---------------', 16)), gain: 0.13, gate: 1, options: PAD },
        { name: 'pulsing bass', play: chip, part: chordal(33, rep('rrrrrrrrrrrrrror', 16)), gain: 0.32, gate: 0.7, options: { wave: 'sawtooth', cutoff: 750, sustain: 0.5, decay: 0.09, release: 0.03 } },
        { name: 'sub bass', play: chip, part: chordal(33, rep('r-------r-------', 16)), gain: 0.22, options: { wave: 'triangle', sustain: 0.9 } },
        { name: 'satellites', play: bell, part: chordal(72, [ ...rep('0..2..4..3..1...', 8), ...rep('0.1.2.3.4.5.4.2.', 8) ]), gain: 0.10, pan: 0.5, echo: 0.6, options: { ratio: 2, bite: 1, ring: 0.5 } },
        { name: 'kick', play: kick, part: hits(rep('X...X...X...X...', 16)), gain: 0.46 },
        { name: 'snare', play: snare, part: hits([ ...rep('....x.......x...', 7), '....x.......x.xx', ...rep('....x.......x...', 7), '....x...x.x.xxXX' ]), gain: 0.43 },
        { name: 'hat', play: hat, part: hits(rep('..x...x...x...xo', 16)), gain: 0.25, pan: -0.25, options: { fall: 0.07 } },
        { name: 'far wolf', play: howl, part: melody([ ...rep(null, 7), 'D4:16', ...rep(null, 3), '.:4 G4:12', ...rep(null, 4) ]), gain: 0.13, pan: -0.4, echo: 0.9, gate: 1.5 }
    ]
};
